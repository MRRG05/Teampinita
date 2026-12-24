-- Abrir la app con menos trabajo para la base de datos (24-dic). Solo cambia cómo se leen los datos: no escribe ni cambia ninguno.
set local lock_timeout = '3s';

-- Abrir la app hacía unas 20 peticiones a la vez y cada una estrenaba conexión: con dos o tres personas, la base de datos se atascaba.
-- get_varios() contesta a varias lecturas en una sola petición. Cada una es la función de siempre y con el código de siempre;
-- si falla una, las demás llegan igual. El orden es fijo, no el que se pide: las que además escriben (casino, frase, topo) van
-- al final y siempre en el mismo orden, para que dos personas a la vez no se bloqueen entre sí.
create or replace function get_varios(p_id int, p_pin text, p_que text[]) returns json
language plpgsql volatile security definer set search_path = public set jit = off as $$
declare f text; j json; ks text[] := '{}'; vs json[] := '{}';
begin
  perform tp_auth(p_id, p_pin);
  foreach f in array array['get_today', 'get_teaser', 'get_live', 'get_board', 'get_messages', 'get_reactions', 'get_trophy_stats', 'get_medal_stats',
    'get_quien', 'get_salon', 'get_marcas', 'get_mission', 'get_frase', 'get_casino'] loop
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
revoke all on function get_varios(int, text, text[]) from public, anon, authenticated;
grant execute on function get_varios(int, text, text[]) to anon, authenticated;

-- tp_dia() se llama una vez por cada tirada guardada: leyendo la configuración cada vez, se llevaba un tercio de get_casino.
-- Misma cuenta que en la 030 con la fecha escrita (el cambio de horario ya es fijo). Sin «security definer» ni «set» para que
-- Postgres la incruste en las consultas.
create or replace function tp_dia(p_ts timestamptz) returns date language sql stable as $$
  select ((p_ts at time zone 'Europe/Madrid') + case when p_ts >= '2026-12-24 22:00+01'::timestamptz then interval '2 hours' else interval '0' end)::date
$$;
create or replace function tp_today() returns date language sql stable as $$ select public.tp_dia(now()) $$;

-- El recordatorio a quien no ha jugado sale a las 17:45, no a las 18:00, para no coincidir con el ranking provisional y el bote.
do $do$ begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then return; end if;
  perform cron.schedule('tp-reminder', '45 16 24-31 12 *', $c$select tp_notify('reminder')$c$),
    cron.schedule('tp-reminder-26', '45 16 1 1 *', $c$select tp_notify('reminder')$c$);
end $do$;
