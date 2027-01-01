-- Partidos de fútbol con apuestas en el casino: cada 4 minutos hay uno, cinco contra cinco con gente del grupo sacada a suertes, y todos ven el mismo.
-- Nada de esto toca la liga. Va como las carreras (060): sin procesos de fondo ni una fila por partido. Quién juega, las cuotas y los goles salen
-- siempre iguales de una semilla secreta y del número de partido (el minuto en que empieza entre 4), y el resultado no sale de aquí hasta que se
-- cierran las apuestas. Un móvil mirando hace 3 o 4 consultas por partido; si no mira nadie, no se calcula nada.
-- Se enciende con: insert into app_config values ('futbol', '2026-12-26 22:15+01'); antes de esa hora solo lo ve «Modo pruebas».
-- Se paga con filas what = 'futbol' en casino_mov, que tp_pinitas ya suma en «mesas». Necesita la 060 (cr_azar, cr_cuota, cr_premio) y la 092 (tp_saldo).
set local lock_timeout = '3s';

create table if not exists futbol_bets (
  id bigserial primary key,
  slot bigint not null, -- número de partido
  player_id int not null references players on delete cascade,
  prueba boolean not null default false, -- las de «Modo pruebas» no las ve el grupo
  kind text not null check (kind in ('gana', 'marcador', 'gol')),
  a int not null, -- gana: 1 o 2, el equipo, y 0 el empate; marcador: los goles del primero; gol: el dorsal (1 a 10)
  b int, -- marcador: los goles del segundo
  stake int not null check (stake between 10 and 100 and stake % 10 = 0),
  odds numeric not null,
  regalo boolean not null default false, -- como en las carreras: si acierta, cobra un 10 % más
  payout int, -- null hasta que acaba el partido
  at timestamptz not null default now()
);
create index if not exists futbol_bets_slot on futbol_bets(slot);
create index if not exists futbol_bets_quien on futbol_bets(player_id, id desc);
create index if not exists futbol_bets_vivas on futbol_bets(slot) where payout is null;
alter table futbol_bets enable row level security;
revoke all on futbol_bets from public, anon, authenticated;
revoke all on sequence futbol_bets_id_seq from public, anon, authenticated;
insert into app_config values ('futbol_semilla', gen_random_uuid()::text) on conflict do nothing;

-- Segundos desde que empieza el turno: se apuesta hasta el 95, se saca de centro en el 101 y a los 209 ha acabado. El turno dura 240.
-- (Las de aquí hasta fb_cuotas van sin «security definer» para que Postgres las funda en la consulta; solo las llaman las de abajo.)
create or replace function fb_hora(p_slot bigint, p_mas int) returns timestamptz language sql immutable as $$ select to_timestamp(p_slot * 240 + p_mas) $$;
create or replace function fb_semilla(p_slot bigint) returns text language sql stable as $$
  select value || ':' || p_slot from app_config where key = 'futbol_semilla'
$$;

-- Quién juega. n: 1 a 5, el primer equipo; 6 a 10, el segundo; y dentro de cada uno, portero, defensa, dos medios y delantero.
-- f: la forma con la que viene hoy, de 0 a 1. s: de cada gol de su equipo, la probabilidad de que lo meta él.
create or replace function fb_equipos(p_slot bigint) returns table(n int, quien int, eq int, f float8, s float8) language sql stable as $$
  with k as (select fb_semilla(p_slot) as s),
  e as (select p.id, (row_number() over (order by md5(k.s || ':q' || p.id), p.id))::int as n from players p, k where not p.hidden),
  x as (select e.n, e.id, 1 + (e.n - 1) / 5 as eq, cr_azar(k.s || ':f' || e.n) as f from e, k where e.n <= 10),
  w as (select x.*, (array[0.06, 0.55, 1, 1, 1.9])[1 + (x.n - 1) % 5] * exp(1.2 * (x.f - 0.5)) as w from x)
  select w.n, w.id, w.eq, w.f, w.w / sum(w.w) over (partition by w.eq) from w order by 1
$$;

-- Probabilidad de cada marcador, hasta 5 goles por equipo y 7 entre los dos. Marca más quien viene en mejor forma.
create or replace function fb_marcadores(p_slot bigint) returns table(a int, b int, p float8) language sql stable as $$
  with d as materialized (select 1.9 * (avg(f) filter (where eq = 1) - avg(f) filter (where eq = 2)) as d from fb_equipos(p_slot)),
  x as (select i, j, power(1.95 * exp(d), i) / factorial(i)::float8 * power(1.95 * exp(-d), j) / factorial(j)::float8 as p
    from d, generate_series(0, 5) i, generate_series(0, 5) j where i + j <= 7)
  select i, j, p / sum(p) over () from x
$$;

-- El resultado: el marcador y, por equipo, el dorsal de quien mete cada gol
create or replace function fb_resultado(p_slot bigint) returns table(a int[], b int[]) language sql stable as $$
  with k as materialized (select fb_semilla(p_slot) as s),
  m as (select x.a, x.b, sum(x.p) over (order by x.a, x.b) as hasta from fb_marcadores(p_slot) x),
  r as materialized (select m.a, m.b from m, k order by m.hasta < cr_azar(k.s || ':r'), m.a, m.b limit 1),
  e as materialized (select n, eq, sum(s) over (partition by eq order by n) as hasta from fb_equipos(p_slot)),
  g as (select q.eq, i, (select e.n from e where e.eq = q.eq order by e.hasta < cr_azar(k.s || ':g' || q.eq || ':' || i), e.n limit 1) as n
    from k, r, (values (1), (2)) q(eq), lateral generate_series(1, case q.eq when 1 then r.a else r.b end) i)
  select coalesce(array_agg(g.n order by g.i) filter (where g.eq = 1), '{}'), coalesce(array_agg(g.n order by g.i) filter (where g.eq = 2), '{}') from g
$$;

-- Cuotas, justas y con la misma cuenta que en las carreras: 1 / probabilidad, con tope de 100. null = no se admite, de tan seguro que es
create or replace function fb_cuotas(p_slot bigint) returns table(kind text, a int, b int, odds numeric) language sql stable as $$
  with m as materialized (select * from fb_marcadores(p_slot)),
  g as (select m.a, m.b, sum(m.p) as p from m group by grouping sets ((m.a), (m.b)))
  select 'gana', x.q, null::int, cr_cuota(sum(x.p)) from (select case when m.a > m.b then 1 when m.a < m.b then 2 else 0 end as q, m.p from m) x group by x.q
  union all select 'marcador', m.a, m.b, cr_cuota(m.p) from m
  union all select 'gol', e.n, null, cr_cuota(1 - (select sum(g.p * power(1 - e.s, coalesce(g.a, g.b))) from g where case e.eq when 1 then g.b is null else g.a is null end)) from fb_equipos(p_slot) e
$$;

create or replace function fb_abierto(me players) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from app_config where key = 'futbol' and (me.hidden or now() >= value::timestamptz))
$$;

-- Las 15 apuestas con regalo de cada día son las mismas para las carreras y el fútbol: con un juego más no se reparten más piñitas
create or replace function cr_quedan(p_id int) returns int language sql stable as $$
  select greatest(0, 15 - (select count(*) from carrera_bets where player_id = p_id and regalo and at > now() - interval '26 hours' and tp_dia(at) = tp_today())
    - (select count(*) from futbol_bets where player_id = p_id and regalo and at > now() - interval '26 hours' and tp_dia(at) = tp_today()))::int
$$;

-- Paga los partidos que ya han acabado. La llama cualquiera que mire; cada apuesta se paga una sola vez.
create or replace function fb_pagar() returns void language plpgsql security definer set search_path = public as $$
declare t bigint := floor((extract(epoch from now()) - 210) / 240); -- el último que ya ha terminado
begin
  if not exists (select 1 from futbol_bets where payout is null and slot <= t) then return; end if;
  with v as (select id, slot from futbol_bets where payout is null and slot <= t order by id for update skip locked),
  o as (select s.slot, r.a, r.b, cardinality(r.a) as ga, cardinality(r.b) as gb from (select distinct slot from v) s, lateral fb_resultado(s.slot) r),
  c as (update futbol_bets x set payout = case when case x.kind when 'gana' then x.a = case when o.ga > o.gb then 1 when o.ga < o.gb then 2 else 0 end
      when 'marcador' then x.a = o.ga and x.b = o.gb else x.a = any(o.a || o.b) end then cr_premio(x.stake, x.odds, x.regalo) else 0 end
    from v join o on o.slot = v.slot where x.id = v.id returning x.id, x.player_id, x.slot, x.payout)
  insert into casino_mov(player_id, what, amount, detail) select player_id, 'futbol', payout, jsonb_build_object('c', slot, 'bet', id) from c where payout > 0;
end $$;

-- Todo lo del partido del momento
create or replace function get_futbol(p_id int, p_pin text) returns json
language plpgsql volatile security definer set search_path = public set jit = off as $$
declare me players; s bigint; t timestamptz := clock_timestamp(); cerrado boolean;
begin
  me := tp_auth(p_id, p_pin);
  if not fb_abierto(me) then return json_build_object('on', false); end if;
  perform fb_pagar();
  s := floor(extract(epoch from t) / 240); cerrado := t >= fb_hora(s, 95);
  return (with q as materialized (select * from fb_cuotas(s))
    select json_build_object('on', true, 'now', clock_timestamp(), 'slot', s, 'abre', fb_hora(s, 0), 'quedan', cr_quedan(p_id),
      'juegan', (select json_agg(json_build_object('n', e.n, 'quien', e.quien, 'f', 1 + floor(e.f * 5), 'gol', (select odds from q where kind = 'gol' and a = e.n)) order by e.n) from fb_equipos(s) e),
      'gana', (select json_agg(odds order by a) from q where kind = 'gana'), -- empate, primero, segundo
      'marcadores', (select json_agg(json_build_array(a, b, odds) order by a, b) from q where kind = 'marcador'),
      'apuestas', (select coalesce(json_agg(json_build_object('who', player_id, 'kind', kind, 'a', a, 'b', b, 'stake', stake, 'odds', odds, 'regalo', regalo) order by id), '[]'::json) from futbol_bets where slot = s and (not prueba or player_id = p_id)),
      -- lo que no se puede saber hasta que no se apuesta más
      'res', case when cerrado then (select json_build_object('a', r.a, 'b', r.b, 'semilla', floor(cr_azar(fb_semilla(s) || ':dibujo') * 2147483647)::bigint) from fb_resultado(s) r) end,
      'ultimos', (select json_agg(json_build_array(x, cardinality(r.a), cardinality(r.b)) order by x desc) from generate_series(s - 4, s - 1) x, lateral fb_resultado(x) r),
      'mias', (select coalesce(json_agg(json_build_object('slot', x.slot, 'kind', x.kind, 'stake', x.stake, 'payout', x.payout, 'a', x.a, 'b', x.b, 'quien', x.quien) order by x.id desc), '[]'::json)
        from (select b.*, case when b.kind = 'gol' then (select e.quien from fb_equipos(b.slot) e where e.n = b.a) end as quien from futbol_bets b where b.player_id = p_id and b.payout is not null order by b.id desc limit 5) x)));
end $$;

-- Apostar: hasta 3 veces por partido, de 10 a 100 de diez en diez, y como mucho 1.000 de premio (sin contar el regalo). No se puede quitar.
create or replace function futbol_apostar(p_id int, p_pin text, p_slot bigint, p_kind text, p_a int, p_b int, p_stake int) returns json
language plpgsql security definer set search_path = public set jit = off as $$
declare me players; q numeric; v_b int := case when p_kind = 'marcador' then p_b end; tengo int; quedan int;
begin
  me := tp_auth(p_id, p_pin);
  if not fb_abierto(me) then raise exception 'El fútbol todavía no ha abierto'; end if;
  if p_stake is null or p_stake < 10 or p_stake > 100 or p_stake % 10 <> 0 then raise exception 'Se apuesta de 10 a 100, de diez en diez'; end if;
  perform pg_advisory_xact_lock(724018, p_id); -- el mismo cerrojo que el resto del casino
  if clock_timestamp() < fb_hora(p_slot, 0) or clock_timestamp() >= fb_hora(p_slot, 95) then raise exception 'Ya no se admiten apuestas en este partido'; end if;
  select c.odds into q from fb_cuotas(p_slot) c where c.kind = p_kind and c.a = p_a and c.b is not distinct from v_b;
  if q is null then raise exception 'Esa apuesta no se admite'; end if;
  if p_stake * q > 1000 then raise exception 'El premio máximo es de 1.000 piñitas: apuesta un poco menos'; end if;
  if (select count(*) from futbol_bets where slot = p_slot and player_id = p_id) >= 3 then raise exception 'Como mucho, 3 apuestas por partido'; end if;
  if exists (select 1 from futbol_bets x where x.slot = p_slot and x.player_id = p_id and x.kind = p_kind and x.a = p_a and x.b is not distinct from v_b) then raise exception 'Esa ya la tienes apostada'; end if;
  tengo := tp_saldo(p_id);
  if tengo < p_stake then raise exception 'No te llegan las piñitas'; end if;
  quedan := cr_quedan(p_id);
  insert into futbol_bets(slot, player_id, prueba, kind, a, b, stake, odds, regalo) values (p_slot, p_id, me.hidden, p_kind, p_a, v_b, p_stake, q, quedan > 0);
  insert into casino_mov(player_id, what, amount, detail) values (p_id, 'futbol', -p_stake, jsonb_build_object('c', p_slot));
  return json_build_object('odds', q, 'saldo', tengo - p_stake, 'quedan', greatest(0, quedan - 1),
    'apuestas', (select json_agg(json_build_object('who', player_id, 'kind', kind, 'a', a, 'b', b, 'stake', stake, 'odds', odds, 'regalo', regalo) order by id) from futbol_bets where slot = p_slot and (not prueba or player_id = p_id)));
end $$;

-- Al entrar en el casino, las carreras y el fútbol se preguntan juntos: con el fútbol no hay ni una petición más que antes. Lo demás, como en la 041
create or replace function get_varios(p_id int, p_pin text, p_que text[]) returns json
language plpgsql volatile security definer set search_path = public set jit = off as $$
declare f text; j json; ks text[] := '{}'; vs json[] := '{}';
begin
  perform tp_auth(p_id, p_pin);
  foreach f in array array['get_today', 'get_teaser', 'get_live', 'get_board', 'get_messages', 'get_reactions', 'get_trophy_stats', 'get_medal_stats',
    'get_quien', 'get_salon', 'get_marcas', 'get_mission', 'get_frase', 'get_casino', 'get_carreras', 'get_futbol'] loop
    if not (f = any(p_que)) then continue; end if;
    begin
      execute format('select public.%I($1, $2)', f) into j using p_id, p_pin;
      j := json_build_object('ok', j);
    exception when others then j := json_build_object('error', sqlerrm);
    end;
    ks := ks || f; vs := vs || j;
  end loop;
  return (select coalesce(json_object_agg(k, v), '{}'::json) from unnest(ks, vs) x(k, v));
end $$;

revoke all on function fb_hora(bigint, int), fb_semilla(bigint), fb_equipos(bigint), fb_marcadores(bigint), fb_resultado(bigint), fb_cuotas(bigint), fb_abierto(players), fb_pagar() from public, anon, authenticated;
revoke all on function get_futbol(int, text), futbol_apostar(int, text, bigint, text, int, int, int) from public;
grant execute on function get_futbol(int, text), futbol_apostar(int, text, bigint, text, int, int, int) to anon, authenticated;
