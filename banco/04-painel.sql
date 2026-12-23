-- Dias em que cada conta usou o jogo (um registro por dia), para as estatísticas do admin.
create table public.dias (
  user_id uuid not null references auth.users (id) on delete cascade,
  dia date not null,
  primary key (user_id, dia)
);
alter table public.dias enable row level security;
revoke all on public.dias from anon, authenticated;

create function public.marcar_dia() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.dias (user_id, dia)
  values (new.user_id, (now() at time zone 'America/Sao_Paulo')::date) on conflict do nothing;
  return null;
end $$;
revoke all on function public.marcar_dia() from public, anon, authenticated;
create trigger marcar_dia after insert or update on public.progresso
  for each row execute function public.marcar_dia();

insert into public.dias (user_id, dia)
select user_id, (atualizado at time zone 'America/Sao_Paulo')::date from public.progresso on conflict do nothing;

drop function public.admin_contas();
create function public.admin_contas()
returns table (nome text, email text, concluida boolean, criada timestamptz, atividade timestamptz, dias date[], estado jsonb)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.sou_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  return query
    select left(coalesce(u.raw_user_meta_data->>'nome', u.raw_user_meta_data->>'full_name', ''), 80),
      u.email::text,
      (u.raw_user_meta_data->>'termos') is not null,
      u.created_at,
      greatest(p.atualizado, u.last_sign_in_at),
      coalesce((select array_agg(d.dia order by d.dia) from public.dias d where d.user_id = u.id), '{}'),
      jsonb_build_object('p', p.estado->'p', 'w', p.estado->'w', 's', p.estado->'s', 'b', p.estado->'b', 'j', p.estado->'j')
    from auth.users u left join public.progresso p on p.user_id = u.id
    order by greatest(p.atualizado, u.last_sign_in_at) desc nulls last;
end $$;
revoke all on function public.admin_contas() from public, anon;
grant execute on function public.admin_contas() to authenticated;
