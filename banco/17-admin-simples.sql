-- Semo: admin mais simples. O servidor deixa de mandar o que a tela não mostra mais: as plantas e os dias de jogo de cada pessoa,
-- os erros mais comuns, o movimento, os apoiadores, a lista de inscritos, os envios antigos e o histórico.
create or replace function public.admin_tudo() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.sou_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  return jsonb_build_object(
    'pessoas', (select coalesce(jsonb_agg(jsonb_build_object('id', u.id, 'email', u.email,
        'nome', left(coalesce(u.raw_user_meta_data->>'nome', u.raw_user_meta_data->>'full_name', ''), 80), 'criada', u.created_at,
        'n', public.plantas(p.estado), 'ult', coalesce((select max(d.dia)::text from public.dias d where d.user_id = u.id), ''),
        'novidades', exists (select 1 from public.novidades n where n.email = lower(u.email) and n.cancelado is null))), '[]'::jsonb)
      from auth.users u left join public.progresso p on p.user_id = u.id),
    'relatos', (select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from (
      select r.id, left(coalesce(u.raw_user_meta_data->>'nome', u.raw_user_meta_data->>'full_name', ''), 80) as nome, u.email, r.texto, r.tela, r.criado
      from public.relatos r join auth.users u on u.id = r.user_id order by r.criado desc limit 200) x),
    'recados', (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'titulo', r.titulo) order by r.id desc), '[]'::jsonb)
      from public.recados r where r.encerrado is null and (r.ate is null or r.ate > now())),
    'convites', public.admin_convites(), 'inscritos', (select count(*) from public.novidades n where n.cancelado is null and n.confirmado is not null),
    'envio', public.admin_envio_situacao(),
    'automaticos', (select jsonb_agg(to_jsonb(a) order by array_position(array['pouco', 'muito', 'certificado'], a.tipo)) from public.automaticos a),
    'sistema', jsonb_build_object('copia', (select max(l.quando) from copia.linhas l),
      'hora', (select coalesce(max(c.n), 0) from (select count(*) as n from auth.users u where u.created_at > now() - interval '7 days' group by date_trunc('hour', u.created_at)) c),
      'falhas', (select coalesce(jsonb_agg(j.jobname), '[]'::jsonb) from cron.job j join lateral (select r.status from cron.job_run_details r where r.jobid = j.jobid order by r.start_time desc limit 1) d on d.status = 'failed')));
end $$;
