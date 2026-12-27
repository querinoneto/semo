-- Semo: o servidor confere o percurso antes de aceitar um certificado.
-- Quantas vezes a conta gravou o progresso, contadas pelo banco. Vazio: conta anterior a esta regra, que não é contada.
alter table public.progresso add column gravacoes integer;

-- As 40 plantas cultivadas e pelo menos 180 palavras (o curso tem 203; quem começou nas versões antigas pode ter menos).
create function public.concluiu(estado jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select not exists (select 1 from unnest(string_to_array('sun,flor,nub,kant,am,libr,lern,arb,san,lum,akv,dom,lud,danc,pan,donac,rid,infan,lakt,pord,amik,kuk,bicikl,dorm,manĝ,konstru,frat,kuir,urb,patr,ŝip,vojaĝ,mar,mont,stel,vent,skrib,parol,mond,esper', ',')) r
      where coalesce(estado #>> array['p', r, 'l'], '') !~ '^[1-9]')
    and case when jsonb_typeof(estado -> 'w') = 'object' then (select count(*) from jsonb_object_keys(estado -> 'w')) else 0 end >= 180;
$$;

-- Certificado já aceito não muda mais. Um novo só entra com o curso concluído, conta com pelo menos uma hora e 20 gravações.
-- Fora disso ele é retirado do que se grava, sem erro: quem jogou de verdade tem o seu aceito em uma das gravações seguintes.
create or replace function public.certificado_unico() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return new; end if;
  -- o jogo grava por "inserir ou atualizar": se a linha já existe, quem confere é a atualização que vem em seguida
  if tg_op = 'INSERT' and exists (select 1 from public.progresso p where p.user_id = new.user_id) then return new; end if;
  if tg_op = 'INSERT' then new.gravacoes = 1; else new.gravacoes = old.gravacoes + 1; end if;
  if tg_op = 'UPDATE' and old.estado ? 'ce' then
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
revoke all on function public.certificado_unico(), public.concluiu(jsonb) from public, anon, authenticated;
drop trigger certificado_unico on public.progresso;
create trigger certificado_unico before insert or update on public.progresso
  for each row execute function public.certificado_unico();
