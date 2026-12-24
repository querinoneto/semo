-- Novidades por e-mail: só está na lista quem pediu, pela conta ou pela página inicial.
-- A linha guarda a prova do consentimento (quando, onde e qual versão do texto) e a do cancelamento.
create table public.novidades (
  email text primary key check (email = lower(email) and length(email) <= 254),
  origem text not null check (origem in ('conta', 'inicial')),
  versao text not null check (length(versao) between 1 and 40),
  aceito timestamptz not null default now(),
  confirmado timestamptz, -- quando se comprovou que o endereço é da própria pessoa
  cancelado timestamptz,
  chave uuid not null unique default gen_random_uuid() -- vai no link de confirmar e de cancelar
);
alter table public.novidades enable row level security;
revoke all on public.novidades from anon, authenticated;

-- Registro das contas apagadas pelo admin: só a data e o motivo, sem identificar a pessoa.
create table public.exclusoes (
  id bigint generated always as identity primary key,
  quando timestamptz not null default now(),
  motivo text not null check (length(motivo) between 3 and 60)
);
alter table public.exclusoes enable row level security;
revoke all on public.exclusoes from anon, authenticated;

-- Inscrição pela página inicial, sem conta. Não revela se o endereço já estava na lista.
create function public.assinar_novidades(endereco text, versao text) returns void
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
  insert into public.novidades as n (email, origem, versao) values (e, 'inicial', assinar_novidades.versao)
  on conflict (email) do update set origem = 'inicial', versao = excluded.versao, aceito = now(), confirmado = null, cancelado = null
    where n.cancelado is not null;
end $$;

-- O que a própria conta vê: se recebe novidades e qual versão dos termos aceitou.
create function public.minha_situacao() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('termos', u.raw_user_meta_data->>'termos',
    'novidades', exists (select 1 from public.novidades n where n.email = lower(u.email) and n.cancelado is null))
  from auth.users u where u.id = (select auth.uid());
$$;

-- Liga ou desliga na própria conta. O endereço só conta como confirmado quando veio verificado pelo Google.
create function public.receber_novidades(quero boolean, versao text) returns void
language plpgsql security definer set search_path = '' as $$
declare e text; g boolean;
begin
  select lower(u.email), exists (select 1 from auth.identities i where i.user_id = u.id and i.provider = 'google'
      and lower(i.identity_data->>'email') = lower(u.email) and (i.identity_data->>'email_verified')::boolean is true)
    into e, g from auth.users u where u.id = (select auth.uid());
  if e is null then raise exception 'acesso negado' using errcode = '42501'; end if;
  if quero then
    insert into public.novidades as n (email, origem, versao, confirmado)
    values (e, 'conta', receber_novidades.versao, case when g then now() end)
    on conflict (email) do update set origem = 'conta', versao = excluded.versao,
      aceito = case when n.cancelado is null then n.aceito else now() end,
      confirmado = coalesce(case when n.cancelado is null then n.confirmado end, excluded.confirmado), cancelado = null;
  else
    update public.novidades n set cancelado = now() where n.email = e and n.cancelado is null;
  end if;
end $$;

-- Página emails.html: quem tem a chave recebida por e-mail confere, confirma ou cancela, sem precisar entrar.
create function public.ver_inscricao(codigo uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('email', left(n.email, 2) || '•••' || substring(n.email from '@.*$'),
    'ativa', n.cancelado is null, 'confirmada', n.confirmado is not null)
  from public.novidades n where n.chave = codigo;
$$;
create function public.mudar_inscricao(codigo uuid, quero boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if quero then
    update public.novidades n set confirmado = now(), aceito = case when n.cancelado is null then n.aceito else now() end, cancelado = null where n.chave = codigo;
  else
    update public.novidades n set cancelado = coalesce(n.cancelado, now()) where n.chave = codigo;
  end if;
  return found;
end $$;

-- Apagar a conta também tira o endereço da lista.
create or replace function public.apagar_minha_conta() returns void
language sql security definer set search_path = '' as $$
  delete from public.novidades n using auth.users u where u.id = (select auth.uid()) and n.email = lower(u.email);
  delete from auth.users where id = (select auth.uid());
$$;

-- ---------- só para o admin ----------
create function public.admin_apagar_conta(alvo uuid, motivo text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.sou_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  if alvo is null or alvo = (select auth.uid()) then raise exception 'conta do admin' using errcode = '22023'; end if;
  delete from public.novidades n using auth.users u where u.id = alvo and n.email = lower(u.email);
  delete from auth.users u where u.id = alvo;
  if not found then raise exception 'conta inexistente' using errcode = 'P0002'; end if;
  insert into public.exclusoes (motivo) values (admin_apagar_conta.motivo);
end $$;

create function public.admin_novidades()
returns table (email text, nome text, origem text, versao text, aceito timestamptz, confirmado timestamptz, cancelado timestamptz, chave uuid)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.sou_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  return query
    select n.email, left(coalesce(u.raw_user_meta_data->>'nome', u.raw_user_meta_data->>'full_name', ''), 80),
      n.origem, n.versao, n.aceito, n.confirmado, n.cancelado, n.chave
    from public.novidades n left join auth.users u on lower(u.email) = n.email
    order by n.cancelado nulls first, n.aceito desc;
end $$;

create function public.admin_remover_email(endereco text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.sou_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  delete from public.novidades n where n.email = lower(btrim(endereco));
end $$;

drop function public.admin_contas();
create function public.admin_contas()
returns table (id uuid, nome text, email text, concluida boolean, criada timestamptz, atividade timestamptz, dias date[], novidades boolean, estado jsonb)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.sou_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  return query
    select u.id, left(coalesce(u.raw_user_meta_data->>'nome', u.raw_user_meta_data->>'full_name', ''), 80),
      u.email::text,
      (u.raw_user_meta_data->>'termos') is not null,
      u.created_at,
      greatest(p.atualizado, u.last_sign_in_at),
      coalesce((select array_agg(d.dia order by d.dia) from public.dias d where d.user_id = u.id), '{}'),
      exists (select 1 from public.novidades n where n.email = lower(u.email) and n.cancelado is null),
      jsonb_build_object('p', p.estado->'p', 'w', p.estado->'w', 's', p.estado->'s', 'b', p.estado->'b', 'j', p.estado->'j')
    from auth.users u left join public.progresso p on p.user_id = u.id
    order by greatest(p.atualizado, u.last_sign_in_at) desc nulls last;
end $$;

revoke all on function public.assinar_novidades(text, text), public.minha_situacao(), public.receber_novidades(boolean, text), public.ver_inscricao(uuid), public.mudar_inscricao(uuid, boolean),
  public.admin_apagar_conta(uuid, text), public.admin_novidades(), public.admin_remover_email(text), public.admin_contas() from public, anon, authenticated;
grant execute on function public.assinar_novidades(text, text), public.ver_inscricao(uuid), public.mudar_inscricao(uuid, boolean) to anon, authenticated;
grant execute on function public.minha_situacao(), public.receber_novidades(boolean, text), public.admin_apagar_conta(uuid, text), public.admin_novidades(), public.admin_remover_email(text), public.admin_contas() to authenticated;
