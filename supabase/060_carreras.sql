-- Carreras con apuestas en el casino: cada 3 minutos sale una, de renos o de coches por turnos, y todos ven la misma. Nada de esto toca la liga.
-- No hay procesos de fondo ni una fila por carrera: quién corre, las cuotas y el orden de llegada salen siempre iguales de una semilla
-- secreta y del número de carrera (el minuto en que empieza entre 3). El orden no sale de aquí hasta que se cierran las apuestas.
-- Un móvil mirando hace 2 o 3 consultas por carrera; el resto lo dibuja él con la hora del servidor.
-- Se enciende con: insert into app_config values ('carreras', '2026-12-27 11:00+01'); antes de esa hora solo lo ve «Modo pruebas».
-- No redefine nada del casino: se paga con filas what = 'carrera' en casino_mov, que tp_pinitas ya suma en «mesas».
set local lock_timeout = '3s';

create table if not exists carrera_bets (
  id bigserial primary key,
  slot bigint not null, -- número de carrera
  player_id int not null references players on delete cascade,
  prueba boolean not null default false, -- las de «Modo pruebas» no las ve el grupo
  kind text not null check (kind in ('gana', 'podio', 'pareja')),
  a int not null,
  b int, -- solo en la pareja, y siempre a < b
  stake int not null check (stake between 10 and 100 and stake % 10 = 0),
  odds numeric not null,
  regalo boolean not null default false, -- si acierta, cobra un 10 % más: las 15 primeras de cada persona al día
  payout int, -- null hasta que acaba la carrera
  at timestamptz not null default now()
);
create index if not exists carrera_bets_slot on carrera_bets(slot);
create index if not exists carrera_bets_quien on carrera_bets(player_id, id desc);
create index if not exists carrera_bets_vivas on carrera_bets(slot) where payout is null;
alter table carrera_bets enable row level security;
revoke all on carrera_bets from public, anon, authenticated;
revoke all on sequence carrera_bets_id_seq from public, anon, authenticated;
insert into app_config values ('carreras_semilla', gen_random_uuid()::text) on conflict do nothing;

-- Segundos desde que empieza el turno: hasta cuándo se apuesta (cr_cierre), la salida (6 después) y cuándo ha llegado hasta el último (163). El turno
-- dura 180. Los coches cierran antes porque dan cuatro vueltas y paran en boxes.
-- (Las de aquí hasta cr_cuotas van sin «security definer» para que Postgres las funda en la consulta; solo las llaman las de abajo.)
create or replace function cr_hora(p_slot bigint, p_mas int) returns timestamptz language sql immutable as $$ select to_timestamp(p_slot * 180 + p_mas) $$;
create or replace function cr_cierre(p_slot bigint) returns int language sql immutable as $$ select case when p_slot % 2 = 0 then 110 else 95 end $$;
create or replace function cr_semilla(p_slot bigint) returns text language sql stable as $$
  select value || ':' || p_slot from app_config where key = 'carreras_semilla'
$$;
-- Azar entre 0 y 1 (sin llegar a ninguno), siempre el mismo para el mismo texto
create or replace function cr_azar(p_txt text) returns float8 language sql immutable as $$ select ((('x' || substr(md5(p_txt), 1, 8))::bit(32)::bigint & 4294967295) + 0.5) / 4294967296 $$;

-- Quién corre: n es el dorsal; quien, el reno (0-11, lista RENOS de src/carreras.js) o la persona que conduce; w, lo fuerte que viene hoy
create or replace function cr_parrilla(p_slot bigint) returns table(n int, quien int, w float8) language sql stable as $$
  with s as (select cr_semilla(p_slot) as s),
  x as (select g as id from generate_series(0, 11) g where p_slot % 2 = 0 union all select id from players where not hidden and p_slot % 2 = 1),
  e as (select id, row_number() over (order by md5(s.s || ':q' || id), id)::int as n from x, s)
  select e.n, e.id, exp(2.1 * cr_azar(s.s || ':w' || e.n)) from e, s where e.n <= case when p_slot % 2 = 0 then 6 else 8 end order by 1
$$;

-- Orden de llegada (dorsales). Cada uno tiene una probabilidad de ganar proporcional a su fuerza; el segundo, igual entre los que quedan, etc.
create or replace function cr_orden(p_slot bigint) returns int[] language sql stable as $$
  select array_agg(p.n order by -ln(cr_azar(cr_semilla(p_slot) || ':o' || p.n)) / p.w) from cr_parrilla(p_slot) p
$$;

-- De probabilidad a cuota: justa, 1 / p, sin que la casa se quede nada (1 de cada 4 = x4), con tope de 100. null = va tan de favorito que no se admite.
-- Lo que hace que compense apostar es el regalo (cr_premio), que va con las primeras de cada día: así no se saca una fortuna a base de repetir.
create or replace function cr_cuota(p float8) returns numeric language sql immutable as $$
  select case when p * 1.1 <= 1 then least(100, case when p > 0.1 then trunc((1 / p)::numeric, 2) else trunc((1 / p)::numeric, 1) end) end
$$;
create or replace function cr_premio(p_stake int, p_odds numeric, p_regalo boolean) returns int language sql immutable as $$
  select (round(p_stake * p_odds) + case when p_regalo then round(p_stake * p_odds / 10) else 0 end)::int
$$;
-- Apuestas con regalo que le quedan hoy
create or replace function cr_quedan(p_id int) returns int language sql stable as $$
  select greatest(0, 15 - count(*))::int from carrera_bets where player_id = p_id and regalo and at > now() - interval '26 hours' and tp_dia(at) = tp_today()
$$;
-- Cuotas de una carrera, exactas: gana; podio (los 2 primeros en los renos, los 3 primeros en los coches); pareja (los 2 primeros, en cualquier orden)
create or replace function cr_cuotas(p_slot bigint) returns table(kind text, a int, b int, odds numeric) language sql stable as $$
  with p as materialized (select n, w / sum(w) over () as w from cr_parrilla(p_slot)),
  d as materialized (select i.n as i, j.n as j, i.w * j.w / (1 - i.w) as p, i.w + j.w as van from p i join p j on j.n <> i.n)
  select 'gana', n, null::int, cr_cuota(w) from p
  union all
  select 'podio', p.n, null, cr_cuota(p.w + (select sum(d.p) from d where d.j = p.n)
    + case when p_slot % 2 = 0 then 0 else (select sum(d.p * p.w / (1 - d.van)) from d where p.n not in (d.i, d.j)) end) from p
  union all
  select 'pareja', x.i, x.j, cr_cuota(x.p + y.p) from d x join d y on y.i = x.j and y.j = x.i where x.i < x.j
$$;

create or replace function cr_abierto(me players) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from app_config where key = 'carreras' and (me.hidden or now() >= value::timestamptz))
$$;

-- Paga las carreras que ya han acabado. La llama cualquiera que mire; cada apuesta se paga una sola vez.
create or replace function cr_pagar() returns void language plpgsql security definer set search_path = public as $$
declare t bigint := floor((extract(epoch from now()) - 163) / 180); -- la última que ya ha terminado
begin
  if not exists (select 1 from carrera_bets where payout is null and slot <= t) then return; end if;
  with v as (select id, slot from carrera_bets where payout is null and slot <= t order by id for update skip locked),
  o as (select s.slot, cr_orden(s.slot) as o from (select distinct slot from v) s),
  c as (update carrera_bets x set payout = case when case x.kind when 'gana' then o.o[1] = x.a when 'pareja' then x.a in (o.o[1], o.o[2]) and x.b in (o.o[1], o.o[2])
      else x.a = any(o.o[1:case when x.slot % 2 = 0 then 2 else 3 end]) end then cr_premio(x.stake, x.odds, x.regalo) else 0 end
    from v join o on o.slot = v.slot where x.id = v.id returning x.id, x.player_id, x.slot, x.payout)
  insert into casino_mov(player_id, what, amount, detail) select player_id, 'carrera', payout, jsonb_build_object('c', slot, 'bet', id) from c where payout > 0;
end $$;

-- Todo lo de la carrera del momento
create or replace function get_carreras(p_id int, p_pin text) returns json
language plpgsql volatile security definer set search_path = public set jit = off as $$
declare me players; s bigint; t timestamptz := clock_timestamp(); cerrada boolean;
begin
  me := tp_auth(p_id, p_pin);
  if not cr_abierto(me) then return json_build_object('on', false); end if;
  perform cr_pagar();
  s := floor(extract(epoch from t) / 180); cerrada := t >= cr_hora(s, cr_cierre(s));
  return (with q as materialized (select * from cr_cuotas(s))
    select json_build_object('on', true, 'now', clock_timestamp(), 'slot', s, 'tipo', case when s % 2 = 0 then 'renos' else 'coches' end,
      'abre', cr_hora(s, 0), 'cierra', cr_hora(s, cr_cierre(s)), 'sale', cr_hora(s, cr_cierre(s) + 6), 'quedan', cr_quedan(p_id), 'fin', cr_hora(s, 180),
      'corren', (select json_agg(json_build_object('n', p.n, 'quien', p.quien, 'gana', (select odds from q where kind = 'gana' and a = p.n), 'podio', (select odds from q where kind = 'podio' and a = p.n)) order by p.n) from cr_parrilla(s) p),
      'parejas', (select json_agg(json_build_array(a, b, odds) order by a, b) from q where kind = 'pareja'),
      'apuestas', (select coalesce(json_agg(json_build_object('who', player_id, 'kind', kind, 'a', a, 'b', b, 'stake', stake, 'odds', odds, 'regalo', regalo) order by id), '[]'::json) from carrera_bets where slot = s and (not prueba or player_id = p_id)),
      -- lo que no se puede saber hasta que no se apuesta más
      'res', case when cerrada then json_build_object('orden', cr_orden(s), 'semilla', floor(cr_azar(cr_semilla(s) || ':dibujo') * 2147483647)::bigint) end,
      'ultimas', (select json_agg(json_build_object('slot', x, 'quien', (select p.quien from cr_parrilla(x) p order by -ln(cr_azar(cr_semilla(x) || ':o' || p.n)) / p.w limit 1)) order by x desc) from generate_series(s - 6, s - 1) x),
      'mias', (select coalesce(json_agg(json_build_object('slot', x.slot, 'kind', x.kind, 'stake', x.stake, 'payout', x.payout, 'a', x.qa, 'b', x.qb) order by x.id desc), '[]'::json)
        from (select b.*, (select quien from cr_parrilla(b.slot) where n = b.a) as qa, (select quien from cr_parrilla(b.slot) where n = b.b) as qb from carrera_bets b where b.player_id = p_id and b.payout is not null order by b.id desc limit 5) x)));
end $$;

-- Apostar: hasta 3 veces por carrera, de 10 a 100 de diez en diez, y como mucho 1.000 de premio (sin contar el regalo). No se puede quitar.
create or replace function carreras_apostar(p_id int, p_pin text, p_slot bigint, p_kind text, p_a int, p_b int, p_stake int) returns json
language plpgsql security definer set search_path = public set jit = off as $$
declare me players; q numeric; v_a int := p_a; v_b int; tengo int; quedan int;
begin
  me := tp_auth(p_id, p_pin);
  if not cr_abierto(me) then raise exception 'Las carreras todavía no han abierto'; end if;
  if p_kind = 'pareja' then v_a := least(p_a, p_b); v_b := greatest(p_a, p_b); end if;
  if p_stake is null or p_stake < 10 or p_stake > 100 or p_stake % 10 <> 0 then raise exception 'Se apuesta de 10 a 100, de diez en diez'; end if;
  perform pg_advisory_xact_lock(724018, p_id); -- el mismo cerrojo que el resto del casino
  if clock_timestamp() < cr_hora(p_slot, 0) or clock_timestamp() >= cr_hora(p_slot, cr_cierre(p_slot)) then raise exception 'Ya no se admiten apuestas en esta carrera'; end if;
  select c.odds into q from cr_cuotas(p_slot) c where c.kind = p_kind and c.a = v_a and c.b is not distinct from v_b;
  if q is null then raise exception 'Esa apuesta no se admite'; end if;
  if p_stake * q > 1000 then raise exception 'El premio máximo es de 1.000 piñitas: apuesta un poco menos'; end if;
  if (select count(*) from carrera_bets where slot = p_slot and player_id = p_id) >= 3 then raise exception 'Como mucho, 3 apuestas por carrera'; end if;
  if exists (select 1 from carrera_bets x where x.slot = p_slot and x.player_id = p_id and x.kind = p_kind and x.a = v_a and x.b is not distinct from v_b) then raise exception 'Esa ya la tienes apostada'; end if;
  select saldo into tengo from tp_pinitas() where player_id = p_id;
  if tengo < p_stake then raise exception 'No te llegan las piñitas'; end if;
  quedan := cr_quedan(p_id);
  insert into carrera_bets(slot, player_id, prueba, kind, a, b, stake, odds, regalo) values (p_slot, p_id, me.hidden, p_kind, v_a, v_b, p_stake, q, quedan > 0);
  insert into casino_mov(player_id, what, amount, detail) values (p_id, 'carrera', -p_stake, jsonb_build_object('c', p_slot));
  return json_build_object('odds', q, 'saldo', tengo - p_stake, 'quedan', greatest(0, quedan - 1),
    'apuestas', (select json_agg(json_build_object('who', player_id, 'kind', kind, 'a', a, 'b', b, 'stake', stake, 'odds', odds, 'regalo', regalo) order by id) from carrera_bets where slot = p_slot and (not prueba or player_id = p_id)));
end $$;

revoke all on function cr_hora(bigint, int), cr_cierre(bigint), cr_premio(int, numeric, boolean), cr_quedan(int), cr_semilla(bigint), cr_azar(text), cr_parrilla(bigint), cr_orden(bigint), cr_cuota(float8), cr_cuotas(bigint), cr_abierto(players), cr_pagar() from public, anon, authenticated;
revoke all on function get_carreras(int, text), carreras_apostar(int, text, bigint, text, int, int, int) from public;
grant execute on function get_carreras(int, text), carreras_apostar(int, text, bigint, text, int, int, int) to anon, authenticated;
