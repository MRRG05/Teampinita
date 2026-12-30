-- Mesa VIP de blackjack (Miguel, 30-dic): la misma banca y las mismas reglas, de 50 a 500 piñitas por ronda y solo de 22:00 a 00:00.
-- Son dos filas más de bj_mesas: la 3, del grupo, y la 4, de «Modo pruebas» (que la tiene siempre abierta). Las mesas de siempre siguen igual.
-- get_blackjack_vip y blackjack_vip_bet se sacan de las de la mesa normal tal como estén en la base de datos: si se cambian aquellas, volver a aplicar este archivo.
-- Cada ronda sigue siendo una fila de casino_mov (what = 'blackjack'), con vip = true en detail. La ronda que esté en marcha a las 00:00 se acaba y se cobra.
-- Se enciende con: insert into app_config values ('blackjack_vip', '2026-12-30 22:00+01'); la fecha es la de la primera noche. Borrar la clave la esconde.
set local lock_timeout = '3s';

insert into bj_mesas(id) values (3), (4) on conflict (id) do nothing;

-- ¿Se puede apostar ahora? ¿Y cuántos segundos faltan para que cierre (si está abierta) o para que abra (si no)?
create or replace function bj_vip_abierta(me players) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from app_config where key = 'blackjack_vip' and (me.hidden or now() >= value::timestamptz and extract(hour from now() at time zone 'Europe/Madrid') >= 22))
$$;
create or replace function bj_vip_falta() returns int language sql stable security definer set search_path = public as $$
  select extract(epoch from case when now() >= abre and now() >= value::timestamptz then (dia + 1)::timestamp at time zone 'Europe/Madrid' else greatest(abre, value::timestamptz) end - now())::int
  from (select value, dia, (dia + time '22:00') at time zone 'Europe/Madrid' as abre from app_config, (select (now() at time zone 'Europe/Madrid')::date as dia) h where key = 'blackjack_vip') x
$$;
-- Lo que se ve desde la sala
create or replace function bj_vip_json(me players) returns json language sql stable security definer set search_path = public as $$
  select json_build_object('on', bj_vip_abierta(me), 'left', case when not me.hidden then bj_vip_falta() end, 'estreno', c.value::timestamptz > now(),
    'gente', (select coalesce(json_agg(player_id order by player_id), '[]'::json) from bj_gente g where g.mesa = k and (g.seen_at > now() - interval '25 seconds' or exists (select 1 from bj_manos where mesa = k and player_id = g.player_id))))
  from app_config c, (select case when me.hidden then 4 else 3 end as k) x where c.key = 'blackjack_vip'
$$;

do $$
declare f text; g text;
begin
  -- La banca: apunta qué rondas son de la VIP. Y siempre en el mismo orden, por si alguien tiene mano en las dos mesas a la vez
  f := pg_get_functiondef('bj_banca(int)'::regprocedure);
  if position('vip' in f) = 0 then
    g := replace(replace(f, '''m'', g.manos) where', '''m'', g.manos) || case when p_mesa > 2 then ''{"vip": true}''::jsonb else ''{}''::jsonb end where'), 'where mesa = p_mesa group by player_id loop', 'where mesa = p_mesa group by player_id order by player_id loop');
    if position('"vip"' in g) = 0 or position('order by player_id loop' in g) = 0 then raise exception 'bj_banca no es como se esperaba'; end if;
    execute g;
  end if;
  -- La mesa: en la VIP del grupo, cuánto falta para que cierre (0 si ya ha cerrado)
  f := pg_get_functiondef('bj_ver(int,int,boolean)'::regprocedure);
  if position('cierra' in f) = 0 then
    g := replace(f, '''on'', true, ''v''', '''on'', true, ''cierra'', case when p_mesa = 3 then case when extract(hour from now() at time zone ''Europe/Madrid'') >= 22 then bj_vip_falta() else 0 end end, ''v''');
    if g = f then raise exception 'bj_ver no es como se esperaba'; end if;
    execute g;
  end if;
  -- Jugar: en la mesa donde esté esa mano (y, si tiene una en cada una, en la que esté mirando)
  f := pg_get_functiondef('blackjack_play(int,text,int,int,text)'::regprocedure);
  if position('p_ronda and x.estado' in f) = 0 then
    g := replace(f, 'k := case when me.hidden then 2 else 1 end;', 'k := coalesce((select y.mesa from bj_manos y join bj_mesas x on x.id = y.mesa where y.player_id = p_id and y.n = p_n and x.ronda = p_ronda and x.estado = ''juego'' order by y.mesa = (select mesa from bj_gente where player_id = p_id) desc limit 1), case when me.hidden then 2 else 1 end);');
    if g = f then raise exception 'blackjack_play no es como se esperaba'; end if;
    execute g;
  end if;
  -- La sala: un solo marcador para las dos mesas, y cómo está la VIP. Si se han ido todos de ella con una ronda a medias, se acaba desde aquí
  f := pg_get_functiondef('get_blackjack(int,text,int)'::regprocedure);
  if position('bj_vip_json' in f) = 0 then
    g := replace(replace(replace(f, 'where mesa = k and dia = bj_dia()', 'where mesa in (k, k + 2) and dia = bj_dia()'),
      '''on'', true, ''estado'', m.estado', '''on'', true, ''vip'', bj_vip_json(me), ''estado'', m.estado'),
      'if p_v is null then', 'if p_v is null then' || chr(10) || '    if bj_toca((select x from bj_mesas x where x.id = k + 2)) then perform bj_tick(k + 2); end if;');
    if position('(k, k + 2)' in g) = 0 or position('bj_vip_json' in g) = 0 or position('bj_tick(k + 2)' in g) = 0 then raise exception 'get_blackjack no es como se esperaba'; end if;
    execute g;
  end if;
  -- Las dos de la VIP. Mirar se puede siempre, para ver acabar la última ronda; quitar lo apostado, también
  f := pg_get_functiondef('get_blackjack(int,text,int)'::regprocedure);
  g := replace(replace(replace(f, 'public.get_blackjack(', 'public.get_blackjack_vip('), 'not bj_abierto(me)', 'not exists (select 1 from app_config where key = ''blackjack_vip'' and (me.hidden or now() >= value::timestamptz))'),
    'k := case when me.hidden then 2 else 1 end;', 'k := case when me.hidden then 4 else 3 end;');
  if position('get_blackjack_vip(' in g) = 0 or position('blackjack_vip''' in g) = 0 or position('then 4 else 3' in g) = 0 then raise exception 'get_blackjack no es como se esperaba'; end if;
  execute g;
  f := pg_get_functiondef('blackjack_bet(int,text,int)'::regprocedure);
  g := replace(replace(replace(replace(replace(f, 'public.blackjack_bet(', 'public.blackjack_vip_bet('), 'if not bj_abierto(me) then raise exception ''La mesa de blackjack está cerrada''', 'if p_amount is distinct from 0 and not bj_vip_abierta(me) then raise exception ''La mesa VIP abre de 22:00 a 00:00'''),
    'k := case when me.hidden then 2 else 1 end;', 'k := case when me.hidden then 4 else 3 end;'), 'not between 5 and 100', 'not between 50 and 500'), 'Se apuesta de 5 a 100 piñitas', 'En la mesa VIP se apuesta de 50 a 500 piñitas');
  if position('blackjack_vip_bet(' in g) = 0 or position('bj_vip_abierta' in g) = 0 or position('then 4 else 3' in g) = 0 or position('between 50 and 500 then' in g) = 0 or position('de 50 a 500' in g) = 0 then raise exception 'blackjack_bet no es como se esperaba'; end if;
  execute g;
end $$;

-- «Venid a la mesa»: la misma de la 065, para la mesa en la que esté quien avisa
create or replace function blackjack_call(p_id int, p_pin text) returns void language plpgsql security definer set search_path = public as $$
declare me players; m bj_mesas; vip boolean;
begin
  me := tp_auth(p_id, p_pin);
  vip := exists (select 1 from bj_gente where player_id = p_id and mesa = 3);
  if me.hidden or not bj_abierto(me) or vip and not bj_vip_abierta(me) then raise exception 'Ahora no se puede avisar'; end if;
  select * into m from bj_mesas where id = case when vip then 3 else 1 end for update;
  if m.called_at > now() - interval '3 hours' then raise exception 'Ya se ha avisado hace poco'; end if;
  update bj_mesas set called_at = now(), v = v + 1 where id = m.id;
  perform tp_casino_aviso(p.id, case when vip then '🎩 ' || me.name || ' está en la mesa VIP' else '🂡 ' || me.name || ' está en la mesa de blackjack' end,
      case when vip then 'Blackjack de 50 a 500 piñitas por ronda. Cierra a las 00:00.' else 'Todos a la vez contra la banca. ¿Le echas una mano?' end, 'blackjack')
    from players p where not p.hidden and p.id <> p_id and not exists (select 1 from bj_gente where player_id = p.id and seen_at > now() - interval '25 seconds');
end $$;

revoke all on function bj_vip_abierta(players), bj_vip_falta(), bj_vip_json(players) from public, anon, authenticated;
revoke all on function get_blackjack_vip(int, text, int), blackjack_vip_bet(int, text, int) from public;
grant execute on function get_blackjack_vip(int, text, int), blackjack_vip_bet(int, text, int) to anon, authenticated;
