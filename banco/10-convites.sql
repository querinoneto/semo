-- Semo: convites por e-mail e suspensão da criação de contas, pela área do admin.
create table public.ajustes (
  unico boolean primary key default true check (unico),
  cadastro_aberto boolean not null default true
);
insert into public.ajustes default values;
create table public.convites (
  email text primary key check (length(email) between 6 and 254),
  criado timestamptz not null default now(),
  enviado timestamptz
);
alter table public.ajustes enable row level security;
alter table public.convites enable row level security;
revoke all on public.ajustes, public.convites from public, anon, authenticated;

-- A página inicial pergunta só se o cadastro está aberto; nunca diz quem foi convidado.
create function public.cadastro_aberto() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select a.cadastro_aberto from public.ajustes a), true)
$$;

-- Quem decide é o banco, e não a tela: vale para senha e para Google.
-- Só age sobre o serviço de contas, para não atrapalhar a restauração de uma cópia de segurança.
create function public.porteiro() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if session_user = 'supabase_auth_admin' and not public.cadastro_aberto()
    and not exists (select 1 from public.convites c where c.email = lower(btrim(new.email))) then
    raise exception 'cadastro suspenso' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger semo_porteiro before insert on auth.users for each row execute function public.porteiro();

-- Conta apagada leva junto o convite.
create function public.convite_sai() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.convites c where c.email = lower(old.email);
  return old;
end $$;
create trigger semo_convite_sai after delete on auth.users for each row execute function public.convite_sai();

create function public.admin_convites() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.sou_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  return jsonb_build_object('aberto', public.cadastro_aberto(), 'lista', coalesce((
    select jsonb_agg(jsonb_build_object('email', c.email, 'criado', c.criado, 'enviado', c.enviado,
      'conta', exists (select 1 from auth.users u where lower(u.email) = c.email)) order by c.criado desc, c.email)
    from public.convites c), '[]'::jsonb));
end $$;

create function public.admin_cadastro(aberto boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.sou_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  if aberto is null then raise exception 'valor invalido' using errcode = '22023'; end if;
  update public.ajustes set cadastro_aberto = aberto where unico;
end $$;

-- Libera os endereços. Devolve os que podem receber o convite; quem já tem conta fica de fora.
create function public.admin_convidar(enderecos text[]) returns text[]
language plpgsql security definer set search_path = '' as $$
declare v text[];
begin
  if not public.sou_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  select array_agg(distinct lower(btrim(e))) into v from unnest(enderecos) e;
  if v is null or cardinality(v) > 50 then raise exception 'quantidade' using errcode = '22023'; end if;
  if exists (select 1 from unnest(v) e where e is null or length(e) not between 6 and 254 or e !~ '^[^@[:space:],;<>"()]+@[^@[:space:],;<>"()]+\.[^@[:space:].,;<>"()]{2,}$') then
    raise exception 'email invalido' using errcode = '22023';
  end if;
  select coalesce(array_agg(e), '{}') into v from unnest(v) e where not exists (select 1 from auth.users u where lower(u.email) = e);
  insert into public.convites (email) select unnest(v) on conflict (email) do nothing;
  return v;
end $$;

create function public.admin_convite_enviado(enderecos text[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.sou_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  update public.convites c set enviado = now() where c.email = any (enderecos);
end $$;

create function public.admin_convite_remover(endereco text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.sou_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  delete from public.convites c where c.email = lower(btrim(endereco));
end $$;

revoke all on function public.porteiro(), public.convite_sai(), public.cadastro_aberto(), public.admin_convites(), public.admin_cadastro(boolean), public.admin_convidar(text[]), public.admin_convite_enviado(text[]), public.admin_convite_remover(text) from public, anon, authenticated;
grant execute on function public.cadastro_aberto() to anon, authenticated;
grant execute on function public.admin_convites(), public.admin_cadastro(boolean), public.admin_convidar(text[]), public.admin_convite_enviado(text[]), public.admin_convite_remover(text) to authenticated;

-- Convite sem uso sai sozinho depois de 90 dias.
select cron.schedule('convites-vencidos', '27 6 * * *', $$delete from public.convites c where c.criado < now() - interval '90 days' and not exists (select 1 from auth.users u where lower(u.email) = c.email)$$);
