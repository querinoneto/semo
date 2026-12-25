-- O relato leva a tarefa que estava na tela: jogo, tarefa, conteúdo, opções e resposta.
alter table public.relatos drop constraint relatos_tela_check, add constraint relatos_tela_check check (length(tela) <= 600);
create or replace function public.relatar(texto text, tela text default '') returns void
language plpgsql security definer set search_path = '' as $$
declare eu uuid := (select auth.uid());
begin
  if eu is null then raise exception 'acesso negado' using errcode = '42501'; end if;
  if length(btrim(coalesce(relatar.texto, ''))) < 3 then raise exception 'texto curto' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended(eu::text, 0));
  if (select count(*) from public.relatos r where r.user_id = eu and r.criado > now() - interval '1 day') >= 10 then
    raise exception 'limite diario' using errcode = 'P0001';
  end if;
  insert into public.relatos (user_id, texto, tela)
  values (eu, left(btrim(relatar.texto), 1000), left(coalesce(relatar.tela, ''), 600));
end $$;
