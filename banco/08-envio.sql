-- Semo: envio das novidades por e-mail, a partir da área do admin.
-- Quem envia é a função banco/funcoes/novidades.ts; aqui fica o controle de quem já recebeu.
create table public.envios (
  id bigint generated always as identity primary key,
  criado timestamptz not null default now(),
  assunto text not null check (length(btrim(assunto)) between 3 and 120),
  texto text not null check (length(btrim(texto)) between 3 and 8000)
);
alter table public.envios enable row level security;
revoke all on public.envios from public, anon, authenticated;
alter table public.novidades add column ultimo_envio bigint, add column convidado timestamptz;

create function public.admin_envio_criar(assunto text, texto text) returns bigint
language plpgsql security definer set search_path = '' as $$
declare n bigint;
begin
  if not public.sou_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  insert into public.envios (assunto, texto) values (btrim(admin_envio_criar.assunto), btrim(admin_envio_criar.texto)) returning id into n;
  return n;
end $$;

-- Quem ainda não recebeu. envio nulo = quem falta confirmar o endereço e ainda não foi convidado.
create function public.admin_envio_lote(envio bigint, maximo integer) returns table (email text, chave uuid, faltam bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.sou_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  return query select n.email, n.chave, count(*) over () from public.novidades n
    where n.cancelado is null and case when envio is null then n.confirmado is null and n.convidado is null
      else n.confirmado is not null and coalesce(n.ultimo_envio, 0) < envio
        and n.aceito < (select e.criado from public.envios e where e.id = envio) end
    order by n.aceito, n.email limit least(greatest(maximo, 1), 100);
end $$;

create function public.admin_envio_texto(envio bigint) returns table (assunto text, texto text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.sou_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  return query select e.assunto, e.texto from public.envios e where e.id = envio;
end $$;

create function public.admin_envio_marcar(envio bigint, enderecos text[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.sou_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  if envio is null then update public.novidades n set convidado = now() where n.email = any (enderecos);
  else update public.novidades n set ultimo_envio = envio where n.email = any (enderecos); end if;
end $$;

-- O último envio, quantos ainda faltam nele e quantos endereços esperam o pedido de confirmação.
create function public.admin_envio_situacao() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u public.envios;
begin
  if not public.sou_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  select * into u from public.envios order by id desc limit 1;
  return (select jsonb_build_object('id', u.id, 'assunto', u.assunto, 'criado', u.criado,
    'faltam', case when u.id is null then 0 else count(*) filter (where n.confirmado is not null and coalesce(n.ultimo_envio, 0) < u.id and n.aceito < u.criado) end,
    'prontos', count(*) filter (where n.confirmado is not null), 'convidar', count(*) filter (where n.confirmado is null and n.convidado is null))
    from public.novidades n where n.cancelado is null);
end $$;

revoke all on function public.admin_envio_criar(text, text), public.admin_envio_lote(bigint, integer), public.admin_envio_texto(bigint), public.admin_envio_marcar(bigint, text[]), public.admin_envio_situacao() from public, anon, authenticated;
grant execute on function public.admin_envio_criar(text, text), public.admin_envio_lote(bigint, integer), public.admin_envio_texto(bigint), public.admin_envio_marcar(bigint, text[]), public.admin_envio_situacao() to authenticated;
