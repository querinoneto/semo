-- Semo: contas de menores de 18 anos, com autorização do responsável por e-mail.
-- A tela manda só a faixa de idade (c: menos de 13; a: 13 a 15; j: 16 e 17), nunca a data. Depois disso, quem manda é esta tabela:
-- mudar os dados da conta pelo navegador não tira ninguém dela. Sem autorização em 7 dias, a conta é apagada.
create table public.menores (
  user_id uuid primary key references auth.users (id) on delete cascade,
  faixa text not null check (faixa in ('c', 'a', 'j')),
  responsavel text check (length(responsavel) between 6 and 254),
  chave uuid not null unique default gen_random_uuid(),  -- vai no link do responsável
  criado timestamptz not null default now(),
  pedido timestamptz,                                    -- último e-mail enviado
  autorizado timestamptz,
  termos text check (length(termos) <= 40),              -- versão que o responsável aceitou
  limite integer not null default 60 check (limite in (0, 30, 60, 120))  -- minutos por dia; 0 é sem limite
);
-- só para limitar os envios; cada linha dura um dia
create table public.menores_envios (
  id bigint generated always as identity primary key,
  conta uuid not null references auth.users (id) on delete cascade,
  destino text not null,                                 -- resumo do endereço
  quando timestamptz not null default now()
);
create index menores_envios_conta on public.menores_envios (conta);
alter table public.menores enable row level security;
alter table public.menores_envios enable row level security;
revoke all on public.menores, public.menores_envios from public, anon, authenticated;

-- a faixa chega nos dados da conta, no cadastro ou logo depois da entrada com o Google. Só age sobre o serviço de contas, para não atrapalhar uma restauração
create function public.anota_menor() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if session_user = 'supabase_auth_admin' and new.raw_user_meta_data->>'menor' in ('c', 'a', 'j') then
    insert into public.menores (user_id, faixa) values (new.id, new.raw_user_meta_data->>'menor') on conflict do nothing;
    delete from public.novidades n where n.email = lower(new.email) and n.origem = 'conta';
  end if;
  return null;
end $$;
create trigger semo_menor_novo after insert on auth.users for each row execute function public.anota_menor();
create trigger semo_menor_muda after update of raw_user_meta_data on auth.users for each row execute function public.anota_menor();

-- antes da autorização, nada do jogo é guardado
create function public.liberado() returns boolean
language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from public.menores m where m.user_id = (select auth.uid()) and m.autorizado is null);
$$;
create policy "menor so com autorizacao: criar" on public.progresso as restrictive for insert to authenticated with check ((select public.liberado()));
create policy "menor so com autorizacao: alterar" on public.progresso as restrictive for update to authenticated using ((select public.liberado())) with check ((select public.liberado()));

create function public.disfarca(e text) returns text
language sql immutable set search_path = '' as $$ select left(e, 2) || '•••' || substring(e from '@.*$') $$;

create or replace function public.minha_situacao() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('termos', u.raw_user_meta_data->>'termos',
    'novidades', exists (select 1 from public.novidades n where n.email = lower(u.email) and n.cancelado is null),
    'menor', (select jsonb_build_object('faixa', m.faixa, 'ok', m.autorizado is not null, 'limite', m.limite, 'resp', public.disfarca(m.responsavel), 'pedido', m.pedido)
      from public.menores m where m.user_id = u.id))
  from auth.users u where u.id = (select auth.uid());
$$;

-- quem está na tabela não entra na lista de novidades, nem por fora da tela
create or replace function public.receber_novidades(quero boolean, versao text) returns void
language plpgsql security definer set search_path = '' as $$
declare e text;
begin
  select lower(u.email) into e from auth.users u where u.id = (select auth.uid());
  if e is null then raise exception 'acesso negado' using errcode = '42501'; end if;
  if quero and exists (select 1 from public.menores m where m.user_id = (select auth.uid())) then raise exception 'conta de menor' using errcode = 'P0001'; end if;
  if quero then
    insert into public.novidades as n (email, origem, versao, confirmado) values (e, 'conta', receber_novidades.versao, now())
    on conflict (email) do update set origem = 'conta', versao = excluded.versao,
      aceito = case when n.cancelado is null then n.aceito else now() end,
      confirmado = case when n.cancelado is null then coalesce(n.confirmado, now()) else now() end, cancelado = null;
  else
    update public.novidades n set cancelado = now() where n.email = e and n.cancelado is null;
  end if;
end $$;

/* ---------- o pedido ao responsável (função responsavel) ----------
   Um por minuto e 5 por dia para cada conta, 5 por dia para cada endereço e 150 por dia no total. O endereço só muda antes da autorização. */
create function public.menor_pedir(pessoa uuid, endereco text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare m public.menores; u auth.users; e text := lower(btrim(coalesce(endereco, '')));
begin
  select * into m from public.menores x where x.user_id = pessoa for update;
  if not found then return '{"erro":"nao e menor"}'; end if;
  select * into u from auth.users x where x.id = pessoa;
  if m.autorizado is not null or e = '' then e := coalesce(m.responsavel, ''); end if;
  if length(e) not between 6 and 254 or e !~ '^[^@[:space:],;<>"()]+@[^@[:space:],;<>"()]+\.[^@[:space:].,;<>"()]{2,}$' or e like '%@semo.app.br' then return '{"erro":"email"}'; end if;
  if e = lower(u.email) then return '{"erro":"mesmo email"}'; end if;
  delete from public.menores_envios x where x.quando < now() - interval '1 day';
  if exists (select 1 from public.menores_envios x where x.conta = pessoa and x.quando > now() - interval '1 minute') then return '{"erro":"espere"}'; end if;
  if (select count(*) from public.menores_envios x where x.conta = pessoa) >= 5 or (select count(*) from public.menores_envios x where x.destino = md5(e)) >= 5
    or (select count(*) from public.menores_envios) >= 150 then return '{"erro":"limite"}'; end if;
  insert into public.menores_envios (conta, destino) values (pessoa, md5(e));
  -- endereço trocado: o link que foi para o anterior deixa de valer
  update public.menores x set chave = case when x.responsavel is distinct from e then gen_random_uuid() else x.chave end, responsavel = e, pedido = now() where x.user_id = pessoa returning * into m;
  return jsonb_build_object('para', e, 'chave', m.chave, 'ok', m.autorizado is not null, 'nome', left(coalesce(u.raw_user_meta_data->>'nome', ''), 40), 'resp', public.disfarca(e));
end $$;

/* ---------- a página do responsável (responsavel.html): vale quem tem o link recebido por e-mail ---------- */
create function public.ver_menor(codigo uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('nome', left(coalesce(u.raw_user_meta_data->>'nome', ''), 40), 'faixa', m.faixa, 'ok', m.autorizado is not null, 'desde', (m.autorizado at time zone 'America/Sao_Paulo')::date, 'limite', m.limite,
    'plantas', public.plantas(p.estado), 'palavras', case when jsonb_typeof(p.estado->'w') = 'object' then least((select count(*) from jsonb_object_keys(p.estado->'w')), 203) else 0 end,
    'hoje', coalesce((select x.segundos from public.movimento x where x.user_id = u.id and x.dia = (now() at time zone 'America/Sao_Paulo')::date), 0),
    'semana', coalesce((select sum(x.segundos) from public.movimento x where x.user_id = u.id and x.dia > (now() at time zone 'America/Sao_Paulo')::date - 7), 0),
    'dias', (select count(*) from public.dias d where d.user_id = u.id))
  from public.menores m join auth.users u on u.id = m.user_id left join public.progresso p on p.user_id = u.id where m.chave = codigo;
$$;

create function public.tira_menor(alvo uuid) returns void
language sql security definer set search_path = '' as $$
  delete from copia.linhas l using auth.users u where u.id = alvo and l.dono in (u.id::text, lower(u.email));
  delete from public.novidades n using auth.users u where u.id = alvo and n.email = lower(u.email);
  delete from auth.users u where u.id = alvo;
$$;

-- sim: autoriza e aceita os Termos em nome do menor. não: apaga a conta, antes ou depois da autorização
create function public.responder_menor(codigo uuid, sim boolean, versao text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare u uuid;
begin
  select m.user_id into u from public.menores m where m.chave = codigo for update;
  if u is null or sim is null then return false; end if;
  if sim then update public.menores m set autorizado = coalesce(m.autorizado, now()), termos = coalesce(m.termos, left(versao, 40)) where m.user_id = u;
  else perform public.tira_menor(u); end if;
  return true;
end $$;
create function public.limite_menor(codigo uuid, minutos integer) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if minutos not in (0, 30, 60, 120) then return false; end if;
  update public.menores m set limite = minutos where m.chave = codigo and m.autorizado is not null;
  return found;
end $$;

-- aos 18 anos, a conta passa às regras dos adultos. Quem era mais novo no cadastro só pode dizer isso depois do tempo que falta, no mínimo
create function public.fiz_18() returns boolean
language plpgsql security definer set search_path = '' as $$
declare u uuid := (select auth.uid());
begin
  delete from public.menores m where m.user_id = u and m.autorizado is not null
    and m.criado <= now() - case m.faixa when 'c' then interval '5 years' when 'a' then interval '2 years' else interval '0' end;
  if not found then return false; end if;
  update auth.users x set raw_user_meta_data = x.raw_user_meta_data - 'menor' where x.id = u;
  return true;
end $$;

-- "Esqueci minha senha" de quem entra com nome de usuário vai para o responsável que já autorizou
create function public.senha_destino(endereco text) returns text
language sql stable security definer set search_path = '' as $$
  select m.responsavel from public.menores m join auth.users u on u.id = m.user_id
  where lower(u.email) = lower(btrim(endereco)) and u.email like 'jogador+%@semo.app.br' and m.autorizado is not null;
$$;

revoke all on function public.anota_menor(), public.liberado(), public.disfarca(text), public.menor_pedir(uuid, text), public.ver_menor(uuid), public.tira_menor(uuid), public.responder_menor(uuid, boolean, text),
  public.limite_menor(uuid, integer), public.fiz_18(), public.senha_destino(text) from public, anon, authenticated;
grant execute on function public.liberado(), public.fiz_18() to authenticated;
grant execute on function public.ver_menor(uuid), public.responder_menor(uuid, boolean, text), public.limite_menor(uuid, integer) to anon, authenticated;
grant execute on function public.menor_pedir(uuid, text), public.senha_destino(text) to service_role;

select cron.schedule('menores-sem-resposta', '47 6 * * *', $$select public.tira_menor(m.user_id) from public.menores m where m.autorizado is null and m.criado < now() - interval '7 days'$$);

-- a área de dados do admin sabe a faixa de quem é menor (jv) e quem ainda espera a autorização (jp)
create or replace function public.admin_base() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.sou_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  return jsonb_build_object('hoje', (now() at time zone 'America/Sao_Paulo')::date,
    'desde', (select min(m.dia) from public.movimento m),
    'saidas', (select coalesce(jsonb_agg(jsonb_build_array(s.dia, s.contas) order by s.dia), '[]'::jsonb) from public.saidas s),
    'contas', (select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
        'id', u.id, 'c', (u.created_at at time zone 'America/Sao_Paulo')::date,
        'uf', left(nullif(u.raw_user_meta_data->>'uf', ''), 2), 'ci', left(nullif(u.raw_user_meta_data->>'cidade', ''), 60), 'pa', left(nullif(u.raw_user_meta_data->>'pais', ''), 2),
        'g', (select true from auth.identities i where i.user_id = u.id and i.provider = 'google' limit 1),
        'sn', case when coalesce(u.encrypted_password, '') <> '' then true end,
        'e', (select true from public.novidades n where n.email = lower(u.email) and n.cancelado is null),
        't', u.raw_user_meta_data->>'termos',
        'jv', (select m.faixa from public.menores m where m.user_id = u.id), 'jp', (select true from public.menores m where m.user_id = u.id and m.autorizado is null),
        'n', public.plantas(p.estado),
        'w', case when jsonb_typeof(p.estado->'w') = 'object' then least((select count(*) from jsonb_object_keys(p.estado->'w')), 203) else 0 end,
        's', case when p.estado->>'s' ~ '^\d{1,6}$' then (p.estado->>'s')::integer end,
        'ce', left(p.estado #>> '{ce,d}', 10),
        'd', (select jsonb_agg(d.dia order by d.dia) from public.dias d where d.user_id = u.id),
        'm', (select jsonb_agg(jsonb_build_array(m.dia, m.partidas, m.respostas, m.segundos, m.horas, m.aparelho) order by m.dia) from public.movimento m where m.user_id = u.id),
        'j', (select jsonb_object_agg(j.key, j.value::integer) from jsonb_each_text(case when jsonb_typeof(p.estado->'j') = 'object' then p.estado->'j' else '{}'::jsonb end) j
              where j.key in ('cult', 'pair', 'mem', 'build', 'phr', 'flor') and j.value ~ '^\d{1,6}$'),
        'pl', (select jsonb_agg(jsonb_build_array(e.valor, (e.quando at time zone 'America/Sao_Paulo')::date) order by e.quando, e.id) from public.eventos e where e.user_id = u.id and e.tipo = 'planta'),
        'au', (select jsonb_agg(jsonb_build_array(i.tipo, (i.quando at time zone 'America/Sao_Paulo')::date) order by i.quando) from public.automaticos_idos i where i.user_id = u.id),
        'r', (select count(*) from public.relatos r where r.user_id = u.id)))), '[]'::jsonb)
      from auth.users u left join public.progresso p on p.user_id = u.id));
end $$;

-- cópia de segurança e restauração, agora com os menores
create or replace view copia.agora with (security_invoker = true) as
  select 'conta' as tabela, u.id::text as chave, u.id::text as dono,
    (to_jsonb(u) - array['confirmed_at','last_sign_in_at','updated_at','confirmation_sent_at','recovery_sent_at','email_change_sent_at','phone_change_sent_at','reauthentication_sent_at'])
    || '{"confirmation_token":"","recovery_token":"","email_change_token_new":"","email_change_token_current":"","email_change":"","phone_change":"","phone_change_token":"","reauthentication_token":""}'::jsonb as dados
  from auth.users u
  union all select 'identidade', i.id::text, i.user_id::text, to_jsonb(i) - array['email','last_sign_in_at','updated_at'] from auth.identities i
  union all select 'progresso', p.user_id::text, p.user_id::text, to_jsonb(p) from public.progresso p
  union all select 'dias', d.user_id || ' ' || d.dia, d.user_id::text, to_jsonb(d) from public.dias d
  union all select 'novidades', n.email, n.email, to_jsonb(n) from public.novidades n
  union all select 'apoiador', a.id::text, null, to_jsonb(a) from public.apoiadores a
  union all select 'recado', r.id::text, null, to_jsonb(r) from public.recados r
  union all select 'movimento', m.user_id || ' ' || m.dia, m.user_id::text, to_jsonb(m) from public.movimento m
  union all select 'evento', e.id::text, e.user_id::text, to_jsonb(e) from public.eventos e
  union all select 'saida', s.dia::text, null, to_jsonb(s) from public.saidas s
  union all select 'menor', m.user_id::text, m.user_id::text, to_jsonb(m) from public.menores m;
create or replace function copia.restaurar(ate timestamptz default now()) returns integer language plpgsql set search_path = '' as $$
declare t record; cols text; n integer; total integer := 0;
begin
  for t in select * from (values (1,'conta','auth.users'),(2,'identidade','auth.identities'),(3,'progresso','public.progresso'),(4,'dias','public.dias'),(5,'novidades','public.novidades'),(6,'apoiador','public.apoiadores'),(7,'recado','public.recados'),
      (8,'movimento','public.movimento'),(9,'evento','public.eventos'),(10,'saida','public.saidas'),(11,'menor','public.menores')) v(o, nome, alvo) order by o loop
    select string_agg(format('%I', a.attname), ', ') into cols from pg_catalog.pg_attribute a
      where a.attrelid = t.alvo::regclass and a.attnum > 0 and not a.attisdropped and a.attgenerated = '';
    execute format('insert into %s (%s) select %s from (select distinct on (l.chave) l.dados from copia.linhas l
        where l.tabela = %L and l.quando <= $1 and not exists (select 1 from copia.agora a where a.tabela = l.tabela and a.chave = l.chave)
        order by l.chave, l.quando desc) x, lateral jsonb_populate_record(null::%s, x.dados) r on conflict do nothing',
      t.alvo, cols, (select string_agg('r.' || c, ', ') from unnest(string_to_array(cols, ', ')) c), t.nome, t.alvo) using ate;
    get diagnostics n = row_count; total := total + n;
  end loop;
  return total;
end $$;
revoke all on copia.agora from public, anon, authenticated;
revoke all on function copia.restaurar(timestamptz) from public, anon, authenticated;
