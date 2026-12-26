-- El Lobo: noches más cortas. Se ve cuántos faltan por elegir (sin nombres) y, cuando solo quedan uno o dos, ya no se espera hasta el límite.
-- La espera es la misma sea quien sea; la bruja conserva su rato desde que sabe a por quién van. El reloj solo lo ve quien aún no ha elegido.
-- La bruja sabe a por quién van aunque ya haya gastado la poción de vida.
set local lock_timeout = '3s';

create or replace function lo_anochecer(p_game bigint) returns void language plpgsql security definer set search_path = public as $$
begin
  update lo_players set hecho = false, elige = null, salva = false, mata = null where game_id = p_game;
  update lo_games set estado = 'noche', presa = null, fijada = false, limite = clock_timestamp() + case when ronda = 1 then interval '90 seconds' else interval '60 seconds' end where id = p_game;
end $$;

-- Cada vez que alguien termina: si ya están todos, amanece; si quedan uno o dos, se les mete prisa
create or replace function lo_mira_noche(p_game bigint) returns void language plpgsql security definer set search_path = public as $$
declare g lo_games; n int; b boolean;
begin
  select * into g from lo_games where id = p_game;
  if g.estado <> 'noche' then return; end if;
  select count(*), coalesce(bool_or(lo_tarea(p) = 'bruja'), false) into n, b from lo_players p where game_id = g.id and dentro and muerto is null and not hecho;
  if n = 0 and g.fijada then
    perform lo_amanecer(g.id);
    update lo_games set v = v + 1, changed_at = now() where id = g.id;
  elsif n <= 2 then
    update lo_games set limite = least(limite, clock_timestamp() + case when b and g.fijada then interval '35 seconds' else interval '20 seconds' end) where id = g.id;
  end if;
end $$;

-- Lo que ve cada uno. p_game y p_v: lo que ya tiene el móvil; si no ha cambiado nada, se contesta en corto.
create or replace function get_lobo(p_id int, p_pin text, p_game bigint default null, p_v int default null) returns json
language plpgsql volatile security definer set search_path = public set jit = off as $$
declare me players; g lo_games; yo lo_players; ab text; todo boolean; n int; ta text; fa int;
begin
  me := tp_auth(p_id, p_pin);
  select value into ab from app_config where key = 'lobo';
  if ab is null or me.hidden then return json_build_object('on', false); end if;
  if now() < ab::timestamptz then return json_build_object('on', true, 'abre', ab::timestamptz, 'now', clock_timestamp()); end if;
  select * into g from lo_games where estado <> 'nula' order by id desc limit 1;
  if g.limite is not null and clock_timestamp() >= g.limite then
    perform lo_reloj(g.id);
    select * into g from lo_games where id = g.id;
  end if;
  select * into yo from lo_players where game_id = g.id and player_id = p_id and dentro;
  -- cuántos faltan por elegir y hasta cuándo se espera cambian sin que cambie la versión: van también en la respuesta corta
  if g.estado = 'noche' then select count(*) into fa from lo_players where game_id = g.id and dentro and muerto is null and not hecho; end if;
  if g.id = p_game and g.v + coalesce(yo.pv, 0) = p_v then return json_build_object('igual', true, 'faltan', fa, 'limite', g.limite, 'mando', lo_mando(g, me), 'now', clock_timestamp()); end if;
  if g.id is null or (g.estado = 'fin' and g.changed_at < now() - interval '3 hours') then return json_build_object('on', true, 'now', clock_timestamp()); end if;
  -- los muertos lo ven todo; el cazador, cuando ya ha disparado
  todo := g.estado = 'fin' or (yo.muerto is not null and (yo.rol <> 'cazador' or yo.tiro));
  select count(*) into n from lo_players where game_id = g.id and dentro;
  ta := lo_tarea(yo);
  return json_build_object('on', true, 'now', clock_timestamp(), 'mando', lo_mando(g, me), 'juego', json_build_object(
    'id', g.id, 'v', g.v + coalesce(yo.pv, 0), 'gv', g.v, 'estado', g.estado, 'host', g.host, 'quiere', g.quiere, 'bruja', g.bruja, 'cazador', g.cazador, 'ronda', g.ronda, 'limite', g.limite, 'faltan', fa, 'turno', g.turno, 'avisado', g.called_at is not null,
    'papeles', case when g.estado = 'sala' then (select row_to_json(r) from lo_reparto(g, n) r) else (select json_object_agg(rol, c) from (select rol, count(*) as c from lo_players where game_id = g.id and dentro group by rol) q) end,
    'gente', (select json_agg(json_build_object('id', p.player_id, 'name', q.name, 'emoji', q.emoji, 'muerto', p.muerto,
        'rol', case when todo or p.muerto is not null or p.player_id = p_id or (yo.rol = 'lobo' and p.rol = 'lobo') then p.rol end, 'pts', case when g.estado = 'fin' then p.pts end) order by p.at)
      from lo_players p join players q on q.id = p.player_id where p.game_id = g.id and p.dentro),
    'sucesos', g.sucesos, 'votaron', (select coalesce(json_agg(player_id), '[]'::json) from lo_votos where game_id = g.id and ronda = g.ronda and g.estado = 'votar'),
    'yo', case when yo.rol is not null then json_build_object('rol', yo.rol, 'tarea', ta, 'hecho', yo.hecho, 'elige', yo.elige, 'visto', case when yo.rol = 'vidente' then yo.visto end,
      'voto', (select a from lo_votos where game_id = g.id and ronda = g.ronda and player_id = p_id),
      'manada', case when yo.rol = 'lobo' and g.estado = 'noche' then (select json_agg(json_build_object('p', player_id, 'a', elige)) from lo_players where game_id = g.id and dentro and muerto is null and rol = 'lobo') end,
      'fijada', case when yo.rol = 'lobo' or ta = 'bruja' then g.fijada end, 'presa', case when g.fijada and yo.muerto is null and (yo.rol = 'lobo' or ta = 'bruja') then g.presa end,
      'vida', case when yo.rol = 'bruja' then yo.vida end, 'veneno', case when yo.rol = 'bruja' then yo.veneno end, 'salva', case when yo.rol = 'bruja' then yo.salva end, 'mata', case when yo.rol = 'bruja' then yo.mata end) end,
    'fin', case when g.estado = 'fin' then json_build_object('ganan', g.ganan, 'cronica', g.cronica) end,
    'marcador', case when g.estado in ('sala', 'fin') then (select coalesce(json_agg(json_build_object('id', id, 'name', name, 'emoji', emoji, 'pts', s, 'n', k) order by s desc, k, name), '[]'::json)
      from (select q.id, q.name, q.emoji, sum(p.pts) as s, count(*) as k from lo_players p join lo_games x on x.id = p.game_id and x.estado = 'fin' and x.changed_at > now() - interval '12 hours' join players q on q.id = p.player_id where p.dentro group by q.id) m) end));
end $$;
