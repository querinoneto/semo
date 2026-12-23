-- Problemas relatados pelos jogadores. Ninguém acessa a tabela direto: só pelas funções abaixo.
create table public.relatos (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  texto text not null check (length(texto) between 3 and 1000),
  tela text not null default '' check (length(tela) <= 200),
  criado timestamptz not null default now(),
  resolvido boolean not null default false
);
create index relatos_user_id_criado on public.relatos (user_id, criado);
alter table public.relatos enable row level security;
revoke all on public.relatos from anon, authenticated;

create function public.relatar(texto text, tela text default '') returns void
language plpgsql security definer set search_path = '' as $$
declare eu uuid := (select auth.uid());
begin
  if eu is null then raise exception 'acesso negado' using errcode = '42501'; end if;
  if length(btrim(coalesce(relatar.texto, ''))) < 3 then raise exception 'texto curto' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended(eu::text, 0));
  if (select count(*) from public.relatos r where r.user_id = eu and r.criado > now() - interval '1 day') >= 10 then
    raise exception 'limite diario' using errcode = 'P0001';
  end if;
  insert into public.relatos (user_id, texto, tela)
  values (eu, left(btrim(relatar.texto), 1000), left(coalesce(relatar.tela, ''), 200));
end $$;

create function public.admin_relatos()
returns table (id bigint, nome text, email text, texto text, tela text, criado timestamptz, resolvido boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.sou_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  return query
    select r.id, left(coalesce(u.raw_user_meta_data->>'nome', u.raw_user_meta_data->>'full_name', ''), 80), u.email::text,
      r.texto, r.tela, r.criado, r.resolvido
    from public.relatos r join auth.users u on u.id = r.user_id
    order by r.resolvido, r.criado desc limit 500;
end $$;

create function public.admin_resolver(relato bigint, feito boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.sou_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  update public.relatos set resolvido = feito where id = relato;
end $$;

revoke all on function public.relatar(text, text) from public, anon;
revoke all on function public.admin_relatos() from public, anon;
revoke all on function public.admin_resolver(bigint, boolean) from public, anon;
grant execute on function public.relatar(text, text) to authenticated;
grant execute on function public.admin_relatos() to authenticated;
grant execute on function public.admin_resolver(bigint, boolean) to authenticated;
