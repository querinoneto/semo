-- Semo: o que as páginas /livro e /doe mostram a quem ainda não entrou no jogo.
-- Saem daqui só o endereço e o preço do livro e os dados para doar; o resto dos ajustes continua fechado.
-- Endereço de teste (teste.com, por exemplo) conta como vazio: a página ainda não vende.
create function public.vitrine() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'livro', jsonb_build_object('url', case when a.jogo #>> '{livro,url}' ~* '^https://(www\.)?(teste?|exemplo|example)\.' then '' else coalesce(a.jogo #>> '{livro,url}', '') end, 'preco', coalesce(a.jogo #>> '{livro,preco}', '')),
    'doar', jsonb_build_object('pix', coalesce(a.jogo #>> '{doar,pix}', ''), 'nome', coalesce(a.jogo #>> '{doar,nome}', ''),
      'cidade', coalesce(a.jogo #>> '{doar,cidade}', ''), 'cartao', coalesce(a.jogo #>> '{doar,cartao}', '')))
  from public.ajustes a where a.unico;
$$;
revoke all on function public.vitrine() from public, anon, authenticated;
grant execute on function public.vitrine() to anon, authenticated;

create or replace function public.admin_jogo(mudanca jsonb, acao text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare x jsonb;
begin
  if not public.sou_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  if jsonb_typeof(mudanca) is distinct from 'object' or length(mudanca::text) > 60000 or mudanca::text ~ '[<>]'
    or exists (select 1 from jsonb_object_keys(mudanca) k where k not in ('pausa', 'livro', 'bilhete', 'doar')) then
    raise exception 'dados' using errcode = '22023';
  end if;
  if coalesce(mudanca #>> '{livro,url}', '') !~ '^(https://\S+)?$' or coalesce(mudanca #>> '{doar,cartao}', '') !~ '^(https://\S+)?$' then
    raise exception 'endereco' using errcode = '22023';
  end if;
  update public.ajustes a set jogo = a.jogo || mudanca where a.unico returning a.jogo into x;
  perform public.anota_acao(coalesce(nullif(admin_jogo.acao, ''), 'Mudou os ajustes do jogo'));
  return x;
end $$;
