-- Semo: quem apaga o progresso recomeça do zero, e o certificado emitido é apagado junto.
-- O recomeço aparece em estado->'r', a hora em que a pessoa apagou tudo: se ela é mais nova que a guardada, o certificado sai
-- e a contagem de gravações volta a 1. Para emitir outro, é preciso concluir o curso de novo. Fora disso, o certificado aceito não muda.
create or replace function public.certificado_unico() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return new; end if;
  -- o jogo grava por "inserir ou atualizar": se a linha já existe, quem confere é a atualização que vem em seguida
  if tg_op = 'INSERT' and exists (select 1 from public.progresso p where p.user_id = new.user_id) then return new; end if;
  if tg_op = 'INSERT' then new.gravacoes = 1; else new.gravacoes = old.gravacoes + 1; end if;
  if tg_op = 'UPDATE' and (case when new.estado ->> 'r' ~ '^\d{1,15}$' then (new.estado ->> 'r')::bigint else 0 end)
      > (case when old.estado ->> 'r' ~ '^\d{1,15}$' then (old.estado ->> 'r')::bigint else 0 end) then
    new.estado = new.estado - 'ce';
    new.gravacoes = 1;
  elsif tg_op = 'UPDATE' and old.estado ? 'ce' then
    new.estado = jsonb_set(new.estado, '{ce}', old.estado -> 'ce');
  elsif new.estado ? 'ce' and not (public.concluiu(new.estado) and coalesce(new.gravacoes, 20) >= 20
      and exists (select 1 from auth.users u where u.id = new.user_id and u.created_at < now() - interval '1 hour')) then
    new.estado = new.estado - 'ce';
  elsif new.estado ? 'ce' then
    -- a data e a contagem de palavras são as do servidor; do aparelho vem só o nome
    new.estado = jsonb_set(new.estado, '{ce}', jsonb_build_object(
      'n', left(btrim(coalesce(new.estado #>> '{ce,n}', '')), 60),
      'd', to_char(now() at time zone 'America/Sao_Paulo', 'YYYY-MM-DD'),
      'w', least((select count(*) from jsonb_object_keys(new.estado -> 'w')), 203),
      't', floor(extract(epoch from now()) * 1000)));
  end if;
  return new;
end $$;
revoke all on function public.certificado_unico() from public, anon, authenticated;
