-- Semo: o presente de quem colabora com o jogo passa a ser o Pavão, no lugar da Estrela verde. Ninguém tinha recebido a estrela.
do $$
declare f text;
begin
  f := pg_get_functiondef('public.admin_enfeite(uuid,text,boolean)'::regprocedure);
  if f like '%''estrela''%' then
    f := replace(f, '''estrela''', '''pavao''');
    f := replace(f, 'Deu a Estrela verde a um colaborador', 'Deu o Pavão a um colaborador');
    execute replace(f, 'Tirou a Estrela verde de um colaborador', 'Tirou o Pavão de um colaborador');
  end if;
  f := pg_get_functiondef('public.admin_tudo()'::regprocedure);
  if f like '%? ''estrela''%' then execute replace(f, '? ''estrela''', '? ''pavao'''); end if;
end $$;
