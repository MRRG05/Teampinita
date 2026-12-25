-- QuintoWar: la partida de verdad entre todos. Tablas y funciones nuevas; no toca la liga, el muro ni el casino.
-- Las reglas están en src/zonas/reglas.js y las aplica la función edge «quintowar», que es quien resuelve los turnos: aquí solo se guardan
-- las jugadas, se comprueba quién puede hacer qué y se manda a cada equipo lo que puede ver (vista0 y vista1, ya sin el pícaro rival).
-- El calendario es la clave 'zonas_plan' de app_config: {"empieza":"2026-12-28","acaba":"2027-01-04","horas":[16,17,18,19,20,21]}, hora de Madrid.
-- Sin ella no hay partida. Se puede cambiar con la partida en marcha: el turno siguiente pasa a la próxima hora del plan nuevo.
set local lock_timeout = '3s';

create table if not exists qw_partidas (
  id bigserial primary key,
  estado text not null default 'viva' check (estado in ('viva', 'fin', 'nula')),
  empieza date not null, -- la del plan con el que se creó: un plan no crea dos partidas
  turno int not null default 1,
  cierra_at timestamptz, -- cuándo se descubre el turno en marcha
  s jsonb not null, -- la partida entera. No sale nunca del servidor
  vista0 jsonb not null, vista1 jsonb not null,
  v0 int not null default 1, v1 int not null default 1, -- cambian con cada jugada del equipo, para no mandar lo que el móvil ya tiene
  gente int[] not null, -- players.id de cada ficha, en el orden de s.J; null en los refuerzos
  lideres int[] not null, -- ficha que lidera este turno en cada equipo
  created_at timestamptz not null default now()
);
create unique index if not exists qw_una_viva on qw_partidas ((true)) where estado = 'viva';
create table if not exists qw_ordenes (
  partida bigint not null references qw_partidas on delete cascade,
  turno int not null, ficha int not null,
  orden jsonb not null,
  por int not null, -- ficha de quien la dio: la suya propia manda sobre la del líder
  at timestamptz not null default clock_timestamp(),
  primary key (partida, turno, ficha)
);
create table if not exists qw_recursos (
  partida bigint not null references qw_partidas on delete cascade,
  turno int not null, eq int not null check (eq in (0, 1)),
  ap jsonb not null, por int not null, at timestamptz not null default clock_timestamp(),
  primary key (partida, turno, eq)
);
create table if not exists qw_turnos ( -- lo jugado, para poder repasarlo o rehacerlo
  partida bigint not null references qw_partidas on delete cascade,
  turno int not null, antes jsonb not null, planes jsonb not null, r jsonb not null, at timestamptz not null default clock_timestamp(),
  primary key (partida, turno)
);
alter table qw_partidas enable row level security; alter table qw_ordenes enable row level security; alter table qw_recursos enable row level security; alter table qw_turnos enable row level security;
revoke all on qw_partidas, qw_ordenes, qw_recursos, qw_turnos from anon, authenticated;

create or replace function qw_plan() returns jsonb language sql stable security definer set search_path = public as $$ select value::jsonb from app_config where key = 'zonas_plan' $$;
-- La próxima hora del plan a partir de un momento; null si ya no quedan
create or replace function qw_siguiente(p_plan jsonb, p_desde timestamptz) returns timestamptz language sql stable set search_path = public as $$
  select min(t) from (
    select (d::date + make_interval(hours => h::int)) at time zone 'Europe/Madrid' t
    from generate_series((p_plan->>'empieza')::date, (p_plan->>'acaba')::date, interval '1 day') d, jsonb_array_elements_text(p_plan->'horas') h) x
  where t > p_desde
$$;
create or replace function qw_ficha(p qw_partidas, p_id int) returns int language sql immutable set search_path = public as $$ select array_position(p.gente, p_id) - 1 $$;
create or replace function qw_eq(p qw_partidas, p_ficha int) returns int language sql immutable set search_path = public as $$ select (p.s->'J'->p_ficha->>'eq')::int $$;

-- El cartel de «Hoy» y del Salón, ahora también con la partida
create or replace function get_zonas(p_id int, p_pin text) returns json language plpgsql stable security definer set search_path = public set jit = off as $$
declare me players; c jsonb; manda boolean; abierto boolean; p qw_partidas; f int;
begin
  me := tp_auth(p_id, p_pin);
  select jsonb_object_agg(key, value) into c from app_config where key in ('zonas', 'zonas_llave', 'zonas_plan');
  manda := qw_manda(me);
  abierto := coalesce(now() >= (c->>'zonas')::timestamptz, false);
  if c->>'zonas' is null or not (abierto or manda) then return json_build_object('on', false); end if;
  select * into p from qw_partidas where estado <> 'nula' order by id desc limit 1;
  f := qw_ficha(p, me.id);
  return json_build_object('on', true, 'abierto', abierto, 'manda', manda, 'llave', c->>'zonas_llave', 'plan', (c->>'zonas_plan')::json, 'now', clock_timestamp(),
    'partida', case when f is not null then json_build_object('estado', p.estado, 'turno', p.turno, 'cierra', p.cierra_at, 'pts', p.s->'pts', 'eq', qw_eq(p, f), 'lider', p.lideres[qw_eq(p, f) + 1] = f,
      'falta', p.estado = 'viva' and not exists (select 1 from qw_ordenes where partida = p.id and turno = p.turno and ficha = f and por = f)) end);
end $$;

-- La partida, vista por el equipo de quien pregunta. p_v: lo que ya tiene el móvil; si no ha cambiado nada se contesta en corto
create or replace function get_quintowar(p_id int, p_pin text, p_v text default null) returns json language plpgsql stable security definer set search_path = public set jit = off as $$
declare me players; p qw_partidas; f int; e int; v text;
begin
  me := tp_auth(p_id, p_pin);
  select * into p from qw_partidas where estado <> 'nula' order by id desc limit 1;
  f := qw_ficha(p, me.id);
  if f is null or not (qw_manda(me) or exists (select 1 from app_config where key = 'zonas' and now() >= value::timestamptz)) then return json_build_object('on', false); end if;
  e := qw_eq(p, f); v := concat_ws('.', p.id, p.turno, p.estado, case when e = 0 then p.v0 else p.v1 end);
  if v = p_v then return json_build_object('on', true, 'igual', true, 'cierra', p.cierra_at, 'now', clock_timestamp()); end if;
  return json_build_object('on', true, 'v', v, 'id', p.id, 'estado', p.estado, 'turno', p.turno, 'cierra', p.cierra_at, 'now', clock_timestamp(), 'yo', f, 'lider', p.lideres[e + 1],
    'vista', case when e = 0 then p.vista0 else p.vista1 end,
    'ord', (select coalesce(json_agg(json_build_object('j', o.ficha, 'o', o.orden, 'por', o.por) order by (o.por = o.ficha) desc, o.at), '[]'::json) from qw_ordenes o where o.partida = p.id and o.turno = p.turno and qw_eq(p, o.ficha) = e),
    'ap', (select ap from qw_recursos where partida = p.id and turno = p.turno and eq = e));
end $$;

-- La partida en marcha, bloqueada, y la ficha de quien juega. El turno que se juega tiene que ser el que está abierto
create or replace function qw_entra(p_id int, p_pin text, p_turno int, out p qw_partidas, out f int, out e int) language plpgsql security definer set search_path = public as $$
declare me players;
begin
  me := tp_auth(p_id, p_pin);
  select * into p from qw_partidas where estado = 'viva' for update;
  f := qw_ficha(p, me.id);
  if f is null then raise exception 'No hay ninguna partida en marcha'; end if;
  if p.turno <> p_turno or clock_timestamp() >= p.cierra_at then raise exception 'Ese turno ya se ha cerrado'; end if;
  e := qw_eq(p, f);
end $$;

-- Una orden: la de tu ficha o, si lideras, la de quien no haya elegido y la de los refuerzos
create or replace function qw_orden(p_id int, p_pin text, p_turno int, p_ficha int, p_orden json) returns void language plpgsql security definer set search_path = public as $$
declare x record; o jsonb := p_orden::jsonb; k text := o->>'k';
begin
  select * into x from qw_entra(p_id, p_pin, p_turno);
  if p_ficha <> x.f then
    if (x.p).lideres[x.e + 1] <> x.f or qw_eq(x.p, p_ficha) is distinct from x.e then raise exception 'Esa ficha no la mueves tú'; end if;
    if exists (select 1 from qw_ordenes where partida = (x.p).id and turno = p_turno and ficha = p_ficha and por = p_ficha) then raise exception 'Ya ha elegido su jugada'; end if;
  end if;
  if k is null or k not in ('mover', 'apoyar', 'atacar', 'exprimir', 'vigilar') or (k in ('mover', 'apoyar', 'atacar') and coalesce(o->>'z', '') !~ '^\d{1,2}$') then raise exception 'Esa orden no vale'; end if;
  insert into qw_ordenes(partida, turno, ficha, orden, por) values ((x.p).id, p_turno, p_ficha, case when k in ('mover', 'apoyar', 'atacar') then jsonb_build_object('k', k, 'z', (o->>'z')::int) else jsonb_build_object('k', k) end, x.f)
    on conflict (partida, turno, ficha) do update set orden = excluded.orden, por = excluded.por, at = excluded.at;
  update qw_partidas set v0 = v0 + (x.e = 0)::int, v1 = v1 + (x.e = 1)::int where id = (x.p).id;
end $$;

-- Los recursos de las batallas, que pone quien lidera: { zona: { comida: 1 } }
create or replace function qw_recurso(p_id int, p_pin text, p_turno int, p_ap json) returns void language plpgsql security definer set search_path = public as $$
declare x record;
begin
  select * into x from qw_entra(p_id, p_pin, p_turno);
  if (x.p).lideres[x.e + 1] <> x.f then raise exception 'Los recursos los pone quien lidera'; end if;
  if json_typeof(p_ap) is distinct from 'object' or length(p_ap::text) > 600 then raise exception 'Esos recursos no valen'; end if;
  insert into qw_recursos(partida, turno, eq, ap, por) values ((x.p).id, p_turno, x.e, p_ap::jsonb, x.f) on conflict (partida, turno, eq) do update set ap = excluded.ap, por = excluded.por, at = excluded.at;
  update qw_partidas set v0 = v0 + (x.e = 0)::int, v1 = v1 + (x.e = 1)::int where id = (x.p).id;
end $$;

-- Las fechas y las horas, desde el móvil de quien lo lleva. null las quita, si aún no ha empezado
create or replace function zonas_fechas(p_id int, p_pin text, p_plan json) returns void language plpgsql security definer set search_path = public as $$
declare a date; b date; h int[]; plan jsonb;
begin
  if not qw_manda(tp_auth(p_id, p_pin)) then raise exception 'Las fechas las pone otra persona'; end if;
  if p_plan is null or json_typeof(p_plan) = 'null' then
    if exists (select 1 from qw_partidas where estado = 'viva') then raise exception 'La partida ya ha empezado'; end if;
    delete from app_config where key = 'zonas_plan'; return;
  end if;
  a := (p_plan->>'empieza')::date; b := (p_plan->>'acaba')::date;
  select array_agg(distinct x::int order by x::int) into h from json_array_elements_text(p_plan->'horas') x;
  if a is null or b is null or b < a or b - a > 14 then raise exception 'Esas fechas no valen'; end if;
  if h is null or cardinality(h) > 12 or h[1] < 0 or h[cardinality(h)] > 23 then raise exception 'Esas horas no valen'; end if;
  plan := jsonb_build_object('empieza', a, 'acaba', b, 'horas', to_jsonb(h));
  if qw_siguiente(plan, now()) is null then raise exception 'Con esas fechas ya habría terminado'; end if;
  insert into app_config(key, value) values ('zonas_plan', plan::text) on conflict (key) do update set value = excluded.value;
  update qw_partidas set cierra_at = qw_siguiente(plan, now()), v0 = v0 + 1, v1 = v1 + 1 where estado = 'viva' and cierra_at > now();
end $$;

-- ---------- lo que usa la función edge, con el mismo secreto que los avisos ----------
create or replace function qw_secreto(p_s text) returns void language plpgsql stable security definer set search_path = public as $$
begin if p_s is null or p_s is distinct from (select value from app_config where key = 'cron_secret') then raise exception 'No'; end if; end $$;
-- ¿Toca estrenar partida? Desde la medianoche del primer día, una vez por plan y solo con QuintoWar abierto
create or replace function qw_toca_estrenar() returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select now() >= (p->>'empieza')::date::timestamp at time zone 'Europe/Madrid' and qw_siguiente(p, now()) is not null from qw_plan() p), false)
    and exists (select 1 from app_config where key = 'zonas' and now() >= value::timestamptz)
    and not exists (select 1 from qw_partidas where estado = 'viva' or (estado = 'fin' and empieza >= (qw_plan()->>'empieza')::date))
$$;
create or replace function qw_pendiente(p_secreto text) returns json language plpgsql stable security definer set search_path = public as $$
declare p qw_partidas;
begin
  perform qw_secreto(p_secreto);
  if qw_toca_estrenar() then return json_build_object('que', 'estrena', 'jugadores', (select json_agg(json_build_object('id', id, 'name', name)) from players where not hidden)); end if;
  select * into p from qw_partidas where estado = 'viva' and cierra_at <= clock_timestamp();
  if p.id is null then return json_build_object('que', 'nada'); end if;
  return json_build_object('que', 'juega', 'id', p.id, 'turno', p.turno, 's', p.s, 'vistas', json_build_array(p.vista0, p.vista1),
    'ordenes', (select coalesce(json_agg(json_build_object('j', ficha, 'o', orden) order by (por = ficha) desc, at), '[]'::json) from qw_ordenes where partida = p.id and turno = p.turno),
    'ap', json_build_array((select ap from qw_recursos where partida = p.id and turno = p.turno and eq = 0), (select ap from qw_recursos where partida = p.id and turno = p.turno and eq = 1)));
end $$;
create or replace function qw_estrena(p_secreto text, p_s jsonb, p_vistas jsonb, p_gente int[], p_lideres int[]) returns boolean language plpgsql security definer set search_path = public as $$
begin
  perform qw_secreto(p_secreto);
  if not qw_toca_estrenar() then return false; end if;
  insert into qw_partidas(empieza, cierra_at, s, vista0, vista1, gente, lideres) values ((qw_plan()->>'empieza')::date, qw_siguiente(qw_plan(), now()), p_s, p_vistas->0, p_vistas->1, p_gente, p_lideres) on conflict do nothing;
  return found;
end $$;
-- Guarda un turno resuelto. Si dos llamadas llegan a la vez, la segunda no encuentra el turno y no hace nada
create or replace function qw_guarda(p_secreto text, p_partida bigint, p_turno int, p_s jsonb, p_vistas jsonb, p_planes jsonb, p_r jsonb, p_lideres int[]) returns boolean language plpgsql security definer set search_path = public as $$
declare p qw_partidas; sig timestamptz;
begin
  perform qw_secreto(p_secreto);
  select * into p from qw_partidas where id = p_partida and estado = 'viva' and turno = p_turno and cierra_at <= clock_timestamp() for update;
  if p.id is null then return false; end if;
  sig := qw_siguiente(qw_plan(), now());
  insert into qw_turnos(partida, turno, antes, planes, r) values (p.id, p_turno, p.s, p_planes, p_r);
  update qw_partidas set turno = p_turno + 1, s = p_s, vista0 = p_vistas->0, vista1 = p_vistas->1, v0 = v0 + 1, v1 = v1 + 1, lideres = p_lideres, cierra_at = sig, estado = case when sig is null then 'fin' else 'viva' end where id = p.id;
  return true;
end $$;

-- El reloj: si hay algo que hacer, se llama a la función edge. Y un solo aviso al día, una hora antes del primer turno
create or replace function qw_reloj() returns void language plpgsql security definer set search_path = public as $$
declare cab jsonb; plan jsonb := qw_plan(); t timestamp := date_trunc('minute', now() at time zone 'Europe/Madrid'); p qw_partidas;
begin
  if plan is null then return; end if;
  cab := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select value from app_config where key = 'cron_secret'));
  if qw_toca_estrenar() or exists (select 1 from qw_partidas where estado = 'viva' and cierra_at <= now()) then
    perform net.http_post(url := 'https://rjjfeqijmxgwfekjopkp.supabase.co/functions/v1/quintowar', headers := cab, body := '{}'::jsonb, timeout_milliseconds := 30000);
  end if;
  if t = t::date + make_interval(hours => (plan->'horas'->>0)::int - 1) and t::date between (plan->>'empieza')::date and (plan->>'acaba')::date then
    select * into p from qw_partidas where estado = 'viva';
    if p.id is not null then
      perform net.http_post(url := 'https://rjjfeqijmxgwfekjopkp.supabase.co/functions/v1/avisar', headers := cab, timeout_milliseconds := 60000, body := jsonb_build_object('msgs', (
        select jsonb_agg(jsonb_build_object('player_id', g, 'title', '⚔️ QuintoWar', 'url', '/', 'tag', 'quintowar',
          'body', case when p.turno = 1 then 'Empieza la guerra. ' else 'Niñas ' || (p.s->'pts'->>0) || ', niños ' || (p.s->'pts'->>1) || '. ' end || 'El primer turno de hoy es a las ' || (plan->'horas'->>0) || ':00. Mueve tu ficha.'))
        from unnest(p.gente) g where g is not null)));
    end if;
  end if;
end $$;

revoke all on function qw_plan(), qw_siguiente(jsonb, timestamptz), qw_ficha(qw_partidas, int), qw_eq(qw_partidas, int), qw_entra(int, text, int), qw_secreto(text), qw_toca_estrenar(), qw_pendiente(text), qw_estrena(text, jsonb, jsonb, int[], int[]), qw_guarda(text, bigint, int, jsonb, jsonb, jsonb, jsonb, int[]), qw_reloj() from public, anon, authenticated;
revoke all on function get_zonas(int, text), get_quintowar(int, text, text), qw_orden(int, text, int, int, json), qw_recurso(int, text, int, json), zonas_fechas(int, text, json) from public;
grant execute on function get_zonas(int, text), get_quintowar(int, text, text), qw_orden(int, text, int, int, json), qw_recurso(int, text, int, json), zonas_fechas(int, text, json) to anon, authenticated;
grant execute on function qw_pendiente(text), qw_estrena(text, jsonb, jsonb, int[], int[]), qw_guarda(text, bigint, int, jsonb, jsonb, jsonb, jsonb, int[]) to service_role;
-- Los turnos caen siempre en punto. Los minutos de después son por si la función edge falla
select cron.schedule('quintowar', '0,1,2,3,5,10,20,30,40,50 * * * *', 'select qw_reloj()');
