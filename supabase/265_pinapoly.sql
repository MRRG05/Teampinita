-- Piñapoly: mesas de 2 a 8 en directo. Solo tablas y funciones nuevas: no toca la liga, el muro ni nada de lo que ya hay.
-- Las reglas están en src/mono/reglas.js y las aplica la función edge «pinapoly» (motor.js sale de src/mono/servidor.js). Aquí se guarda la partida,
-- se comprueba quién entra y se manda a cada móvil lo que le falta. Cada jugada sube la versión (v); dos a la vez no pueden guardar la misma.
-- Pocas consultas: al guardar, la función edge avisa a los móviles por Realtime (canal) y solo entonces preguntan. Si el aviso falla, preguntan cada rato.
-- El orden de las tarjetas no sale del servidor (s); los móviles reciben pub, que no lo lleva.
-- Se enciende con: insert into app_config values ('pinapoly', '2027-01-02 22:00+01'). Hasta esa hora lo ven Miguel y «Modo pruebas», con mesas aparte.
-- Los nombres y las tarjetas del grupo van en app_config, clave 'pinapoly_textos' (el repositorio es público).
-- Premio en piñitas, clave 'pinapoly_premio' = {"por": 25, "segundo": 10}: por cada persona de la mesa, al ganar o quedar segundo. Sin la clave no hay premio.
set local lock_timeout = '3s';

create table if not exists mn_mesas (
  id bigserial primary key,
  v int not null default 0,
  estado text not null default 'sala' check (estado in ('sala', 'viva', 'fin', 'nula')),
  host int not null references players,
  op jsonb not null default '{}',
  gente jsonb not null default '[]', -- [{ id, name }] en orden de llegada
  canal text not null default md5(random()::text || clock_timestamp()::text || random()::text),
  prueba boolean not null default false, -- abierta antes de la hora: no la ve el grupo ni cuenta
  s jsonb, -- la partida entera. No sale nunca del servidor
  pub jsonb, -- lo mismo, sin el orden de las tarjetas
  meta jsonb not null default '{}', -- { plazo, pausa, acaba, auto, faltas }, horas en milisegundos
  ganan int[] not null default '{}', -- del primero al último, al acabar
  created_at timestamptz not null default now(),
  changed_at timestamptz not null default now()
);
create table if not exists mn_jugadas ( -- las 16 últimas jugadas de cada mesa, para contarlas paso a paso en cada móvil. Las nuevas pisan a las viejas
  mesa bigint not null references mn_mesas,
  hueco int not null, -- v % 16
  v int not null,
  ev jsonb not null,
  pub jsonb not null,
  primary key (mesa, hueco)
);
create index if not exists mn_abiertas on mn_mesas (estado, changed_at);
alter table mn_mesas enable row level security; alter table mn_jugadas enable row level security;
revoke all on mn_mesas, mn_jugadas from public, anon, authenticated;
revoke all on sequence mn_mesas_id_seq from public, anon, authenticated;

create or replace function mn_abre() returns timestamptz language sql stable security definer set search_path = public as $$ select value::timestamptz from app_config where key = 'pinapoly' $$;
create or replace function mn_ve(me players) returns boolean language sql stable security definer set search_path = public as $$ select coalesce(now() >= mn_abre() and not me.hidden or mn_abre() is not null and (me.hidden or me.name = 'Miguel'), false) $$;
create or replace function mn_entro(me players) returns players language plpgsql stable security definer set search_path = public as $$
begin if not mn_ve(me) then raise exception 'El Piñapoly todavía no está abierto'; end if; return me; end $$;
create or replace function mn_juega(p_gente jsonb, p_id int) returns boolean language sql immutable as $$ select p_gente @> jsonb_build_array(jsonb_build_object('id', p_id)) $$;
create or replace function mn_mesa(m mn_mesas) returns json language sql immutable as $$
  select json_build_object('id', m.id, 'v', m.v, 'estado', m.estado, 'host', m.host, 'op', m.op, 'gente', m.gente, 'canal', m.canal, 'prueba', m.prueba, 'ronda', (m.pub->>'ronda')::int, 'pausa', m.meta->'pausa', 'acaba', m.meta->'acaba')
$$;

-- La sala: mesas esperando gente, partidas en marcha (las de las últimas 72 horas) y quién ha ganado más
create or replace function get_pinapoly(p_id int, p_pin text) returns json language plpgsql stable security definer set search_path = public set jit = off as $$
declare me players := tp_auth(p_id, p_pin); pr boolean;
begin
  if not mn_ve(me) then return json_build_object('on', false); end if;
  pr := now() < mn_abre() or me.hidden;
  return json_build_object('on', true, 'now', clock_timestamp(), 'abre', mn_abre(), 'premio', (select value::json from app_config where key = 'pinapoly_premio' and exists (select 1 from app_config where key = 'casino')),
    'mesas', (select coalesce(json_agg(mn_mesa(m) order by m.estado, m.id desc), '[]'::json) from mn_mesas m where m.prueba = pr
      and ((m.estado = 'sala' and m.changed_at > now() - interval '3 hours') or (m.estado = 'viva' and m.changed_at > now() - interval '72 hours'))),
    'rank', (select coalesce(json_agg(json_build_object('id', x.id, 'name', p.name, 'gana', x.g, 'juega', x.n) order by x.g desc, x.n, p.name), '[]'::json)
      from (select (e->>'id')::int id, count(*) n, count(*) filter (where m.ganan[1] = (e->>'id')::int) g from mn_mesas m, jsonb_array_elements(m.gente) e where m.estado = 'fin' and not m.prueba group by 1) x
      join players p on p.id = x.id where x.g > 0));
end $$;

create or replace function get_pinapoly_textos(p_id int, p_pin text) returns json language plpgsql stable security definer set search_path = public as $$
begin perform mn_entro(tp_auth(p_id, p_pin)); return (select value::json from app_config where key = 'pinapoly_textos'); end $$;

-- Una mesa. p_v: la versión que tiene el móvil. Si va al día se contesta en corto; si le faltan pocas jugadas, van una a una; si le faltan muchas, solo cómo está ahora
create or replace function get_pinapoly_mesa(p_id int, p_pin text, p_mesa bigint, p_v int default -1) returns json language plpgsql stable security definer set search_path = public set jit = off as $$
declare me players := tp_auth(p_id, p_pin); m mn_mesas; l json;
begin
  select * into m from mn_mesas where id = p_mesa;
  if m.id is null or not mn_ve(me) then raise exception 'Esa mesa ya no está'; end if;
  if m.estado = 'sala' or p_v = m.v then return json_build_object('igual', m.v = p_v, 'mesa', mn_mesa(m), 'meta', m.meta, 'now', clock_timestamp()); end if;
  if p_v >= 0 and m.v - p_v <= 6 then
    select json_agg(json_build_object('v', j.v, 'ev', j.ev, 'S', j.pub) order by j.v) into l from mn_jugadas j where j.mesa = m.id and j.v > p_v;
    if json_array_length(l) is distinct from m.v - p_v then l := null; end if;
  end if;
  return json_build_object('mesa', mn_mesa(m), 'meta', m.meta, 'now', clock_timestamp(), 'jugadas', l, 'S', case when l is null then m.pub end);
end $$;

create or replace function mn_op(p_op json) returns jsonb language sql immutable as $$
  select jsonb_build_object('bote', coalesce((p_op->>'bote')::boolean, false), 'calma', coalesce((p_op->>'calma')::boolean, false), 'min', case when (p_op->>'min')::int in (30, 60, 90) then (p_op->>'min')::int else 0 end)
$$;
create or replace function pinapoly_abrir(p_id int, p_pin text, p_op json) returns bigint language plpgsql security definer set search_path = public as $$
declare me players := mn_entro(tp_auth(p_id, p_pin)); n bigint;
begin
  perform pg_advisory_xact_lock(724065);
  select id into n from mn_mesas where estado = 'sala' and host = me.id and changed_at > now() - interval '3 hours';
  if n is not null then update mn_mesas set op = mn_op(p_op), changed_at = now() where id = n; return n; end if;
  update mn_mesas set gente = (select coalesce(jsonb_agg(e), '[]') from jsonb_array_elements(gente) e where (e->>'id')::int <> me.id), changed_at = now() where estado = 'sala' and mn_juega(gente, me.id);
  insert into mn_mesas(host, op, gente, prueba) values (me.id, mn_op(p_op), jsonb_build_array(jsonb_build_object('id', me.id, 'name', me.name)), now() < mn_abre() or me.hidden) returning id into n;
  return n;
end $$;
create or replace function pinapoly_entrar(p_id int, p_pin text, p_mesa bigint) returns void language plpgsql security definer set search_path = public as $$
declare me players := mn_entro(tp_auth(p_id, p_pin)); m mn_mesas;
begin
  perform pg_advisory_xact_lock(724065);
  select * into m from mn_mesas where id = p_mesa for update;
  if m.id is null or m.estado <> 'sala' then raise exception 'Esa partida ya ha empezado'; end if;
  if mn_juega(m.gente, me.id) then return; end if;
  if jsonb_array_length(m.gente) >= 8 then raise exception 'La mesa está llena'; end if;
  if exists (select 1 from mn_mesas where estado = 'sala' and host = me.id and id <> m.id and jsonb_array_length(gente) > 1 and changed_at > now() - interval '3 hours') then raise exception 'Tienes gente esperando en tu mesa'; end if;
  update mn_mesas set estado = 'nula' where estado = 'sala' and host = me.id and id <> m.id;
  update mn_mesas set gente = (select coalesce(jsonb_agg(e), '[]') from jsonb_array_elements(gente) e where (e->>'id')::int <> me.id) where estado = 'sala' and id <> m.id and mn_juega(gente, me.id);
  update mn_mesas set gente = gente || jsonb_build_object('id', me.id, 'name', me.name), changed_at = now() where id = m.id;
end $$;
-- Salir de una mesa que no ha empezado. Si se va quien la abrió, la lleva quien llegó después
create or replace function pinapoly_salir(p_id int, p_pin text, p_mesa bigint) returns void language plpgsql security definer set search_path = public as $$
declare me players := mn_entro(tp_auth(p_id, p_pin)); m mn_mesas; g jsonb;
begin
  perform pg_advisory_xact_lock(724065);
  select * into m from mn_mesas where id = p_mesa for update;
  if m.id is null or m.estado <> 'sala' or not mn_juega(m.gente, me.id) then return; end if;
  select coalesce(jsonb_agg(e), '[]') into g from jsonb_array_elements(m.gente) e where (e->>'id')::int <> me.id;
  update mn_mesas set gente = g, estado = case when g = '[]' then 'nula' else 'sala' end, host = coalesce((g->0->>'id')::int, host), changed_at = now() where id = m.id;
end $$;

-- ---------- lo que usa la función edge (service_role) ----------
create or replace function mn_carga(p_id int, p_pin text, p_mesa bigint) returns json language plpgsql stable security definer set search_path = public as $$
declare me players := mn_entro(tp_auth(p_id, p_pin)); m mn_mesas;
begin
  select * into m from mn_mesas where id = p_mesa;
  if m.id is null or m.estado not in ('sala', 'viva') then raise exception 'Esa partida ya ha acabado'; end if;
  if not mn_juega(m.gente, me.id) then raise exception 'No juegas en esta mesa'; end if;
  return json_build_object('id', m.id, 'v', m.v, 'estado', m.estado, 'host', m.host, 'op', m.op, 'gente', m.gente, 'canal', m.canal, 's', m.s, 'meta', m.meta);
end $$;
create or replace function mn_textos() returns json language sql stable security definer set search_path = public as $$ select value::json from app_config where key = 'pinapoly_textos' $$;
-- Guarda una jugada si nadie ha guardado otra antes. Devuelve la versión nueva, o null si hay que volver a cargar
create or replace function mn_guarda(p_mesa bigint, p_v int, p_estado text, p_s jsonb, p_pub jsonb, p_ev jsonb, p_meta jsonb, p_ganan int[]) returns int language plpgsql security definer set search_path = public as $$
declare m mn_mesas; pr jsonb; n int; k int;
begin
  update mn_mesas set v = v + 1, estado = p_estado, s = p_s, pub = p_pub, meta = p_meta, ganan = coalesce(p_ganan, '{}'), changed_at = now() where id = p_mesa and v = p_v and estado in ('sala', 'viva') returning * into m;
  if m.id is null then return null; end if;
  insert into mn_jugadas(mesa, hueco, v, ev, pub) values (m.id, m.v % 16, m.v, p_ev, p_pub) on conflict (mesa, hueco) do update set v = excluded.v, ev = excluded.ev, pub = excluded.pub;
  if p_estado = 'fin' and not m.prueba then
    select value::jsonb into pr from app_config where key = 'pinapoly_premio' and exists (select 1 from app_config where key = 'casino');
    n := jsonb_array_length(m.gente);
    if pr is not null and n >= 3 and (p_pub->>'ronda')::int >= 8 then
      for k in 1..2 loop
        insert into casino_mov(player_id, what, amount, detail) select p_ganan[k], 'regalo', n * (pr->>(case k when 1 then 'por' else 'segundo' end))::int, jsonb_build_object('pinapoly', m.id, 'puesto', k) where (pr->>(case k when 1 then 'por' else 'segundo' end))::int > 0;
      end loop;
    end if;
  end if;
  return m.v;
end $$;

revoke all on function mn_abre(), mn_ve(players), mn_entro(players), mn_juega(jsonb, int), mn_mesa(mn_mesas), mn_op(json), mn_carga(int, text, bigint), mn_textos(), mn_guarda(bigint, int, text, jsonb, jsonb, jsonb, jsonb, int[]) from public, anon, authenticated;
revoke all on function get_pinapoly(int, text), get_pinapoly_textos(int, text), get_pinapoly_mesa(int, text, bigint, int), pinapoly_abrir(int, text, json), pinapoly_entrar(int, text, bigint), pinapoly_salir(int, text, bigint) from public;
grant execute on function get_pinapoly(int, text), get_pinapoly_textos(int, text), get_pinapoly_mesa(int, text, bigint, int), pinapoly_abrir(int, text, json), pinapoly_entrar(int, text, bigint), pinapoly_salir(int, text, bigint) to anon, authenticated;
grant execute on function mn_carga(int, text, bigint), mn_textos(), mn_guarda(bigint, int, text, jsonb, jsonb, jsonb, jsonb, int[]) to service_role;
