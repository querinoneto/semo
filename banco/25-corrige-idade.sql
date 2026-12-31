-- Semo: quem corrige a data de nascimento em Dados pessoais muda de faixa. Só se passa daqui para uma faixa mais protegida:
-- de adulto para 14 a 17 ou para menos de 14, e de 14 a 17 para menos de 14, que volta a depender do responsável.
-- O caminho contrário continua em fiz_18. A troca só vale quando a faixa enviada muda, e não a cada gravação dos dados da conta.
create or replace function public.anota_menor() returns trigger
language plpgsql security definer set search_path = '' as $$
declare f text := new.raw_user_meta_data->>'menor';
begin
  if session_user = 'supabase_auth_admin' and f in ('c', 'a') then
    insert into public.menores (user_id, faixa, autorizado, limite)
      values (new.id, f, case when f = 'a' then now() end, case when f = 'a' then 0 else 60 end) on conflict do nothing;
    if f = 'c' and tg_op = 'UPDATE' and old.raw_user_meta_data->>'menor' is distinct from f then
      update public.menores m set faixa = 'c', autorizado = null, limite = 60, criado = now(), pedido = null, responsavel = null, chave = gen_random_uuid()
        where m.user_id = new.id and m.faixa = 'a';
    end if;
    delete from public.novidades n where n.email = lower(new.email);
    delete from public.convites c where c.email = lower(new.email);
    delete from copia.linhas l where l.tabela = 'novidades' and l.dono = lower(new.email);
  end if;
  return null;
end $$;
