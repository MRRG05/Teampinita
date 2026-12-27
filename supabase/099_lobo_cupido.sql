-- El Lobo: Cupido, los enamorados y tres pociones para la bruja, que reparte como quiera entre salvar y matar (hasta una de cada por noche).
-- La primera noche, Cupido une a dos personas (puede ser una de ellas). Si cae una, cae la otra.
-- Si son lobo y pueblo, ganan juntos si quedan solo los dos. Mientras sigan vivos, a los lobos no les basta con ser tantos como los demás.
-- Cupido se guarda como aldeano con una marca (cupido) y su victoria como 'nadie' con otra (gana_amor), para no tocar las reglas de las tablas.
-- get_lobo con p_ver es la nueva; la de antes sigue para quien no haya actualizado la app, y ve a Cupido como un aldeano.
-- Empates: se vuelve a votar una vez, solo entre quienes han empatado. Si vuelven a empatar, no sale nadie.
set local lock_timeout = '3s';

alter table lo_games add column if not exists cupido boolean not null default true;
alter table lo_games add column if not exists gana_amor boolean not null default false;
alter table lo_games add column if not exists empate jsonb; -- mientras se desempata: entre quiénes y qué se votó antes
alter table lo_players add column if not exists cupido boolean not null default false;
alter table lo_players add column if not exists flecha boolean not null default false; -- Cupido ya ha disparado (o se le ha pasado la noche)
alter table lo_players add column if not exists amor int; -- de quién está enamorado
alter table lo_players add column if not exists pociones int not null default 3; -- vida y veneno pasan a significar «le queda alguna»

create or replace function lo_rol(p lo_players) returns text language sql immutable as $$ select case when p.cupido then 'cupido' else p.rol end $$;

create or replace function lo_tarea(p lo_players) returns text language sql immutable as $$
  select case when p.cupido and not p.flecha then 'cupido' when p.rol in ('lobo', 'vidente') then p.rol when p.rol = 'bruja' and (p.vida or p.veneno) then 'bruja' else 'aldeano' end
$$;

-- Qué papeles se reparten entre n personas (sustituye a lo_reparto)
create or replace function lo_papeles(g lo_games, n int) returns table (lobo int, vidente int, bruja int, cazador int, cupido int, aldeano int) language sql immutable as $$
  select l, 1, b, c, q, greatest(0, n - l - 1 - b - c - q) from (select
    case when g.quiere > 0 then least(g.quiere, greatest(1, (n - 1) / 3)) when n >= 12 then 3 when n >= 7 then 2 else 1 end as l,
    case when g.bruja and n >= 6 then 1 else 0 end as b, case when g.cazador and n >= 7 then 1 else 0 end as c, case when g.cupido and n >= 8 then 1 else 0 end as q) x
$$;

-- Caen esas personas y, de pena, sus enamorados. Devuelve la lista para contarlo, con los de pena al final.
create or replace function lo_caer(p_game bigint, p_ids int[]) returns jsonb language plpgsql security definer set search_path = public as $$
declare r int; pena int[]; j jsonb;
begin
  select ronda into r from lo_games where id = p_game;
  select coalesce(array_agg(amor), '{}') into pena from lo_players where game_id = p_game and player_id = any(p_ids) and amor is not null and not amor = any(p_ids);
  update lo_players set muerto = r where game_id = p_game and dentro and muerto is null and player_id = any(p_ids || pena);
  select coalesce(jsonb_agg(jsonb_build_object('id', player_id, 'rol', lo_rol(p), 'pena', player_id = any(pena)) order by player_id = any(pena), player_id), '[]') into j from lo_players p where game_id = p_game and player_id = any(p_ids || pena);
  return j;
end $$;

create or replace function lo_acabar(p_game bigint, p_ganan text) returns void language plpgsql security definer set search_path = public as $$
begin
  update lo_games set estado = 'fin', ganan = case when p_ganan = 'enamorados' then 'nadie' else p_ganan end, gana_amor = p_ganan = 'enamorados', turno = null, limite = null where id = p_game;
  update lo_players set pts = case when p_ganan = 'enamorados' and amor is not null and muerto is null then 3 when p_ganan = 'lobos' and rol = 'lobo' then 2 when p_ganan = 'pueblo' and rol <> 'lobo' then 1 else 0 end where game_id = p_game and dentro;
end $$;

create or replace function lo_seguir(p_game bigint, p_destino text) returns void language plpgsql security definer set search_path = public as $$
declare c int; l int; o int; x int;
begin
  select player_id into c from lo_players where game_id = p_game and dentro and rol = 'cazador' and muerto is not null and not tiro;
  if c is not null then
    update lo_games set estado = 'cazador', turno = c, destino = p_destino, limite = clock_timestamp() + interval '55 seconds' where id = p_game;
    return;
  end if;
  select count(*) filter (where rol = 'lobo'), count(*) filter (where rol <> 'lobo') into l, o from lo_players where game_id = p_game and dentro and muerto is null;
  -- x: enamorados vivos de bandos distintos (0 o 2)
  select count(*) into x from lo_players a join lo_players b on b.game_id = a.game_id and b.player_id = a.amor where a.game_id = p_game and a.muerto is null and b.muerto is null and (a.rol = 'lobo') <> (b.rol = 'lobo');
  if x = 2 and l + o = 2 then perform lo_acabar(p_game, 'enamorados');
  elsif l = 0 and o = 0 then perform lo_acabar(p_game, 'nadie');
  elsif l = 0 then perform lo_acabar(p_game, 'pueblo');
  elsif l >= o and x = 0 then perform lo_acabar(p_game, 'lobos');
  else update lo_games set estado = p_destino, turno = null, destino = null, limite = null where id = p_game; end if;
end $$;

create or replace function lo_amanecer(p_game bigint) returns void language plpgsql security definer set search_path = public as $$
declare g lo_games; b lo_players; caen int[] := '{}'; dedo int; lista jsonb;
begin
  select * into g from lo_games where id = p_game;
  select * into b from lo_players where game_id = g.id and rol = 'bruja' and dentro and muerto is null;
  if g.presa is not null and not coalesce(b.salva, false) then caen := array[g.presa]; end if;
  if b.mata is not null and not b.mata = any(caen) then caen := caen || b.mata; end if;
  -- a quién señalan los aldeanos: solo se dice si hay uno claro y sigue vivo
  select case when count(*) = 1 then min(elige) end into dedo from (select elige, rank() over (order by count(*) desc) as r from lo_players p
    where game_id = g.id and dentro and muerto is null and elige is not null and lo_tarea(p) = 'aldeano' group by elige) q where r = 1;
  update lo_games set cronica = cronica || jsonb_build_object('r', g.ronda, 'presa', g.presa, 'salva', coalesce(b.salva, false), 'mata', b.mata,
    've', (select elige from lo_players where game_id = g.id and rol = 'vidente' and dentro and muerto is null and hecho),
    'amor', case when g.ronda = 1 then (select jsonb_agg(player_id order by player_id) from lo_players where game_id = g.id and amor is not null) end) where id = g.id;
  update lo_players set pociones = b.pociones - b.salva::int - (b.mata is not null)::int, vida = b.pociones - b.salva::int - (b.mata is not null)::int > 0, veneno = b.pociones - b.salva::int - (b.mata is not null)::int > 0 where game_id = g.id and player_id = b.player_id;
  update lo_players set flecha = true where game_id = g.id and cupido;
  -- los caídos salen en orden de la lista, para que no se sepa si fue el lobo o la bruja
  lista := lo_caer(g.id, caen);
  if exists (select 1 from lo_players where game_id = g.id and player_id = dedo and muerto is not null) then dedo := null; end if;
  update lo_games set sucesos = sucesos || jsonb_build_object('t', 'noche', 'r', g.ronda, 'dedo', dedo, 'at', clock_timestamp() + interval '5 seconds',
    'caen', lista) where id = g.id;
  perform lo_seguir(g.id, 'dia');
end $$;

create or replace function lo_recuento(p_game bigint) returns void language plpgsql security definer set search_path = public as $$
declare g lo_games; t int[]; vs jsonb; caen jsonb := '[]';
begin
  select * into g from lo_games where id = p_game;
  select array_agg(a order by a) into t from (select a, rank() over (order by count(*) desc) as r from lo_votos where game_id = g.id and ronda = g.ronda group by a) q where r = 1;
  select jsonb_agg(jsonb_build_object('p', player_id, 'a', a) order by a, player_id) into vs from lo_votos where game_id = g.id and ronda = g.ronda;
  if cardinality(t) > 1 and g.empate is null then
    update lo_votos set ronda = -ronda where game_id = g.id and ronda = g.ronda; -- los de antes del desempate se guardan en negativo
    update lo_games set empate = jsonb_build_object('entre', t, 'votos', vs) where id = g.id;
    return;
  end if;
  if cardinality(t) = 1 then caen := lo_caer(g.id, t); end if;
  update lo_games set empate = null, sucesos = sucesos || jsonb_build_object('t', 'voto', 'r', g.ronda, 'at', clock_timestamp() + interval '5 seconds', 'caen', caen, 'votos', vs, 'empate', g.empate->'entre') where id = g.id;
  perform lo_seguir(g.id, 'ocaso');
end $$;

create or replace function lobo_dispara(p_id int, p_pin text, p_game bigint, p_a int default null) returns void language plpgsql security definer set search_path = public as $$
declare me players; g lo_games;
begin
  me := tp_auth(p_id, p_pin);
  select * into g from lo_games where id = p_game for update;
  if g.id is null or g.estado <> 'cazador' or g.turno <> p_id then raise exception 'Ahora no te toca'; end if;
  update lo_players set tiro = true where game_id = g.id and player_id = p_id;
  if p_a is not null then
    if not exists (select 1 from lo_players where game_id = g.id and player_id = p_a and dentro and muerto is null) then raise exception 'A esa persona no le puedes disparar'; end if;
    update lo_games set sucesos = sucesos || jsonb_build_object('t', 'caza', 'r', g.ronda, 'de', p_id, 'at', clock_timestamp() + interval '3 seconds', 'caen', lo_caer(g.id, array[p_a])) where id = g.id;
  end if;
  perform lo_seguir(g.id, g.destino);
  update lo_games set v = v + 1, changed_at = now() where id = g.id;
end $$;

create or replace function lobo_elige(p_id int, p_pin text, p_game bigint, p_ronda int, p_a int) returns void language plpgsql security definer set search_path = public as $$
declare me players; g lo_games; yo lo_players; ta text; x lo_players;
begin
  me := tp_auth(p_id, p_pin);
  select * into g from lo_games where id = p_game for update;
  if g.id is null or g.estado <> 'noche' or g.ronda <> p_ronda then raise exception 'Ya ha amanecido'; end if;
  select * into yo from lo_players where game_id = g.id and player_id = p_id and dentro;
  if yo.player_id is null or yo.muerto is not null then raise exception 'Ahora no te toca'; end if;
  if yo.hecho then raise exception 'Esta noche ya has elegido'; end if;
  ta := lo_tarea(yo);
  select * into x from lo_players where game_id = g.id and player_id = p_a and dentro and muerto is null;
  if ta = 'bruja' or x.player_id is null or p_a = p_id or (ta = 'lobo' and x.rol = 'lobo') then raise exception 'A esa persona no la puedes elegir'; end if;
  -- (Cupido con la app sin actualizar pasa por aquí, como un aldeano, y se queda sin flechazo)
  if ta = 'lobo' then
    update lo_players set elige = p_a where game_id = g.id and player_id = p_id;
    if (select count(distinct coalesce(elige, 0)) from lo_players where game_id = g.id and dentro and muerto is null and rol = 'lobo') = 1 then perform lo_fijar(g.id, p_a);
    else update lo_players set pv = pv + 1 where game_id = g.id and dentro and rol = 'lobo'; end if;
  else
    update lo_players set elige = p_a, hecho = true, pv = pv + 1, visto = case when ta = 'vidente' then visto || jsonb_build_object('id', p_a, 'rol', lo_rol(x)) else visto end where game_id = g.id and player_id = p_id;
  end if;
  perform lo_mira_noche(g.id);
end $$;

create or replace function lobo_bruja(p_id int, p_pin text, p_game bigint, p_ronda int, p_salva boolean, p_mata int default null) returns void language plpgsql security definer set search_path = public as $$
declare me players; g lo_games; yo lo_players;
begin
  me := tp_auth(p_id, p_pin);
  select * into g from lo_games where id = p_game for update;
  if g.id is null or g.estado <> 'noche' or g.ronda <> p_ronda then raise exception 'Ya ha amanecido'; end if;
  select * into yo from lo_players where game_id = g.id and player_id = p_id and dentro and muerto is null;
  if yo.player_id is null or lo_tarea(yo) <> 'bruja' or yo.hecho then raise exception 'Ahora no te toca'; end if;
  if not g.fijada then raise exception 'Los lobos todavía no han elegido'; end if;
  if p_salva and (not yo.vida or g.presa is null) then raise exception 'Esa poción ya no la tienes'; end if;
  if p_salva::int + (p_mata is not null)::int > yo.pociones then raise exception 'Solo te queda una poción'; end if;
  if p_mata is not null and (not yo.veneno or p_mata = p_id or not exists (select 1 from lo_players where game_id = g.id and player_id = p_mata and dentro and muerto is null)) then raise exception 'A esa persona no la puedes envenenar'; end if;
  update lo_players set salva = p_salva, mata = p_mata, hecho = true, pv = pv + 1 where game_id = g.id and player_id = p_id;
  perform lo_mira_noche(g.id);
end $$;

create or replace function lobo_voto(p_id int, p_pin text, p_game bigint, p_ronda int, p_a int) returns void language plpgsql security definer set search_path = public as $$
declare me players; g lo_games;
begin
  me := tp_auth(p_id, p_pin);
  select * into g from lo_games where id = p_game for update;
  if g.id is null or g.estado <> 'votar' or g.ronda <> p_ronda then raise exception 'La votación ya se ha cerrado'; end if;
  if not exists (select 1 from lo_players where game_id = g.id and player_id = p_id and dentro and muerto is null) then raise exception 'Los muertos no votan'; end if;
  if p_a = p_id or not exists (select 1 from lo_players where game_id = g.id and player_id = p_a and dentro and muerto is null) then raise exception 'A esa persona no se la puede votar'; end if;
  if g.empate is not null and not g.empate->'entre' @> to_jsonb(p_a) then raise exception 'Hay empate: ahora solo se vota entre %', (select string_agg(name, ' y ' order by name) from players where g.empate->'entre' @> to_jsonb(id)); end if;
  insert into lo_votos(game_id, ronda, player_id, a) values (g.id, g.ronda, p_id, p_a) on conflict (game_id, ronda, player_id) do update set a = excluded.a;
  if (select count(*) from lo_votos where game_id = g.id and ronda = g.ronda) >= (select count(*) from lo_players where game_id = g.id and dentro and muerto is null) then perform lo_recuento(g.id); end if;
  update lo_games set v = v + 1, changed_at = now() where id = g.id;
end $$;

-- El flechazo de la primera noche. Los dos se enteran en su carta.
create or replace function lobo_flecha(p_id int, p_pin text, p_game bigint, p_a int, p_b int) returns void language plpgsql security definer set search_path = public as $$
declare me players; g lo_games; yo lo_players;
begin
  me := tp_auth(p_id, p_pin);
  select * into g from lo_games where id = p_game for update;
  if g.id is null or g.estado <> 'noche' then raise exception 'Ya ha amanecido'; end if;
  select * into yo from lo_players where game_id = g.id and player_id = p_id and dentro and muerto is null;
  if yo.player_id is null or lo_tarea(yo) <> 'cupido' or yo.hecho then raise exception 'Ahora no te toca'; end if;
  if p_a = p_b or (select count(*) from lo_players where game_id = g.id and player_id in (p_a, p_b) and dentro and muerto is null) <> 2 then raise exception 'Elige a dos personas'; end if;
  update lo_players set amor = case when player_id = p_a then p_b else p_a end, pv = pv + 1 where game_id = g.id and player_id in (p_a, p_b);
  update lo_players set flecha = true, hecho = true, pv = pv + 1 where game_id = g.id and player_id = p_id;
  perform lo_mira_noche(g.id);
end $$;

create or replace function get_lobo(p_id int, p_pin text, p_game bigint, p_v int, p_ver int) returns json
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
    'id', g.id, 'v', g.v + coalesce(yo.pv, 0), 'gv', g.v, 'estado', g.estado, 'host', g.host, 'quiere', g.quiere, 'bruja', g.bruja, 'cazador', g.cazador, 'cupido', g.cupido, 'ronda', g.ronda, 'limite', g.limite, 'faltan', fa, 'turno', g.turno, 'avisado', g.called_at is not null,
    'papeles', case when g.estado = 'sala' then (select row_to_json(r) from lo_papeles(g, n) r) else (select json_object_agg(rol, c) from (select lo_rol(p) as rol, count(*) as c from lo_players p where game_id = g.id and dentro group by 1) q) end,
    'gente', (select json_agg(json_build_object('id', p.player_id, 'name', q.name, 'emoji', q.emoji, 'muerto', p.muerto,
        'rol', case when todo or p.muerto is not null or p.player_id = p_id or (yo.rol = 'lobo' and p.rol = 'lobo') then lo_rol(p) end,
        'amor', case when p.amor is not null and (todo or p.player_id = p_id or p.amor = p_id or yo.cupido) then true end, 'pts', case when g.estado = 'fin' then p.pts end) order by p.at)
      from lo_players p join players q on q.id = p.player_id where p.game_id = g.id and p.dentro),
    'sucesos', g.sucesos, 'empate', g.empate, 'votaron', (select coalesce(json_agg(player_id), '[]'::json) from lo_votos where game_id = g.id and ronda = g.ronda and g.estado = 'votar'),
    'yo', case when yo.rol is not null then json_build_object('rol', lo_rol(yo), 'amor', yo.amor, 'tarea', ta, 'hecho', yo.hecho, 'elige', yo.elige, 'visto', case when yo.rol = 'vidente' then yo.visto end,
      'voto', (select a from lo_votos where game_id = g.id and ronda = g.ronda and player_id = p_id),
      'manada', case when yo.rol = 'lobo' and g.estado = 'noche' then (select json_agg(json_build_object('p', player_id, 'a', elige)) from lo_players where game_id = g.id and dentro and muerto is null and rol = 'lobo') end,
      'fijada', case when yo.rol = 'lobo' or ta = 'bruja' then g.fijada end, 'presa', case when g.fijada and yo.muerto is null and (yo.rol = 'lobo' or ta = 'bruja') then g.presa end,
      'pociones', case when yo.rol = 'bruja' then yo.pociones end, 'vida', case when yo.rol = 'bruja' then yo.vida end, 'veneno', case when yo.rol = 'bruja' then yo.veneno end, 'salva', case when yo.rol = 'bruja' then yo.salva end, 'mata', case when yo.rol = 'bruja' then yo.mata end) end,
    'fin', case when g.estado = 'fin' then json_build_object('ganan', case when g.gana_amor then 'enamorados' else g.ganan end, 'cronica', g.cronica) end,
    'marcador', case when g.estado in ('sala', 'fin') then (select coalesce(json_agg(json_build_object('id', id, 'name', name, 'emoji', emoji, 'pts', s, 'n', k) order by s desc, k, name), '[]'::json)
      from (select q.id, q.name, q.emoji, sum(p.pts) as s, count(*) as k from lo_players p join lo_games x on x.id = p.game_id and x.estado = 'fin' and x.changed_at > now() - interval '12 hours' join players q on q.id = p.player_id where p.dentro group by q.id) m) end));
end $$;

-- Para quien no haya actualizado la app: Cupido le sale como un aldeano
create or replace function get_lobo(p_id int, p_pin text, p_game bigint default null, p_v int default null) returns json language sql volatile security definer set search_path = public set jit = off as $$
  select replace(get_lobo(p_id, p_pin, p_game, p_v, 1)::text, '"cupido"', '"aldeano"')::json
$$;

create or replace function lobo_mando(p_id int, p_pin text, p_game bigint, p_que text, p_v int, p_arg json default null) returns void language plpgsql security definer set search_path = public as $$
declare me players; g lo_games; n int; nuevo bigint; r record;
begin
  me := tp_auth(p_id, p_pin);
  select * into g from lo_games where id = p_game for update;
  if g.id is null or not lo_mando(g, me) then raise exception 'Eso solo puede hacerlo quien lleva la partida'; end if;
  if g.v <> p_v and p_que in ('votar', 'noche', 'otra') then return; end if;
  if p_que = 'opciones' and g.estado = 'sala' then
    update lo_games set quiere = least(4, greatest(0, coalesce((p_arg->>'quiere')::int, quiere))), bruja = coalesce((p_arg->>'bruja')::boolean, bruja), cazador = coalesce((p_arg->>'cazador')::boolean, cazador), cupido = coalesce((p_arg->>'cupido')::boolean, cupido) where id = g.id;
  elsif p_que = 'empezar' and g.estado = 'sala' then
    select count(*) into n from lo_players where game_id = g.id and dentro;
    if n < 5 then raise exception 'Hacen falta al menos 5 personas'; end if;
    select * into r from lo_papeles(g, n);
    update lo_players p set rol = case when o <= r.lobo then 'lobo' when o <= r.lobo + 1 then 'vidente' when o <= r.lobo + 1 + r.bruja then 'bruja' when o <= r.lobo + 1 + r.bruja + r.cazador then 'cazador' else 'aldeano' end,
        cupido = r.cupido = 1 and o = r.lobo + 1 + r.bruja + r.cazador + 1
      from (select player_id, row_number() over (order by gen_random_uuid()) as o from lo_players where game_id = g.id and dentro) q where p.game_id = g.id and p.player_id = q.player_id;
    perform lo_anochecer(g.id);
  elsif p_que = 'avisar' and g.estado = 'sala' then
    if exists (select 1 from lo_games where called_at > now() - interval '30 minutes') then raise exception 'Ya se ha avisado hace poco'; end if;
    update lo_games set called_at = now() where id = g.id;
    begin
      perform net.http_post(url := 'https://rjjfeqijmxgwfekjopkp.supabase.co/functions/v1/avisar',
        headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select value from app_config where key = 'cron_secret')),
        body := jsonb_build_object('msgs', (select jsonb_agg(jsonb_build_object('player_id', p.id, 'title', '🐺 El Lobo anda suelto', 'body', me.name || ' ha abierto partida. Entra en el Salón, que empezamos.', 'url', '/?tab=salon', 'tag', 'lobo'))
          from players p where not p.hidden and not exists (select 1 from lo_players where game_id = g.id and player_id = p.id and dentro))), timeout_milliseconds := 60000);
    exception when others then raise warning 'lobo avisar: %', sqlerrm; end;
  elsif p_que = 'votar' and g.estado = 'dia' then update lo_games set estado = 'votar' where id = g.id;
  elsif p_que = 'cerrar' and g.estado = 'votar' then
    if not exists (select 1 from lo_votos where game_id = g.id and ronda = g.ronda) then raise exception 'Todavía no ha votado nadie'; end if;
    perform lo_recuento(g.id);
  elsif p_que = 'noche' and g.estado in ('ocaso', 'dia') then -- desde el día: irse a dormir sin votar
    update lo_games set ronda = ronda + 1 where id = g.id;
    perform lo_anochecer(g.id);
  elsif p_que = 'otra' and g.estado = 'fin' then
    begin
      insert into lo_games(host, quiere, bruja, cazador, cupido) values (g.host, g.quiere, g.bruja, g.cazador, g.cupido) returning id into nuevo;
    exception when unique_violation then return; end;
    insert into lo_players(game_id, player_id, at) select nuevo, player_id, at from lo_players where game_id = g.id and dentro;
  elsif p_que = 'anular' and g.estado not in ('fin', 'nula') then update lo_games set estado = 'nula' where id = g.id;
  else return; end if;
  update lo_games set v = v + 1, changed_at = now() where id = g.id;
end $$;

revoke all on function lo_rol(lo_players), lo_papeles(lo_games, int), lo_caer(bigint, int[]) from public, anon, authenticated;
revoke all on function get_lobo(int, text, bigint, int, int), lobo_flecha(int, text, bigint, int, int) from public;
grant execute on function get_lobo(int, text, bigint, int, int), lobo_flecha(int, text, bigint, int, int) to anon, authenticated;
