-- Semo: análise de dados do admin. Só saem totais: nenhum nome, e-mail ou número de conta.
create index if not exists dias_dia on public.dias (dia);
create function public.admin_dados() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  if not public.sou_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
  return (with
    c as materialized (select u.id, (u.created_at at time zone 'America/Sao_Paulo')::date as criada, public.plantas(p.estado) as n, coalesce(p.estado ? 'ce', false) as ce, p.estado,
        (select count(*) from public.dias d where d.user_id = u.id) as jogou, (select max(d.dia) from public.dias d where d.user_id = u.id) as ult
      from auth.users u left join public.progresso p on p.user_id = u.id),
    s as (select v.k, g::date as a, (g + v.passo)::date as b
      from (values ('dia', 'day', interval '1 day', 30), ('semana', 'week', interval '1 week', 12), ('mes', 'month', interval '1 month', 12)) v(k, corte, passo, q),
        lateral generate_series(date_trunc(v.corte, hoje::timestamp) - v.passo * (v.q - 1), date_trunc(v.corte, hoje::timestamp), v.passo) g
      where (g + v.passo)::date > (select min(c.criada) from c))
    select jsonb_build_object(
      'contas', (select count(*) from c), 'comecaram', (select count(*) from c where c.n > 0), 'certificados', (select count(*) from c where c.ce),
      'novidades', (select count(*) from c join auth.users u on u.id = c.id join public.novidades n on n.email = lower(u.email) where n.cancelado is null),
      'ativas', (select count(*) from c where c.ult > hoje - 7), 'antes', (select count(distinct d.user_id) from public.dias d where d.dia > hoje - 14 and d.dia <= hoje - 7),
      'ativas28', (select count(*) from c where c.ult > hoje - 28),
      'series', (select jsonb_agg(jsonb_build_object('k', s.k, 'a', s.a, 'b', s.b,
          'jogaram', (select count(distinct d.user_id) from public.dias d where d.dia >= s.a and d.dia < s.b),
          'novas', (select count(*) from c where c.criada >= s.a and c.criada < s.b),
          'partidas', (select coalesce(sum(m.partidas), 0) from public.movimento m where m.dia >= s.a and m.dia < s.b)) order by s.k, s.a) from s),
      'semana', (select jsonb_agg((select count(*) from public.dias d where extract(isodow from d.dia) = w) order by w) from generate_series(1, 7) w),
      'plantas', (select coalesce(jsonb_agg(c.n), '[]'::jsonb) from c),
      'vezes', (select coalesce(jsonb_agg(c.jogou), '[]'::jsonb) from c),
      'volta', (select jsonb_agg(jsonb_build_object('d', d, 'de', (select count(*) from c where hoje - c.criada >= d),
          'n', (select count(*) from c where hoje - c.criada >= d and c.ult - c.criada >= d)) order by d) from unnest(array[1, 3, 7, 14, 30]) d),
      'jogos', (select coalesce(jsonb_object_agg(x.key, x.n), '{}'::jsonb) from (select j.key, sum(j.value::integer) as n
          from c, lateral jsonb_each_text(case when jsonb_typeof(c.estado -> 'j') = 'object' then c.estado -> 'j' else '{}'::jsonb end) j
          where j.key in ('cult', 'pair', 'mem', 'build', 'phr', 'flor') and j.value ~ '^\d{1,6}$' group by 1) x),
      'emails', (select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from (select i.tipo, count(*) as n, count(*) filter (where exists (select 1 from public.dias d
          where d.user_id = i.user_id and d.dia between (i.quando at time zone 'America/Sao_Paulo')::date and (i.quando at time zone 'America/Sao_Paulo')::date + 7)) as v
          from public.automaticos_idos i where i.tipo <> 'certificado' group by 1 order by 1 desc) x),
      'erros', public.admin_aprendizado()));
end $$;
revoke all on function public.admin_dados() from public, anon, authenticated;
grant execute on function public.admin_dados() to authenticated;
