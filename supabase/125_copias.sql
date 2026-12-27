-- Copia de seguridad de cada noche: a las 4:34 (Madrid; 5:34 en verano) se guarda una foto de todas las tablas de la app, y quedan las 14 últimas noches.
-- Vive en su propio esquema, «copias», que la API no enseña: solo se llega a ella desde el panel de Supabase. Las tablas nuevas entran solas.
-- Es una copia DENTRO de la misma base de datos: sirve si se borra o se estropea algo, no si se pierde el proyecto de Supabase entero.
--
-- Mirar cómo estaba una tabla:        select * from copias.leer(null::attempts, '2026-12-29');   -- sin fecha, la última noche
-- Recuperar filas que falten (con el ok de Miguel, y dentro de una transacción para mirar antes de confirmar):
--   insert into attempts overriding system value select * from copias.leer(null::attempts, '2026-12-29') on conflict do nothing;
set local lock_timeout = '3s';

create schema if not exists copias;
revoke all on schema copias from public, anon, authenticated;

create table if not exists copias.tablas (
  noche date not null,
  tabla text not null,
  filas int not null,
  datos jsonb not null,
  hecha timestamptz not null default now(),
  primary key (noche, tabla)
);
alter table copias.tablas enable row level security;

create or replace function copias.hacer(p_noche date default (now() at time zone 'Europe/Madrid')::date) returns int
language plpgsql set search_path = pg_catalog, public as $$
declare q text; n int;
begin
  -- Todas las tablas en una sola consulta, para que la foto sea del mismo instante
  select string_agg(format('select %1$L, count(*)::int, coalesce(jsonb_agg(to_jsonb(t)), ''[]'') from public.%1$I t', c.relname), ' union all ') into q
    from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'r';
  execute format('insert into copias.tablas (noche, tabla, filas, datos) select %L::date, x.* from (%s) x
    on conflict (noche, tabla) do update set filas = excluded.filas, datos = excluded.datos, hecha = now()', p_noche, q);
  get diagnostics n = row_count;
  -- Las viejas solo se quitan si la de hoy trae jugadores: una copia vacía no puede llevarse por delante a las buenas
  if exists (select 1 from copias.tablas where noche = p_noche and tabla = 'players' and filas > 0) then
    delete from copias.tablas where noche <= p_noche - 14;
  end if;
  return n;
end $$;

create or replace function copias.leer(p_tabla anyelement, p_noche date default null) returns setof anyelement
language sql stable set search_path = pg_catalog, public as $$
  select r.* from copias.tablas c, jsonb_populate_recordset(p_tabla, c.datos) r
  where c.tabla = (select k.relname from pg_type t join pg_class k on k.oid = t.typrelid where t.oid = pg_typeof(p_tabla))
    and c.noche = coalesce(p_noche, (select max(noche) from copias.tablas))
$$;
revoke all on function copias.hacer(date), copias.leer(anyelement, date) from public, anon, authenticated;

-- Para Admin: cuándo se hizo la última y cuánto ocupa. Nunca devuelve datos
create or replace function admin_copias(p_id int, p_pin text) returns json
language plpgsql security definer set search_path = public as $$
begin
  perform tp_admin(p_id, p_pin);
  return (select json_build_object('ultima', max(hecha), 'noches', count(distinct noche), 'kb', pg_total_relation_size('copias.tablas') / 1024,
    'filas', sum(filas) filter (where noche = (select max(noche) from copias.tablas))) from copias.tablas);
end $$;
revoke all on function admin_copias(int, text) from public;
grant execute on function admin_copias(int, text) to anon, authenticated;

select copias.hacer();
select cron.schedule('tp-copia', '34 3 * * *', 'select copias.hacer()');
