-- La liga y la copa del fútbol (la Piñampions). Encima de la 095, y como ella: sin procesos de fondo, y todo sale de la semilla secreta.
-- Cada persona es la capitana de un club. Cada día, a las mismas horas de Madrid:
--   14:56 a 21:00  la liga: los 14 clubes, todos contra todos (91 partidos, uno cada 4 minutos)
--   21:00          la previa: con los juegos ya cerrados, sale el cuadro con los ocho primeros
--   21:20 a 21:48  la copa: cuatro cuartos, dos semifinales y la final; los empates, a penaltis
--   21:48          la entrega de la copa. A las 21:52 ha acabado todo, antes de la gala de las 22:00. El resto del día, amistosos.
-- Empieza el día que diga app_config: insert into app_config values ('futbol_copa', '2026-12-28'); sin esa clave, el fútbol sigue como en la 095.
-- La hora de la copa se cambia con la clave futbol_copa_hora ('21:20' si no está): vale a partir de la próxima liga que empiece, y lo demás se mueve con ella.
-- Tiene que caer en un minuto múltiplo de 4, porque los partidos van de 4 en 4.
-- Hay dos apuestas largas, en la misma tabla de siempre: quién gana la liga (hasta que empieza) y quién gana la copa (de la previa al primer cuarto).
set local lock_timeout = '3s';

alter table futbol_bets drop constraint if exists futbol_bets_kind_check;
alter table futbol_bets add constraint futbol_bets_kind_check check (kind in ('gana', 'marcador', 'gol', 'liga', 'copa'));

-- Un renglón por día, para no echar las cuentas de la liga cada vez que alguien mira: lo va rellenando quien pasa por aquí.
-- Todo lo que hay se puede volver a calcular con la semilla. Los clubes van del 1 al 14, por orden de llegada a la app.
create table if not exists futbol_dia (
  dia date primary key,
  h bigint not null, -- el turno en que empieza la copa: queda fijado al empezar la liga
  res jsonb not null default '[]', -- los partidos de liga acabados, en orden: [goles, goles, [quién marca cada uno]]
  liga int, -- quién la gana
  cuartos int[], -- los ocho, por orden de partido
  cuotas numeric[], -- a cuánto se paga cada uno de esos ocho como campeón de copa
  semis int[], final int[], copa int
);
alter table futbol_dia enable row level security;
revoke all on futbol_dia from public, anon, authenticated;

-- Qué toca en cada turno. h: el turno en que empieza la copa ese día; la previa son los 5 de antes, y la liga, los 91 anteriores. j: el número de partido dentro de la liga (0 a 90) o de la copa (0 a 7)
create or replace function fb_fase(p_slot bigint) returns table(dia date, h bigint, comp text, j int) language sql stable as $$
  with d as (select (to_timestamp(p_slot * 240) at time zone 'Europe/Madrid')::date as dia),
  a as (select d.dia, coalesce((select x.h from futbol_dia x where x.dia = d.dia), ceil(extract(epoch from (d.dia + coalesce((select value from app_config where key = 'futbol_copa_hora'), '21:20')::time) at time zone 'Europe/Madrid') / 240)::bigint) as h from d),
  o as (select a.*, (p_slot - a.h)::int as o, exists (select 1 from app_config where key = 'futbol_copa' and a.dia >= value::date) as ya from a)
  select o.dia, o.h, case when not o.ya then null when o.o between -96 and -6 then 'liga' when o.o between -5 and -1 then 'previa' when o.o between 0 and 3 then 'cuartos'
    when o.o in (4, 5) then 'semis' when o.o = 6 then 'final' when o.o = 7 then 'gala' else 'amistoso' end,
    case when o.o between -96 and -6 then o.o + 96 when o.o between 0 and 7 then o.o end from o
$$;
create or replace function fb_esCopa(p_comp text) returns boolean language sql immutable as $$ select coalesce(p_comp in ('cuartos', 'semis', 'final'), false) $$;
-- En la copa se cierra un poco antes y se paga un poco después, para que quepan los penaltis
create or replace function fb_cierre(p_comp text) returns int language sql immutable as $$ select case when fb_esCopa(p_comp) then 80 else 95 end $$;
create or replace function fb_cobro(p_comp text) returns int language sql immutable as $$ select case when fb_esCopa(p_comp) then 222 else 210 end $$;

create or replace function fb_clubes() returns table(e int, quien int) language sql stable as $$
  select (row_number() over (order by id))::int, id from players where not hidden
$$;
create or replace function fb_dia(p_dia date) returns text language sql stable as $$ select value || ':dia' || p_dia from app_config where key = 'futbol_semilla' $$;
-- Cómo ha amanecido cada club: vale para toda la liga y la copa del día, y no se sabe hasta que empieza a jugar
create or replace function fb_forma(p_dia date, p_e int) returns float8 language sql stable as $$ select cr_azar(fb_dia(p_dia) || ':f' || p_e) $$;
create or replace function fb_orden(p_dia date) returns int[] language sql stable as $$ select array_agg(e order by md5(fb_dia(p_dia) || ':o' || e), e) from fb_clubes() $$;
-- El partido j de la liga: 13 jornadas de 7
create or replace function fb_par(o int[], j int) returns int[] language sql immutable as $$
  select case when j % 7 = 0 then array[o[14], o[1 + j / 7]] else array[o[1 + (j / 7 + j % 7) % 13], o[1 + (j / 7 - j % 7 + 13) % 13]] end
$$;

create or replace function fb_cruce(p_slot bigint) returns table(comp text, dia date, h bigint, j int, e1 int, e2 int) language sql stable as $$
  with f as materialized (select * from fb_fase(p_slot)),
  p as (select case when f.comp = 'liga' then fb_par(fb_orden(f.dia), f.j)
      when f.comp = 'amistoso' then (select array_agg(x.e) from (select c.e from fb_clubes() c order by md5(fb_semilla(p_slot) || ':c' || c.e) limit 2) x)
      when fb_esCopa(f.comp) then (select case f.comp when 'cuartos' then d.cuartos[2 * f.j + 1 : 2 * f.j + 2] when 'semis' then d.semis[2 * (f.j - 4) + 1 : 2 * (f.j - 4) + 2] else d.final end from futbol_dia d where d.dia = f.dia) end as e from f)
  select f.comp, f.dia, f.h, f.j, p.e[1], p.e[2] from f, p
$$;

-- Quién juega: como en la 095, y con los dos capitanes de delanteros. Sus clubes traen la forma del día; en los amistosos, cada cual la suya
create or replace function fb_equipos(p_slot bigint) returns table(n int, quien int, eq int, f float8, s float8) language sql stable as $$
  with k as materialized (select fb_semilla(p_slot) as s), c as materialized (select * from fb_cruce(p_slot)),
  cap as materialized (select x.n, b.quien, case when c.comp <> 'amistoso' then fb_forma(c.dia, x.e) end as f from c, lateral (values (5, c.e1), (10, c.e2)) x(n, e) join fb_clubes() b on b.e = x.e),
  e as (select p.id, (row_number() over (order by md5(k.s || ':q' || p.id), p.id))::int as n from players p, k where not p.hidden and not exists (select 1 from cap where cap.quien = p.id)),
  t as (select e.n + case when e.n > 4 and exists (select 1 from cap) then 1 else 0 end as n, e.id, null::float8 as f from e where e.n <= case when exists (select 1 from cap) then 8 else 10 end union all select cap.n, cap.quien, cap.f from cap),
  x as (select t.n, t.id, 1 + (t.n - 1) / 5 as eq, coalesce(t.f, cr_azar(k.s || ':f' || t.n)) as f from t, k),
  w as (select x.*, (array[0.06, 0.55, 1, 1, 1.9])[1 + (x.n - 1) % 5] * exp(1.2 * (x.f - 0.5)) as w from x)
  select w.n, w.id, w.eq, w.f, w.w / sum(w.w) over (partition by w.eq) from w order by 1
$$;

-- Los marcadores posibles según lo que un equipo le saca al otro
create or replace function fb_goles(d float8) returns table(a int, b int, p float8) language sql immutable as $$
  with x as (select i, j, power(1.95 * exp(d), i) / factorial(i)::float8 * power(1.95 * exp(-d), j) / factorial(j)::float8 as p from generate_series(0, 5) i, generate_series(0, 5) j where i + j <= 7)
  select i, j, p / sum(p) over () from x
$$;
-- En la copa solo cuenta cómo ha amanecido el club: así se sabe desde la previa lo que vale cada uno
create or replace function fb_ventaja(p_dia date, a int, b int) returns float8 language sql stable as $$ select 0.65 * (fb_forma(p_dia, a) - fb_forma(p_dia, b)) $$;
create or replace function fb_marcadores(p_slot bigint) returns table(a int, b int, p float8) language sql stable as $$
  with c as materialized (select * from fb_cruce(p_slot)),
  d as materialized (select case when fb_esCopa(c.comp) then fb_ventaja(c.dia, c.e1, c.e2)
    else (select 1.9 * (avg(f) filter (where eq = 1) - avg(f) filter (where eq = 2)) from fb_equipos(p_slot)) + case when c.comp = 'liga' then 0.4 * fb_ventaja(c.dia, c.e1, c.e2) else 0 end end as d from c)
  select g.a, g.b, g.p from d, lateral fb_goles(d.d) g
$$;

-- Quién se lleva el partido: 1, 2 o 0 si empatan. En la copa no hay empates: se tiran penaltis y cada uno pasa la mitad de las veces
create or replace function fb_gana(p_slot bigint, ga int, gb int) returns int language sql stable as $$
  select case when ga > gb then 1 when ga < gb then 2 when fb_esCopa((select comp from fb_fase(p_slot))) then case when cr_azar(fb_semilla(p_slot) || ':p') < 0.5 then 1 else 2 end else 0 end
$$;

create or replace function fb_cuotas(p_slot bigint) returns table(kind text, a int, b int, odds numeric) language sql stable as $$
  with m as materialized (select * from fb_marcadores(p_slot)), c as materialized (select fb_esCopa(comp) as copa from fb_fase(p_slot)),
  g as (select m.a, m.b, sum(m.p) as p from m group by grouping sets ((m.a), (m.b))),
  r as (select sum(m.p) filter (where m.a > m.b) as p1, sum(m.p) filter (where m.a < m.b) as p2, sum(m.p) filter (where m.a = m.b) as p0 from m)
  select 'gana', x.q, null::int, cr_cuota(x.p) from r, c, lateral (values (0, case when not c.copa then r.p0 end), (1, r.p1 + case when c.copa then r.p0 / 2 else 0 end), (2, r.p2 + case when c.copa then r.p0 / 2 else 0 end)) x(q, p)
  union all select 'marcador', m.a, m.b, cr_cuota(m.p) from m
  union all select 'gol', e.n, null, cr_cuota(1 - (select sum(g.p * power(1 - e.s, coalesce(g.a, g.b))) from g where case e.eq when 1 then g.b is null else g.a is null end)) from fb_equipos(p_slot) e
$$;

-- La clasificación, del primero al último. Desempatan la diferencia de goles, los goles a favor y, si hace falta, el sorteo del día
create or replace function fb_tabla(p_dia date) returns table(pos int, e int, pj int, g int, x int, p int, gf int, gc int, pts int) language sql stable as $$
  with o as materialized (select fb_orden(p_dia) as o),
  r as (select fb_par(o.o, (y.i - 1)::int) as par, (y.v->>0)::int as a, (y.v->>1)::int as b from o, futbol_dia d, lateral jsonb_array_elements(d.res) with ordinality y(v, i) where d.dia = p_dia),
  l as (select par[1] as e, a as gf, b as gc from r union all select par[2], b, a from r),
  s as (select c.e, count(l.e)::int as pj, count(*) filter (where l.gf > l.gc)::int as g, count(*) filter (where l.gf = l.gc)::int as x, count(*) filter (where l.gf < l.gc)::int as p, coalesce(sum(l.gf), 0)::int as gf, coalesce(sum(l.gc), 0)::int as gc from fb_clubes() c left join l on l.e = c.e group by c.e)
  select (row_number() over (order by 3 * s.g + s.x desc, s.gf - s.gc desc, s.gf desc, array_position(o.o, s.e)))::int, s.*, 3 * s.g + s.x from s, o
$$;

-- A cuánto se paga cada uno de los ocho como campeón: la cuenta exacta del cuadro
create or replace function fb_cuotas_copa(p_dia date, q int[]) returns numeric[] language sql stable as $$
  with p as materialized (select i, j, (select sum(case when g.a > g.b then g.p when g.a = g.b then g.p / 2 else 0 end) from fb_goles(fb_ventaja(p_dia, q[i], q[j])) g) as p from generate_series(1, 8) i, generate_series(1, 8) j where i <> j),
  c as materialized (select i, p from p where (i - 1) / 2 = (j - 1) / 2),
  s as materialized (select p.i, c.p * sum(p.p * r.p) as p from p join c on c.i = p.i join c r on r.i = p.j where (p.i - 1) / 4 = (p.j - 1) / 4 and (p.i - 1) / 2 <> (p.j - 1) / 2 group by p.i, c.p),
  f as (select p.i, s.p * sum(p.p * r.p) as p from p join s on s.i = p.i join s r on r.i = p.j where (p.i - 1) / 4 <> (p.j - 1) / 4 group by p.i, s.p)
  select array_agg(cr_cuota(f.p) order by f.i) from f
$$;

-- Pone al día el renglón de hoy (y el de cualquier día con apuestas sin pagar): los partidos de liga que hayan acabado y cómo va el cuadro
create or replace function fb_al_dia() returns void language plpgsql security definer set search_path = public as $$
declare v bigint := floor(extract(epoch from now()) / 240); x record; d futbol_dia; q int[]; n int; hay int;
begin
  for x in select distinct f.dia, f.h from (select v as slot union select b.slot from futbol_bets b where b.payout is null and b.slot <= v) s, lateral fb_fase(s.slot) f where f.comp is not null and v > f.h - 96 loop
    n := least(91, v - (x.h - 96))::int;
    select * into d from futbol_dia where dia = x.dia;
    if found and jsonb_array_length(d.res) >= n and (n < 91 or d.cuartos is not null) and (v < x.h + 4 or d.semis is not null) and (v < x.h + 6 or d.final is not null) and (v < x.h + 7 or d.copa is not null) then continue; end if;
    perform pg_advisory_xact_lock(724019); -- de uno en uno; quien espera se lo encuentra hecho
    insert into futbol_dia(dia, h) values (x.dia, x.h) on conflict do nothing;
    select * into d from futbol_dia where dia = x.dia; hay := jsonb_array_length(d.res);
    if hay < n then
      update futbol_dia set res = res || (select jsonb_agg(jsonb_build_array(cardinality(r.a), cardinality(r.b), (select coalesce(jsonb_agg(e.quien), '[]') from unnest(r.a || r.b) y(n) join fb_equipos(s) e on e.n = y.n)) order by s) from generate_series(x.h - 96 + hay, x.h - 97 + n) s, lateral fb_resultado(s) r) where dia = x.dia;
    end if;
    if n = 91 and d.cuartos is null then
      select array[t[1], t[8], t[4], t[5], t[2], t[7], t[3], t[6]] into q from (select array_agg(e order by pos) as t from fb_tabla(x.dia)) y;
      update futbol_dia set liga = q[1], cuartos = q, cuotas = fb_cuotas_copa(x.dia, q) where dia = x.dia;
    end if;
    if v >= x.h + 4 and d.semis is null then update futbol_dia set semis = (select array_agg(pasa order by s) from generate_series(x.h, x.h + 3) s, lateral fb_pasa(s) pasa) where dia = x.dia; end if;
    if v >= x.h + 6 and d.final is null then update futbol_dia set final = (select array_agg(pasa order by s) from generate_series(x.h + 4, x.h + 5) s, lateral fb_pasa(s) pasa) where dia = x.dia; end if;
    if v >= x.h + 7 and d.copa is null then update futbol_dia set copa = fb_pasa(x.h + 6) where dia = x.dia; end if;
  end loop;
end $$;
-- El club que pasa la eliminatoria de un turno
create or replace function fb_pasa(p_slot bigint) returns int language sql stable as $$
  select case fb_gana(p_slot, cardinality(r.a), cardinality(r.b)) when 1 then c.e1 else c.e2 end from fb_resultado(p_slot) r, fb_cruce(p_slot) c
$$;

create or replace function fb_pagar() returns void language plpgsql security definer set search_path = public as $$
declare v bigint := floor(extract(epoch from now()) / 240);
begin
  if not exists (select 1 from futbol_bets where payout is null and slot <= v) then return; end if;
  with v as (select b.id, b.slot, b.kind, f.dia from futbol_bets b, lateral fb_fase(b.slot) f where b.payout is null and b.slot <= v and now() >= fb_hora(b.slot, case when b.kind in ('liga', 'copa') then 8 else fb_cobro(f.comp) end) order by b.id for update of b skip locked),
  o as (select s.slot, r.a, r.b, cardinality(r.a) as ga, cardinality(r.b) as gb, fb_gana(s.slot, cardinality(r.a), cardinality(r.b)) as gana from (select distinct slot from v where kind not in ('liga', 'copa')) s, lateral fb_resultado(s.slot) r),
  a as (select v.id, case b.kind when 'gana' then b.a = o.gana when 'marcador' then b.a = o.ga and b.b = o.gb when 'gol' then b.a = any(o.a || o.b) when 'liga' then b.a = d.liga else b.a = d.copa end as si
    from v join futbol_bets b on b.id = v.id left join o on o.slot = v.slot left join futbol_dia d on d.dia = v.dia),
  c as (update futbol_bets x set payout = case when a.si then cr_premio(x.stake, x.odds, x.regalo) else 0 end from a where x.id = a.id and a.si is not null returning x.id, x.player_id, x.slot, x.payout)
  insert into casino_mov(player_id, what, amount, detail) select player_id, 'futbol', payout, jsonb_build_object('c', slot, 'bet', id) from c where payout > 0;
end $$;

create or replace function fb_apuestas(p_slot bigint, p_id int) returns json language sql stable as $$
  select coalesce(json_agg(json_build_object('who', player_id, 'kind', kind, 'a', a, 'b', b, 'stake', stake, 'odds', odds, 'regalo', regalo) order by id), '[]'::json) from futbol_bets where slot = p_slot and (not prueba or player_id = p_id)
$$;
-- El cuadro de un día. res: los partidos de copa acabados, [goles, goles, quién pasa]
create or replace function fb_cuadro(p_dia date, p_id int) returns json language sql stable as $$
  select json_build_object('dia', d.dia, 'h', d.h, 'cuartos', d.cuartos, 'cuotas', d.cuotas, 'liga', d.liga, 'copa', d.copa, 'cierra', fb_hora(d.h, 80), 'apuestas', fb_apuestas(d.h + 7, p_id),
    'res', (select coalesce(json_agg(json_build_array(cardinality(r.a), cardinality(r.b), fb_pasa(s)) order by s), '[]'::json) from generate_series(d.h, d.h + 6) s, lateral fb_resultado(s) r where now() >= fb_hora(s, 222)))
  from futbol_dia d where d.dia = p_dia and d.cuartos is not null
$$;

-- Lo del turno de ahora. En la previa y en la entrega de la copa no hay partido: llega el cuadro y nada más
create or replace function get_estadio(p_id int, p_pin text) returns json language plpgsql volatile security definer set search_path = public set jit = off as $$
declare me players; s bigint; t timestamptz := clock_timestamp(); cerrado boolean; c record; hay boolean;
begin
  me := tp_auth(p_id, p_pin);
  if not fb_abierto(me) then return json_build_object('on', false); end if;
  s := floor(extract(epoch from t) / 240);
  select * into c from fb_fase(s);
  if c.comp is not null then perform fb_al_dia(); end if;
  perform fb_pagar();
  select * into c from fb_cruce(s); cerrado := t >= fb_hora(s, fb_cierre(c.comp)); hay := c.comp is null or c.comp not in ('previa', 'gala');
  return (with q as materialized (select * from fb_cuotas(s) where hay), e as materialized (select * from fb_equipos(s) where hay)
    select json_build_object('on', true, 'now', clock_timestamp(), 'slot', s, 'abre', fb_hora(s, 0), 'quedan', cr_quedan(p_id),
      'comp', c.comp, 'j', c.j, 'h', c.h, 'eq', case when c.e1 is not null then array[c.e1, c.e2] end, 'clubes', case when c.comp is not null then (select json_agg(quien order by x.e) from fb_clubes() x) end,
      'cuadro', case when c.comp in ('previa', 'cuartos', 'semis', 'final', 'gala') then fb_cuadro(c.dia, p_id) end,
      'juegan', (select json_agg(json_build_object('n', e.n, 'quien', e.quien, 'f', 1 + floor(e.f * 5), 'gol', (select odds from q where kind = 'gol' and a = e.n)) order by e.n) from e),
      'gana', (select json_agg(odds order by a) from q where kind = 'gana'), -- empate (null en la copa), primero, segundo
      'marcadores', (select json_agg(json_build_array(a, b, odds) order by a, b) from q where kind = 'marcador'),
      'apuestas', fb_apuestas(s, p_id),
      'res', case when cerrado and hay then (select json_build_object('a', r.a, 'b', r.b, 'pasa', case when fb_esCopa(c.comp) then fb_gana(s, cardinality(r.a), cardinality(r.b)) end, 'semilla', floor(cr_azar(fb_semilla(s) || ':dibujo') * 2147483647)::bigint) from fb_resultado(s) r) end,
      'ultimos', (select coalesce(json_agg(json_build_array(x, cardinality(r.a), cardinality(r.b), y.e1, y.e2, fb_gana(x, cardinality(r.a), cardinality(r.b))) order by x desc), '[]'::json) from generate_series(s - 4, s - 1) x, lateral fb_cruce(x) y, lateral fb_resultado(x) r where y.comp is null or y.comp not in ('previa', 'gala')),
      'mias', (select coalesce(json_agg(json_build_object('slot', x.slot, 'kind', x.kind, 'stake', x.stake, 'payout', x.payout, 'a', x.a, 'b', x.b, 'quien', x.quien, 'eq', x.eq, 'copa', x.copa) order by x.id desc), '[]'::json)
        from (select b.*, case when b.kind = 'gol' then (select z.quien from fb_equipos(b.slot) z where z.n = b.a) end as quien, y.eq, y.copa from futbol_bets b, lateral (select case when z.e1 is not null then array[z.e1, z.e2] end as eq, fb_esCopa(z.comp) as copa from fb_cruce(b.slot) z) y where b.player_id = p_id and b.payout is not null order by b.id desc limit 5) x)));
end $$;

-- Una app sin actualizar no sabe de clubes ni de penaltis: el día que empieza la liga deja de ver el fútbol hasta que se recarga
create or replace function get_futbol(p_id int, p_pin text) returns json language plpgsql volatile security definer set search_path = public set jit = off as $$
begin
  if (select comp from fb_fase(floor(extract(epoch from clock_timestamp()) / 240)::bigint)) is not null then perform tp_auth(p_id, p_pin); return json_build_object('on', false); end if;
  return get_estadio(p_id, p_pin);
end $$;

-- La pestaña de la liga: solo se pregunta al abrirla y cuando cambia el partido. Sale entera de los renglones guardados
create or replace function get_liga(p_id int, p_pin text) returns json language plpgsql volatile security definer set search_path = public set jit = off as $$
declare me players; c record; m record; v bigint := floor(extract(epoch from now()) / 240);
begin
  me := tp_auth(p_id, p_pin);
  select * into c from fb_fase(v);
  if not fb_abierto(me) or c.comp is null then return json_build_object('on', false); end if;
  perform fb_al_dia();
  -- la próxima liga en la que se puede apostar: la de hoy si no ha empezado, y si no la de mañana
  select f.* into m from fb_fase(case when v < c.h - 96 then c.h else c.h + 360 end) f;
  return json_build_object('on', true, 'now', clock_timestamp(), 'dia', c.dia, 'h', c.h, 'slot', v, 'clubes', (select json_agg(quien order by e) from fb_clubes()),
    'pares', (select json_agg(fb_par(o, i) order by i) from fb_orden(c.dia) o, generate_series(0, 90) i),
    'res', (select coalesce(jsonb_agg(jsonb_build_array(x.v->0, x.v->1) order by i), '[]') from futbol_dia d, lateral jsonb_array_elements(d.res) with ordinality x(v, i) where d.dia = c.dia),
    'tabla', (select json_agg(json_build_array(t.e, t.pj, t.g, t.x, t.p, t.gf, t.gc, t.pts) order by t.pos) from fb_tabla(c.dia) t),
    'goles', (select coalesce(json_agg(json_build_array(g.quien, g.n) order by g.n desc, g.quien), '[]') from (select y.q::int as quien, count(*) as n from futbol_dia d, lateral jsonb_array_elements(d.res) r, lateral jsonb_array_elements_text(r->2) y(q) where d.dia = c.dia group by 1 order by 2 desc, 1 limit 5) g),
    'cuadro', fb_cuadro(c.dia, p_id),
    'larga', json_build_object('slot', m.h - 5, 'dia', m.dia, 'cierra', fb_hora(m.h - 96, 0), 'cuota', cr_cuota(1.0 / (select count(*) from fb_clubes())), 'apuestas', fb_apuestas(m.h - 5, p_id)),
    'enjuego', case when v >= c.h - 96 and v < c.h then fb_apuestas(c.h - 5, p_id) end, -- lo apostado a la liga que se está jugando
    'historia', (select coalesce(json_agg(json_build_array(d.dia, d.liga, d.copa) order by d.dia desc), '[]') from futbol_dia d where d.liga is not null));
end $$;

create or replace function futbol_apostar(p_id int, p_pin text, p_slot bigint, p_kind text, p_a int, p_b int, p_stake int) returns json
language plpgsql security definer set search_path = public set jit = off as $$
declare me players; c record; q numeric; v_b int := case when p_kind = 'marcador' then p_b end; tengo int; quedan int; t timestamptz;
begin
  me := tp_auth(p_id, p_pin);
  if not fb_abierto(me) then raise exception 'El fútbol todavía no ha abierto'; end if;
  if p_stake is null or p_stake < 10 or p_stake > 100 or p_stake % 10 <> 0 then raise exception 'Se apuesta de 10 a 100, de diez en diez'; end if;
  perform pg_advisory_xact_lock(724018, p_id); -- el mismo cerrojo que el resto del casino
  t := clock_timestamp(); select * into c from fb_fase(p_slot);
  if p_kind = 'liga' then
    if c.comp is null or p_slot <> c.h - 5 or t >= fb_hora(c.h - 96, 0) or t < fb_hora(c.h - 456, 0) then raise exception 'Ya no se admiten apuestas para esta liga'; end if;
    select cr_cuota(1.0 / count(*)) into q from fb_clubes() having bool_or(e = p_a);
  elsif p_kind = 'copa' then
    if c.comp is distinct from 'gala' or t < fb_hora(c.h - 5, 0) or t >= fb_hora(c.h, 80) then raise exception 'Ya no se admiten apuestas para esta copa'; end if;
    perform fb_al_dia(); select d.cuotas[array_position(d.cuartos, p_a)] into q from futbol_dia d where d.dia = c.dia;
  else
    if c.comp in ('previa', 'gala') or t < fb_hora(p_slot, 0) or t >= fb_hora(p_slot, fb_cierre(c.comp)) then raise exception 'Ya no se admiten apuestas en este partido'; end if;
    if fb_esCopa(c.comp) then perform fb_al_dia(); end if;
    select o.odds into q from fb_cuotas(p_slot) o where o.kind = p_kind and o.a = p_a and o.b is not distinct from v_b;
  end if;
  if q is null then raise exception 'Esa apuesta no se admite'; end if;
  if p_stake * q > 1000 then raise exception 'El premio máximo es de 1.000 piñitas: apuesta un poco menos'; end if;
  if (select count(*) from futbol_bets where slot = p_slot and player_id = p_id) >= 3 then raise exception 'Como mucho, 3 apuestas'; end if;
  if exists (select 1 from futbol_bets x where x.slot = p_slot and x.player_id = p_id and x.kind = p_kind and x.a = p_a and x.b is not distinct from v_b) then raise exception 'Esa ya la tienes apostada'; end if;
  tengo := tp_saldo(p_id);
  if tengo < p_stake then raise exception 'No te llegan las piñitas'; end if;
  quedan := cr_quedan(p_id);
  insert into futbol_bets(slot, player_id, prueba, kind, a, b, stake, odds, regalo) values (p_slot, p_id, me.hidden, p_kind, p_a, v_b, p_stake, q, quedan > 0);
  insert into casino_mov(player_id, what, amount, detail) values (p_id, 'futbol', -p_stake, jsonb_build_object('c', p_slot));
  return json_build_object('odds', q, 'saldo', tengo - p_stake, 'quedan', greatest(0, quedan - 1), 'apuestas', fb_apuestas(p_slot, p_id));
end $$;

-- Como en la 095, y con get_estadio en la lista
create or replace function get_varios(p_id int, p_pin text, p_que text[]) returns json
language plpgsql volatile security definer set search_path = public set jit = off as $$
declare f text; j json; ks text[] := '{}'; vs json[] := '{}';
begin
  perform tp_auth(p_id, p_pin);
  foreach f in array array['get_today', 'get_teaser', 'get_live', 'get_board', 'get_messages', 'get_reactions', 'get_trophy_stats', 'get_medal_stats',
    'get_quien', 'get_salon', 'get_marcas', 'get_mission', 'get_frase', 'get_casino', 'get_carreras', 'get_futbol', 'get_estadio'] loop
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

revoke all on function fb_fase(bigint), fb_esCopa(text), fb_cierre(text), fb_cobro(text), fb_clubes(), fb_dia(date), fb_forma(date, int), fb_orden(date), fb_par(int[], int), fb_cruce(bigint), fb_equipos(bigint), fb_goles(float8),
  fb_ventaja(date, int, int), fb_marcadores(bigint), fb_gana(bigint, int, int), fb_cuotas(bigint), fb_tabla(date), fb_cuotas_copa(date, int[]), fb_al_dia(), fb_pasa(bigint), fb_pagar(), fb_apuestas(bigint, int), fb_cuadro(date, int) from public, anon, authenticated;
revoke all on function get_estadio(int, text), get_liga(int, text) from public;
grant execute on function get_estadio(int, text), get_liga(int, text) to anon, authenticated;
