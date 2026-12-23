-- Semo: progresso de cada conta. As contas em si ficam no Supabase Auth (auth.users).
create table public.progresso (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  estado jsonb not null default '{}'::jsonb
    check (jsonb_typeof(estado) = 'object' and length(estado::text) < 60000),
  atualizado timestamptz not null default now()
);

-- Cada pessoa só lê e grava a própria linha.
alter table public.progresso enable row level security;
revoke all on public.progresso from anon, authenticated;
grant select, insert, update on public.progresso to authenticated;
create policy "ler o proprio" on public.progresso for select to authenticated
  using (user_id = (select auth.uid()));
create policy "criar o proprio" on public.progresso for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "alterar o proprio" on public.progresso for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create function public.marca_atualizado() returns trigger
language plpgsql set search_path = '' as $$
begin new.atualizado = now(); return new; end $$;
create trigger marca_atualizado before insert or update on public.progresso
  for each row execute function public.marca_atualizado();

-- A própria pessoa apaga a conta; o progresso sai junto, em cascata.
create function public.apagar_minha_conta() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = (select auth.uid());
$$;
revoke all on function public.apagar_minha_conta() from public, anon;
revoke all on function public.marca_atualizado() from public, anon, authenticated;
grant execute on function public.apagar_minha_conta() to authenticated;
