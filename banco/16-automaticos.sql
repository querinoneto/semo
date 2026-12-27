-- Semo: e-mails automáticos e por grupo, e uma área do admin mais simples.
create extension if not exists pg_net;

/* ---------- o que sai: perfil das pessoas, anotações, recados individuais, metas, motivo e contagem de contas apagadas ---------- */
drop function public.admin_pessoa(uuid), public.admin_ficha(uuid, text[], text), public.admin_relato_responder(bigint, text), public.admin_metas(date, integer), public.admin_registro(),
  public.admin_contas(), public.admin_relatos(), public.admin_resolver(bigint, boolean), public.admin_apagar_conta(uuid, text),
  public.admin_recado_criar(text, text, text, text, text, integer, uuid[], text, timestamptz, timestamptz), public.admin_envio_criar(text, text), public.admin_envio_lote(bigint, integer);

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
  union all select 'recado', r.id::text, null, to_jsonb(r) from public.recados r;
create or replace function copia.restaurar(ate timestamptz default now()) returns integer language plpgsql set search_path = '' as $$
declare t record; cols text; n integer; total integer := 0;
begin
  for t in select * from (values (1,'conta','auth.users'),(2,'identidade','auth.identities'),(3,'progresso','public.progresso'),(4,'dias','public.dias'),(5,'novidades','public.novidades'),(6,'apoiador','public.apoiadores'),(7,'recado','public.recados')) v(o, nome, alvo) order by o loop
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

-- relato resolvido não fica guardado
delete from public.relatos where resolvido;
alter table public.relatos drop column resolvido, drop column resposta, drop column respondido, drop column recado;
drop table public.fichas, public.exclusoes;
alter table public.ajustes drop column metas;
update public.ajustes set jogo = jogo - array['fora', 'dobro', 'trocas', 'gratos'];
alter table public.recados drop column para, drop column grupo;

create or replace function public.convite_sai() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.convites c where c.email = lower(old.email);
  return old;
end $$;
create function public.admin_resolver(relato bigint) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.sou_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  delete from public.relatos r where r.id = relato;
  if found then perform public.anota_acao('Resolveu um relato'); end if;
end $$;
create function public.admin_apagar_conta(alvo uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.sou_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  if alvo is null or alvo = (select auth.uid()) then raise exception 'conta do admin' using errcode = '22023'; end if;
  delete from copia.linhas l using auth.users u where u.id = alvo and l.dono in (u.id::text, lower(u.email));
  delete from public.novidades n using auth.users u where u.id = alvo and n.email = lower(u.email);
  delete from auth.users u where u.id = alvo;
  if not found then raise exception 'conta inexistente' using errcode = 'P0002'; end if;
  perform public.anota_acao('Apagou uma conta');
end $$;
create or replace function public.admin_avisos() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare vc timestamptz;
begin
  if not public.sou_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  select v.contas into vc from public.admin_visto v where v.user_id = (select auth.uid());
  vc := coalesce(vc, '-infinity');
  return jsonb_build_object('contas', (select count(*) from auth.users u where u.created_at > vc and u.id <> (select auth.uid())),
    'relatos', (select count(*) from public.relatos), 'visto_contas', case when isfinite(vc) then vc end);
end $$;

/* ---------- recados do jogo: sempre para todas as contas ---------- */
create or replace function public.jogo() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('jogo', coalesce((select a.jogo from public.ajustes a), '{}'::jsonb),
    'recados', coalesce((select jsonb_agg(to_jsonb(x) order by x.id) from (
      select r.id, r.titulo, r.texto, r.desenho, r.botao, r.destino, r.sementes from public.recados r
      where r.encerrado is null and r.de <= now() and (r.ate is null or r.ate > now()) and u.created_at < coalesce(r.ate, r.criado)
        and not exists (select 1 from public.recados_vistos v where v.recado = r.id and v.user_id = u.id)
      order by r.id limit 3) x), '[]'::jsonb))
  from auth.users u where u.id = (select auth.uid());
$$;
create or replace function public.recado_visto(recado bigint, clicou boolean default false) returns integer
language plpgsql security definer set search_path = '' as $$
declare eu uuid := (select auth.uid()); s integer; n integer;
begin
  if eu is null then raise exception 'acesso negado' using errcode = '42501'; end if;
  select r.sementes into s from public.recados r where r.id = recado_visto.recado and r.encerrado is null;
  if not found then return 0; end if;
  insert into public.recados_vistos (recado, user_id) values (recado_visto.recado, eu) on conflict do nothing;
  get diagnostics n = row_count;
  if recado_visto.clicou then update public.recados_vistos v set clicou = coalesce(v.clicou, now()) where v.recado = recado_visto.recado and v.user_id = eu; end if;
  return case when n = 1 then s else 0 end;
end $$;
create function public.admin_recado_criar(titulo text, texto text, desenho text default '', botao text default '', destino text default '', sementes integer default 0, ate timestamptz default null) returns bigint
language plpgsql security definer set search_path = '' as $$
declare n bigint; t text := btrim(coalesce(admin_recado_criar.titulo, '')); x text := btrim(coalesce(admin_recado_criar.texto, ''));
begin
  if not public.sou_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  if length(t) not between 2 and 60 or length(x) not between 2 and 600 or coalesce(admin_recado_criar.destino, '') !~ '^(|cultivar|certificado|https://\S+)$'
    or coalesce(admin_recado_criar.ate, 'infinity') <= now() then raise exception 'dados' using errcode = '22023'; end if;
  insert into public.recados (titulo, texto, desenho, botao, destino, sementes, ate)
    values (t, x, left(coalesce(admin_recado_criar.desenho, ''), 20), left(btrim(coalesce(admin_recado_criar.botao, '')), 24), coalesce(admin_recado_criar.destino, ''), coalesce(admin_recado_criar.sementes, 0), admin_recado_criar.ate) returning id into n;
  perform public.anota_acao('Publicou um recado', t);
  return n;
end $$;
create or replace function public.admin_jogo(mudanca jsonb, acao text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare x jsonb;
begin
  if not public.sou_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  if jsonb_typeof(mudanca) is distinct from 'object' or length(mudanca::text) > 60000 or mudanca::text ~ '[<>]'
    or exists (select 1 from jsonb_object_keys(mudanca) k where k not in ('pausa', 'livro', 'bilhete')) then
    raise exception 'dados' using errcode = '22023';
  end if;
  if coalesce(mudanca #>> '{livro,url}', '') !~ '^(https://\S+)?$' then raise exception 'endereco' using errcode = '22023'; end if;
  update public.ajustes a set jogo = a.jogo || mudanca where a.unico returning a.jogo into x;
  perform public.anota_acao(coalesce(nullif(admin_jogo.acao, ''), 'Mudou os ajustes do jogo'));
  return x;
end $$;

/* ---------- quem recebe e-mail: só quem autorizou as novidades e não cancelou ---------- */
create function public.plantas(estado jsonb) returns integer
language sql immutable set search_path = '' as $$
  select count(*)::integer from unnest(string_to_array('sun,flor,nub,kant,am,libr,lern,arb,san,lum,akv,dom,lud,danc,pan,donac,rid,infan,lakt,pord,amik,kuk,bicikl,dorm,manĝ,konstru,frat,kuir,urb,patr,ŝip,vojaĝ,mar,mont,stel,vent,skrib,parol,mond,esper', ',')) r
  where coalesce(estado #>> array['p', r, 'l'], '') ~ '^[1-9]'
$$;
-- fora: dias desde o último acesso; parada: dias desde o último jogo; idade: dias de conta
create function public.leitores() returns table (email text, chave uuid, pessoa uuid, nome text, plantas integer, fora integer, parada integer, idade integer)
language sql stable security definer set search_path = '' as $$
  select n.email, n.chave, u.id, left(coalesce(u.raw_user_meta_data->>'nome', u.raw_user_meta_data->>'full_name', ''), 80), public.plantas(p.estado),
    h.hoje - greatest((greatest(u.created_at, u.last_sign_in_at, s.visto) at time zone 'America/Sao_Paulo')::date, d.ultimo),
    h.hoje - d.ultimo, h.hoje - (u.created_at at time zone 'America/Sao_Paulo')::date
  from public.novidades n
  cross join (select (now() at time zone 'America/Sao_Paulo')::date as hoje) h
  left join auth.users u on lower(u.email) = n.email and (u.raw_user_meta_data->>'termos') is not null
  left join public.progresso p on p.user_id = u.id
  left join lateral (select max(x.dia) as ultimo from public.dias x where x.user_id = u.id) d on true
  left join lateral (select max(greatest(x.created_at, x.updated_at, x.refreshed_at at time zone 'UTC')) as visto from auth.sessions x where x.user_id = u.id) s on true
  where n.cancelado is null and n.confirmado is not null
$$;

/* ---------- e-mails escritos no admin, para todos ou para um grupo ---------- */
alter table public.envios add column grupo text not null default '';
create table public.envios_fila (
  envio bigint not null references public.envios (id) on delete cascade,
  email text not null references public.novidades (email) on delete cascade,
  primary key (envio, email)
);
create index envios_fila_email on public.envios_fila (email);
create function public.admin_envio_criar(assunto text, texto text, grupo text default '') returns bigint
language plpgsql security definer set search_path = '' as $$
declare n bigint; g text := coalesce(admin_envio_criar.grupo, '');
begin
  if not public.sou_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  if g not in ('', 'semana', 'novas', 'esfria', 'paradas', 'zero', 'fim') then raise exception 'grupo' using errcode = '22023'; end if;
  insert into public.envios (assunto, texto, grupo) values (btrim(admin_envio_criar.assunto), btrim(admin_envio_criar.texto), g) returning id into n;
  insert into public.envios_fila (envio, email) select n, l.email from public.leitores() l where g = '' or l.pessoa is not null and case g
    when 'semana' then l.parada < 7 when 'novas' then l.idade < 7 when 'zero' then l.plantas = 0 when 'fim' then l.plantas = 40
    when 'esfria' then l.plantas < 40 and l.parada between 3 and 14
    when 'paradas' then l.plantas < 40 and coalesce(l.parada, l.idade) > 14 end;
  if not found then raise exception 'ninguem' using errcode = '22023'; end if;
  return n;
end $$;
create function public.admin_envio_lote(envio bigint, maximo integer) returns table (email text, chave uuid, nome text, plantas integer, fora integer, faltam bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.sou_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  return query select l.email, l.chave, l.nome, l.plantas, l.fora, count(*) over () from public.envios_fila f join public.leitores() l on l.email = f.email
    where f.envio = admin_envio_lote.envio order by l.email limit least(greatest(maximo, 1), 100);
end $$;
create or replace function public.admin_envio_marcar(envio bigint, enderecos text[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.sou_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  delete from public.envios_fila f where f.envio = admin_envio_marcar.envio and f.email = any (enderecos);
end $$;
create or replace function public.admin_envio_situacao() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.sou_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  return (select jsonb_build_object('id', e.id, 'assunto', e.assunto, 'faltam', (select count(*) from public.envios_fila f join public.novidades n on n.email = f.email where f.envio = e.id and n.cancelado is null))
    from public.envios e order by e.id desc limit 1);
end $$;

/* ---------- e-mails que vão sozinhos ----------
   pouco e muito: 7 dias sem entrar no jogo, conforme o ponto do curso (menos de 24 plantas, ou de 24 a 39), e de novo a cada 7 dias enquanto a pessoa não voltar.
   certificado: uma vez, para quem completa as 40 plantas e emite o certificado. */
create table public.automaticos (
  tipo text primary key check (tipo in ('pouco', 'muito', 'certificado')), ativo boolean not null default true,
  assunto text not null check (length(assunto) between 3 and 120), texto text not null check (length(texto) between 3 and 4000), botao text not null check (length(botao) between 2 and 30)
);
create table public.automaticos_idos (
  id bigint generated by default as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  tipo text not null, quando timestamptz not null default now()
);
create index automaticos_idos_pessoa on public.automaticos_idos (user_id, quando desc);
create table public.automaticos_senhas (token uuid primary key default gen_random_uuid(), criado timestamptz not null default now());
insert into public.automaticos (tipo, assunto, texto, botao) values
('pouco', '{nome}, o que aconteceu?', 'Olá, {nome}! Faz {dias} dias que você não aparece no Semo, e o seu jardim está com sede.

Você está no canteiro {canteiro}. Cinco minutos bastam para regar as plantas e aprender mais uma palavra em Esperanto.

Se alguma coisa não funcionou ou ficou difícil, responda a este e-mail e conte para a gente.', 'Voltar ao jardim'),
('muito', '{nome}, você estava quase terminando!', 'Olá, {nome}! Você já cultivou {plantas} das 40 plantas do Semo. Para completar o curso, {faltam}.

Quem chega ao fim dos dez canteiros ganha um buquê e um certificado com o próprio nome. Seria uma pena parar agora.

Que tal cultivar mais uma hoje?', 'Continuar o curso'),
('certificado', '{nome}, obrigado por chegar até o fim!', 'Parabéns, {nome}! Você cultivou as 40 plantas, completou os dez canteiros e ganhou o certificado do Semo.

Obrigado por dedicar o seu tempo ao Esperanto. Cada pessoa que termina o curso ajuda a língua a crescer.

O buquê continua no seu jardim: revise de vez em quando para não esquecer. E, se você gostou, convide alguém para começar.

Koran dankon!', 'Ver o meu buquê');

create function public.automaticos_devidos() returns table (pessoa uuid, email text, chave uuid, nome text, tipo text, plantas integer, fora integer)
language sql stable security definer set search_path = '' as $$
  select x.pessoa, x.email, x.chave, x.nome, x.tipo, x.plantas, x.fora from (
    select l.*, case when l.plantas = 40 then 'certificado' when l.plantas >= 24 then 'muito' else 'pouco' end as tipo from public.leitores() l where l.pessoa is not null) x
  join public.automaticos a on a.tipo = x.tipo and a.ativo
  where case when x.tipo = 'certificado'
    then exists (select 1 from public.eventos e where e.user_id = x.pessoa and e.tipo = 'certificado') and not exists (select 1 from public.automaticos_idos i where i.user_id = x.pessoa and i.tipo = 'certificado')
    else x.fora >= 7 and not exists (select 1 from public.automaticos_idos i where i.user_id = x.pessoa and i.quando > now() - interval '6 days 20 hours') end
$$;

-- De hora em hora, das 9h às 20h. Cada chamada leva uma senha que só serve uma vez e vale dez minutos: nenhuma chave fica guardada aqui.
-- No máximo 150 por dia, para sobrar limite do Brevo para as senhas esquecidas. Com o jogo parado, ninguém é chamado de volta.
create function public.automaticos_chama() returns void
language plpgsql security definer set search_path = '' as $$
declare t uuid;
begin
  if exists (select 1 from public.ajustes a where coalesce(a.jogo->>'pausa', '') <> '') or not exists (select 1 from public.automaticos_devidos())
    or (select count(*) from public.automaticos_idos i where i.quando > now() - interval '1 day') >= 150 then return; end if;
  delete from public.automaticos_senhas where criado < now() - interval '1 hour';
  insert into public.automaticos_senhas default values returning token into t;
  perform net.http_post(url := 'https://pxnztbxmgfixhxekggvt.supabase.co/functions/v1/automaticos', body := jsonb_build_object('t', t), timeout_milliseconds := 60000);
end $$;
-- Entrega o lote à função de envio e já o anota: se algo cair no meio, ninguém recebe duas vezes.
create function public.automaticos_lote(t uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r jsonb;
begin
  delete from public.automaticos_senhas s where s.token = automaticos_lote.t and s.criado > now() - interval '10 minutes';
  if not found then raise exception 'acesso negado' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended('automaticos', 0));
  with d as (select * from public.automaticos_devidos() order by tipo <> 'certificado', fora limit 30),
    i as (insert into public.automaticos_idos (user_id, tipo) select d.pessoa, d.tipo from d returning id, user_id)
  select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'email', d.email, 'chave', d.chave, 'nome', d.nome, 'plantas', d.plantas, 'fora', d.fora, 'assunto', a.assunto, 'texto', a.texto, 'botao', a.botao)), '[]'::jsonb) into r
    from d join i on i.user_id = d.pessoa join public.automaticos a on a.tipo = d.tipo;
  return r;
end $$;
create function public.automaticos_falhou(ids bigint[]) returns void
language sql security definer set search_path = '' as $$ delete from public.automaticos_idos i where i.id = any (ids) and i.quando > now() - interval '1 hour' $$;
create function public.admin_automatico(tipo text, ativo boolean, assunto text, texto text, botao text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.sou_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  if admin_automatico.assunto ~ '[\r\n]' then raise exception 'dados' using errcode = '22023'; end if;
  update public.automaticos a set ativo = admin_automatico.ativo, assunto = btrim(admin_automatico.assunto), texto = btrim(admin_automatico.texto), botao = btrim(admin_automatico.botao) where a.tipo = admin_automatico.tipo;
  if not found then raise exception 'dados' using errcode = '22023'; end if;
  perform public.anota_acao('Mudou um e-mail automático');
end $$;
select cron.schedule('emails-automaticos', '7 12-23 * * *', $$select public.automaticos_chama()$$);

/* ---------- tudo o que o admin mostra, numa chamada só ---------- */
create or replace function public.admin_tudo() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  if not public.sou_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  return jsonb_build_object(
    'pessoas', (select coalesce(jsonb_agg(jsonb_build_object('id', u.id, 'email', u.email,
        'nome', left(coalesce(u.raw_user_meta_data->>'nome', u.raw_user_meta_data->>'full_name', ''), 80),
        'concluida', (u.raw_user_meta_data->>'termos') is not null, 'criada', u.created_at,
        'dias', coalesce((select jsonb_agg(d.dia order by d.dia) from public.dias d where d.user_id = u.id), '[]'::jsonb),
        'novidades', exists (select 1 from public.novidades n where n.email = lower(u.email) and n.cancelado is null),
        'p', coalesce((select jsonb_agg(left(x.key, 20)) from jsonb_each(case when jsonb_typeof(p.estado->'p') = 'object' then p.estado->'p' else '{}'::jsonb end) x where x.value->>'l' ~ '^[1-9]'), '[]'::jsonb),
        'certificado', p.estado ? 'ce')), '[]'::jsonb)
      from auth.users u left join public.progresso p on p.user_id = u.id),
    'relatos', (select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from (
      select r.id, left(coalesce(u.raw_user_meta_data->>'nome', u.raw_user_meta_data->>'full_name', ''), 80) as nome, u.email, r.texto, r.tela, r.criado
      from public.relatos r join auth.users u on u.id = r.user_id order by r.criado desc limit 200) x),
    'recados', (select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from (
      select r.id, r.titulo, r.ate, r.criado, count(v.*) as vistos, count(v.clicou) as cliques, r.botao <> '' as tem_botao
      from public.recados r left join public.recados_vistos v on v.recado = r.id where r.encerrado is null and (r.ate is null or r.ate > now()) group by r.id order by r.id desc limit 50) x),
    'convites', public.admin_convites(), 'novidades', (select coalesce(jsonb_agg(to_jsonb(n)), '[]'::jsonb) from public.admin_novidades() n),
    'envio', public.admin_envio_situacao(),
    'envios', (select coalesce(jsonb_agg(jsonb_build_object('id', e.id, 'assunto', e.assunto, 'texto', e.texto, 'grupo', e.grupo, 'criado', e.criado) order by e.id desc), '[]'::jsonb) from public.envios e),
    'automaticos', (select jsonb_agg(to_jsonb(a) || jsonb_build_object('idos', (select count(*) from public.automaticos_idos i where i.tipo = a.tipo)) order by array_position(array['pouco', 'muito', 'certificado'], a.tipo)) from public.automaticos a),
    'plantadas', (select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from (select (e.quando at time zone 'America/Sao_Paulo')::date as dia, count(*) as n from public.eventos e where e.tipo = 'planta' group by 1) x),
    'movimento', (select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from (select m.dia, sum(m.partidas) as partidas, sum(m.respostas) as respostas from public.movimento m where m.dia > hoje - 400 group by m.dia order by m.dia) x),
    'aprendizado', public.admin_aprendizado(),
    'jogo', (select a.jogo from public.ajustes a), 'apoiadores', (select coalesce(jsonb_agg(to_jsonb(a) order by a.id), '[]'::jsonb) from public.apoiadores a),
    'avisos', public.admin_avisos(),
    'registro', (select coalesce(jsonb_agg(jsonb_build_object('quando', r.quando, 'acao', r.acao, 'detalhe', r.detalhe)), '[]'::jsonb) from (select * from public.registro order by id desc limit 100) r),
    'sistema', jsonb_build_object('banco', pg_database_size(current_database()), 'copia', (select max(l.quando) from copia.linhas l),
      'hora', (select coalesce(max(c.n), 0) from (select count(*) as n from auth.users u where u.created_at > now() - interval '7 days' group by date_trunc('hour', u.created_at)) c),
      'falhas', (select coalesce(jsonb_agg(j.jobname), '[]'::jsonb) from cron.job j join lateral (select r.status from cron.job_run_details r where r.jobid = j.jobid order by r.start_time desc limit 1) d on d.status = 'failed')));
end $$;

/* ---------- quem pode chamar o quê ---------- */
do $$ declare t text; f record; begin
  foreach t in array array['envios_fila', 'automaticos', 'automaticos_idos', 'automaticos_senhas'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
  end loop;
  for f in select p.oid::regprocedure as nome, p.proname from pg_catalog.pg_proc p where p.pronamespace = 'public'::regnamespace
    and p.proname in ('plantas', 'leitores', 'automaticos_devidos', 'automaticos_chama', 'automaticos_lote', 'automaticos_falhou', 'admin_automatico', 'admin_resolver', 'admin_apagar_conta', 'admin_recado_criar', 'admin_envio_criar', 'admin_envio_lote') loop
    execute format('revoke all on function %s from public, anon, authenticated', f.nome);
    if f.proname like 'admin\_%' then execute format('grant execute on function %s to authenticated', f.nome); end if;
    if f.proname in ('automaticos_lote', 'automaticos_falhou') then execute format('grant execute on function %s to service_role', f.nome); end if;
  end loop;
end $$;
