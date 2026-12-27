-- Semo: pedidos de nova senha. Serve só para limitar abusos; cada linha é apagada depois de um dia.
create table public.senha_pedidos (
  id bigint generated always as identity primary key,
  conta uuid references auth.users (id) on delete cascade,  -- vazio: não há conta com o e-mail pedido
  origem text not null,                                     -- resumo do endereço de rede, que muda a cada dia
  quando timestamptz not null default now()
);
create index senha_pedidos_quando on public.senha_pedidos (quando);
create index senha_pedidos_conta on public.senha_pedidos (conta);
alter table public.senha_pedidos enable row level security;
revoke all on public.senha_pedidos from public, anon, authenticated;

-- Diz se o e-mail pode ser enviado: há conta, no máximo 3 por hora para cada uma (com um minuto entre eles),
-- 20 pedidos por hora de cada rede e 100 mensagens por dia no total, para não esgotar o limite do Brevo.
create function public.senha_pedir(endereco text, origem text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare u uuid; o text := md5(coalesce(origem, '') || current_date); pode boolean;
begin
  delete from public.senha_pedidos p where p.quando < now() - interval '1 day';
  if (select count(*) from public.senha_pedidos p where p.origem = o and p.quando > now() - interval '1 hour') >= 20 then return false; end if;
  select a.id into u from auth.users a where a.email = lower(btrim(endereco)) limit 1;
  pode := u is not null
    and not exists (select 1 from public.senha_pedidos p where p.conta = u and p.quando > now() - interval '1 minute')
    and (select count(*) from public.senha_pedidos p where p.conta = u and p.quando > now() - interval '1 hour') < 3
    and (select count(*) from public.senha_pedidos p where p.conta is not null) < 100;
  insert into public.senha_pedidos (conta, origem) values (case when pode then u end, o);
  return pode;
end $$;
revoke all on function public.senha_pedir(text, text) from public, anon, authenticated;
grant execute on function public.senha_pedir(text, text) to service_role;
