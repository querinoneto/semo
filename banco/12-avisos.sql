-- Semo: avisos da área do admin (contas novas e relatos por ler) e autorização das novidades num passo só.
create table public.admin_visto (
  user_id uuid primary key references auth.users (id) on delete cascade,
  contas timestamptz not null default now(),
  relatos timestamptz not null default now()
);
alter table public.admin_visto enable row level security;
revoke all on public.admin_visto from public, anon, authenticated;

create function public.admin_avisos() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare vc timestamptz; vr timestamptz;
begin
  if not public.sou_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  select v.contas, v.relatos into vc, vr from public.admin_visto v where v.user_id = (select auth.uid());
  vc := coalesce(vc, '-infinity'); vr := coalesce(vr, '-infinity');
  return jsonb_build_object(
    'contas', (select count(*) from auth.users u where u.created_at > vc and u.id <> (select auth.uid())),
    'relatos', (select count(*) from public.relatos r where r.criado > vr and not r.resolvido),
    'visto_contas', case when isfinite(vc) then vc end,
    'visto_relatos', case when isfinite(vr) then vr end);
end $$;

create function public.admin_visto_marcar(aba text, ate timestamptz) returns void
language plpgsql security definer set search_path = '' as $$
declare x timestamptz := least(ate, now());
begin
  if not public.sou_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  if ate is null or aba not in ('contas','relatos') then raise exception 'dados' using errcode = '22023'; end if;
  insert into public.admin_visto as v (user_id, contas, relatos)
    values ((select auth.uid()), case when aba='contas' then x else '2026-12-25 14:58+00' end, case when aba='relatos' then x else '2026-12-25 14:58+00' end)
  on conflict (user_id) do update set
    contas = case when aba='contas' then greatest(v.contas, x) else v.contas end,
    relatos = case when aba='relatos' then greatest(v.relatos, x) else v.relatos end;
end $$;

revoke all on function public.admin_avisos(), public.admin_visto_marcar(text, timestamptz) from public, anon, authenticated;
grant execute on function public.admin_avisos(), public.admin_visto_marcar(text, timestamptz) to authenticated;

-- A inscrição vale assim que a pessoa autoriza, sem e-mail de confirmação. Toda mensagem leva o link de cancelamento.
create or replace function public.assinar_novidades(endereco text, versao text) returns void
language plpgsql security definer set search_path = '' as $$
declare e text := lower(btrim(coalesce(endereco, '')));
begin
  if length(e) not between 6 and 254 or e !~ '^[^@[:space:],;<>"()]+@[^@[:space:],;<>"()]+\.[^@[:space:].,;<>"()]{2,}$' then
    raise exception 'email invalido' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('novidades', 0));
  if (select count(*) from public.novidades n where n.origem = 'inicial' and n.aceito > now() - interval '1 hour') >= 120 then
    raise exception 'muitas inscricoes' using errcode = 'P0001';
  end if;
  delete from public.novidades n where n.cancelado < now() - interval '5 years';
  insert into public.novidades as n (email, origem, versao, confirmado) values (e, 'inicial', assinar_novidades.versao, now())
  on conflict (email) do update set origem = 'inicial', versao = excluded.versao, aceito = now(), confirmado = now(), cancelado = null
    where n.cancelado is not null;
end $$;

create or replace function public.receber_novidades(quero boolean, versao text) returns void
language plpgsql security definer set search_path = '' as $$
declare e text;
begin
  select lower(u.email) into e from auth.users u where u.id = (select auth.uid());
  if e is null then raise exception 'acesso negado' using errcode = '42501'; end if;
  if quero then
    insert into public.novidades as n (email, origem, versao, confirmado) values (e, 'conta', receber_novidades.versao, now())
    on conflict (email) do update set origem = 'conta', versao = excluded.versao,
      aceito = case when n.cancelado is null then n.aceito else now() end,
      confirmado = case when n.cancelado is null then coalesce(n.confirmado, now()) else now() end, cancelado = null;
  else
    update public.novidades n set cancelado = now() where n.email = e and n.cancelado is null;
  end if;
end $$;
