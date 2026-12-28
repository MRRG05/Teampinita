-- El casino vivo: lo que va pasando en las mesas, el golpe del día, cómo va hoy cada uno y el doble o nada de la tragaperras.
-- Se abre solo: app_config 'casino_vivo' = fecha y hora. Hasta entonces solo lo ve «Modo pruebas». Se esconde borrando la clave.
-- No cambia lo que paga nada. El doble o nada es a cara o cruz: de media no crea ni quita piñitas. Va en filas aparte (what = 'doble'),
-- que el saldo ya suma en «mesas» y que no cuentan ni para el bote de la ruleta ni para las tiradas del día.
-- Necesita la 092 (tp_saldo) y la 093. Se puede volver a aplicar entera.
-- El Gran Premio lleva sus apuestas en gp_bets: la 141 redefine cv_jugadas y cv_json para contarlas. Si se vuelve a aplicar esta, detrás va la 141.
set local lock_timeout = '3s';

create or replace function cv_abierto(p_player int) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from app_config where key = 'casino_vivo' and (now() >= value::timestamptz or (select hidden from players where id = p_player)))
$$;

-- Lo jugado en el día de juego que va corriendo, ya acabado: una fila por jugada. n: lo que se ha ganado o perdido con ella.
-- Una mano de blackjack no sale hasta que la banca enseña (detail), y de carreras y fútbol solo salen las apuestas acertadas.
-- suelta: cuenta para el golpe del día. Ni el bote, que ya tiene su fiesta, ni el póker, que apunta la partida entera de una vez.
create or replace function cv_jugadas() returns table(id bigint, who int, juego text, what text, n int, at timestamptz, suelta boolean)
language sql stable security definer set search_path = public set jit = off as $$
  select m.id, m.player_id, case m.what when 'tragaperras' then 'traga' when 'doble' then 'traga' when 'elfos' then 'poker' when 'carrera' then 'carreras' when 'bote' then 'ruleta' else m.what end, m.what,
    m.amount - coalesce(case m.what when 'carrera' then (select b.stake from carrera_bets b where b.id = (m.detail->>'bet')::bigint)
      when 'futbol' then (select b.stake from futbol_bets b where b.id = (m.detail->>'bet')::bigint) end, 0),
    m.created_at, m.what in ('ruleta', 'tragaperras', 'doble', 'blackjack', 'bingo', 'carrera', 'futbol')
  from casino_mov m join players p on p.id = m.player_id and not p.hidden
  where m.created_at >= tp_abre(tp_today())
    and (m.what in ('ruleta', 'tragaperras', 'doble', 'bote', 'poker', 'elfos', 'bingo') or (m.what = 'blackjack' and m.detail is not null) or (m.what in ('carrera', 'futbol') and m.detail ? 'bet'))
$$;

-- ¿Es esta jugada el golpe del día? Desde 100 piñitas y superando a todo lo de hoy. Dice a quién se le quita la corona (null si a nadie)
create or replace function cv_golpe(p_player int, p_mov bigint, p_n int) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r record;
begin
  if p_n < 100 or not cv_abierto(p_player) or (select hidden from players where id = p_player) then return null; end if;
  select j.who, j.n into r from cv_jugadas() j where j.suelta and j.n >= 100 and j.id <> p_mov order by j.n desc, j.id limit 1;
  if found and r.n >= p_n then return null; end if;
  return jsonb_build_object('antes', nullif(r.who, p_player));
end $$;

create or replace function cv_json(p_player int) returns json language sql stable security definer set search_path = public set jit = off as $$
  select case when cv_abierto(p_player) then (
    with j as materialized (select * from cv_jugadas()),
    a as (select *, sum(n) over w as va, count(*) filter (where n < 0) over w as corte from j where juego in ('ruleta', 'traga', 'blackjack') and what not in ('bote', 'doble') window w as (partition by who, juego order by id)),
    b as (select *, count(*) filter (where n > 0) over (partition by who, juego, corte order by id) as seguidas,
        coalesce(max(va) over w, 0) as alto, coalesce(min(va) over w, 0) as bajo from a window w as (partition by who, juego order by id rows between unbounded preceding and 1 preceding)),
    -- cada jugada da como mucho un aviso: el más gordo que le toque
    e as (select j.id, j.who, j.juego, j.at, case when j.what = 'bote' then 'bote' when j.n >= 200 then 'gana' when j.n <= -150 then 'pierde'
          when exists (select 1 from unnest('{300,500,1000}'::int[]) t where b.va >= t and b.alto < t) then 'bien'
          when exists (select 1 from unnest('{300,500,1000}'::int[]) t where b.va <= -t and b.bajo > -t) then 'mal'
          when j.n > 0 and b.seguidas = 4 then 'racha' end as tipo, j.n, b.va from j left join b on b.id = j.id),
    g as (select who, juego, n, at, id from j where suelta and n >= 100 order by n desc, id limit 1),
    -- las apuestas de carreras y fútbol, enteras (también las falladas) y solo cuando ya han acabado
    h as (select who, n from j where what not in ('carrera', 'futbol')
      union all select x.player_id, x.payout - x.stake from (select player_id, payout, stake, at from carrera_bets where not prueba union all select player_id, payout, stake, at from futbol_bets where not prueba) x
        join players p on p.id = x.player_id and not p.hidden where x.payout is not null and x.at >= tp_abre(tp_today()))
    select json_build_object(
      'golpe', (select json_build_object('who', who, 'juego', juego, 'n', n, 'at', at, 'antes', null) from g),
      'ult', (select coalesce(json_agg(json_build_object('id', id, 'who', who, 'juego', juego, 'tipo', tipo, 'n', case when tipo in ('bien', 'mal') then abs(va) when tipo = 'racha' then 4 else abs(n) end, 'at', at) order by id desc), '[]'::json)
        from (select * from e where tipo is not null order by id desc limit 12) x),
      'hoy', (select coalesce(json_agg(json_build_object('id', who, 'n', n)), '[]'::json) from (select who, sum(n)::int as n from h group by who) x))) end
$$;

-- Lo que queda sobre la mesa para doblar: lo ganado con la última tirada, o lo que llevas doblado. null si no hay nada.
-- Hasta 3 veces, con 500 como mucho cada vez, y dentro de los 10 minutos. Las mismas cuentas que DOBLES y DOBLE_MAX en Doble.jsx
create or replace function cv_doblable(p_player int) returns jsonb language sql stable security definer set search_path = public as $$
  select case when u.created_at > now() - interval '10 minutes' then case
      when u.what = 'tragaperras' and (u.detail->>'pays')::int > (u.detail->>'stake')::int and not u.detail ? 'ronda' and (u.detail->>'pays')::int <= 500 then jsonb_build_object('hay', (u.detail->>'pays')::int, 'van', 0)
      when u.what = 'doble' and (u.detail->>'gana')::boolean and (u.detail->>'van')::int < 3 and (u.detail->>'hay')::int <= 500 then jsonb_build_object('hay', (u.detail->>'hay')::int, 'van', (u.detail->>'van')::int) end end
  from (select what, detail, created_at from casino_mov where player_id = p_player and what in ('tragaperras', 'doble') order by id desc limit 1) u
$$;

create or replace function play_doble(p_id int, p_pin text, p_color text) returns json language plpgsql security definer set search_path = public as $$
declare u jsonb; hay int; c int; gana boolean; det jsonb; mov bigint;
begin
  perform tp_auth(p_id, p_pin);
  if not exists (select 1 from app_config where key = 'casino') then raise exception 'El casino está cerrado'; end if;
  if not cv_abierto(p_id) then raise exception 'El doble o nada aún no ha abierto'; end if;
  if p_color is null or p_color not in ('rojo', 'negro') then raise exception 'Elige roja o negra'; end if;
  perform pg_advisory_xact_lock(724018, p_id); -- el mismo cerrojo que el resto del casino
  u := cv_doblable(p_id);
  if u is null then raise exception 'Eso ya no se puede doblar'; end if;
  hay := (u->>'hay')::int;
  if hay > tp_saldo(p_id) then raise exception 'Ya te has gastado ese premio'; end if;
  c := bj_carta(); -- 0 a 51: picas, corazones, tréboles, diamantes
  gana := (p_color = 'rojo') = ((c / 13) % 2 = 1);
  det := jsonb_build_object('c', c, 'gana', gana, 'hay', case when gana then 2 * hay else 0 end, 'van', (u->>'van')::int + 1);
  insert into casino_mov(player_id, what, amount, detail) values (p_id, 'doble', case when gana then hay else -hay end, det) returning id into mov;
  if gana then det := det || jsonb_strip_nulls(jsonb_build_object('golpe', cv_golpe(p_id, mov, hay))); end if;
  return det::json;
end $$;

-- Las funciones que ya estaban se retocan sobre lo que haya puesto, sin copiarlas enteras: así no se pisa nada
do $$
declare f text; a text; b text;
begin
  f := pg_get_functiondef('get_casino(int, text)'::regprocedure);
  if position('cv_json' in f) = 0 then
    a := '''bote'', tp_bote_json(p_id),';
    if position(a in f) = 0 then raise exception 'get_casino no es como se esperaba'; end if;
    execute replace(f, a, '''vivo'', cv_json(p_id), ' || a);
  end if;

  f := pg_get_functiondef('spin_ruleta(int, text, jsonb)'::regprocedure);
  if position('cv_golpe' in f) = 0 then
    a := 'return json_build_object(''n'', n, ''stake'', tot, ''pays'', pays, ''bote'', bote);';
    if position(a in f) = 0 then raise exception 'spin_ruleta no es como se esperaba'; end if;
    execute replace(f, a, 'return json_build_object(''n'', n, ''stake'', tot, ''pays'', pays, ''bote'', bote, ''golpe'', cv_golpe(p_id, (select max(id) from casino_mov where player_id = p_id and what = ''ruleta''), pays - tot));');
  end if;

  f := pg_get_functiondef('play_tragaperras(int, text, int)'::regprocedure);
  if position('cv_golpe' in f) = 0 then
    a := 'return det::json;';
    if position(a in f) = 0 then raise exception 'play_tragaperras no es como se esperaba'; end if;
    execute replace(f, a, 'return (det || jsonb_strip_nulls(jsonb_build_object(''doble'', case when cv_abierto(p_id) and cv_doblable(p_id) is not null then true end,
    ''golpe'', cv_golpe(p_id, (select max(id) from casino_mov where player_id = p_id and what = ''tragaperras''), pays + coalesce(cofre, 0) - p_stake))))::json;');
  end if;
end $$;

revoke all on function cv_abierto(int), cv_jugadas(), cv_golpe(int, bigint, int), cv_json(int), cv_doblable(int) from public, anon, authenticated;
revoke all on function play_doble(int, text, text) from public;
grant execute on function play_doble(int, text, text) to anon, authenticated;
