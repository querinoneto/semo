-- Semo: cidade e Estado no cadastro, dados completos para a análise do admin e proteção na entrada com o Google.
-- A cidade fica nos dados da conta (raw_user_meta_data), com o nome e a versão dos termos: uf ('AL', ou 'EX' para fora do Brasil), cidade e pais.

/* ---------- mais detalhes por dia de jogo ---------- */
alter table public.movimento
  add column segundos integer not null default 0,        -- tempo entre uma gravação e outra; pausas de mais de 5 minutos não contam
  add column horas jsonb not null default '{}'::jsonb,   -- respostas por hora do dia, no horário de Brasília: {"14": 32}
  add column aparelho text not null default '';          -- celular, iphone ou computador, conforme o último acesso do dia

-- contas encerradas: só a quantidade por dia, sem dizer de quem
create table public.saidas (dia date primary key, contas integer not null default 0);
alter table public.saidas enable row level security;
revoke all on public.saidas from public, anon, authenticated;

create or replace function public.convite_sai() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.convites c where c.email = lower(old.email);
  insert into public.saidas as s (dia, contas) values ((now() at time zone 'America/Sao_Paulo')::date, 1)
    on conflict (dia) do update set contas = s.contas + 1;
  return old;
end $$;

-- Compara o progresso de antes com o de agora. Um erro aqui nunca impede a pessoa de salvar.
-- Há um teto por gravação: quem mexer no próprio progresso não consegue inflar as estatísticas.
create or replace function public.anota_movimento() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v jsonb := '{}'; n jsonb := new.estado; dp bigint; dr bigint; seg integer := 0; h text; a text; ua text;
begin
  if auth.uid() is null then return null; end if;  -- cópia de segurança voltando: não é jogo
  begin
    if tg_op = 'UPDATE' then
      v := coalesce(old.estado, '{}');
      seg := extract(epoch from new.atualizado - old.atualizado)::integer;
      if seg not between 0 and 300 then seg := 0; end if;
    end if;
    select coalesce(sum(case when t.novo then x.value::integer else -x.value::integer end), 0) into dp
      from (values (n -> 'j', true), (v -> 'j', false)) t(j, novo),
      lateral jsonb_each_text(case when jsonb_typeof(t.j) = 'object' then t.j else '{}'::jsonb end) x where x.value ~ '^\d{1,6}$';
    select coalesce(sum(case when t.novo then (x.value ->> 0)::integer else -(x.value ->> 0)::integer end), 0) into dr
      from (values (n -> 'k', true), (v -> 'k', false)) t(k, novo),
      lateral jsonb_each(case when jsonb_typeof(t.k) = 'object' then t.k else '{}'::jsonb end) x where x.value ->> 0 ~ '^\d{1,6}$';
    dp := least(greatest(dp, 0), 200); dr := least(greatest(dr, 0), 2000);
    if dp > 0 or dr > 0 then
      h := extract(hour from now() at time zone 'America/Sao_Paulo')::text;
      ua := coalesce(nullif(current_setting('request.headers', true), '')::json ->> 'user-agent', '');
      a := case when ua ~* 'iphone|ipad|ipod' then 'iphone' when ua ~* 'android' then 'celular' when ua ~* 'windows|macintosh|linux|cros' then 'computador' else '' end;
      insert into public.movimento as m (user_id, dia, partidas, respostas, segundos, horas, aparelho)
        values (new.user_id, (now() at time zone 'America/Sao_Paulo')::date, dp, dr, seg, case when dr > 0 then jsonb_build_object(h, dr) else '{}'::jsonb end, a)
      on conflict (user_id, dia) do update set partidas = m.partidas + excluded.partidas, respostas = m.respostas + excluded.respostas,
        segundos = least(m.segundos + excluded.segundos, 86400),
        horas = case when dr > 0 then m.horas || jsonb_build_object(h, coalesce((m.horas ->> h)::integer, 0) + dr) else m.horas end,
        aparelho = case when excluded.aparelho <> '' then excluded.aparelho else m.aparelho end;
    end if;
    insert into public.eventos (user_id, tipo, valor)
      select new.user_id, 'planta', r from unnest(string_to_array('sun,flor,nub,kant,am,libr,lern,arb,san,lum,akv,dom,lud,danc,pan,donac,rid,infan,lakt,pord,amik,kuk,bicikl,dorm,manĝ,konstru,frat,kuir,urb,patr,ŝip,vojaĝ,mar,mont,stel,vent,skrib,parol,mond,esper', ',')) with ordinality as l(r, o)
      where coalesce(n #>> array['p', r, 'l'], '') ~ '^[1-9]' and coalesce(v #>> array['p', r, 'l'], '') !~ '^[1-9]' order by o;
    if n ? 'ce' and not v ? 'ce' then insert into public.eventos (user_id, tipo) values (new.user_id, 'certificado'); end if;
  exception when others then null;
  end;
  return null;
end $$;

create or replace function public.marcar_dia() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return null; end if;
  insert into public.dias (user_id, dia)
  values (new.user_id, (now() at time zone 'America/Sao_Paulo')::date) on conflict do nothing;
  return null;
end $$;

/* ---------- dados da análise: uma linha por conta, com número no lugar do nome ----------
   Quem cruza e soma é o painel (dados.js). Nome e e-mail só vêm de admin_tudo. */
create function public.admin_base() returns jsonb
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

-- a dificuldade de cada item, para todas as contas ou só para as escolhidas no filtro
drop function public.admin_dados();
drop function public.admin_aprendizado();
create function public.admin_aprendizado(pessoas uuid[] default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.sou_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  return (select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from (
    select left(k.key, 40) as item, count(*) as pessoas, sum((k.value->>0)::integer) as respostas, round(avg((k.value->>1)::numeric)) as dif,
      count(*) filter (where (k.value->>1)::numeric >= 20) as custa
    from public.progresso p, lateral jsonb_each(case when jsonb_typeof(p.estado->'k') = 'object' then p.estado->'k' else '{}'::jsonb end) k
    where (admin_aprendizado.pessoas is null or p.user_id = any (admin_aprendizado.pessoas))
      and jsonb_typeof(k.value) = 'array' and k.value->>0 ~ '^\d{1,6}$' and k.value->>1 ~ '^\d{1,3}$'
    group by 1 order by 4 desc, 2 desc limit 1200) x);
end $$;

/* ---------- entrada com o Google numa conta que já existia com senha ----------
   O cadastro por senha não confirma o e-mail: alguém poderia criar a conta com o endereço de outra pessoa e esperar que ela entrasse com o Google.
   Quando o Google comprova quem é o dono, a senha antiga deixa de valer e os acessos abertos com ela são encerrados. O dono cria outra em "Esqueci minha senha". */
create function public.dono_comprovado() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if session_user = 'supabase_auth_admin' and new.provider = 'google'
    and exists (select 1 from auth.identities i where i.user_id = new.user_id and i.provider = 'email') then
    update auth.users u set encrypted_password = null where u.id = new.user_id;
    delete from auth.sessions s where s.user_id = new.user_id;
  end if;
  return new;
end $$;
create trigger semo_dono_comprovado after insert on auth.identities for each row execute function public.dono_comprovado();

revoke all on function public.admin_base(), public.admin_aprendizado(uuid[]), public.dono_comprovado() from public, anon, authenticated;
grant execute on function public.admin_base(), public.admin_aprendizado(uuid[]) to authenticated;

/* ---------- a cópia de segurança passa a levar os registros usados nas estatísticas ---------- */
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
  union all select 'saida', s.dia::text, null, to_jsonb(s) from public.saidas s;
create or replace function copia.restaurar(ate timestamptz default now()) returns integer language plpgsql set search_path = '' as $$
declare t record; cols text; n integer; total integer := 0;
begin
  for t in select * from (values (1,'conta','auth.users'),(2,'identidade','auth.identities'),(3,'progresso','public.progresso'),(4,'dias','public.dias'),(5,'novidades','public.novidades'),(6,'apoiador','public.apoiadores'),(7,'recado','public.recados'),
      (8,'movimento','public.movimento'),(9,'evento','public.eventos'),(10,'saida','public.saidas')) v(o, nome, alvo) order by o loop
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
