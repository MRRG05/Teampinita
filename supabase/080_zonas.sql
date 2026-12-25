-- QuintoWar: la puerta. No toca la liga, el muro ni el casino: dos funciones nuevas que solo leen y escriben su clave de app_config.
-- app_config:
--   zonas        hora a la que se abre al grupo ('infinity' = cerrado). Sin esta clave la app no enseña nada a nadie
--   zonas_manda  ids de quienes pueden abrirlo y verlo antes, separados por comas
--   zonas_llave  con ella descifra la app el contenido de public/qw (el repositorio es público: sitios y bromas van cifrados)
--   zonas_plan   opcional, {"empieza","acaba","horas"}: fechas de la partida de verdad. Mientras no esté, la app no dice ninguna
set local lock_timeout = '3s';

create or replace function qw_manda(me players) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(me.is_admin, false) or exists (select 1 from app_config where key = 'zonas_manda' and me.id::text = any(string_to_array(replace(value, ' ', ''), ',')))
$$;

create or replace function get_zonas(p_id int, p_pin text) returns json language plpgsql stable security definer set search_path = public set jit = off as $$
declare me players; c jsonb; manda boolean; abierto boolean;
begin
  me := tp_auth(p_id, p_pin);
  select jsonb_object_agg(key, value) into c from app_config where key in ('zonas', 'zonas_llave', 'zonas_plan');
  manda := qw_manda(me);
  abierto := coalesce(now() >= (c->>'zonas')::timestamptz, false);
  if c->>'zonas' is null or not (abierto or manda) then return json_build_object('on', false); end if;
  return json_build_object('on', true, 'abierto', abierto, 'manda', manda, 'llave', c->>'zonas_llave', 'plan', (c->>'zonas_plan')::json);
end $$;

-- Abrirlo al grupo o volver a esconderlo, desde el móvil de quien lo lleva
create or replace function zonas_abrir(p_id int, p_pin text, p_si boolean) returns void language plpgsql security definer set search_path = public as $$
begin
  if not qw_manda(tp_auth(p_id, p_pin)) then raise exception 'QuintoWar lo abre otra persona'; end if;
  update app_config set value = case when p_si then now()::text else 'infinity' end where key = 'zonas';
  if not found then raise exception 'QuintoWar no está preparado'; end if;
end $$;

revoke all on function qw_manda(players) from public, anon, authenticated;
revoke all on function get_zonas(int, text), zonas_abrir(int, text, boolean) from public;
grant execute on function get_zonas(int, text), zonas_abrir(int, text, boolean) to anon, authenticated;
