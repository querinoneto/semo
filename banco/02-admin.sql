-- Área do admin. Troque ADMIN_EMAIL pelo endereço autorizado antes de aplicar.
-- Só é admin quem entra com a conta Google verificada desse e-mail: o cadastro por senha não confirma o endereço.
create function public.sou_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u join auth.identities i on i.user_id = u.id
    where u.id = (select auth.uid())
      and lower(u.email) = 'ADMIN_EMAIL'
      and i.provider = 'google'
      and lower(i.identity_data->>'email') = 'ADMIN_EMAIL'
      and (i.identity_data->>'email_verified')::boolean is true
  );
$$;

create function public.admin_contas()
returns table (nome text, email text, google boolean, concluida boolean, criada timestamptz, atividade timestamptz, estado jsonb)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.sou_admin() then
    raise exception 'acesso negado' using errcode = '42501';
  end if;
  return query
    select left(coalesce(u.raw_user_meta_data->>'nome', u.raw_user_meta_data->>'full_name', ''), 80),
      u.email::text,
      exists (select 1 from auth.identities i where i.user_id = u.id and i.provider = 'google'),
      (u.raw_user_meta_data->>'termos') is not null,
      u.created_at,
      greatest(p.atualizado, u.last_sign_in_at),
      jsonb_build_object('p', p.estado->'p', 'w', p.estado->'w', 's', p.estado->'s', 'b', p.estado->'b')
    from auth.users u left join public.progresso p on p.user_id = u.id
    order by u.created_at desc;
end $$;

revoke all on function public.sou_admin() from public, anon;
revoke all on function public.admin_contas() from public, anon;
grant execute on function public.sou_admin() to authenticated;
grant execute on function public.admin_contas() to authenticated;
