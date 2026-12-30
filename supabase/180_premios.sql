-- Premios Team Piñita 2026 (Miguel, 30-dic): 25 preguntas para el grupo. Hay que contestarlas todas para llevarse el premio: un marco y un título que no se venden.
-- Las respuestas solo las lee Miguel, desde Admin. Nadie más ve lo que ha puesto cada uno.
-- No toca partidas, puntos, ranking ni muro: va en dos tablas nuevas. El premio son dos compras a 0 piñitas, así que get_casino y wear_item ya lo conocen.
-- No hace nada a la vista hasta que exista la clave 'premios' en app_config, con la hora a la que se abre:
--   insert into app_config values ('premios', '2026-12-30 22:00+01'), ('premios_fin', '2027-01-05 21:00+01');
-- Si además se dan piñitas:  insert into app_config values ('premios_pinitas', '100');   (antes de abrirlo: quien ya haya entregado no las cobra)
-- Apagarlo sin perder respuestas:  delete from app_config where key = 'premios';
set local lock_timeout = '3s';

create table if not exists premios_resp (
  player_id int not null references players on delete cascade,
  q int not null check (q between 1 and 25),
  r jsonb not null, -- { a: a quién se elige, o: opción elegida, t: [textos] }
  updated_at timestamptz not null default now(),
  primary key (player_id, q)
);
create table if not exists premios_fin (
  player_id int primary key references players on delete cascade,
  done_at timestamptz not null default now()
);
alter table premios_resp enable row level security;
alter table premios_fin enable row level security;
revoke all on premios_resp, premios_fin from anon, authenticated;

-- El marco y el título. Precio imposible: así no se pueden comprar sin tocar buy_item, y la tienda solo se los enseña a quien ya los tiene
insert into shop_items(id, kind, price) values ('marco-gala', 'marco', 1000000), ('t-jurado', 'titulo', 1000000) on conflict (id) do nothing;

-- Qué pide cada pregunta: v = elegir a alguien, o = cuántas opciones hay, t = cuántos textos. Los enunciados están en src/premios.js: si se cambia una, en los dos sitios
create or replace function tp_premios_forma(p_q int) returns table(v boolean, o int, t int) language sql immutable set search_path = public as $$
  select p_q <= 8, case when p_q = 19 then 12 else 0 end,
    case when p_q = 19 then 0 when p_q in (16, 17) then 3 when p_q in (10, 11, 18, 20, 24, 25) then 2 else 1 end
$$;

-- Modo pruebas lo ve siempre, para poder ensayarlo antes de abrir
create or replace function tp_premios_abierto(p_prueba boolean) returns boolean language sql stable security definer set search_path = public as $$
  select p_prueba or (exists (select 1 from app_config where key = 'premios' and value::timestamptz <= now())
    and not exists (select 1 from app_config where key = 'premios_fin' and value::timestamptz <= now()))
$$;

-- Lo justo para la tarjeta de «Hoy»
create or replace function get_premios(p_id int, p_pin text) returns json language plpgsql stable security definer set search_path = public as $$
declare me players;
begin
  me := tp_auth(p_id, p_pin);
  if not tp_premios_abierto(me.hidden) then return json_build_object('on', false); end if;
  return json_build_object('on', true, 'hechas', (select count(*) from premios_resp where player_id = p_id), 'fin', exists (select 1 from premios_fin where player_id = p_id),
    'hasta', (select value::timestamptz from app_config where key = 'premios_fin'));
end $$;

-- Al entrar: además, lo que ya he contestado yo y a quién puedo votar
create or replace function premios_ver(p_id int, p_pin text) returns json language plpgsql stable security definer set search_path = public as $$
declare me players;
begin
  me := tp_auth(p_id, p_pin);
  if not tp_premios_abierto(me.hidden) then return json_build_object('on', false); end if;
  return json_build_object('on', true, 'fin', exists (select 1 from premios_fin where player_id = p_id),
    'hasta', (select value::timestamptz from app_config where key = 'premios_fin'),
    'pinitas', coalesce((select value::int from app_config where key = 'premios_pinitas'), 0),
    'gente', (select json_agg(json_build_object('id', id, 'name', name, 'emoji', emoji) order by name) from players where not hidden and id <> p_id),
    'resp', (select coalesce(json_object_agg(q, r), '{}'::json) from premios_resp where player_id = p_id));
end $$;

-- Guarda una respuesta, solo si está entera. Se puede cambiar hasta el cierre
create or replace function premios_guardar(p_id int, p_pin text, p_q int, p_r jsonb) returns json language plpgsql security definer set search_path = public as $$
declare me players; f record; ts text[]; limpio jsonb := '{}';
begin
  me := tp_auth(p_id, p_pin);
  if not tp_premios_abierto(me.hidden) then raise exception 'Las preguntas ya están cerradas'; end if;
  if p_q is null or p_q not between 1 and 25 or jsonb_typeof(p_r) is distinct from 'object' then raise exception 'Esa pregunta no existe'; end if;
  select * into f from tp_premios_forma(p_q);
  if f.v then
    if not exists (select 1 from players where id::text = p_r->>'a' and not hidden and id <> p_id) then raise exception 'Elige a alguien del grupo'; end if;
    limpio := limpio || jsonb_build_object('a', (p_r->>'a')::int);
  end if;
  if f.o > 0 then
    if coalesce(p_r->>'o', '') !~ '^\d{1,2}$' or (p_r->>'o')::int >= f.o then raise exception 'Elige una opción'; end if;
    limpio := limpio || jsonb_build_object('o', (p_r->>'o')::int);
  end if;
  if f.t > 0 then
    if jsonb_typeof(p_r->'t') is distinct from 'array' then raise exception 'Falta algo por contestar'; end if;
    select array_agg(left(btrim(x, E' \n\t'), 500) order by n) into ts from jsonb_array_elements_text(p_r->'t') with ordinality e(x, n);
    if coalesce(array_length(ts, 1), 0) <> f.t or exists (select 1 from unnest(ts) x where coalesce(x, '') = '') then raise exception 'Falta algo por contestar'; end if;
    limpio := limpio || jsonb_build_object('t', to_jsonb(ts));
  end if;
  insert into premios_resp(player_id, q, r) values (p_id, p_q, limpio) on conflict (player_id, q) do update set r = excluded.r, updated_at = now();
  return json_build_object('hechas', (select count(*) from premios_resp where player_id = p_id));
end $$;

-- Entregar. Con las 25 contestadas cae el premio, una sola vez
create or replace function premios_entregar(p_id int, p_pin text) returns json language plpgsql security definer set search_path = public as $$
declare me players; faltan int; k int := coalesce((select value::int from app_config where key = 'premios_pinitas'), 0);
begin
  me := tp_auth(p_id, p_pin);
  if not tp_premios_abierto(me.hidden) then raise exception 'Las preguntas ya están cerradas'; end if;
  perform pg_advisory_xact_lock(724018, p_id); -- el mismo cerrojo que el resto del casino
  select 25 - count(*) into faltan from premios_resp where player_id = p_id;
  if faltan > 0 then raise exception '%', case when faltan = 1 then 'Te falta 1 pregunta' else 'Te faltan ' || faltan || ' preguntas' end; end if;
  insert into premios_fin(player_id) values (p_id) on conflict do nothing;
  if not found then return json_build_object('nuevo', false, 'pinitas', 0); end if;
  insert into purchases(player_id, item, price) select p_id, s.id, 0 from shop_items s where s.id in ('marco-gala', 't-jurado')
    and not exists (select 1 from purchases c where c.player_id = p_id and c.item = s.id);
  if k > 0 then insert into casino_mov(player_id, what, amount, detail) values (p_id, 'regalo', k, jsonb_build_object('premios', 2026)); end if;
  return json_build_object('nuevo', true, 'pinitas', k);
end $$;

-- Todas las respuestas, solo para el admin. Modo pruebas no sale
create or replace function admin_premios(p_id int, p_pin text) returns json language plpgsql stable security definer set search_path = public as $$
begin
  perform tp_admin(p_id, p_pin);
  return json_build_object('desde', (select value::timestamptz from app_config where key = 'premios'), 'hasta', (select value::timestamptz from app_config where key = 'premios_fin'),
    'gente', (select json_agg(json_build_object('id', p.id, 'name', p.name, 'emoji', p.emoji, 'hechas', (select count(*) from premios_resp r where r.player_id = p.id),
      'fin', exists (select 1 from premios_fin f where f.player_id = p.id)) order by p.name) from players p where not p.hidden),
    'resp', (select coalesce(json_agg(json_build_object('p', r.player_id, 'q', r.q, 'r', r.r) order by r.q, p.name), '[]'::json) from premios_resp r join players p on p.id = r.player_id where not p.hidden));
end $$;

revoke all on function tp_premios_forma(int), tp_premios_abierto(boolean) from public, anon, authenticated;
revoke all on function get_premios(int, text), premios_ver(int, text), premios_guardar(int, text, int, jsonb), premios_entregar(int, text), admin_premios(int, text) from public;
grant execute on function get_premios(int, text), premios_ver(int, text), premios_guardar(int, text, int, jsonb), premios_entregar(int, text), admin_premios(int, text) to anon, authenticated;

-- get_varios aprende a traer get_premios. Se parchea sobre lo que haya, para no pisar otros cambios
do $$
declare def text := pg_get_functiondef('public.get_varios(int, text, text[])'::regprocedure);
begin
  if position('''get_premios''' in def) > 0 then return; end if;
  if position('''get_casino'',' in def) = 0 then raise exception '180: no encuentro get_casino en get_varios'; end if;
  execute replace(def, '''get_casino'',', '''get_casino'', ''get_premios'',');
end $$;
