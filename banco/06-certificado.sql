-- Semo: o certificado é emitido uma única vez. Depois de gravado em estado->'ce',
-- a própria pessoa não consegue mais trocar nem apagar o nome, a data ou a contagem de palavras.
-- A regra vale para quem usa o jogo (auth.uid() preenchido); uma correção pedida ao Mantenedor é feita direto no banco.
create function public.certificado_unico() returns trigger
language plpgsql set search_path = '' as $$
begin
  if auth.uid() is not null and old.estado ? 'ce' then
    new.estado = jsonb_set(new.estado, '{ce}', old.estado -> 'ce');
  end if;
  return new;
end $$;
revoke all on function public.certificado_unico() from public, anon, authenticated;
create trigger certificado_unico before update on public.progresso
  for each row execute function public.certificado_unico();
