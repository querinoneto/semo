-- Semo: a Estrela verde é um enfeite dado pelo admin a quem colabora com o jogo.
-- A lista fica em raw_app_meta_data->'enfeites', nos dados da conta que só o servidor escreve: entra na cópia de segurança e some com a conta.

create or replace function public.admin_enfeite(alvo uuid, enfeite text, dar boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare lista jsonb;
begin
  if not public.sou_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  if enfeite is distinct from 'estrela' or dar is null then raise exception 'enfeite desconhecido' using errcode = '22023'; end if;
  select coalesce(u.raw_app_meta_data->'enfeites', '[]'::jsonb) - enfeite into lista from auth.users u where u.id = alvo;
  if not found then raise exception 'conta inexistente' using errcode = 'P0002'; end if;
  if dar then lista := lista || to_jsonb(enfeite); end if;
  update auth.users u set raw_app_meta_data = coalesce(u.raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('enfeites', lista) where u.id = alvo;
  perform public.anota_acao(case when dar then 'Deu a Estrela verde a um colaborador' else 'Tirou a Estrela verde de um colaborador' end);
end $$;
revoke all on function public.admin_enfeite(uuid, text, boolean) from public, anon, authenticated;
grant execute on function public.admin_enfeite(uuid, text, boolean) to authenticated;

-- cada pessoa sabe o que recebeu
create or replace function public.minha_situacao() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('termos', u.raw_user_meta_data->>'termos',
    'novidades', exists (select 1 from public.novidades n where n.email = lower(u.email) and n.cancelado is null),
    'enfeites', coalesce(u.raw_app_meta_data->'enfeites', '[]'::jsonb),
    'menor', (select jsonb_build_object('faixa', m.faixa, 'ok', m.autorizado is not null, 'limite', m.limite, 'resp', public.disfarca(m.responsavel), 'pedido', m.pedido)
      from public.menores m where m.user_id = u.id))
  from auth.users u where u.id = (select auth.uid());
$$;

-- a lista de pessoas do admin diz quem é colaborador (col); o resto de admin_tudo fica como está
do $$
declare f text := pg_get_functiondef('public.admin_tudo()'::regprocedure);
begin
  if f like '%''col'', %' then return; end if;
  if f not like '%''criada'', u.created_at,%' then raise exception 'a lista de pessoas de admin_tudo mudou'; end if;
  execute replace(f, '''criada'', u.created_at,', '''criada'', u.created_at, ''col'', coalesce(u.raw_app_meta_data->''enfeites'' ? ''estrela'', false),');
end $$;
