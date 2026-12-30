-- Semo: a autorização do responsável passa a valer só para quem tem menos de 14 anos (faixa c).
-- De 14 a 17 anos (faixa a), a conta já nasce liberada, sem responsável e sem limite de tempo, mas continua fora das novidades e da planilha da Liga.
alter table public.menores drop constraint menores_faixa_check, add constraint menores_faixa_check check (faixa in ('c', 'a'));

create or replace function public.anota_menor() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if session_user = 'supabase_auth_admin' and new.raw_user_meta_data->>'menor' in ('c', 'a') then
    insert into public.menores (user_id, faixa, autorizado, limite)
      select new.id, f, case when f = 'a' then now() end, case when f = 'a' then 0 else 60 end from (select new.raw_user_meta_data->>'menor' as f) x on conflict do nothing;
    delete from public.novidades n where n.email = lower(new.email) and n.origem = 'conta';
  end if;
  return null;
end $$;

-- só a conta que depende de autorização tem e-mail de responsável
create or replace function public.menor_pedir(pessoa uuid, endereco text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare m public.menores; u auth.users; e text := lower(btrim(coalesce(endereco, '')));
begin
  select * into m from public.menores x where x.user_id = pessoa and x.faixa = 'c' for update;
  if not found then return '{"erro":"nao e menor"}'; end if;
  select * into u from auth.users x where x.id = pessoa;
  if m.autorizado is not null or e = '' then e := coalesce(m.responsavel, ''); end if;
  if length(e) not between 6 and 254 or e !~ '^[^@[:space:],;<>"()]+@[^@[:space:],;<>"()]+\.[^@[:space:].,;<>"()]{2,}$' or e like '%@semo.app.br' then return '{"erro":"email"}'; end if;
  if e = lower(u.email) then return '{"erro":"mesmo email"}'; end if;
  delete from public.menores_envios x where x.quando < now() - interval '1 day';
  if exists (select 1 from public.menores_envios x where x.conta = pessoa and x.quando > now() - interval '1 minute') then return '{"erro":"espere"}'; end if;
  if (select count(*) from public.menores_envios x where x.conta = pessoa) >= 5 or (select count(*) from public.menores_envios x where x.destino = md5(e)) >= 5
    or (select count(*) from public.menores_envios) >= 150 then return '{"erro":"limite"}'; end if;
  insert into public.menores_envios (conta, destino) values (pessoa, md5(e));
  -- endereço trocado: o link que foi para o anterior deixa de valer
  update public.menores x set chave = case when x.responsavel is distinct from e then gen_random_uuid() else x.chave end, responsavel = e, pedido = now() where x.user_id = pessoa returning * into m;
  return jsonb_build_object('para', e, 'chave', m.chave, 'ok', m.autorizado is not null, 'nome', left(coalesce(u.raw_user_meta_data->>'nome', ''), 40), 'resp', public.disfarca(e));
end $$;

-- aos 18 anos, a conta passa às regras dos adultos. Quem disse ter menos de 14 só pode fazer isso 4 anos depois, no mínimo
create or replace function public.fiz_18() returns boolean
language plpgsql security definer set search_path = '' as $$
declare u uuid := (select auth.uid());
begin
  delete from public.menores m where m.user_id = u and m.autorizado is not null
    and m.criado <= now() - case m.faixa when 'c' then interval '4 years' else interval '0' end;
  if not found then return false; end if;
  update auth.users x set raw_user_meta_data = x.raw_user_meta_data - 'menor' where x.id = u;
  return true;
end $$;
