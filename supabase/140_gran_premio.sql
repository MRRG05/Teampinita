-- El Gran Premio: las carreras del casino dejan de estar siempre abiertas y pasan a ser una cita al día, de 16:15 a 16:30 (Miguel, 27-dic). Dos
-- semifinales de siete, dos carreras de renos y la final. Fuera de esa hora, entre quienes quieran juntan 50 piñitas y sale una de coches al momento;
-- lo que cuesta abrirla va al bote del siguiente Gran Premio. Nada de esto toca la liga.
-- Sin procesos de fondo: el programa de cada día lo sortea, una sola vez, la primera persona que mira. El orden de llegada queda guardado y no sale de
-- aquí hasta que se cierran las apuestas de esa carrera.
-- Se enciende con: insert into app_config values ('gran_premio', '2026-12-29'), el primer día de juego. Antes de esa fecha solo lo ve «Modo pruebas» y
-- las carreras de siempre (060) siguen igual; desde ella, se cierran. Se apaga borrando la clave.
-- Se paga con filas what = 'carrera' en casino_mov, como hasta ahora. Necesita la 060, la 092 (tp_saldo) y la 095.
set local lock_timeout = '3s';

create table if not exists gp_dias (
  dia date primary key,
  campeon jsonb not null, -- [{quien, odds}]: quién gana la final, visto antes de empezar
  bote int, -- lo que había al acabar la final
  para int[] -- quienes se lo han repartido. Vacío: pasa al día siguiente
);
create table if not exists gp_carreras (
  slot bigint primary key, -- las de la sesión, los segundos entre 180; las de fuera de hora, de mil millones en adelante. Impar = coches
  dia date not null,
  ronda int not null check (ronda between 0 and 5), -- 0 y 2, semifinales; 1 y 3, renos; 4, la final; 5, fuera de hora
  abre timestamptz not null,
  corren jsonb not null, -- [{n, quien, gana, podio}]
  parejas jsonb not null, -- [[a, b, cuota]]
  orden int[] not null, -- dorsales. SECRETO hasta que se cierran las apuestas
  semilla bigint not null,
  por int[] not null default '{}' -- quienes han puesto piñitas para abrirla
);
create index if not exists gp_carreras_dia on gp_carreras(dia, ronda);
create table if not exists gp_bets (
  id bigserial primary key,
  slot bigint not null references gp_carreras,
  player_id int not null references players on delete cascade,
  prueba boolean not null default false,
  kind text not null check (kind in ('gana', 'podio', 'pareja', 'campeon')),
  a int not null, -- el dorsal; en 'campeon', la persona
  b int,
  stake int not null check (stake between 10 and 100 and stake % 10 = 0),
  odds numeric not null,
  regalo boolean not null default false,
  payout int,
  at timestamptz not null default now()
);
create index if not exists gp_bets_slot on gp_bets(slot);
create index if not exists gp_bets_quien on gp_bets(player_id, id desc);
create index if not exists gp_bets_vivas on gp_bets(slot) where payout is null;
create table if not exists gp_hucha (id bigserial primary key, player_id int not null references players on delete cascade, n int not null check (n > 0), at timestamptz not null default now(), slot bigint); -- slot: la carrera que abrió. null = aún no se ha juntado
alter table gp_dias enable row level security; alter table gp_carreras enable row level security; alter table gp_bets enable row level security; alter table gp_hucha enable row level security;
revoke all on gp_dias, gp_carreras, gp_bets, gp_hucha from public, anon, authenticated;
revoke all on sequence gp_bets_id_seq, gp_hucha_id_seq from public, anon, authenticated;

create or replace function gp_abierto(me players) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from app_config where key = 'gran_premio' and (me.hidden or tp_today() >= value::date))
$$;
-- Desde el primer Gran Premio, las de cada 3 minutos se cierran
create or replace function cr_abierto(me players) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from app_config where key = 'carreras' and (me.hidden or now() >= value::timestamptz)) and not gp_abierto(me)
$$;
-- El primer día. Lo que «Modo pruebas» haga correr antes no cuenta para el bote ni para el Mundial
create or replace function gp_desde() returns date language sql stable security definer set search_path = public as $$ select value::date from app_config where key = 'gran_premio' $$;
-- La hora de salir. Tiene que caer en un turno impar de los de 3 minutos (coches): las 16:15 lo es, y las 16:12 o las 16:18, no
create or replace function gp_abre(p_dia date) returns timestamptz language sql stable set search_path = public as $$ select (p_dia + time '16:15') at time zone 'Europe/Madrid' $$;
-- Cuándo se cierran las apuestas de una carrera (cr_cierre, según sea de renos o de coches)
create or replace function gp_cierra(c gp_carreras) returns timestamptz language sql stable set search_path = public as $$ select c.abre + cr_cierre(c.slot) * interval '1 second' $$;

-- Las 15 apuestas con regalo de cada día siguen siendo las mismas para todo: carreras, fútbol y Gran Premio
create or replace function cr_quedan(p_id int) returns int language sql stable as $$
  select greatest(0, 15 - (select count(*) from carrera_bets where player_id = p_id and regalo and at > now() - interval '26 hours' and tp_dia(at) = tp_today())
    - (select count(*) from futbol_bets where player_id = p_id and regalo and at > now() - interval '26 hours' and tp_dia(at) = tp_today())
    - (select count(*) from gp_bets where player_id = p_id and regalo and at > now() - interval '26 hours' and tp_dia(at) = tp_today()))::int
$$;

-- Todas las formas de quedar los m primeros, con lo probable que es cada una: se va eligiendo por su fuerza entre quienes faltan. ya = posiciones en p_w
create or replace function gp_primeros(p_w float8[], p_m int) returns table(ya int[], p float8) language sql immutable as $$
  with recursive w as (select i::int as i, x / sum(x) over () as w from unnest(p_w) with ordinality u(x, i)),
  r(ya, p, queda) as (select array[i], w, 1 - w from w union all select r.ya || w.i, r.p * w.w / r.queda, r.queda - w.w from r join w on w.i <> all(r.ya) where cardinality(r.ya) < p_m)
  select r.ya, r.p from r where cardinality(r.ya) = p_m
$$;

-- Sortea una carrera y la deja guardada, con sus cuotas justas (cr_cuota). p_m: cuántos cuentan en la apuesta de «entre los primeros»
create or replace function gp_monta(p_slot bigint, p_dia date, p_ronda int, p_abre timestamptz, p_quien int[], p_w float8[], p_m int, p_por int[] default '{}') returns int[]
language plpgsql set search_path = public as $$
declare o int[];
begin
  select array_agg(i::int order by -ln(1 - random()) / w) into o from unnest(p_w) with ordinality u(w, i);
  insert into gp_carreras(slot, dia, ronda, abre, orden, semilla, por, corren, parejas)
  select p_slot, p_dia, p_ronda, p_abre, o, floor(random() * 2147483647)::bigint, p_por,
    (select jsonb_agg(jsonb_build_object('n', g.n, 'quien', p_quien[g.n], 'gana', cr_cuota(g.p), 'podio', cr_cuota(t.p)) order by g.n)
      from (select ya[1] as n, p from gp_primeros(p_w, 1)) g join (select x as n, sum(q.p) as p from gp_primeros(p_w, p_m) q, unnest(q.ya) x group by x) t using (n)),
    (select jsonb_agg(jsonb_build_array(a, b, cr_cuota(p)) order by a, b) from (select least(ya[1], ya[2]) as a, greatest(ya[1], ya[2]) as b, sum(p) as p from gp_primeros(p_w, 2) group by 1, 2) x);
  return (select array_agg(p_quien[x] order by i) from unnest(o) with ordinality u(x, i));
end $$;

-- El programa de un día. Lo hace quien llega primero; los demás esperan a que acabe
create or replace function gp_prepara(p_dia date) returns void language plpgsql security definer set search_path = public as $$
declare q int[]; w float8[]; n int; m int; s1 int[]; s2 int[]; w1 float8[]; w2 float8[]; t1 int[]; t2 int[]; f int[]; b bigint := floor(extract(epoch from gp_abre(p_dia)) / 180); i int;
begin
  if exists (select 1 from gp_dias where dia = p_dia) then return; end if;
  perform pg_advisory_xact_lock(724130);
  if exists (select 1 from gp_dias where dia = p_dia) then return; end if;
  -- quién conduce hoy, en qué semifinal, y lo fuerte que viene: le dura todo el Gran Premio
  select array_agg(id order by r), array_agg(exp(1.7 * random()) order by r) into q, w from (select id, random() as r from players where not hidden offset 0) x;
  n := cardinality(q); m := (n + 1) / 2;
  if n < 10 or n > 16 then raise exception 'El Gran Premio es para 14'; end if;
  s1 := q[1:m]; w1 := w[1:m]; s2 := q[m + 1:n]; w2 := w[m + 1:n];
  t1 := (gp_monta(b, p_dia, 0, gp_abre(p_dia), s1, w1, 4))[1:4];
  t2 := (gp_monta(b + 2, p_dia, 2, gp_abre(p_dia) + interval '6 minutes', s2, w2, 4))[1:4];
  foreach i in array array[1, 3] loop
    perform gp_monta(b + i, p_dia, i, gp_abre(p_dia) + i * interval '3 minutes', (select array_agg(g) from (select g from generate_series(0, 11) g order by random() limit 6) x), (select array_agg(exp(2.1 * random())) from generate_series(1, 6)), 2);
  end loop;
  -- en la parrilla de la final se alternan las dos semifinales, por orden de llegada
  f := array[t1[1], t2[1], t1[2], t2[2], t1[3], t2[3], t1[4], t2[4]];
  perform gp_monta(b + 4, p_dia, 4, gp_abre(p_dia) + interval '12 minutes', f, (select array_agg(w[array_position(q, x)] order by i2) from unnest(f) with ordinality u(x, i2)), 3);
  -- quién gana la copa: todas las finales posibles, cada una con lo probable que es
  insert into gp_dias(dia, campeon)
  with a as materialized (select k, sum(p) as p, (select sum(w1[y]) from unnest(k) y) as van from (select (select array_agg(y order by y) from unnest(ya) y) as k, p from gp_primeros(w1, 4)) x group by k),
  c as materialized (select k, sum(p) as p, (select sum(w2[y]) from unnest(k) y) as van from (select (select array_agg(y order by y) from unnest(ya) y) as k, p from gp_primeros(w2, 4)) x group by k),
  z as (select s1[y] as quien, sum(a.p * c.p * w1[y] / (a.van + c.van)) as p from a, c, unnest(a.k) y group by 1 union all select s2[y], sum(a.p * c.p * w2[y] / (a.van + c.van)) from a, c, unnest(c.k) y group by 1)
  select p_dia, jsonb_agg(jsonb_build_object('quien', quien, 'odds', cr_cuota(p)) order by quien) from z;
end $$;

-- Lo que hay en el bote de un día: 100 de la casa, lo que se ha puesto para abrir carreras desde el Gran Premio anterior y lo que no se llevó nadie
create or replace function gp_bote(p_dia date) returns int language sql stable security definer set search_path = public as $$
  with a as (select dia, bote, para from gp_dias where dia < p_dia and dia >= gp_desde() order by dia desc limit 1)
  select 100 + coalesce((select sum(h.n) from gp_hucha h join gp_carreras c on c.slot = h.slot where c.abre < gp_abre(p_dia) and c.abre >= coalesce((select gp_abre(dia) from a), '-infinity')), 0)::int
    + coalesce((select bote from a where cardinality(para) = 0), 0)
$$;

-- Paga lo que ya ha acabado: las apuestas, una sola vez cada una, y el bote de los días que falten. La llama cualquiera que mire
create or replace function gp_pagar() returns void language plpgsql security definer set search_path = public as $$
declare g record; q int[]; t int;
begin
  if exists (select 1 from gp_bets b join gp_carreras c using (slot) where b.payout is null and c.abre <= now() - interval '163 seconds') then
    with v as (select b.id from gp_bets b join gp_carreras c using (slot) where b.payout is null and c.abre <= now() - interval '163 seconds' order by b.id for update of b skip locked),
    p as (update gp_bets x set payout = case when case x.kind when 'gana' then c.orden[1] = x.a when 'pareja' then x.a = any(c.orden[1:2]) and x.b = any(c.orden[1:2])
        when 'campeon' then (select (e->>'quien')::int = x.a from jsonb_array_elements(c.corren) e where (e->>'n')::int = c.orden[1])
        else x.a = any(c.orden[1:case when c.ronda in (0, 2) then 4 when c.ronda in (1, 3) then 2 else 3 end]) end then cr_premio(x.stake, x.odds, x.regalo) else 0 end
      from v, gp_carreras c where x.id = v.id and c.slot = x.slot returning x.id, x.player_id, x.slot, x.payout)
    insert into casino_mov(player_id, what, amount, detail) select player_id, 'carrera', payout, jsonb_build_object('c', slot, 'bet', id) from p where payout > 0;
  end if;
  for g in select d.dia, c.slot, c.orden[1] as n, (select (e->>'quien')::int from jsonb_array_elements(c.corren) e where (e->>'n')::int = c.orden[1]) as quien
    from gp_dias d join gp_carreras c on c.dia = d.dia and c.ronda = 4 where d.bote is null and c.abre <= now() - interval '163 seconds' order by d.dia for update of d loop
    -- con el día ya bloqueado: si otra persona lo ha pagado mientras se esperaba, no se repite
    if (select bote from gp_dias where dia = g.dia) is not null then continue; end if;
    select coalesce(array_agg(distinct player_id), '{}') into q from gp_bets where slot = g.slot and not prueba and ((kind = 'gana' and a = g.n) or (kind = 'campeon' and a = g.quien));
    t := gp_bote(g.dia);
    update gp_dias set bote = t, para = q where dia = g.dia;
    if q <> '{}' then insert into casino_mov(player_id, what, amount, detail) select x, 'carrera', t / cardinality(q), jsonb_build_object('bote', g.dia) from unnest(q) x; end if;
  end loop;
end $$;

create or replace function gp_apuestas(p_slot bigint, p_id int, p_campeon boolean default false) returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('who', player_id, 'kind', kind, 'a', a, 'b', b, 'stake', stake, 'odds', odds, 'regalo', regalo, 'payout', payout) order by id), '[]'::json)
  from gp_bets where slot = p_slot and (kind = 'campeon') = p_campeon and (not prueba or player_id = p_id)
$$;
-- Una carrera, como la puede ver cualquiera: quién corre la final no se sabe hasta que acaba la segunda semifinal, ni el orden hasta que se cierran las apuestas
create or replace function gp_carrera(c gp_carreras, p_id int) returns json language sql stable security definer set search_path = public as $$
  select json_build_object('slot', c.slot, 'tipo', case when c.slot % 2 = 0 then 'renos' else 'coches' end, 'extra', c.ronda = 5, 'por', c.por, 'abre', c.abre, 'cierra', gp_cierra(c),
    'corren', case when s.se then c.corren end, 'parejas', case when s.se then c.parejas end, 'apuestas', gp_apuestas(c.slot, p_id),
    'res', case when clock_timestamp() >= gp_cierra(c) then json_build_object('orden', c.orden, 'semilla', c.semilla) end)
  from (select c.ronda <> 4 or clock_timestamp() >= c.abre - interval '197 seconds' as se) s
$$;

-- Un Gran Premio entero: el programa, las apuestas y el bote
create or replace function gp_ver(p_dia date, p_id int) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('dia', p_dia, 'abre', gp_abre(p_dia), 'fin', gp_abre(p_dia) + interval '15 minutes',
    'carreras', (select jsonb_agg(gp_carrera(c, p_id)::jsonb order by c.ronda) from gp_carreras c where c.dia = p_dia and c.ronda < 5),
    'campeon', jsonb_build_object('cuotas', d.campeon, 'apuestas', gp_apuestas((select slot from gp_carreras where dia = p_dia and ronda = 4), p_id, true)),
    'bote', jsonb_build_object('total', coalesce(d.bote, gp_bote(p_dia)), 'para', d.para, 'sigue', case when d.bote is not null then gp_bote(p_dia + 1) end))
  from gp_dias d where d.dia = p_dia
$$;
-- ¿Se puede abrir la pista ahora? No desde un cuarto de hora antes del Gran Premio hasta que acaba, ni en la hora de la gala (21:00 a 22:00)
create or replace function gp_cerrada() returns boolean language sql stable security definer set search_path = public as $$
  select (now() >= gp_abre(tp_today()) - interval '15 minutes' and now() < gp_abre(tp_today()) + interval '15 minutes') or (now() at time zone 'Europe/Madrid')::time between '21:00' and '21:59:59.999'
$$;

create or replace function get_gran_premio(p_id int, p_pin text) returns json
language plpgsql volatile security definer set search_path = public set jit = off as $$
declare me players; h date; v bigint;
begin
  me := tp_auth(p_id, p_pin);
  if not gp_abierto(me) then return json_build_object('on', false); end if;
  h := tp_today(); perform gp_prepara(h); perform gp_pagar(); perform cr_pagar(); -- cr_pagar: lo que quedara de las de cada 3 minutos
  select slot into v from gp_carreras where ronda = 5 and abre > now() - interval '180 seconds' order by abre desc limit 1;
  return (gp_ver(h, p_id) || jsonb_build_object('on', true, 'now', clock_timestamp(), 'quedan', cr_quedan(p_id), 'saldo', tp_saldo(p_id),
    'ayer', (select max(dia) from gp_dias where dia < h and dia >= gp_desde() and bote is not null),
    -- el Mundial: 10, 8, 6, 5, 4, 3, 2 y 1 por el puesto en cada final
    'mundial', (select jsonb_agg(jsonb_build_object('quien', p.id, 'puntos', coalesce(x.puntos, 0), 'copas', coalesce(x.copas, 0)) order by coalesce(x.puntos, 0) desc, coalesce(x.copas, 0) desc, p.id)
      from players p left join (select (e->>'quien')::int as quien, sum((array[10, 8, 6, 5, 4, 3, 2, 1])[array_position(c.orden, (e->>'n')::int)]) as puntos, count(*) filter (where c.orden[1] = (e->>'n')::int) as copas
        from gp_carreras c, jsonb_array_elements(c.corren) e where c.ronda = 4 and c.dia >= gp_desde() and c.abre <= now() - interval '163 seconds' group by 1) x on x.quien = p.id where not p.hidden),
    'pista', jsonb_build_object('cerrada', gp_cerrada(), 'quedan', greatest(0, 4 - (select count(*) from gp_carreras where dia = h and ronda = 5)),
      'hucha', (select coalesce(jsonb_agg(jsonb_build_object('who', x.player_id, 'n', x.n) order by x.i), '[]') from (select player_id, sum(n) as n, min(id) as i from gp_hucha where slot is null group by player_id) x),
      'va', (select gp_carrera(c, p_id) from gp_carreras c where c.slot = v))))::json;
end $$;
-- El de otro día, para quien se lo perdió
create or replace function get_gran_premio_dia(p_id int, p_pin text, p_dia date) returns json
language plpgsql stable security definer set search_path = public set jit = off as $$
declare me players;
begin
  me := tp_auth(p_id, p_pin);
  if not gp_abierto(me) or not exists (select 1 from gp_dias where dia = p_dia and bote is not null) then return null; end if;
  return gp_ver(p_dia, p_id)::json;
end $$;

-- Apostar: hasta 3 veces por carrera (y otras 3 a la copa), de 10 a 100 y con 1.000 de premio máximo; fuera de hora, hasta 50 y 500, y sin regalo
create or replace function gp_apostar(p_id int, p_pin text, p_slot bigint, p_kind text, p_a int, p_b int, p_stake int) returns json
language plpgsql security definer set search_path = public set jit = off as $$
declare me players; c gp_carreras; q numeric; v_a int := p_a; v_b int; tengo int; quedan int; copa boolean := p_kind = 'campeon'; tope int; premio int; t timestamptz;
begin
  me := tp_auth(p_id, p_pin);
  if not gp_abierto(me) then raise exception 'El Gran Premio todavía no ha empezado'; end if;
  if p_kind = 'pareja' then v_a := least(p_a, p_b); v_b := greatest(p_a, p_b); end if;
  perform pg_advisory_xact_lock(724018, p_id); -- el mismo cerrojo que el resto del casino
  select * into c from gp_carreras where slot = p_slot; t := clock_timestamp();
  if c.slot is null or c.dia <> tp_today() or (copa and (c.ronda <> 4 or t >= gp_abre(c.dia))) or (not copa and (t >= gp_cierra(c) or (c.ronda = 4 and t < c.abre - interval '197 seconds')))
    then raise exception 'Ya no se admiten apuestas en esta carrera'; end if;
  tope := case when c.ronda = 5 then 50 else 100 end; premio := case when c.ronda = 5 then 500 else 1000 end;
  if p_stake is null or p_stake < 10 or p_stake > tope or p_stake % 10 <> 0 then raise exception 'Se apuesta de 10 a %, de diez en diez', tope; end if;
  q := case p_kind when 'campeon' then (select (e->>'odds')::numeric from gp_dias d, jsonb_array_elements(d.campeon) e where d.dia = c.dia and (e->>'quien')::int = v_a)
    when 'pareja' then (select (e->>2)::numeric from jsonb_array_elements(c.parejas) e where (e->>0)::int = v_a and (e->>1)::int = v_b)
    when 'gana' then (select (e->>'gana')::numeric from jsonb_array_elements(c.corren) e where (e->>'n')::int = v_a)
    when 'podio' then (select (e->>'podio')::numeric from jsonb_array_elements(c.corren) e where (e->>'n')::int = v_a) end;
  if q is null then raise exception 'Esa apuesta no se admite'; end if;
  if p_stake * q > premio then raise exception 'El premio máximo es de % piñitas: apuesta un poco menos', case when premio = 1000 then '1.000' else '500' end; end if;
  if (select count(*) from gp_bets where slot = p_slot and player_id = p_id and (kind = 'campeon') = copa) >= 3 then raise exception 'Como mucho, 3 apuestas por carrera'; end if;
  if exists (select 1 from gp_bets x where x.slot = p_slot and x.player_id = p_id and x.kind = p_kind and x.a = v_a and x.b is not distinct from v_b) then raise exception 'Esa ya la tienes apostada'; end if;
  tengo := tp_saldo(p_id);
  if tengo < p_stake then raise exception 'No te llegan las piñitas'; end if;
  quedan := cr_quedan(p_id);
  insert into gp_bets(slot, player_id, prueba, kind, a, b, stake, odds, regalo) values (p_slot, p_id, me.hidden, p_kind, v_a, v_b, p_stake, q, quedan > 0 and c.ronda <> 5);
  insert into casino_mov(player_id, what, amount, detail) values (p_id, 'carrera', -p_stake, jsonb_build_object('c', p_slot));
  return json_build_object('odds', q, 'saldo', tengo - p_stake, 'quedan', case when c.ronda = 5 then 0 else greatest(0, quedan - 1) end, 'apuestas', gp_apuestas(p_slot, p_id));
end $$;

-- Poner piñitas para abrir la pista. Al llegar a 50 sale una de coches en ese momento. No se devuelven: van al bote
create or replace function gp_poner(p_id int, p_pin text, p_n int) returns json
language plpgsql security definer set search_path = public set jit = off as $$
declare me players; van int; pone int; s bigint; q int[];
begin
  me := tp_auth(p_id, p_pin);
  if not gp_abierto(me) then raise exception 'El Gran Premio todavía no ha empezado'; end if;
  if me.hidden then raise exception 'En «Modo pruebas» no se ponen piñitas'; end if;
  if p_n is null or p_n < 10 or p_n > 50 or p_n % 10 <> 0 then raise exception 'Se ponen de 10 a 50, de diez en diez'; end if;
  perform pg_advisory_xact_lock(724131); -- de una en una: que no se junten dos carreras
  perform pg_advisory_xact_lock(724018, p_id);
  if gp_cerrada() or exists (select 1 from gp_carreras where ronda = 5 and abre > now() - interval '180 seconds') or (select count(*) from gp_carreras where ronda = 5 and dia = tp_today()) >= 4
    then raise exception 'Ahora mismo no se puede abrir la pista'; end if;
  select coalesce(sum(n), 0) into van from gp_hucha where slot is null;
  pone := least(p_n, 50 - van);
  if tp_saldo(p_id) < pone then raise exception 'No te llegan las piñitas'; end if;
  insert into gp_hucha(player_id, n) values (p_id, pone);
  insert into casino_mov(player_id, what, amount, detail) values (p_id, 'carrera', -pone, '{"pista": true}');
  if van + pone >= 50 then
    select coalesce(max(slot), 999999999) + 2 into s from gp_carreras where ronda = 5;
    select array_agg(id) into q from (select id from players where not hidden order by random() limit 8) x;
    perform gp_monta(s, tp_today(), 5, clock_timestamp(), q, (select array_agg(exp(1.7 * random())) from generate_series(1, 8)), 3,
      (select array_agg(player_id order by i) from (select player_id, min(id) as i from gp_hucha where slot is null group by 1) x));
    update gp_hucha set slot = s where slot is null;
  end if;
  return get_gran_premio(p_id, p_pin);
end $$;

-- Al entrar en el casino se pregunta junto a lo demás. get_estadio es de la liga de fútbol (098): si aún no está, nadie la pide
create or replace function get_varios(p_id int, p_pin text, p_que text[]) returns json
language plpgsql volatile security definer set search_path = public set jit = off as $$
declare f text; j json; ks text[] := '{}'; vs json[] := '{}';
begin
  perform tp_auth(p_id, p_pin);
  foreach f in array array['get_today', 'get_teaser', 'get_live', 'get_board', 'get_messages', 'get_reactions', 'get_trophy_stats', 'get_medal_stats',
    'get_quien', 'get_salon', 'get_marcas', 'get_mission', 'get_frase', 'get_casino', 'get_carreras', 'get_futbol', 'get_estadio', 'get_gran_premio'] loop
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

revoke all on function gp_abierto(players), gp_desde(), gp_abre(date), gp_cierra(gp_carreras), gp_primeros(float8[], int), gp_monta(bigint, date, int, timestamptz, int[], float8[], int, int[]), gp_prepara(date), gp_bote(date), gp_pagar(),
  gp_apuestas(bigint, int, boolean), gp_carrera(gp_carreras, int), gp_ver(date, int), gp_cerrada() from public, anon, authenticated;
revoke all on function get_gran_premio(int, text), get_gran_premio_dia(int, text, date), gp_apostar(int, text, bigint, text, int, int, int), gp_poner(int, text, int) from public;
grant execute on function get_gran_premio(int, text), get_gran_premio_dia(int, text, date), gp_apostar(int, text, bigint, text, int, int, int), gp_poner(int, text, int) to anon, authenticated;
