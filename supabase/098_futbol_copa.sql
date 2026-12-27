-- La liga y la copa del fútbol (la Piñampions). Encima de la 095, y como ella: sin procesos de fondo, y todo sale de la semilla secreta.
-- Cada persona es la capitana de un club, y el fútbol deja de estar siempre abierto: va por ciclos de tres noches, siempre a las 21:00 de Madrid.
--   Noches 1 y 2, de 21:00 a 21:16: la liga. Cuatro jornadas de 4 minutos cada noche, ocho en total. Los siete partidos de cada jornada van a la vez: se mira y se apuesta en el que se quiera.
--   Al acabar la segunda se sabe el cuadro de los ocho primeros: se puede entrar en el bote y apostar a los cuartos hasta la noche siguiente.
--   Noche 3, de 21:00 a 22:00: la copa. La previa; 21:04, los cuatro cuartos; 21:20, ruedas de prensa; 21:24, las semifinales; 21:32, más prensa; 21:36, el tercer puesto; 21:40, quien ha
--   quedado tercero y los dos finalistas, en la sala de prensa; 21:44, el cara a cara y la última llamada para el bote; 21:48, la final, que saca a las 21:49:26; 21:52, la entrega de la
--   copa; 21:56, la rueda de prensa del campeón y el pichichi. A las 22:00, la gala.
--   Esa misma noche, a las 22:00, se abre el mercado de fichajes, y cierra a las 18:00 del día siguiente, que es la noche 1 del ciclo que viene.
-- El resto del tiempo no hay partidos: quedan las repeticiones, que se piden de una en una.
-- El calendario sale entero de dos claves: insert into app_config values ('futbol_copa', 'AAAA-MM-DD'), ('futbol_ciclos', '2'). La primera es la primera noche de liga, y todo empieza la
-- noche de antes a las 22:00, cuando se abre el primer mercado y sale el anuncio; sin ella, el fútbol sigue como en la 095. La segunda, cuántos ciclos hay; sin ella no se acaba.
-- Las horas se cambian con las claves futbol_liga_hora y futbol_copa_hora ('21:00' si no están): valen a partir de la próxima liga que empiece, y tienen que caer en un minuto múltiplo de 4.
-- Un partido se nombra con su turno; los otros seis campos de la liga, con el turno más 10, 20… 60 millones. Así, semillas, cuotas y apuestas van igual en todos.
-- Hay dos apuestas largas, en la misma tabla de siempre: quién gana la liga (hasta que empieza) y el bote de la copa. El bote es de 20 piñitas por persona, a un club, y se lo
-- reparten quienes acierten el campeón: la casa no pone nada, y si nadie acierta se queda para la copa siguiente. Entrar pronto da más parte: 4 antes del primer cuarto, 2 antes de
-- la primera semifinal y 1 hasta que saca la final, que es justo lo que va subiendo la probabilidad de acertar.
-- Quien ha ganado la última copa lleva una copa junto a su cara en toda la app, y quien más goles ha marcado en el ciclo, una bota de oro (get_copa).
-- Y los equipos propios: el club de cada persona tiene nombre, escudo y camiseta a su gusto, y cuatro fichajes que duran. En el primer mercado se monta el equipo y no se roba.
-- Al cerrar cada uno, si a un club le falta gente o no ha fichado a nadie, ficha su segundo entrenador.
set local lock_timeout = '3s';

alter table futbol_bets drop constraint if exists futbol_bets_kind_check;
alter table futbol_bets add constraint futbol_bets_kind_check check (kind in ('gana', 'marcador', 'gol', 'liga', 'copa'));

-- Un renglón por ciclo, para no echar las cuentas cada vez que alguien mira: lo va rellenando quien pasa por aquí.
-- Todo lo que hay se puede volver a calcular con la semilla. Los clubes van del 1 al 14, por orden de llegada a la app.
create table if not exists futbol_dia (
  dia date primary key, -- el de la primera noche de liga
  l bigint not null, h bigint not null, -- los turnos en que empiezan la liga y la copa: quedan fijados al empezar la liga
  tele int, -- qué partido de la última jornada va en el campo principal: el de quien llega líder
  res jsonb not null default '[]', -- los partidos de liga acabados, en orden: [goles, goles, [quién marca cada uno]]
  liga int, -- quién la gana
  cuartos int[], -- los ocho, por orden de partido
  semis int[], tercero int[], final int[], copa int,
  rescopa jsonb not null default '[]', -- los de copa acabados: [goles, goles, [quién marca], qué club pasa]
  vivo jsonb, -- los siete campos de la jornada en marcha, una vez cerradas las apuestas: así solo se echa la cuenta una vez
  goles jsonb, pichichi int -- al acabar la copa: los goles de cada persona en todo el ciclo, y quién más
);
-- Lo que cada persona suelta antes de la copa. Sale en la previa y en las ruedas de prensa
create table if not exists futbol_piques (dia date, player_id int references players on delete cascade, txt text not null check (length(txt) <= 90), prueba boolean not null default false, primary key (dia, player_id));
alter table futbol_dia add column if not exists equipos jsonb, add column if not exists fuerza int[]; -- con equipos propios, los cinco de cada club ese día y las estrellas que suman: quedan fijados al empezar la liga
-- Los futbolistas inventados. pos: 0 portería, 1 defensa, 2 medio, 3 delantera. Los nombres están en src/futbolJugadores.js. Los 28 primeros salen repartidos
create table if not exists futbol_jug (id int primary key check (id > 1000), pos int not null, nivel int not null check (nivel between 1 and 5));
insert into futbol_jug values
  (1001, 0, 2), (1002, 0, 2), (1003, 0, 2), (1004, 0, 2), (1005, 0, 2), (1006, 0, 2), (1007, 0, 2), (1008, 0, 2), (1009, 0, 2), (1010, 0, 2), (1011, 0, 2), (1012, 0, 2), (1013, 0, 2), (1014, 0, 2), 
  (1015, 1, 2), (1016, 1, 2), (1017, 1, 2), (1018, 1, 2), (1019, 1, 2), (1020, 1, 2), (1021, 1, 2), (1022, 1, 2), (1023, 1, 2), (1024, 1, 2), (1025, 1, 2), (1026, 1, 2), (1027, 1, 2), (1028, 1, 2), 
  (1029, 2, 1), (1030, 3, 1), (1031, 2, 1), (1032, 1, 1), (1033, 3, 1), (1034, 0, 1), (1035, 2, 2), (1036, 3, 2), (1037, 3, 2), (1038, 2, 2), (1039, 0, 2), (1040, 1, 2), (1041, 3, 3), (1042, 2, 3), 
  (1043, 3, 3), (1044, 3, 3), (1045, 2, 3), (1046, 2, 3), (1047, 0, 3), (1048, 1, 3), (1049, 1, 3), (1050, 3, 3), (1051, 2, 3), (1052, 0, 3), (1053, 3, 4), (1054, 1, 4), (1055, 2, 4), (1056, 3, 4), 
  (1057, 2, 4), (1058, 1, 4), (1059, 2, 4), (1060, 0, 4), (1061, 3, 4), (1062, 2, 4), (1063, 1, 4), (1064, 0, 4), (1065, 3, 5), (1066, 0, 5), (1067, 2, 5), (1068, 1, 5), (1069, 3, 5), (1070, 2, 5), 
  (1071, 1, 5), (1072, 3, 5)
  on conflict (id) do update set pos = excluded.pos, nivel = excluded.nivel;
create table if not exists futbol_club (player_id int primary key references players on delete cascade, marca jsonb); -- marca: nombre, siglas, colores…; null, el de siempre
-- Quién juega en cada club, además de su capitana. jug: el número de alguien del grupo (que puede estar en varios clubes) o de un inventado (que solo está en uno)
create table if not exists futbol_ficha (player_id int references players on delete cascade, jug int, clausula int not null check (clausula between 100 and 500), primary key (player_id, jug));
create unique index if not exists futbol_ficha_uno on futbol_ficha (jug) where jug > 1000;
-- Cada fichaje. ventana: en cuál se hizo. de: a quién se le ha quitado, si no estaba libre. por: a quién sustituye
create table if not exists futbol_fichajes (id serial primary key, ventana int not null, player_id int references players on delete cascade, jug int not null, de int, por int, precio int not null, at timestamptz not null default now());
alter table futbol_fichajes add column if not exists segundo boolean not null default false; -- lo ha hecho el segundo entrenador, gratis
create table if not exists futbol_ventana_hecha (n int primary key, at timestamptz not null default now()); -- las ventanas cerradas en las que ya han pasado los segundos entrenadores
alter table futbol_jug enable row level security;
alter table futbol_club enable row level security;
alter table futbol_ficha enable row level security;
alter table futbol_fichajes enable row level security;
alter table futbol_ventana_hecha enable row level security;
revoke all on futbol_jug, futbol_club, futbol_ficha, futbol_fichajes, futbol_ventana_hecha from public, anon, authenticated;
alter table futbol_dia enable row level security;
alter table futbol_piques enable row level security;
revoke all on futbol_dia, futbol_piques from public, anon, authenticated;

create or replace function fb_hora(p_slot bigint, p_mas int) returns timestamptz language sql immutable as $$ select to_timestamp((p_slot % 10000000) * 240 + p_mas) $$;
-- En qué turno, contando desde que empieza la copa, va cada uno de sus ocho partidos: cuatro cuartos, dos semifinales, el tercer puesto y la final
create or replace function fb_copa_turno(i int) returns int language sql immutable as $$ select (array[1, 2, 3, 4, 6, 7, 9, 12])[i + 1] $$;
-- Qué partido de la jornada (0 a 6) se juega en el campo k. t: el que va en el principal
create or replace function fb_campo(k int, t int) returns int language sql immutable as $$ select case when k = 0 then t when k <= t then k - 1 else k end $$;

-- El turno en que cae una hora de app_config
create or replace function fb_a_turno(p_dia date, p_clave text, p_hora text) returns bigint language sql stable as $$
  select ceil(extract(epoch from (p_dia + coalesce((select value from app_config where key = p_clave), p_hora)::time) at time zone 'Europe/Madrid') / 240)::bigint
$$;
-- En qué turno, contando desde que empieza la liga, va cada una de sus ocho jornadas (0 a 7): cuatro la primera noche y cuatro la segunda, 360 turnos después. Y al revés
create or replace function fb_liga_turno(p_jor int) returns int language sql immutable as $$ select p_jor / 4 * 360 + p_jor % 4 $$;
create or replace function fb_jornada(p_turno int) returns int language sql immutable as $$ select case when p_turno between 0 and 3 then p_turno when p_turno between 360 and 363 then p_turno - 356 end $$;
-- Cuándo se abre el primer mercado: ahí empieza todo
create or replace function fb_estreno() returns timestamptz language sql stable as $$ select (value::date - 1 + time '22:00') at time zone 'Europe/Madrid' from app_config where key = 'futbol_copa' $$;
create or replace function fb_ciclos() returns int language sql stable as $$ select coalesce((select value::int from app_config where key = 'futbol_ciclos'), 1000) $$;
-- Qué toca en cada turno. dia: la primera noche de su ciclo. j: el número de partido dentro de la liga (0 a 55) o de la copa (0 a 7). comp: null si aún no ha llegado el estreno;
-- 'cerrado' si no se juega nada. Antes del primer ciclo y después del último, el que tenga más cerca
create or replace function fb_fase(p_slot bigint) returns table(dia date, l bigint, h bigint, comp text, j int) language sql stable as $$
  with g as (select (select value::date from app_config where key = 'futbol_copa') as ini, p_slot % 10000000 as s, (p_slot / 10000000)::int as k),
  d as (select g.*, coalesce(g.ini + 3 * least(greatest((to_timestamp(g.s * 240) at time zone 'Europe/Madrid')::date - g.ini, 0) / 3, fb_ciclos() - 1), (to_timestamp(g.s * 240) at time zone 'Europe/Madrid')::date) as dia from g),
  a as (select d.*, x.tele, coalesce(x.l, fb_a_turno(d.dia, 'futbol_liga_hora', '21:00')) as l, coalesce(x.h, fb_a_turno(d.dia + 2, 'futbol_copa_hora', '21:00')) as h from d left join futbol_dia x on x.dia = d.dia),
  o as (select a.*, fb_jornada((a.s - a.l)::int) as jo, (a.s - a.h)::int as oh, coalesce(to_timestamp(a.s * 240) >= fb_estreno(), false) as ya from a)
  select o.dia, o.l, o.h, case when not o.ya then null when o.jo is not null and o.k <= 6 then 'liga' when o.k > 0 then 'cerrado' when o.oh = 0 then 'previa' when o.oh between 1 and 4 then 'cuartos'
      when o.oh in (5, 8, 10, 11, 14) then 'prensa' when o.oh in (6, 7) then 'semis' when o.oh = 9 then 'tercero' when o.oh = 12 then 'final' when o.oh = 13 then 'gala' else 'cerrado' end,
    -- en el campo principal rueda siempre el mismo hueco del sorteo, y así van saliendo clubes distintos; en la última jornada, quien va líder
    case when o.jo is not null then 7 * o.jo + fb_campo(o.k, case when o.jo = 7 then coalesce(o.tele, 3) when o.jo = 6 then 0 else 3 end) when o.k = 0 then array_position(array[1, 2, 3, 4, 6, 7, 9, 12], o.oh) - 1 end from o
$$;
create or replace function fb_esCopa(p_comp text) returns boolean language sql immutable as $$ select coalesce(p_comp in ('cuartos', 'semis', 'tercero', 'final'), false) $$;
create or replace function fb_hayPartido(p_comp text) returns boolean language sql immutable as $$ select p_comp is null or p_comp in ('liga', 'cuartos', 'semis', 'tercero', 'final') $$;
-- En la copa se cierra un poco antes y se paga un poco después, para que quepan los penaltis
create or replace function fb_cierre(p_comp text) returns int language sql immutable as $$ select case when fb_esCopa(p_comp) then 80 else 95 end $$;
create or replace function fb_cobro(p_comp text) returns int language sql immutable as $$ select case when fb_esCopa(p_comp) then 222 else 210 end $$;

create or replace function fb_clubes() returns table(e int, quien int) language sql stable as $$
  select (row_number() over (order by id))::int, id from players where not hidden
$$;
create or replace function fb_dia(p_dia date) returns text language sql stable as $$ select value || ':dia' || p_dia from app_config where key = 'futbol_semilla' $$;
-- Cómo ha amanecido cada club: vale para toda la liga y la copa del ciclo, y no se sabe hasta que empieza a jugar
create or replace function fb_forma(p_dia date, p_e int) returns float8 language sql stable as $$ select cr_azar(fb_dia(p_dia) || ':f' || p_e) $$;
create or replace function fb_orden(p_dia date) returns int[] language sql stable as $$ select array_agg(e order by md5(fb_dia(p_dia) || ':o' || e), e) from fb_clubes() $$;
-- El partido j de la liga: jornadas de 7 (j = 7 * jornada + 0 a 6). Se juegan las ocho primeras de una vuelta, así que nadie repite rival
create or replace function fb_par(o int[], j int) returns int[] language sql immutable as $$
  select case when j % 7 = 0 then array[o[14], o[1 + j / 7]] else array[o[1 + (j / 7 + j % 7) % 13], o[1 + (j / 7 - j % 7 + 13) % 13]] end
$$;

create or replace function fb_cruce(p_slot bigint) returns table(comp text, dia date, l bigint, h bigint, j int, e1 int, e2 int) language sql stable as $$
  with f as materialized (select * from fb_fase(p_slot)),
  p as (select case when f.comp = 'liga' then fb_par(fb_orden(f.dia), f.j)
      when fb_esCopa(f.comp) then (select case f.comp when 'cuartos' then d.cuartos[2 * f.j + 1 : 2 * f.j + 2] when 'semis' then d.semis[2 * (f.j - 4) + 1 : 2 * (f.j - 4) + 2] when 'tercero' then d.tercero else d.final end from futbol_dia d where d.dia = f.dia) end as e from f)
  select f.comp, f.dia, f.l, f.h, f.j, p.e[1], p.e[2] from f, p
$$;

-- Las estrellas de cada cual: la gente del grupo, siempre tres; quien viene de la cantera (el número 1000) porque falta alguien, una
create or replace function fb_nivel(p_jug int) returns int language sql stable as $$ select case when p_jug < 1000 then 3 when p_jug = 1000 then 1 else (select nivel from futbol_jug where id = p_jug) end $$;
-- Los cinco de un club, de la portería a la delantera, que es siempre para quien lo capitanea. Los demás se colocan solos, según dónde juegue cada uno
create or replace function fb_once(p_id int) returns int[] language sql stable as $$
  select array_agg(x.jug order by x.pos, x.jug) || p_id from (select f.jug, coalesce(j.pos::float8, 1.5) as pos from futbol_ficha f left join futbol_jug j on j.id = f.jug where f.player_id = p_id
    union all select 1000, 1.6 from generate_series(1, 4 - (select count(*)::int from futbol_ficha where player_id = p_id))) x
$$;
create or replace function fb_estrellas(p_once int[]) returns int language sql stable as $$ select sum(fb_nivel(x))::int from unnest(p_once) x $$;
-- Quién juega: como en la 095, y con los dos capitanes de delanteros. Sus clubes traen la forma del día. Con equipos propios, los cinco de cada club
create or replace function fb_equipos(p_slot bigint) returns table(n int, quien int, eq int, f float8, s float8) language sql stable as $$
  with k as materialized (select fb_semilla(p_slot) as s), c as materialized (select * from fb_cruce(p_slot)),
  q as materialized (select d.equipos from futbol_dia d, c where d.dia = c.dia and c.e1 is not null and d.equipos is not null),
  cap as materialized (select x.n, b.quien, fb_forma(c.dia, x.e) as f from c, lateral (values (5, c.e1), (10, c.e2)) x(n, e) join fb_clubes() b on b.e = x.e),
  e as (select p.id, (row_number() over (order by md5(k.s || ':q' || p.id), p.id))::int as n from players p, k where not p.hidden and not exists (select 1 from cap where cap.quien = p.id) and not exists (select 1 from q)),
  t as (select e.n + case when e.n > 4 and exists (select 1 from cap) then 1 else 0 end as n, e.id, null::float8 as f from e where e.n <= case when exists (select 1 from cap) then 8 else 10 end
    union all select cap.n, cap.quien, cap.f from cap
    union all select z.b + i, (q.equipos->(z.e - 1)->>(i - 1))::int, null from q, c, lateral (values (0, c.e1), (5, c.e2)) z(b, e), generate_series(1, 4) i),
  x as (select t.n, t.id, 1 + (t.n - 1) / 5 as eq, coalesce(t.f, cr_azar(k.s || ':f' || t.n)) as f from t, k),
  w as (select x.*, (array[0.06, 0.55, 1, 1, 1.9])[1 + (x.n - 1) % 5] * exp(1.2 * (x.f - 0.5) + case when x.id < 1000 then 0 else 0.2 * (coalesce(j.nivel, 1) - 3) end) as w from x left join futbol_jug j on j.id = x.id)
  select w.n, w.id, w.eq, w.f, w.w / sum(w.w) over (partition by w.eq) from w order by 1
$$;

-- Los marcadores posibles según lo que un equipo le saca al otro
create or replace function fb_goles(d float8) returns table(a int, b int, p float8) language sql immutable as $$
  with x as (select i, j, power(1.95 * exp(d), i) / factorial(i)::float8 * power(1.95 * exp(-d), j) / factorial(j)::float8 as p from generate_series(0, 5) i, generate_series(0, 5) j where i + j <= 7)
  select i, j, p / sum(p) over () from x
$$;
-- En la copa solo cuenta cómo ha amanecido el club: así se sabe desde la previa lo que vale cada uno
-- Con equipos propios, también las estrellas: el mejor equipo posible pasa seis o siete de cada diez eliminatorias contra uno normal
create or replace function fb_fuerza(p_dia date, a int, b int) returns float8 language sql stable as $$
  select coalesce((select 0.06 * (d.fuerza[a] - d.fuerza[b]) from futbol_dia d where d.dia = p_dia), 0)
$$;
create or replace function fb_ventaja(p_dia date, a int, b int) returns float8 language sql stable as $$ select 0.65 * (fb_forma(p_dia, a) - fb_forma(p_dia, b)) + fb_fuerza(p_dia, a, b) $$;
create or replace function fb_marcadores(p_slot bigint) returns table(a int, b int, p float8) language sql stable as $$
  with c as materialized (select * from fb_cruce(p_slot)),
  d as materialized (select case when fb_esCopa(c.comp) then fb_ventaja(c.dia, c.e1, c.e2)
    else (select 1.9 * (avg(f) filter (where eq = 1) - avg(f) filter (where eq = 2)) from fb_equipos(p_slot)) + case when c.comp = 'liga' then 0.4 * fb_ventaja(c.dia, c.e1, c.e2) + 0.6 * fb_fuerza(c.dia, c.e1, c.e2) else 0 end end as d from c)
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

-- El club que pasa la eliminatoria de un turno
create or replace function fb_pasa(p_slot bigint) returns int language sql stable as $$
  select case fb_gana(p_slot, cardinality(r.a), cardinality(r.b)) when 1 then c.e1 else c.e2 end from fb_resultado(p_slot) r, fb_cruce(p_slot) c
$$;
-- Quién ha marcado en cada partido, uno detrás de otro
create or replace function fb_marcan(p_slot bigint, a int[], b int[]) returns jsonb language sql stable as $$
  select coalesce(jsonb_agg(e.quien order by y.i), '[]') from unnest(a || b) with ordinality y(n, i) join fb_equipos(p_slot) e on e.n = y.n
$$;
-- Los goles de cada persona en un día, con cualquier camiseta. Si empatan, por sorteo
create or replace function fb_goleo(p_dia date) returns table(quien int, n int) language sql stable as $$
  select y.q::int, count(*)::int from futbol_dia d, lateral (select r from jsonb_array_elements(d.res) r union all select r from jsonb_array_elements(d.rescopa) r) x, lateral jsonb_array_elements_text(x.r->2) y(q)
  where d.dia = p_dia group by 1 order by 2 desc, md5(fb_dia(p_dia) || ':z' || y.q::int)
$$;

-- ---------- los equipos propios ----------
-- Los mercados de fichajes, uno por ciclo: desde las 22:00 de la noche de antes de su liga hasta las 18:00 del mismo día
create or replace function fb_ventanas() returns table(n int, abre timestamptz, cierra timestamptz) language sql stable as $$
  select i, fb_estreno() + (i - 1) * interval '3 days', fb_estreno() + (i - 1) * interval '3 days' + interval '20 hours'
  from generate_series(1, least(fb_ciclos(), 2 + greatest(0, extract(epoch from now() - fb_estreno())::int / 259200))) i where fb_estreno() is not null
$$;
-- ¿Hay ya equipos propios? Desde el estreno
create or replace function fb_propios(t timestamptz) returns boolean language sql stable as $$ select coalesce(t >= fb_estreno(), false) $$;
-- El reparto del principio: a cada club, dos personas del grupo (cada una acaba en dos clubes) y dos inventados. Diez estrellas para todos
create or replace function fb_reparto() returns void language plpgsql security definer set search_path = public as $$
declare o int[]; k int;
begin
  if not fb_propios(now()) then return; end if;
  if not exists (select 1 from fb_clubes() c where not exists (select 1 from futbol_club f where f.player_id = c.quien)) then perform fb_segundos(); return; end if;
  perform pg_advisory_xact_lock(724020);
  select array_agg(quien order by md5((select value from app_config where key = 'futbol_semilla') || ':r' || quien)) into o from fb_clubes(); k := cardinality(o);
  for i in 1 .. k loop
    insert into futbol_club(player_id) values (o[i]) on conflict do nothing;
    if found then
      insert into futbol_ficha select o[i], z, 250 from unnest(array[o[1 + i % k], o[1 + (i + 3) % k], 1000 + i, 1014 + i]) z where z < 1000 or exists (select 1 from futbol_jug where id = z and i <= 14) on conflict do nothing;
    end if;
  end loop;
  perform fb_segundos();
end $$;
-- Al cerrar una ventana, el segundo entrenador ficha por quien no ha fichado a nadie y por quien se ha quedado con un hueco. Uno por club, gratis, de lo que haya sobrado y sin
-- llegar a lo que puede juntar quien sí ficha: hasta 11 estrellas. Lo hace la primera llamada que llega después, y una sola vez por ventana
create or replace function fb_segundos() returns void language plpgsql security definer set search_path = public as $$
declare v record; c record; n int; suma int; sale int; entra int;
begin
  if not exists (select 1 from fb_ventanas() w where w.cierra <= now() and not exists (select 1 from futbol_ventana_hecha h where h.n = w.n)) then return; end if;
  perform pg_advisory_xact_lock(724020); -- el de los fichajes
  for v in select w.* from fb_ventanas() w where w.cierra <= now() order by w.n loop
    insert into futbol_ventana_hecha(n) values (v.n) on conflict do nothing;
    if not found then continue; end if;
    for c in select f.player_id from futbol_club f join fb_clubes() b on b.quien = f.player_id order by md5((select value from app_config where key = 'futbol_semilla') || ':s' || v.n || ':' || f.player_id) loop
      select count(*), coalesce(sum(fb_nivel(jug)), 0) into n, suma from futbol_ficha where player_id = c.player_id;
      sale := null;
      if n >= 4 then
        if exists (select 1 from futbol_fichajes x where x.ventana = v.n and x.player_id = c.player_id) then continue; end if;
        select jug into sale from futbol_ficha where player_id = c.player_id and jug > 1000 order by fb_nivel(jug), jug limit 1;
        if sale is null then continue; end if;
        suma := suma - fb_nivel(sale);
      end if;
      select j.id into entra from futbol_jug j where j.nivel <= 11 - suma and j.nivel > coalesce(fb_nivel(sale), 0) and not exists (select 1 from futbol_ficha f where f.jug = j.id) order by j.nivel desc, md5(v.n || ':' || c.player_id || ':' || j.id) limit 1;
      if entra is null then continue; end if;
      delete from futbol_ficha where player_id = c.player_id and jug = sale;
      insert into futbol_ficha values (c.player_id, entra, greatest(100, least(250, 1000 - coalesce((select sum(clausula) from futbol_ficha where player_id = c.player_id and jug > 1000), 0))));
      insert into futbol_fichajes(ventana, player_id, jug, por, precio, at, segundo) values (v.n, c.player_id, entra, sale, 0, v.cierra, true);
    end loop;
  end loop;
end $$;
-- A cuánto se paga que cada club gane la liga que empieza en el turno l, con los equipos de ahora. null: los equipos todavía pueden cambiar. La cuenta sale de simular muchas ligas
create or replace function fb_cuotas_liga(p_l bigint) returns numeric[] language sql stable as $$
  select case when not fb_propios(fb_hora(p_l, 0)) then (select array_agg(cr_cuota(1.0 / n) order by e) from (select e, count(*) over () as n from fb_clubes()) x)
    when not exists (select 1 from fb_ventanas() where now() < cierra and abre < fb_hora(p_l, 0)) then (select array_agg(cr_cuota(w / z) order by e) from (select e, w, sum(w) over () as z from (select e, exp(0.35 * fb_estrellas(fb_once(quien))) as w from fb_clubes()) y) x) end
$$;
create or replace function fb_marcas() returns json language sql stable as $$ select case when fb_propios(now()) then (select coalesce(json_object_agg(player_id, marca), '{}') from futbol_club where marca is not null) end $$;

-- Pone al día el renglón de este ciclo (y el de cualquier otro con apuestas sin pagar): los partidos que hayan acabado y cómo va el cuadro
create or replace function fb_al_dia() returns void language plpgsql security definer set search_path = public as $$
declare v bigint := floor(extract(epoch from now()) / 240); x record; d futbol_dia; q int[]; o int[]; n int; nc int; hay int; s bigint; p int;
begin
  for x in select distinct f.dia, f.l, f.h from (select v as slot union select b.slot from futbol_bets b where b.payout is null and b.slot % 10000000 <= v) z, lateral fb_fase(z.slot) f where f.comp is not null and v >= f.l loop
    select count(*) into n from generate_series(0, 7) i where now() >= fb_hora(x.l + fb_liga_turno(i), 210); -- jornadas acabadas
    select count(*) into nc from generate_series(0, 7) i where now() >= fb_hora(x.h + fb_copa_turno(i), 222); -- y partidos de copa
    select * into d from futbol_dia where dia = x.dia;
    if found and jsonb_array_length(d.res) >= 7 * n and (n < 7 or d.tele is not null) and (n < 8 or d.cuartos is not null) and jsonb_array_length(d.rescopa) >= nc then continue; end if;
    perform pg_advisory_xact_lock(724019); -- de uno en uno; quien espera se lo encuentra hecho
    insert into futbol_dia(dia, l, h, equipos, fuerza) select x.dia, x.l, x.h, y.* from (select jsonb_agg(c.o order by c.e), array_agg(fb_estrellas(c.o) order by c.e) from (select e, fb_once(quien) as o from fb_clubes() where fb_propios(fb_hora(x.l, 0))) c) y on conflict do nothing;
    select * into d from futbol_dia where dia = x.dia; hay := jsonb_array_length(d.res) / 7;
    if hay < least(n, 7) then
      update futbol_dia set res = res || fb_jornadas(x.dia, x.l, hay, least(n, 7) - 1) where dia = x.dia; hay := least(n, 7);
    end if;
    if n >= 7 and d.tele is null then
      o := fb_orden(x.dia); select e into p from fb_tabla(x.dia) order by pos limit 1;
      update futbol_dia set tele = (select i from generate_series(0, 6) i where p = any(fb_par(o, 49 + i))) where dia = x.dia;
    end if;
    if n = 8 and hay < 8 then update futbol_dia set res = res || fb_jornadas(x.dia, x.l, 7, 7) where dia = x.dia; end if;
    if n = 8 and d.cuartos is null then
      select array[t[1], t[8], t[4], t[5], t[2], t[7], t[3], t[6]] into q from (select array_agg(e order by pos) as t from fb_tabla(x.dia)) y;
      update futbol_dia set liga = q[1], cuartos = q where dia = x.dia;
    end if;
    for i in jsonb_array_length(d.rescopa) .. nc - 1 loop
      s := x.h + fb_copa_turno(i);
      update futbol_dia set rescopa = rescopa || (select jsonb_build_array(jsonb_build_array(cardinality(r.a), cardinality(r.b), fb_marcan(s, r.a, r.b), fb_pasa(s))) from fb_resultado(s) r) where dia = x.dia returning * into d;
      if i = 3 then update futbol_dia set semis = array[(d.rescopa->0->>3)::int, (d.rescopa->1->>3)::int, (d.rescopa->2->>3)::int, (d.rescopa->3->>3)::int] where dia = x.dia; end if;
      if i = 5 then update futbol_dia set final = array[(d.rescopa->4->>3)::int, (d.rescopa->5->>3)::int], tercero = array[d.semis[1] + d.semis[2] - (d.rescopa->4->>3)::int, d.semis[3] + d.semis[4] - (d.rescopa->5->>3)::int] where dia = x.dia; end if;
      if i = 7 then update futbol_dia set copa = (d.rescopa->7->>3)::int, pichichi = (select quien from fb_goleo(x.dia) limit 1), goles = (select jsonb_object_agg(quien, g.n) from fb_goleo(x.dia) g) where dia = x.dia; end if;
    end loop;
  end loop;
end $$;
-- Los partidos de liga de unas cuantas jornadas, en el orden del sorteo
create or replace function fb_jornadas(p_dia date, p_l bigint, de int, a int) returns jsonb language sql stable as $$
  select jsonb_agg(jsonb_build_array(cardinality(r.a), cardinality(r.b), fb_marcan(m.id, r.a, r.b)) order by m.j)
  from (select y.id, f.j from (select p_l + fb_liga_turno(i) + 10000000 * k::bigint as id from generate_series(de, a) i, generate_series(0, 6) k) y, lateral fb_fase(y.id) f) m, lateral fb_resultado(m.id) r
$$;

create or replace function fb_pagar() returns void language plpgsql security definer set search_path = public as $$
declare v bigint := floor(extract(epoch from now()) / 240);
begin
  if not exists (select 1 from futbol_bets where payout is null and slot % 10000000 <= v) then return; end if;
  with v as (select b.id, b.slot, b.kind, f.dia from futbol_bets b, lateral fb_fase(b.slot) f where b.payout is null and b.kind <> 'copa' and b.slot % 10000000 <= v and now() >= fb_hora(b.slot, case when b.kind = 'liga' then 8 else fb_cobro(f.comp) end) order by b.id for update of b skip locked),
  o as (select s.slot, r.a, r.b, cardinality(r.a) as ga, cardinality(r.b) as gb, fb_gana(s.slot, cardinality(r.a), cardinality(r.b)) as gana from (select distinct slot from v where kind <> 'liga') s, lateral fb_resultado(s.slot) r),
  a as (select v.id, case b.kind when 'gana' then b.a = o.gana when 'marcador' then b.a = o.ga and b.b = o.gb when 'gol' then b.a = any(o.a || o.b) else b.a = d.liga end as si
    from v join futbol_bets b on b.id = v.id left join o on o.slot = v.slot left join futbol_dia d on d.dia = v.dia),
  c as (update futbol_bets x set payout = case when a.si then cr_premio(x.stake, x.odds, x.regalo) else 0 end from a where x.id = a.id and a.si is not null returning x.id, x.player_id, x.slot, x.payout)
  insert into casino_mov(player_id, what, amount, detail) select player_id, 'futbol', payout, jsonb_build_object('c', slot, 'bet', id) from c where payout > 0;
end $$;

-- El bote de la copa. a: el club; b: las partes que lleva, según cuándo se entró. Se reparte lo de ese día y lo que hubiera quedado de los anteriores; los picos se quedan para la siguiente
create or replace function fb_bote(p_slot bigint) returns int language sql stable as $$ select (coalesce(sum(stake), 0) - coalesce(sum(payout) filter (where slot < p_slot), 0))::int from futbol_bets where kind = 'copa' and slot <= p_slot $$;
create or replace function fb_bote_paga() returns void language plpgsql security definer set search_path = public as $$
declare x record; bote int; partes int;
begin
  if not exists (select 1 from futbol_bets where kind = 'copa' and payout is null and now() >= fb_hora(slot, 8)) then return; end if;
  perform pg_advisory_xact_lock(724021); -- de uno en uno, y los días por orden: lo que sobra de uno pasa al siguiente
  for x in select b.slot, d.copa from (select distinct slot from futbol_bets where kind = 'copa' and payout is null and now() >= fb_hora(slot, 8)) b, lateral fb_fase(b.slot) f join futbol_dia d on d.dia = f.dia where d.copa is not null order by b.slot loop
    bote := fb_bote(x.slot); select sum(b) into partes from futbol_bets where kind = 'copa' and slot = x.slot and a = x.copa;
    with c as (update futbol_bets set payout = case when a = x.copa then floor(bote::numeric * b / partes) else 0 end where kind = 'copa' and slot = x.slot and payout is null returning id, player_id, payout)
    insert into casino_mov(player_id, what, amount, detail) select player_id, 'futbol', payout, jsonb_build_object('c', x.slot, 'bet', id) from c where payout > 0;
  end loop;
end $$;
-- Cuántas partes da entrar ahora en el bote de la copa que empieza en el turno h, o null si ya no se puede
create or replace function fb_bote_partes(p_h bigint, t timestamptz) returns int language sql immutable as $$ select case when t < fb_hora(p_h + 1, 80) then 4 when t < fb_hora(p_h + 6, 80) then 2 when t < fb_hora(p_h + 12, 80) then 1 end $$;

create or replace function fb_apuestas(p_slot bigint, p_id int) returns json language sql stable as $$
  select coalesce(json_agg(json_build_object('who', player_id, 'kind', kind, 'a', a, 'b', b, 'stake', stake, 'odds', odds, 'regalo', regalo) order by id), '[]'::json) from futbol_bets where slot = p_slot and (not prueba or player_id = p_id)
$$;
create or replace function fb_piques(p_dia date, p_id int) returns json language sql stable as $$
  select coalesce(json_object_agg(player_id, txt), '{}'::json) from futbol_piques where dia = p_dia and (not prueba or player_id = p_id)
$$;
-- El cuadro de un día. res: los partidos de copa acabados, [goles, goles, quién pasa]. bote: lo que hay; apuestas: quién ha entrado. antes: hasta que se cierran, las cuotas y las apuestas de cada cuarto
create or replace function fb_cuadro(p_dia date, p_id int) returns json language sql stable as $$
  select json_build_object('dia', d.dia, 'l', d.l, 'h', d.h, 'cuartos', d.cuartos, 'liga', d.liga, 'copa', d.copa, 'cierra', fb_hora(d.h + 12, 80), 'bote', fb_bote(d.h + 13), 'apuestas', fb_apuestas(d.h + 13, p_id),
    'res', (select coalesce(json_agg(json_build_array(x.r->0, x.r->1, x.r->3) order by x.i), '[]') from jsonb_array_elements(d.rescopa) with ordinality x(r, i)),
    'antes', case when now() < fb_hora(d.h + 4, 80) then (select json_agg(json_build_object('gana', (select json_agg(q.odds order by q.a) from fb_cuotas(d.h + i) q where q.kind = 'gana' and q.a > 0), 'apuestas', fb_apuestas(d.h + i, p_id)) order by i) from generate_series(1, 4) i) end,
    'piques', fb_piques(d.dia, p_id), 'goles', case when jsonb_array_length(d.rescopa) = 8 then (select json_agg(json_build_array(g.quien, g.n)) from (select * from fb_goleo(d.dia) limit 3) g) end)
  from futbol_dia d where d.dia = p_dia and d.cuartos is not null
$$;
-- El dibujo de cada partido sale de aquí; no dice nada del resultado, pero solo se manda con él
create or replace function fb_dibujo(p_slot bigint) returns bigint language sql stable as $$ select floor(cr_azar(fb_semilla(p_slot) || ':dibujo') * 2147483647)::bigint $$;

-- Lo que hace falta para dibujar los siete campos de una jornada. Solo se llama cuando ya no se puede apostar
create or replace function fb_vivo(p_v bigint, p_dia date) returns jsonb language plpgsql volatile as $$
declare w jsonb;
begin
  select d.vivo into w from futbol_dia d where d.dia = p_dia;
  if w is null or (w->>'v')::bigint <> p_v then
    select jsonb_build_object('v', p_v, 'c', jsonb_agg(jsonb_build_object('a', r.a, 'b', r.b, 'semilla', fb_dibujo(z.id), 'q', (select jsonb_agg(e.quien order by e.n) from fb_equipos(z.id) e)) order by k)) into w
      from generate_series(0, 6) k, lateral (select p_v + 10000000 * k::bigint as id) z, lateral fb_resultado(z.id) r;
    update futbol_dia set vivo = w where dia = p_dia;
  end if;
  return w->'c';
end $$;

-- Lo del turno de ahora. p_campo: en la liga, cuál de los siete partidos (0, el principal). Sin partido llega el cuadro y poco más
create or replace function get_estadio(p_id int, p_pin text, p_campo int default 0) returns json language plpgsql volatile security definer set search_path = public set jit = off as $$
declare me players; v bigint; s bigint; t timestamptz := clock_timestamp(); cerrado boolean; c record; hay boolean; w jsonb;
begin
  me := tp_auth(p_id, p_pin);
  if not fb_abierto(me) then return json_build_object('on', false); end if;
  v := floor(extract(epoch from t) / 240);
  select * into c from fb_fase(v);
  if c.comp is not null then perform fb_reparto(); perform fb_al_dia(); end if;
  perform fb_pagar(); perform fb_bote_paga();
  s := v + case when c.comp = 'liga' and p_campo between 1 and 6 then 10000000 * p_campo::bigint else 0 end;
  select * into c from fb_cruce(s); hay := fb_hayPartido(c.comp); cerrado := hay and t >= fb_hora(s, fb_cierre(c.comp));
  if c.comp = 'liga' and cerrado then w := fb_vivo(v, c.dia); end if;
  return (with q as materialized (select * from fb_cuotas(s) where hay), e as materialized (select * from fb_equipos(s) where hay)
    select json_build_object('on', true, 'now', clock_timestamp(), 'slot', s, 'abre', fb_hora(s, 0), 'quedan', cr_quedan(p_id),
      'comp', c.comp, 'j', c.j, 'l', c.l, 'h', c.h, 'otra', (select f.l from fb_fase(c.l + 1080) f where f.l > c.l), -- otra: cuándo empieza la liga del ciclo siguiente, si lo hay
       'eq', case when c.e1 is not null then array[c.e1, c.e2] end, 'clubes', case when c.comp is not null then (select json_agg(quien order by x.e) from fb_clubes() x) end, 'marcas', fb_marcas(),
      'cuadro', case when c.comp not in ('liga') and v >= c.l then fb_cuadro(c.dia, p_id) end,
      'juegan', (select json_agg(json_build_object('n', e.n, 'quien', e.quien, 'f', 1 + floor(e.f * 5), 'gol', (select odds from q where kind = 'gol' and a = e.n)) order by e.n) from e),
      'gana', (select json_agg(odds order by a) from q where kind = 'gana'), -- empate (null en la copa), primero, segundo
      'marcadores', (select json_agg(json_build_array(a, b, odds) order by a, b) from q where kind = 'marcador'),
      'apuestas', case when hay then fb_apuestas(s, p_id) else '[]' end,
      'res', case when w is not null then (w->(s / 10000000)::int)::json when cerrado then (select json_build_object('a', r.a, 'b', r.b, 'pasa', case when fb_esCopa(c.comp) then fb_gana(s, cardinality(r.a), cardinality(r.b)) end, 'semilla', fb_dibujo(s)) from fb_resultado(s) r) end,
      -- los siete campos de la jornada y, ya cerrados, lo que hace falta para cantar sus goles. van: cuántas apuestas lleva cada uno; mia: si alguna es de quien pregunta
      'campos', case when c.comp = 'liga' then (select json_agg(json_build_object('eq', array[y.e1, y.e2], 'van', b.n, 'mia', b.mia, 'res', w->k) order by k)
        from generate_series(0, 6) k, lateral (select v + 10000000 * k::bigint as id) z, lateral fb_cruce(z.id) y, lateral (select count(*) as n, coalesce(bool_or(player_id = p_id), false) as mia from futbol_bets where slot = z.id and (not prueba or player_id = p_id)) b) end,
      'ultimos', case when c.comp is null then (select coalesce(json_agg(json_build_array(x, cardinality(r.a), cardinality(r.b), null, null, fb_gana(x, cardinality(r.a), cardinality(r.b))) order by x desc), '[]'::json) from generate_series(s - 4, s - 1) x, lateral fb_resultado(x) r) else '[]' end,
      'mias', (select coalesce(json_agg(json_build_object('slot', x.slot, 'kind', x.kind, 'stake', x.stake, 'payout', x.payout, 'a', x.a, 'b', x.b, 'quien', x.quien, 'eq', x.eq, 'copa', x.copa) order by x.id desc), '[]'::json)
        from (select b.*, case when b.kind = 'gol' then (select z.quien from fb_equipos(b.slot) z where z.n = b.a) end as quien, y.eq, y.copa from futbol_bets b, lateral (select case when z.e1 is not null then array[z.e1, z.e2] end as eq, fb_esCopa(z.comp) as copa from fb_cruce(b.slot) z) y where b.player_id = p_id and b.payout is not null order by b.id desc limit 6) x)));
end $$;

-- Una app sin actualizar no sabe de clubes ni de penaltis: el día que empieza la liga deja de ver el fútbol hasta que se recarga
create or replace function get_futbol(p_id int, p_pin text) returns json language plpgsql volatile security definer set search_path = public set jit = off as $$
begin
  if (select comp from fb_fase(floor(extract(epoch from clock_timestamp()) / 240)::bigint)) is not null then perform tp_auth(p_id, p_pin); return json_build_object('on', false); end if;
  return get_estadio(p_id, p_pin);
end $$;

-- La clasificación, los pichichis y lo de alrededor: solo se pregunta al abrirlo y cuando cambia el turno. Sale entero de los renglones guardados.
-- Hasta que empieza una liga se enseña el ciclo anterior (dia, l, h); hoy, hoyl, hoyh: el de ahora
create or replace function get_liga(p_id int, p_pin text) returns json language plpgsql volatile security definer set search_path = public set jit = off as $$
declare me players; c record; m record; d futbol_dia; v bigint := floor(extract(epoch from now()) / 240);
begin
  me := tp_auth(p_id, p_pin);
  select * into c from fb_fase(v);
  if not fb_abierto(me) or c.comp is null then return json_build_object('on', false); end if;
  perform fb_reparto(); perform fb_al_dia(); perform fb_pagar(); perform fb_bote_paga();
  select * into d from futbol_dia x where x.dia <= c.dia order by x.dia desc limit 1;
  select f.* into m from fb_fase(case when v < c.l then v else c.l + 1080 end) f where f.l > v; -- la próxima liga, si la hay
  return json_build_object('on', true, 'now', clock_timestamp(), 'slot', v, 'clubes', (select json_agg(quien order by e) from fb_clubes()), 'hoy', c.dia, 'hoyl', c.l, 'hoyh', c.h,
    'dia', d.dia, 'l', d.l, 'h', d.h, 'tele', coalesce(d.tele, 3), 'pares', case when d.dia is not null then (select json_agg(fb_par(o, i) order by i) from fb_orden(d.dia) o, generate_series(0, 55) i) end,
    'res', (select coalesce(jsonb_agg(jsonb_build_array(x.v->0, x.v->1) order by i), '[]') from jsonb_array_elements(d.res) with ordinality x(v, i)),
    'tabla', case when d.dia is not null then (select json_agg(json_build_array(t.e, t.pj, t.g, t.x, t.p, t.gf, t.gc, t.pts) order by t.pos) from fb_tabla(d.dia) t) end,
    'goles', (select coalesce(json_agg(json_build_array(g.quien, g.n)), '[]') from fb_goleo(d.dia) g),
    'bota', (select coalesce(json_agg(json_build_array(z.q, z.n) order by z.n desc, z.q), '[]') from (select g.key::int as q, sum(g.value::int)::int as n from futbol_dia x, lateral jsonb_each_text(x.goles) g where x.goles is not null group by 1) z), -- de todos los días acabados
    'cuadro', fb_cuadro(d.dia, p_id), 'piques', fb_piques(c.dia, p_id),
    'larga', case when m.l is not null then json_build_object('slot', m.l + 364, 'cierra', fb_hora(m.l, 0), 'cuotas', fb_cuotas_liga(m.l), 'apuestas', fb_apuestas(m.l + 364, p_id)) end,
    'enjuego', case when v >= c.l and v < c.l + 364 then fb_apuestas(c.l + 364, p_id) end, -- lo apostado a la liga que se está jugando
    'historia', (select coalesce(json_agg(json_build_array(x.dia, x.liga, x.copa, x.pichichi) order by x.dia desc), '[]') from futbol_dia x where x.liga is not null));
end $$;

-- Quién lleva ahora mismo la copa y la bota de oro, para enseñarlas junto a su cara en toda la app: hasta que las gane otra persona. La bota es para quien más marca del grupo, aunque
-- un futbolista inventado haya metido más. Si la final de hoy acaba de terminar y nadie ha hecho aún la cuenta, la hace esta llamada. Antes del estreno, null: así no se sabe nada hasta su hora
create or replace function get_copa(p_id int, p_pin text) returns json language plpgsql volatile security definer set search_path = public set jit = off as $$
declare me players; d futbol_dia; f record;
begin
  me := tp_auth(p_id, p_pin);
  if not fb_abierto(me) or not fb_propios(now()) then return null; end if;
  select * into f from fb_fase(floor(extract(epoch from now()) / 240)::bigint);
  if exists (select 1 from futbol_dia where dia = f.dia and copa is null and now() >= fb_hora(h + 12, 222)) then perform fb_al_dia(); end if;
  select * into d from futbol_dia where copa is not null order by dia desc limit 1;
  return json_build_object('dia', d.dia, 'cal', case when floor(extract(epoch from now()) / 240) < f.h + 15 or fb_ciclos() > (f.dia - (select value::date from app_config where key = 'futbol_copa')) / 3 + 1 then json_build_object('l', f.l, 'h', f.h, 'ciclos', least(fb_ciclos() - (f.dia - (select value::date from app_config where key = 'futbol_copa')) / 3, 2)) end, -- cal: este ciclo y cuántos quedan con él, para el anuncio; null cuando ya se ha acabado todo
    'copa', (select p.name from fb_clubes() c join players p on p.id = c.quien where c.e = d.copa),
    'bota', (select p.name from jsonb_each_text(d.goles) g join players p on p.id = g.key::int where p.id < 1000 order by g.value::int desc, md5(fb_dia(d.dia) || ':z' || p.id) limit 1));
end $$;

-- La repetición de un partido ya acabado
create or replace function get_repe(p_id int, p_pin text, p_slot bigint) returns json language plpgsql volatile security definer set search_path = public set jit = off as $$
declare me players; c record;
begin
  me := tp_auth(p_id, p_pin);
  select * into c from fb_fase(p_slot);
  if not fb_abierto(me) or c.comp is null or not fb_hayPartido(c.comp) or now() < fb_hora(p_slot, fb_cobro(c.comp)) then raise exception 'Ese partido no se puede ver todavía'; end if;
  perform fb_al_dia();
  if not exists (select 1 from futbol_dia where dia = c.dia) then raise exception 'De ese partido no hay grabación'; end if;
  return (select json_build_object('slot', p_slot, 'comp', c.comp, 'j', c.j, 'dia', c.dia, 'eq', array[y.e1, y.e2], 'clubes', (select json_agg(quien order by e) from fb_clubes()),
      'juegan', (select json_agg(json_build_object('n', e.n, 'quien', e.quien, 'f', 1 + floor(e.f * 5)) order by e.n) from fb_equipos(p_slot) e), 'apuestas', '[]'::json,
      'res', json_build_object('a', r.a, 'b', r.b, 'pasa', case when fb_esCopa(c.comp) then fb_gana(p_slot, cardinality(r.a), cardinality(r.b)) end, 'semilla', fb_dibujo(p_slot)))
    from fb_cruce(p_slot) y, fb_resultado(p_slot) r);
end $$;

-- El pique de la copa: una frase por persona y ciclo, que se puede cambiar hasta que empieza la copa. Vacía, se quita
create or replace function futbol_pique(p_id int, p_pin text, p_txt text) returns json language plpgsql security definer set search_path = public as $$
declare me players; c record; v_txt text := left(btrim(regexp_replace(coalesce(p_txt, ''), '\s+', ' ', 'g')), 90);
begin
  me := tp_auth(p_id, p_pin);
  select * into c from fb_fase(floor(extract(epoch from now()) / 240)::bigint);
  if not fb_abierto(me) or c.comp is null then raise exception 'Todavía no hay copa'; end if;
  if now() >= fb_hora(c.h, 0) then raise exception 'Ya ha empezado la copa: guárdatelo para la próxima'; end if;
  if v_txt = '' then delete from futbol_piques where dia = c.dia and player_id = p_id;
  else insert into futbol_piques values (c.dia, p_id, v_txt, me.hidden) on conflict (dia, player_id) do update set txt = excluded.txt; end if;
  return fb_piques(c.dia, p_id);
end $$;

create or replace function futbol_apostar(p_id int, p_pin text, p_slot bigint, p_kind text, p_a int, p_b int, p_stake int) returns json
language plpgsql security definer set search_path = public set jit = off as $$
declare me players; c record; d futbol_dia; q numeric; v_b int := case when p_kind = 'marcador' then p_b end; tengo int; quedan int; t timestamptz;
begin
  me := tp_auth(p_id, p_pin);
  if not fb_abierto(me) then raise exception 'El fútbol todavía no ha abierto'; end if;
  if p_stake is null or p_stake < 10 or p_stake > 100 or p_stake % 10 <> 0 then raise exception 'Se apuesta de 10 a 100, de diez en diez'; end if;
  perform pg_advisory_xact_lock(724018, p_id); -- el mismo cerrojo que el resto del casino
  perform fb_reparto(); perform fb_al_dia();
  t := clock_timestamp(); select * into c from fb_fase(p_slot);
  if p_kind = 'liga' then -- desde que acaba la liga anterior
    if c.comp is null or p_slot <> c.l + 364 or t >= fb_hora(c.l, 0) or t < fb_hora(c.l - 716, 0) then raise exception 'Ya no se admiten apuestas para esta liga'; end if;
    select (fb_cuotas_liga(c.l))[p_a] into q;
    if q is null and fb_cuotas_liga(c.l) is null then raise exception 'Hasta que cierre el mercado no se puede apostar a la liga'; end if;
  elsif p_kind = 'copa' then
    v_b := case when c.comp = 'gala' then fb_bote_partes(c.h, t) end; select * into d from futbol_dia x where x.dia = c.dia;
    if v_b is null or d.cuartos is null then raise exception 'Ya no se admiten apuestas para este bote'; end if;
    if me.hidden then raise exception 'El bote es solo para el grupo'; end if;
    if p_stake <> 20 then raise exception 'En el bote se entra con 20 piñitas'; end if;
    if exists (select 1 from futbol_bets x where x.slot = p_slot and x.player_id = p_id) then raise exception 'Ya estás en el bote de esta copa'; end if;
    if not (p_a = any (d.cuartos)) or exists (select 1 from generate_series(0, least(jsonb_array_length(d.rescopa), 6) - 1) i, lateral fb_cruce(c.h + fb_copa_turno(i)) y where p_a in (y.e1, y.e2) and p_a <> (d.rescopa->i->>3)::int) then raise exception 'Ese club ya está fuera'; end if;
    -- mientras juega no se entra con él: el resultado ya está decidido
    if exists (select 1 from generate_series(jsonb_array_length(d.rescopa), 7) i, lateral fb_cruce(c.h + fb_copa_turno(i)) y where t >= fb_hora(c.h + fb_copa_turno(i), 80) and p_a in (y.e1, y.e2)) then raise exception 'Ese club está jugando ahora mismo: espera a que acabe'; end if;
    q := 1; -- sin cuota: se cobra lo que toque del bote
  else -- a quién pasa de cuartos se puede apostar desde que se sabe el cuadro
    if not fb_hayPartido(c.comp) or (t < fb_hora(p_slot, 0) and not (c.comp is not distinct from 'cuartos' and p_kind = 'gana' and exists (select 1 from futbol_dia x where x.dia = c.dia and x.cuartos is not null)))
      or t >= fb_hora(p_slot, fb_cierre(c.comp)) then raise exception 'Ya no se admiten apuestas en este partido'; end if;
    select o.odds into q from fb_cuotas(p_slot) o where o.kind = p_kind and o.a = p_a and o.b is not distinct from v_b;
  end if;
  if q is null then raise exception 'Esa apuesta no se admite'; end if;
  if p_kind <> 'copa' and p_stake * q > 1000 then raise exception 'El premio máximo es de 1.000 piñitas: apuesta un poco menos'; end if;
  -- en la liga cuentan juntos los siete campos de la jornada
  if (select count(*) from futbol_bets where player_id = p_id and slot in (select p_slot % 10000000 + 10000000 * k::bigint from generate_series(0, 6) k)) >= 3 then raise exception '%', case when c.comp = 'liga' and p_kind <> 'liga' then 'Como mucho, 3 apuestas por jornada' else 'Como mucho, 3 apuestas' end; end if;
  if exists (select 1 from futbol_bets x where x.slot = p_slot and x.player_id = p_id and x.kind = p_kind and x.a = p_a and x.b is not distinct from v_b) then raise exception 'Esa ya la tienes apostada'; end if;
  tengo := tp_saldo(p_id);
  if tengo < p_stake then raise exception 'No te llegan las piñitas'; end if;
  quedan := case when p_kind = 'copa' then 0 else cr_quedan(p_id) end; -- el bote no lleva el 10 % de regalo: ahí la casa no pone nada
  insert into futbol_bets(slot, player_id, prueba, kind, a, b, stake, odds, regalo) values (p_slot, p_id, me.hidden, p_kind, p_a, v_b, p_stake, q, quedan > 0);
  insert into casino_mov(player_id, what, amount, detail) values (p_id, 'futbol', -p_stake, jsonb_build_object('c', p_slot));
  return json_build_object('odds', q, 'saldo', tengo - p_stake, 'quedan', cr_quedan(p_id), 'apuestas', fb_apuestas(p_slot, p_id));
end $$;

-- ---------- el mercado ----------
create or replace function fb_precio(p_jug int) returns int language sql stable as $$ select (array[10, 25, 50, 120, 250])[fb_nivel(p_jug)] $$;
-- La ventana abierta o, si no hay, la próxima. robos: en la primera no se roba
create or replace function fb_ventana(t timestamptz) returns table(n int, abre timestamptz, cierra timestamptz, abierta boolean, robos boolean) language sql stable as $$ select v.n, v.abre, v.cierra, t >= v.abre, v.n > 1 from fb_ventanas() v where t < v.cierra order by v.n limit 1 $$;
-- Los clubes con su gente, los últimos fichajes y cómo está el mercado. Lo ve todo el mundo igual
create or replace function get_club(p_id int, p_pin text) returns json language plpgsql volatile security definer set search_path = public set jit = off as $$
declare me players; v record;
begin
  me := tp_auth(p_id, p_pin);
  if not fb_abierto(me) or not fb_propios(now()) then return json_build_object('on', false); end if;
  perform fb_reparto();
  select * into v from fb_ventana(now());
  return json_build_object('on', true, 'now', clock_timestamp(), 'saldo', tp_saldo(p_id), 'ventana', case when v.n is not null then to_json(v) end, 'clubes', (select json_agg(quien order by e) from fb_clubes()), 'marcas', fb_marcas(),
    'equipos', (select json_object_agg(c.quien, (select coalesce(json_agg(json_build_object('jug', f.jug, 'clausula', f.clausula, 'nuevo', exists (select 1 from futbol_fichajes x where x.ventana = v.n and v.abierta and x.player_id = f.player_id and x.jug = f.jug)) order by array_position(fb_once(c.quien), f.jug)), '[]') from futbol_ficha f where f.player_id = c.quien)) from fb_clubes() c),
    'robos', (select coalesce(json_agg(json_build_array(player_id, de)), '[]') from futbol_fichajes where ventana = v.n and de is not null), -- quién ha robado ya en esta ventana, y a quién
    'fichajes', (select coalesce(json_agg(json_build_object('id', x.id, 'quien', x.player_id, 'jug', x.jug, 'de', x.de, 'por', x.por, 'precio', x.precio, 'at', x.at, 'segundo', x.segundo) order by x.id desc), '[]') from (select * from futbol_fichajes order by id desc limit 20) x));
end $$;

-- Fichar. p_de: a quién se le roba, pagando su cláusula; null, si está libre o es del grupo. p_por: quién deja el equipo para hacerle sitio
create or replace function futbol_fichar(p_id int, p_pin text, p_jug int, p_de int, p_por int) returns json language plpgsql security definer set search_path = public set jit = off as $$
declare me players; v record; precio int; cl int; n int; q int;
begin
  me := tp_auth(p_id, p_pin);
  if not fb_abierto(me) or not fb_propios(now()) or not exists (select 1 from fb_clubes() where quien = p_id) then raise exception 'No tienes club'; end if;
  perform fb_reparto(); perform fb_al_dia(); -- antes de mover a nadie, que quede apuntado con quién se ha jugado hoy
  perform pg_advisory_xact_lock(724020); -- los fichajes, de uno en uno
  perform pg_advisory_xact_lock(724018, x) from (select x from unnest(array[p_id, p_de]) x where x is not null order by x) y; -- y el cerrojo del casino de quien paga y de quien cobra
  select * into v from fb_ventana(clock_timestamp());
  if v.n is null or not v.abierta then raise exception 'El mercado está cerrado'; end if;
  if p_jug = p_id or fb_nivel(p_jug) is null or p_jug = 1000 or (p_jug < 1000 and not exists (select 1 from fb_clubes() where quien = p_jug)) then raise exception 'Ese fichaje no se puede hacer'; end if;
  if exists (select 1 from futbol_ficha where player_id = p_id and jug = p_jug) then raise exception 'Ya juega en tu equipo'; end if;
  select count(*) into n from futbol_ficha where player_id = p_id;
  if p_por is not null then
    delete from futbol_ficha where player_id = p_id and jug = p_por returning clausula into q;
    if not found then raise exception 'Quien iba a salir ya no está en tu equipo'; end if;
    n := n - 1;
  end if;
  -- la cláusula de quien sale, si cabe en los 1.000 (los del grupo no cuentan: no se les roba)
  cl := greatest(100, least(coalesce(q, 250), 1000 - coalesce((select sum(clausula) from futbol_ficha where player_id = p_id and jug > 1000), 0)))::int;
  if n >= 4 then raise exception 'Tu equipo está completo: elige quién sale'; end if;
  if coalesce((select sum(fb_nivel(jug)) from futbol_ficha where player_id = p_id), 0) + fb_nivel(p_jug) > 14 then raise exception 'Te pasas de 14 estrellas'; end if;
  if p_de is null then
    if p_jug > 1000 and exists (select 1 from futbol_ficha where jug = p_jug) then raise exception 'Se te han adelantado: ya tiene equipo'; end if;
    precio := fb_precio(p_jug);
  else
    if p_de = p_id or p_jug < 1000 then raise exception 'A la gente del grupo se la ficha sin robar'; end if;
    if not v.robos then raise exception 'En la primera ventana no se roba'; end if;
    if exists (select 1 from futbol_fichajes where ventana = v.n and player_id = p_id and de is not null) then raise exception 'Ya has robado a alguien en esta ventana'; end if;
    if exists (select 1 from futbol_fichajes where ventana = v.n and de = p_de) then raise exception 'A ese club ya le han quitado a alguien en esta ventana'; end if;
    if exists (select 1 from futbol_fichajes where ventana = v.n and player_id = p_de and jug = p_jug) then raise exception 'Acaba de llegar: en esta ventana no se le puede robar'; end if;
    delete from futbol_ficha where player_id = p_de and jug = p_jug returning clausula into precio;
    if not found then raise exception 'Se te han adelantado: ya no está en ese club'; end if;
  end if;
  if tp_saldo(p_id) < precio then raise exception 'No te llegan las piñitas'; end if;
  insert into futbol_ficha values (p_id, p_jug, cl);
  insert into futbol_fichajes(ventana, player_id, jug, de, por, precio) values (v.n, p_id, p_jug, p_de, p_por, precio);
  insert into casino_mov(player_id, what, amount, detail) values (p_id, 'futbol', -precio, jsonb_build_object('ficha', p_jug));
  if p_de is not null then insert into casino_mov(player_id, what, amount, detail) values (p_de, 'futbol', precio, jsonb_build_object('vende', p_jug, 'a', p_id)); end if;
  return get_club(p_id, p_pin);
end $$;

-- Repartir las cláusulas: 1.000 entre todos, de 100 a 500 cada uno. Con una ventana de robos abierta no se tocan
create or replace function futbol_clausulas(p_id int, p_pin text, p_c jsonb) returns json language plpgsql security definer set search_path = public set jit = off as $$
declare v record;
begin
  perform tp_auth(p_id, p_pin);
  perform pg_advisory_xact_lock(724020);
  select * into v from fb_ventana(clock_timestamp());
  if v.abierta and v.robos then raise exception 'Con el mercado abierto no se tocan las cláusulas'; end if;
  if exists (select 1 from jsonb_each_text(p_c) x where x.value !~ '^\d{3}$' or x.value::int not between 100 and 500 or x.value::int % 10 <> 0) then raise exception 'Cada cláusula va de 100 a 500'; end if;
  update futbol_ficha f set clausula = x.value::int from jsonb_each_text(p_c) x where f.player_id = p_id and f.jug = x.key::int;
  if (select sum(clausula) from futbol_ficha where player_id = p_id and jug > 1000) > 1000 then raise exception 'Entre todos no pueden pasar de 1.000'; end if;
  return get_club(p_id, p_pin);
end $$;

-- Nombre, siglas, icono, colores y dibujo de la camiseta
create or replace function futbol_marca(p_id int, p_pin text, p_m jsonb) returns json language plpgsql security definer set search_path = public set jit = off as $$
declare me players; nombre text := btrim(regexp_replace(coalesce(p_m->>'name', ''), '\s+', ' ', 'g')); siglas text := upper(btrim(coalesce(p_m->>'abr', '')));
begin
  me := tp_auth(p_id, p_pin);
  if not fb_abierto(me) or not fb_propios(now()) or not exists (select 1 from fb_clubes() where quien = p_id) then raise exception 'No tienes club'; end if;
  perform fb_reparto();
  if length(nombre) not between 3 and 20 then raise exception 'El nombre va de 3 a 20 letras'; end if;
  if siglas !~ '^[A-ZÑÁÉÍÓÚÜ0-9]{3}$' then raise exception 'Las siglas son tres letras'; end if;
  if exists (select 1 from futbol_club where player_id <> p_id and lower(marca->>'name') = lower(nombre)) then raise exception 'Ese nombre ya lo tiene otro club'; end if;
  if ((p_m->>'c') ~ '^#[0-9a-f]{6}$' and (p_m->>'c2') ~ '^#[0-9a-f]{6}$' and (p_m->>'p') ~ '^#[0-9a-f]{6}$' and (p_m->>'dibujo') = any (array['liso', 'rayas', 'aros', 'banda', 'mitad']) and length(p_m->>'escudo') between 1 and 8) is not true then raise exception 'Falta algo del escudo o de la camiseta'; end if;
  update futbol_club set marca = jsonb_build_object('name', nombre, 'abr', siglas, 'escudo', p_m->>'escudo', 'c', p_m->>'c', 'c2', p_m->>'c2', 'p', p_m->>'p', 'dibujo', p_m->>'dibujo') where player_id = p_id;
  return get_club(p_id, p_pin);
end $$;

-- Como en la 095, y con get_estadio y get_copa en la lista
create or replace function get_varios(p_id int, p_pin text, p_que text[]) returns json
language plpgsql volatile security definer set search_path = public set jit = off as $$
declare f text; j json; ks text[] := '{}'; vs json[] := '{}';
begin
  perform tp_auth(p_id, p_pin);
  foreach f in array array['get_today', 'get_teaser', 'get_live', 'get_board', 'get_messages', 'get_reactions', 'get_trophy_stats', 'get_medal_stats',
    'get_quien', 'get_salon', 'get_marcas', 'get_mission', 'get_frase', 'get_casino', 'get_carreras', 'get_futbol', 'get_estadio', 'get_copa', 'get_gran_premio'] loop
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

revoke all on function fb_a_turno(date, text, text), fb_hora(bigint, int), fb_copa_turno(int), fb_liga_turno(int), fb_jornada(int), fb_estreno(), fb_ciclos(), fb_campo(int, int), fb_fase(bigint), fb_esCopa(text), fb_hayPartido(text), fb_cierre(text), fb_cobro(text), fb_clubes(), fb_dia(date), fb_forma(date, int), fb_orden(date), fb_par(int[], int), fb_cruce(bigint), fb_equipos(bigint), fb_goles(float8),
  fb_ventaja(date, int, int), fb_marcadores(bigint), fb_gana(bigint, int, int), fb_cuotas(bigint), fb_tabla(date), fb_al_dia(), fb_jornadas(date, bigint, int, int), fb_pasa(bigint), fb_marcan(bigint, int[], int[]), fb_goleo(date), fb_pagar(), fb_bote(bigint), fb_bote_paga(), fb_bote_partes(bigint, timestamptz), fb_segundos(), fb_apuestas(bigint, int), fb_piques(date, int), fb_cuadro(date, int), fb_dibujo(bigint), fb_vivo(bigint, date), fb_nivel(int), fb_once(int), fb_estrellas(int[]), fb_fuerza(date, int, int), fb_ventanas(), fb_propios(timestamptz), fb_reparto(), fb_cuotas_liga(bigint), fb_marcas(), fb_precio(int), fb_ventana(timestamptz) from public, anon, authenticated;
revoke all on function get_estadio(int, text, int), get_liga(int, text), get_copa(int, text), get_repe(int, text, bigint), futbol_pique(int, text, text), get_club(int, text), futbol_fichar(int, text, int, int, int), futbol_clausulas(int, text, jsonb), futbol_marca(int, text, jsonb) from public;
grant execute on function get_estadio(int, text, int), get_liga(int, text), get_copa(int, text), get_repe(int, text, bigint), futbol_pique(int, text, text), get_club(int, text), futbol_fichar(int, text, int, int, int), futbol_clausulas(int, text, jsonb), futbol_marca(int, text, jsonb) to anon, authenticated;
