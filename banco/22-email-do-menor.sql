-- Semo: o e-mail de quem tem menos de 18 anos não chega à área do admin, às planilhas, às listas nem à cópia externa.
-- Continua guardado só na conta, para a pessoa entrar e recuperar a senha. O nome de usuário (jogador+…) não é um e-mail e segue visível.

-- endereço que o admin pode ver: o de adulto, ou o nome de usuário
create function public.email_visivel(pessoa uuid, endereco text) returns text
language sql stable security definer set search_path = '' as $$
  select case when endereco like 'jogador+%@semo.app.br' or not exists (select 1 from public.menores m where m.user_id = pessoa) then endereco end;
$$;
revoke all on function public.email_visivel(uuid, text) from public, anon, authenticated;

-- a conta de menor nasce sem inscrição, qualquer que seja a origem dela, e sem convite guardado
create or replace function public.anota_menor() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if session_user = 'supabase_auth_admin' and new.raw_user_meta_data->>'menor' in ('c', 'a') then
    insert into public.menores (user_id, faixa, autorizado, limite)
      select new.id, f, case when f = 'a' then now() end, case when f = 'a' then 0 else 60 end from (select new.raw_user_meta_data->>'menor' as f) x on conflict do nothing;
    delete from public.novidades n where n.email = lower(new.email);
    delete from public.convites c where c.email = lower(new.email);
    delete from copia.linhas l where l.tabela = 'novidades' and l.dono = lower(new.email);
  end if;
  return null;
end $$;

-- pela página inicial também não entra: o endereço que já é de conta de menor é ignorado em silêncio, para não revelar que a conta existe
create or replace function public.assinar_novidades(endereco text, versao text) returns void
language plpgsql security definer set search_path = '' as $$
declare e text := lower(btrim(coalesce(endereco, '')));
begin
  if length(e) not between 6 and 254 or e !~ '^[^@[:space:],;<>"()]+@[^@[:space:],;<>"()]+\.[^@[:space:].,;<>"()]{2,}$' then
    raise exception 'email invalido' using errcode = '22023';
  end if;
  if exists (select 1 from public.menores m join auth.users u on u.id = m.user_id where lower(u.email) = e) then return; end if;
  perform pg_advisory_xact_lock(hashtextextended('novidades', 0));
  if (select count(*) from public.novidades n where n.origem = 'inicial' and n.aceito > now() - interval '1 hour') >= 120 then
    raise exception 'muitas inscricoes' using errcode = 'P0001';
  end if;
  delete from public.novidades n where n.cancelado < now() - interval '5 years';
  insert into public.novidades as n (email, origem, versao, confirmado) values (e, 'inicial', assinar_novidades.versao, now())
  on conflict (email) do update set origem = 'inicial', versao = excluded.versao, aceito = now(), confirmado = now(), cancelado = null
    where n.cancelado is not null;
end $$;

-- nenhum envio alcança menor, mesmo que uma inscrição volte por uma cópia antiga
create or replace function public.leitores() returns table (email text, chave uuid, pessoa uuid, nome text, plantas integer, fora integer, parada integer, idade integer)
language sql stable security definer set search_path = '' as $$
  select n.email, n.chave, u.id, left(coalesce(u.raw_user_meta_data->>'nome', u.raw_user_meta_data->>'full_name', ''), 80), public.plantas(p.estado),
    h.hoje - greatest((greatest(u.created_at, u.last_sign_in_at, s.visto) at time zone 'America/Sao_Paulo')::date, d.ultimo),
    h.hoje - d.ultimo, h.hoje - (u.created_at at time zone 'America/Sao_Paulo')::date
  from public.novidades n
  cross join (select (now() at time zone 'America/Sao_Paulo')::date as hoje) h
  left join auth.users u on lower(u.email) = n.email and (u.raw_user_meta_data->>'termos') is not null
  left join public.progresso p on p.user_id = u.id
  left join lateral (select max(x.dia) as ultimo from public.dias x where x.user_id = u.id) d on true
  left join lateral (select max(greatest(x.created_at, x.updated_at, x.refreshed_at at time zone 'UTC')) as visto from auth.sessions x where x.user_id = u.id) s on true
  where n.cancelado is null and n.confirmado is not null
    and not exists (select 1 from public.menores m join auth.users y on y.id = m.user_id where lower(y.email) = n.email)
$$;

-- pessoas e relatos
create or replace function public.admin_tudo() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.sou_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  return jsonb_build_object(
    'pessoas', (select coalesce(jsonb_agg(jsonb_build_object('id', u.id, 'email', public.email_visivel(u.id, u.email), 'jv', (select m.faixa from public.menores m where m.user_id = u.id),
        'nome', left(coalesce(u.raw_user_meta_data->>'nome', u.raw_user_meta_data->>'full_name', ''), 80), 'criada', u.created_at,
        'n', public.plantas(p.estado), 'ult', coalesce((select max(d.dia)::text from public.dias d where d.user_id = u.id), ''),
        'novidades', exists (select 1 from public.novidades n where n.email = lower(u.email) and n.cancelado is null))), '[]'::jsonb)
      from auth.users u left join public.progresso p on p.user_id = u.id),
    'relatos', (select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from (
      select r.id, left(coalesce(u.raw_user_meta_data->>'nome', u.raw_user_meta_data->>'full_name', ''), 80) as nome, public.email_visivel(u.id, u.email) as email, r.texto, r.tela, r.criado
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

-- cópia externa: a interna, no próprio banco, continua completa, porque é ela que restaura as contas
create or replace function copia.exportar() returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('semo', 'cópia de segurança', 'quando', now(),
    'contas', (select coalesce(jsonb_agg(jsonb_build_object('id', u.id, 'email', public.email_visivel(u.id, u.email), 'nome', u.raw_user_meta_data->>'nome', 'termos', u.raw_user_meta_data->>'termos', 'criada', u.created_at, 'entra_com', u.raw_app_meta_data->'providers',
        'progresso', p.estado, 'dias', (select jsonb_agg(d.dia order by d.dia) from public.dias d where d.user_id = u.id)) order by u.created_at), '[]'::jsonb)
      from auth.users u left join public.progresso p on p.user_id = u.id),
    'novidades', (select coalesce(jsonb_agg(to_jsonb(n)), '[]'::jsonb) from public.novidades n where not exists (select 1 from public.menores m join auth.users y on y.id = m.user_id where lower(y.email) = n.email)));
$$;
