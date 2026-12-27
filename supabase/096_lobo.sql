-- El Lobo: papeles secretos, noche y día. De noche los lobos eligen presa, la vidente mira una carta y la bruja usa sus pociones; de día se vota.
-- No toca nada de la liga, del muro ni del casino: solo tablas y funciones nuevas, sin borrar nada.
-- Los papeles no salen del servidor: get_lobo manda a cada uno el suyo, a los lobos el de sus compañeros y todos a los muertos y al final.
-- Pocas consultas: cada móvil manda la versión que tiene (la de la partida más la suya, pv) y, si no ha cambiado, la respuesta son cuatro datos.
-- De noche actúan todos, también los aldeanos, para que no se note quién es quién. Nadie se entera de quién falta: la noche acaba sola a su hora.
-- Se enciende con: insert into app_config values ('lobo', '2026-12-26 22:30+01').
set local lock_timeout = '3s';

create table if not exists lo_games (
  id bigserial primary key,
  v int not null default 1,
  host int not null references players,
  estado text not null default 'sala' check (estado in ('sala', 'noche', 'cazador', 'dia', 'votar', 'ocaso', 'fin', 'nula')),
  quiere int not null default 0, -- lobos; 0 = según la gente que haya
  bruja boolean not null default true,
  cazador boolean not null default true,
  ronda int not null default 1,
  limite timestamptz, -- hasta cuándo dura la noche o el disparo del cazador
  presa int, -- a quién han elegido los lobos
  fijada boolean not null default false,
  turno int, -- cazador que tiene que disparar
  destino text, -- a dónde se va después del disparo
  sucesos jsonb not null default '[]', -- lo que ha pasado delante de todos
  cronica jsonb not null default '[]', -- lo que pasó cada noche: solo se enseña al final
  ganan text check (ganan in ('pueblo', 'lobos', 'nadie')),
  opened_at timestamptz not null default now(),
  called_at timestamptz,
  changed_at timestamptz not null default now()
);
create unique index if not exists lo_una on lo_games((1)) where estado not in ('fin', 'nula'); -- una partida cada vez
create table if not exists lo_players (
  game_id bigint not null references lo_games,
  player_id int not null references players,
  at timestamptz not null default clock_timestamp(),
  dentro boolean not null default true, -- se puede borrar antes de empezar
  pv int not null default 0,
  rol text check (rol in ('lobo', 'vidente', 'bruja', 'cazador', 'aldeano')),
  muerto int, -- ronda en la que cayó
  hecho boolean not null default false, -- ya ha hecho lo suyo esta noche
  elige int,
  vida boolean not null default true, -- pociones de la bruja
  veneno boolean not null default true,
  salva boolean not null default false,
  mata int,
  visto jsonb not null default '[]', -- cartas que ha mirado la vidente
  tiro boolean not null default false, -- el cazador ya ha disparado (o ha dejado pasar el tiro)
  pts int not null default 0,
  primary key (game_id, player_id)
);
create table if not exists lo_votos (
  game_id bigint not null references lo_games,
  ronda int not null,
  player_id int not null references players,
  a int not null references players,
  primary key (game_id, ronda, player_id)
);
alter table lo_games enable row level security;
alter table lo_players enable row level security;
alter table lo_votos enable row level security;
revoke all on lo_games, lo_players, lo_votos from public, anon, authenticated;
revoke all on sequence lo_games_id_seq from public, anon, authenticated;

create or replace function lo_abierto(me players) returns boolean language sql stable security definer set search_path = public as $$
  select not me.hidden and exists (select 1 from app_config where key = 'lobo' and now() >= value::timestamptz)
$$;

-- Lleva el mando quien abrió la partida, el admin y, si se queda parada cuatro minutos, cualquiera que esté jugando
create or replace function lo_mando(g lo_games, me players) returns boolean language sql stable security definer set search_path = public as $$
  select me.id = g.host or me.is_admin or (g.changed_at < now() - interval '4 minutes' and exists (select 1 from lo_players where game_id = g.id and player_id = me.id and dentro))
$$;

-- Qué papeles se reparten entre n personas
create or replace function lo_reparto(g lo_games, n int) returns table (lobo int, vidente int, bruja int, cazador int, aldeano int) language sql immutable as $$
  select l, 1, b, c, greatest(0, n - l - 1 - b - c) from (select
    case when g.quiere > 0 then least(g.quiere, greatest(1, (n - 1) / 3)) when n >= 12 then 3 when n >= 7 then 2 else 1 end as l,
    case when g.bruja and n >= 6 then 1 else 0 end as b, case when g.cazador and n >= 7 then 1 else 0 end as c) q
$$;

-- Lo que hace esa persona de noche. La bruja sin pociones es una aldeana más.
create or replace function lo_tarea(p lo_players) returns text language sql immutable as $$
  select case when p.rol in ('lobo', 'vidente') then p.rol when p.rol = 'bruja' and (p.vida or p.veneno) then 'bruja' else 'aldeano' end
$$;

create or replace function lo_acabar(p_game bigint, p_ganan text) returns void language plpgsql security definer set search_path = public as $$
begin
  update lo_games set estado = 'fin', ganan = p_ganan, turno = null, limite = null where id = p_game;
  update lo_players set pts = case when p_ganan = 'lobos' and rol = 'lobo' then 2 when p_ganan = 'pueblo' and rol <> 'lobo' then 1 else 0 end where game_id = p_game and dentro;
end $$;

create or replace function lo_anochecer(p_game bigint) returns void language plpgsql security definer set search_path = public as $$
begin
  update lo_players set hecho = false, elige = null, salva = false, mata = null where game_id = p_game;
  update lo_games set estado = 'noche', presa = null, fijada = false, limite = clock_timestamp() + case when ronda = 1 then interval '110 seconds' else interval '75 seconds' end where id = p_game;
end $$;

-- Después de una muerte: si cae el cazador, dispara; si no, se mira si alguien ha ganado y se sigue
create or replace function lo_seguir(p_game bigint, p_destino text) returns void language plpgsql security definer set search_path = public as $$
declare c int; l int; o int;
begin
  select player_id into c from lo_players where game_id = p_game and dentro and rol = 'cazador' and muerto is not null and not tiro;
  if c is not null then
    update lo_games set estado = 'cazador', turno = c, destino = p_destino, limite = clock_timestamp() + interval '55 seconds' where id = p_game;
    return;
  end if;
  select count(*) filter (where rol = 'lobo'), count(*) filter (where rol <> 'lobo') into l, o from lo_players where game_id = p_game and dentro and muerto is null;
  if l = 0 and o = 0 then perform lo_acabar(p_game, 'nadie');
  elsif l = 0 then perform lo_acabar(p_game, 'pueblo');
  elsif l >= o then perform lo_acabar(p_game, 'lobos');
  else update lo_games set estado = p_destino, turno = null, destino = null, limite = null where id = p_game; end if;
end $$;

create or replace function lo_amanecer(p_game bigint) returns void language plpgsql security definer set search_path = public as $$
declare g lo_games; b lo_players; caen int[] := '{}'; dedo int;
begin
  select * into g from lo_games where id = p_game;
  select * into b from lo_players where game_id = g.id and rol = 'bruja' and dentro and muerto is null;
  if g.presa is not null and not coalesce(b.salva, false) then caen := array[g.presa]; end if;
  if b.mata is not null and not b.mata = any(caen) then caen := caen || b.mata; end if;
  -- a quién señalan los aldeanos: solo se dice si hay uno claro y sigue vivo
  select case when count(*) = 1 then min(elige) end into dedo from (select elige, rank() over (order by count(*) desc) as r from lo_players p
    where game_id = g.id and dentro and muerto is null and elige is not null and lo_tarea(p) = 'aldeano' group by elige) q where r = 1;
  if dedo = any(caen) then dedo := null; end if;
  update lo_games set cronica = cronica || jsonb_build_object('r', g.ronda, 'presa', g.presa, 'salva', coalesce(b.salva, false), 'mata', b.mata,
    've', (select elige from lo_players where game_id = g.id and rol = 'vidente' and dentro and muerto is null and hecho)) where id = g.id;
  update lo_players set vida = vida and not salva, veneno = veneno and mata is null where game_id = g.id and player_id = b.player_id;
  update lo_players set muerto = g.ronda where game_id = g.id and player_id = any(caen);
  -- los caídos salen en orden de la lista, para que no se sepa si fue el lobo o la bruja
  update lo_games set sucesos = sucesos || jsonb_build_object('t', 'noche', 'r', g.ronda, 'dedo', dedo, 'at', clock_timestamp() + interval '5 seconds',
    'caen', (select coalesce(jsonb_agg(jsonb_build_object('id', player_id, 'rol', rol) order by player_id), '[]') from lo_players where game_id = g.id and player_id = any(caen))) where id = g.id;
  perform lo_seguir(g.id, 'dia');
end $$;

-- La presa queda decidida: los lobos ya han terminado y a la bruja le toca. Los demás no se enteran.
create or replace function lo_fijar(p_game bigint, p_presa int) returns void language plpgsql security definer set search_path = public as $$
declare b boolean;
begin
  select exists (select 1 from lo_players p where game_id = p_game and dentro and muerto is null and lo_tarea(p) = 'bruja' and not hecho) into b;
  update lo_games set presa = p_presa, fijada = true, limite = case when b then greatest(limite, clock_timestamp() + interval '35 seconds') else limite end where id = p_game;
  update lo_players p set hecho = hecho or rol = 'lobo', pv = pv + 1 where game_id = p_game and dentro and muerto is null and rol in ('lobo', 'bruja');
end $$;

create or replace function lo_mira_noche(p_game bigint) returns void language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from lo_games where id = p_game and estado = 'noche' and fijada) and not exists (select 1 from lo_players where game_id = p_game and dentro and muerto is null and not hecho) then
    perform lo_amanecer(p_game);
    update lo_games set v = v + 1, changed_at = now() where id = p_game;
  end if;
end $$;

-- El reloj: si se ha pasado la hora, el primero que pregunta hace que se siga
create or replace function lo_reloj(p_game bigint) returns void language plpgsql security definer set search_path = public as $$
declare g lo_games; x int;
begin
  select * into g from lo_games where id = p_game for update;
  if g.limite is null or clock_timestamp() < g.limite then return; end if;
  if g.estado = 'cazador' then
    update lo_players set tiro = true where game_id = g.id and player_id = g.turno;
    perform lo_seguir(g.id, g.destino);
  elsif g.estado = 'noche' then
    if not g.fijada then
      select elige into x from lo_players where game_id = g.id and dentro and muerto is null and rol = 'lobo' and elige is not null group by elige order by count(*) desc, random() limit 1;
      perform lo_fijar(g.id, x);
      -- si la bruja estaba esperando a los lobos, se le da su rato
      if (select limite from lo_games where id = g.id) > clock_timestamp() then return; end if;
    end if;
    perform lo_amanecer(g.id);
  else return; end if;
  update lo_games set v = v + 1, changed_at = now() where id = g.id;
end $$;

create or replace function lo_recuento(p_game bigint) returns void language plpgsql security definer set search_path = public as $$
declare g lo_games; s int; ro text;
begin
  select * into g from lo_games where id = p_game;
  select case when count(*) = 1 then min(a) end into s from (select a, rank() over (order by count(*) desc) as r from lo_votos where game_id = g.id and ronda = g.ronda group by a) q where r = 1;
  if s is not null then update lo_players set muerto = g.ronda where game_id = g.id and player_id = s returning rol into ro; end if;
  update lo_games set sucesos = sucesos || jsonb_build_object('t', 'voto', 'r', g.ronda, 'at', clock_timestamp() + interval '5 seconds',
    'caen', case when s is null then '[]'::jsonb else jsonb_build_array(jsonb_build_object('id', s, 'rol', ro)) end,
    'votos', (select jsonb_agg(jsonb_build_object('p', player_id, 'a', a) order by a, player_id) from lo_votos where game_id = g.id and ronda = g.ronda)) where id = g.id;
  perform lo_seguir(g.id, 'ocaso');
end $$;

-- Lo que ve cada uno. p_game y p_v: lo que ya tiene el móvil; si no ha cambiado nada, se contesta en corto.
create or replace function get_lobo(p_id int, p_pin text, p_game bigint default null, p_v int default null) returns json
language plpgsql volatile security definer set search_path = public set jit = off as $$
declare me players; g lo_games; yo lo_players; ab text; todo boolean; n int; ta text;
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
  if g.id = p_game and g.v + coalesce(yo.pv, 0) = p_v then return json_build_object('igual', true, 'mando', lo_mando(g, me), 'now', clock_timestamp()); end if;
  if g.id is null or (g.estado = 'fin' and g.changed_at < now() - interval '3 hours') then return json_build_object('on', true, 'now', clock_timestamp()); end if;
  -- los muertos lo ven todo; el cazador, cuando ya ha disparado
  todo := g.estado = 'fin' or (yo.muerto is not null and (yo.rol <> 'cazador' or yo.tiro));
  select count(*) into n from lo_players where game_id = g.id and dentro;
  ta := lo_tarea(yo);
  return json_build_object('on', true, 'now', clock_timestamp(), 'mando', lo_mando(g, me), 'juego', json_build_object(
    'id', g.id, 'v', g.v + coalesce(yo.pv, 0), 'gv', g.v, 'estado', g.estado, 'host', g.host, 'quiere', g.quiere, 'bruja', g.bruja, 'cazador', g.cazador, 'ronda', g.ronda, 'limite', g.limite, 'turno', g.turno, 'avisado', g.called_at is not null,
    'papeles', case when g.estado = 'sala' then (select row_to_json(r) from lo_reparto(g, n) r) else (select json_object_agg(rol, c) from (select rol, count(*) as c from lo_players where game_id = g.id and dentro group by rol) q) end,
    'gente', (select json_agg(json_build_object('id', p.player_id, 'name', q.name, 'emoji', q.emoji, 'muerto', p.muerto,
        'rol', case when todo or p.muerto is not null or p.player_id = p_id or (yo.rol = 'lobo' and p.rol = 'lobo') then p.rol end, 'pts', case when g.estado = 'fin' then p.pts end) order by p.at)
      from lo_players p join players q on q.id = p.player_id where p.game_id = g.id and p.dentro),
    'sucesos', g.sucesos, 'votaron', (select coalesce(json_agg(player_id), '[]'::json) from lo_votos where game_id = g.id and ronda = g.ronda and g.estado = 'votar'),
    'yo', case when yo.rol is not null then json_build_object('rol', yo.rol, 'tarea', ta, 'hecho', yo.hecho, 'elige', yo.elige, 'visto', case when yo.rol = 'vidente' then yo.visto end,
      'voto', (select a from lo_votos where game_id = g.id and ronda = g.ronda and player_id = p_id),
      'manada', case when yo.rol = 'lobo' and g.estado = 'noche' then (select json_agg(json_build_object('p', player_id, 'a', elige)) from lo_players where game_id = g.id and dentro and muerto is null and rol = 'lobo') end,
      'fijada', case when yo.rol = 'lobo' or ta = 'bruja' then g.fijada end, 'presa', case when g.fijada and yo.muerto is null and (yo.rol = 'lobo' or (ta = 'bruja' and yo.vida)) then g.presa end,
      'vida', case when yo.rol = 'bruja' then yo.vida end, 'veneno', case when yo.rol = 'bruja' then yo.veneno end, 'salva', case when yo.rol = 'bruja' then yo.salva end, 'mata', case when yo.rol = 'bruja' then yo.mata end) end,
    'fin', case when g.estado = 'fin' then json_build_object('ganan', g.ganan, 'cronica', g.cronica) end,
    'marcador', case when g.estado in ('sala', 'fin') then (select coalesce(json_agg(json_build_object('id', id, 'name', name, 'emoji', emoji, 'pts', s, 'n', k) order by s desc, k, name), '[]'::json)
      from (select q.id, q.name, q.emoji, sum(p.pts) as s, count(*) as k from lo_players p join lo_games x on x.id = p.game_id and x.estado = 'fin' and x.changed_at > now() - interval '12 hours' join players q on q.id = p.player_id where p.dentro group by q.id) m) end));
end $$;

-- Abrir partida (quien la abre entra). Una que lleve media hora parada se quita de en medio.
create or replace function lobo_abrir(p_id int, p_pin text) returns void language plpgsql security definer set search_path = public as $$
declare me players; k bigint;
begin
  me := tp_auth(p_id, p_pin);
  if not lo_abierto(me) then raise exception 'El Lobo todavía no está abierto'; end if;
  update lo_games set estado = 'nula' where estado not in ('fin', 'nula') and changed_at < now() - interval '30 minutes';
  begin
    insert into lo_games(host) values (p_id) returning id into k;
  exception when unique_violation then raise exception 'Ya hay una partida en marcha'; end;
  insert into lo_players(game_id, player_id) values (k, p_id);
end $$;

create or replace function lobo_entrar(p_id int, p_pin text, p_game bigint) returns void language plpgsql security definer set search_path = public as $$
declare me players; g lo_games;
begin
  me := tp_auth(p_id, p_pin);
  if not lo_abierto(me) then raise exception 'El Lobo todavía no está abierto'; end if;
  select * into g from lo_games where id = p_game for update;
  if g.id is null or g.estado <> 'sala' then raise exception 'Esta partida ya ha empezado. ¡A la siguiente!'; end if;
  insert into lo_players(game_id, player_id) values (g.id, p_id) on conflict (game_id, player_id) do update set dentro = true, at = clock_timestamp() where not lo_players.dentro;
  if found then update lo_games set v = v + 1, changed_at = now() where id = g.id; end if;
end $$;

-- Irse antes de empezar, o quitar a otro si se lleva el mando. Si se va quien la abrió, el mando pasa al siguiente.
create or replace function lobo_salir(p_id int, p_pin text, p_game bigint, p_quien int default null) returns void language plpgsql security definer set search_path = public as $$
declare me players; g lo_games; q int := coalesce(p_quien, p_id); h int;
begin
  me := tp_auth(p_id, p_pin);
  select * into g from lo_games where id = p_game for update;
  if g.id is null or g.estado <> 'sala' then raise exception 'La partida ya ha empezado'; end if;
  if q <> p_id and not lo_mando(g, me) then raise exception 'Eso solo puede hacerlo quien lleva la partida'; end if;
  update lo_players set dentro = false where game_id = g.id and player_id = q and dentro;
  if not found then return; end if;
  select player_id into h from lo_players where game_id = g.id and dentro order by (player_id = g.host) desc, at limit 1;
  update lo_games set v = v + 1, changed_at = now(), host = coalesce(h, host), estado = case when h is null then 'nula' else estado end where id = g.id;
end $$;

-- De noche: a quién eliges. Para el lobo es la presa; para la vidente, la carta que mira; para el resto, de quién sospecha.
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
  if ta = 'lobo' then
    update lo_players set elige = p_a where game_id = g.id and player_id = p_id;
    if (select count(distinct coalesce(elige, 0)) from lo_players where game_id = g.id and dentro and muerto is null and rol = 'lobo') = 1 then perform lo_fijar(g.id, p_a);
    else update lo_players set pv = pv + 1 where game_id = g.id and dentro and rol = 'lobo'; end if;
  else
    update lo_players set elige = p_a, hecho = true, pv = pv + 1, visto = case when ta = 'vidente' then visto || jsonb_build_object('id', p_a, 'rol', x.rol) else visto end where game_id = g.id and player_id = p_id;
  end if;
  perform lo_mira_noche(g.id);
end $$;

-- La bruja, cuando ya sabe a quién han elegido los lobos: salvar, envenenar, las dos cosas o ninguna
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
  if p_mata is not null and (not yo.veneno or p_mata = p_id or not exists (select 1 from lo_players where game_id = g.id and player_id = p_mata and dentro and muerto is null)) then raise exception 'A esa persona no la puedes envenenar'; end if;
  update lo_players set salva = p_salva, mata = p_mata, hecho = true, pv = pv + 1 where game_id = g.id and player_id = p_id;
  perform lo_mira_noche(g.id);
end $$;

-- El último tiro del cazador. p_a null = no dispara
create or replace function lobo_dispara(p_id int, p_pin text, p_game bigint, p_a int default null) returns void language plpgsql security definer set search_path = public as $$
declare me players; g lo_games; ro text;
begin
  me := tp_auth(p_id, p_pin);
  select * into g from lo_games where id = p_game for update;
  if g.id is null or g.estado <> 'cazador' or g.turno <> p_id then raise exception 'Ahora no te toca'; end if;
  update lo_players set tiro = true where game_id = g.id and player_id = p_id;
  if p_a is not null then
    update lo_players set muerto = g.ronda where game_id = g.id and player_id = p_a and dentro and muerto is null returning rol into ro;
    if ro is null then raise exception 'A esa persona no le puedes disparar'; end if;
    update lo_games set sucesos = sucesos || jsonb_build_object('t', 'caza', 'r', g.ronda, 'de', p_id, 'at', clock_timestamp() + interval '3 seconds', 'caen', jsonb_build_array(jsonb_build_object('id', p_a, 'rol', ro))) where id = g.id;
  end if;
  perform lo_seguir(g.id, g.destino);
  update lo_games set v = v + 1, changed_at = now() where id = g.id;
end $$;

create or replace function lobo_voto(p_id int, p_pin text, p_game bigint, p_ronda int, p_a int) returns void language plpgsql security definer set search_path = public as $$
declare me players; g lo_games;
begin
  me := tp_auth(p_id, p_pin);
  select * into g from lo_games where id = p_game for update;
  if g.id is null or g.estado <> 'votar' or g.ronda <> p_ronda then raise exception 'La votación ya se ha cerrado'; end if;
  if not exists (select 1 from lo_players where game_id = g.id and player_id = p_id and dentro and muerto is null) then raise exception 'Los muertos no votan'; end if;
  if p_a = p_id or not exists (select 1 from lo_players where game_id = g.id and player_id = p_a and dentro and muerto is null) then raise exception 'A esa persona no se la puede votar'; end if;
  insert into lo_votos(game_id, ronda, player_id, a) values (g.id, g.ronda, p_id, p_a) on conflict (game_id, ronda, player_id) do update set a = excluded.a;
  if (select count(*) from lo_votos where game_id = g.id and ronda = g.ronda) >= (select count(*) from lo_players where game_id = g.id and dentro and muerto is null) then perform lo_recuento(g.id); end if;
  update lo_games set v = v + 1, changed_at = now() where id = g.id;
end $$;

-- El mando. p_que: opciones, empezar, avisar, votar, cerrar, noche, otra, anular. p_v: la versión de la partida (gv) que tenía delante,
-- para que dos toques seguidos no hagan la misma cosa dos veces.
create or replace function lobo_mando(p_id int, p_pin text, p_game bigint, p_que text, p_v int, p_arg json default null) returns void language plpgsql security definer set search_path = public as $$
declare me players; g lo_games; n int; nuevo bigint; r record;
begin
  me := tp_auth(p_id, p_pin);
  select * into g from lo_games where id = p_game for update;
  if g.id is null or not lo_mando(g, me) then raise exception 'Eso solo puede hacerlo quien lleva la partida'; end if;
  if g.v <> p_v and p_que in ('votar', 'noche', 'otra') then return; end if;
  if p_que = 'opciones' and g.estado = 'sala' then
    update lo_games set quiere = least(4, greatest(0, coalesce((p_arg->>'quiere')::int, quiere))), bruja = coalesce((p_arg->>'bruja')::boolean, bruja), cazador = coalesce((p_arg->>'cazador')::boolean, cazador) where id = g.id;
  elsif p_que = 'empezar' and g.estado = 'sala' then
    select count(*) into n from lo_players where game_id = g.id and dentro;
    if n < 5 then raise exception 'Hacen falta al menos 5 personas'; end if;
    select * into r from lo_reparto(g, n);
    update lo_players p set rol = case when o <= r.lobo then 'lobo' when o <= r.lobo + 1 then 'vidente' when o <= r.lobo + 1 + r.bruja then 'bruja' when o <= r.lobo + 1 + r.bruja + r.cazador then 'cazador' else 'aldeano' end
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
      insert into lo_games(host, quiere, bruja, cazador) values (g.host, g.quiere, g.bruja, g.cazador) returning id into nuevo;
    exception when unique_violation then return; end;
    insert into lo_players(game_id, player_id, at) select nuevo, player_id, at from lo_players where game_id = g.id and dentro;
  elsif p_que = 'anular' and g.estado not in ('fin', 'nula') then update lo_games set estado = 'nula' where id = g.id;
  else return; end if;
  update lo_games set v = v + 1, changed_at = now() where id = g.id;
end $$;

revoke all on function lo_abierto(players), lo_mando(lo_games, players), lo_reparto(lo_games, int), lo_tarea(lo_players), lo_acabar(bigint, text), lo_anochecer(bigint), lo_seguir(bigint, text), lo_amanecer(bigint), lo_fijar(bigint, int), lo_mira_noche(bigint), lo_reloj(bigint), lo_recuento(bigint) from public, anon, authenticated;
revoke all on function get_lobo(int, text, bigint, int), lobo_abrir(int, text), lobo_entrar(int, text, bigint), lobo_salir(int, text, bigint, int), lobo_elige(int, text, bigint, int, int), lobo_bruja(int, text, bigint, int, boolean, int), lobo_dispara(int, text, bigint, int), lobo_voto(int, text, bigint, int, int), lobo_mando(int, text, bigint, text, int, json) from public;
grant execute on function get_lobo(int, text, bigint, int), lobo_abrir(int, text), lobo_entrar(int, text, bigint), lobo_salir(int, text, bigint, int), lobo_elige(int, text, bigint, int, int), lobo_bruja(int, text, bigint, int, boolean, int), lobo_dispara(int, text, bigint, int), lobo_voto(int, text, bigint, int, int), lobo_mando(int, text, bigint, text, int, json) to anon, authenticated;
