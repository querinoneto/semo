-- Semo: o jogo Chuva de palavras entra na contagem de partidas da área de dados do admin.
-- Só a lista de jogos muda; o resto da função fica como está no banco (20-menores.sql).
do $$
declare f text := pg_get_functiondef('public.admin_base()'::regprocedure);
begin
  if f like '%''chuva''%' then return; end if;
  if f not like '%''phr'', ''flor''%' then raise exception 'a lista de jogos de admin_base mudou de lugar'; end if;
  execute replace(f, '''phr'', ''flor''', '''phr'', ''chuva'', ''flor''');
end $$;
