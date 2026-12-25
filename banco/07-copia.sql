-- Semo: cópia de segurança diária das contas e do progresso.
-- Fica no esquema copia, que não aparece na API. Só o dono do banco lê.
create extension if not exists pg_cron;
create schema copia;
revoke all on schema copia from public, anon, authenticated;

create table copia.linhas (
  tabela text not null,
  chave text not null,
  dono text,                       -- id da conta ou e-mail: serve para apagar a cópia junto com a conta
  quando timestamptz not null default now(),
  sumiu timestamptz,               -- quando o original deixou de existir
  dados jsonb not null,
  primary key (tabela, chave, quando)
);
create index linhas_dono on copia.linhas (dono);
alter table copia.linhas enable row level security;
revoke all on copia.linhas from public, anon, authenticated;

-- O que se copia, no estado de agora. Códigos de acesso temporários ficam de fora.
create view copia.agora with (security_invoker = true) as
  select 'conta' as tabela, u.id::text as chave, u.id::text as dono,
    (to_jsonb(u) - array['confirmed_at','last_sign_in_at','updated_at','confirmation_sent_at','recovery_sent_at','email_change_sent_at','phone_change_sent_at','reauthentication_sent_at'])
    || '{"confirmation_token":"","recovery_token":"","email_change_token_new":"","email_change_token_current":"","email_change":"","phone_change":"","phone_change_token":"","reauthentication_token":""}'::jsonb as dados
  from auth.users u
  union all select 'identidade', i.id::text, i.user_id::text, to_jsonb(i) - array['email','last_sign_in_at','updated_at'] from auth.identities i
  union all select 'progresso', p.user_id::text, p.user_id::text, to_jsonb(p) from public.progresso p
  union all select 'dias', d.user_id || ' ' || d.dia, d.user_id::text, to_jsonb(d) from public.dias d
  union all select 'novidades', n.email, n.email, to_jsonb(n) from public.novidades n;
revoke all on copia.agora from public, anon, authenticated;

-- Guarda só o que mudou desde a última cópia. Versões antigas: 7 dias. O que sumiu do original: 30 dias.
create function copia.copiar() returns void language plpgsql set search_path = '' as $$
begin
  insert into copia.linhas (tabela, chave, dono, dados)
    select a.tabela, a.chave, a.dono, a.dados from copia.agora a
    left join lateral (select l.dados, l.sumiu from copia.linhas l where l.tabela = a.tabela and l.chave = a.chave order by l.quando desc limit 1) u on true
    where u.dados is distinct from a.dados;
  update copia.linhas l set sumiu = null where l.sumiu is not null
    and exists (select 1 from copia.agora a where a.tabela = l.tabela and a.chave = l.chave);
  update copia.linhas l set sumiu = now() where l.sumiu is null
    and not exists (select 1 from copia.agora a where a.tabela = l.tabela and a.chave = l.chave);
  delete from copia.linhas l where l.sumiu < now() - interval '30 days';
  delete from copia.linhas l where exists (select 1 from copia.linhas m
    where m.tabela = l.tabela and m.chave = l.chave and m.quando > l.quando and m.quando < now() - interval '7 days');
  delete from cron.job_run_details where end_time < now() - interval '30 days';
end $$;

-- Traz de volta apenas o que falta no original, sem mexer no que existe. Devolve quantas linhas voltaram.
create function copia.restaurar(ate timestamptz default now()) returns integer language plpgsql set search_path = '' as $$
declare t record; cols text; n integer; total integer := 0;
begin
  for t in select * from (values (1,'conta','auth.users'),(2,'identidade','auth.identities'),(3,'progresso','public.progresso'),(4,'dias','public.dias'),(5,'novidades','public.novidades')) v(o, nome, alvo) order by o loop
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

-- Cópia para guardar fora do banco: sem senhas, nem mesmo cifradas.
create function copia.exportar() returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('semo', 'cópia de segurança', 'quando', now(),
    'contas', (select coalesce(jsonb_agg(jsonb_build_object('id', u.id, 'email', u.email, 'nome', u.raw_user_meta_data->>'nome', 'termos', u.raw_user_meta_data->>'termos', 'criada', u.created_at, 'entra_com', u.raw_app_meta_data->'providers',
        'progresso', p.estado, 'dias', (select jsonb_agg(d.dia order by d.dia) from public.dias d where d.user_id = u.id)) order by u.created_at), '[]'::jsonb)
      from auth.users u left join public.progresso p on p.user_id = u.id),
    'novidades', (select coalesce(jsonb_agg(to_jsonb(n)), '[]'::jsonb) from public.novidades n));
$$;
revoke all on all functions in schema copia from public, anon, authenticated;

-- Quem apaga a conta some também da cópia, na mesma hora.
create or replace function public.apagar_minha_conta() returns void
language sql security definer set search_path = '' as $$
  delete from copia.linhas l using auth.users u where u.id = (select auth.uid()) and l.dono in (u.id::text, lower(u.email));
  delete from public.novidades n using auth.users u where u.id = (select auth.uid()) and n.email = lower(u.email);
  delete from auth.users where id = (select auth.uid());
$$;
create or replace function public.admin_apagar_conta(alvo uuid, motivo text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.sou_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  if alvo is null or alvo = (select auth.uid()) then raise exception 'conta do admin' using errcode = '22023'; end if;
  delete from copia.linhas l using auth.users u where u.id = alvo and l.dono in (u.id::text, lower(u.email));
  delete from public.novidades n using auth.users u where u.id = alvo and n.email = lower(u.email);
  delete from auth.users u where u.id = alvo;
  if not found then raise exception 'conta inexistente' using errcode = 'P0002'; end if;
  insert into public.exclusoes (motivo) values (admin_apagar_conta.motivo);
end $$;
create or replace function public.admin_remover_email(endereco text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.sou_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  delete from public.novidades n where n.email = lower(btrim(endereco));
  delete from copia.linhas l where l.tabela = 'novidades' and l.dono = lower(btrim(endereco));
end $$;

-- Todo dia, às 3h17 de Brasília.
select cron.schedule('copia-diaria', '17 6 * * *', 'select copia.copiar()');
