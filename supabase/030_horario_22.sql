-- Horario nuevo (Miguel, 23-dic): desde el 24 de diciembre los juegos se cierran a las 21:00, hora de hype hasta las 22:00
-- y a las 22:00 sale la gala y se abre el día siguiente. El 23 no cambia, y el 24 se abre a las 00:00 como estaba previsto.
-- El día de juego deja de coincidir con el del calendario: el 25 empieza el 24 a las 22:00. Por eso todo lo que va «por días»
-- (casino, topo, muro, trofeos) pasa por tp_dia(), que deja igual lo anterior al cambio. No toca partidas, puntos ni mensajes.
-- La clave 'horario' de app_config es el primer día con el horario nuevo; sin ella, todo va por medianoche.

-- Día de juego al que pertenece un momento
create or replace function tp_dia(p_ts timestamptz) returns date
language sql stable security definer set search_path = public as $$
  select (t + case when t >= (select value::date from app_config where key = 'horario') + time '22:00' then interval '2 hours' else interval '0' end)::date
  from (select p_ts at time zone 'Europe/Madrid' as t) x
$$;

-- Hora a la que se abre un día
create or replace function tp_abre(p_day date) returns timestamptz
language sql stable security definer set search_path = public as $$
  select (p_day::timestamp - case when p_day > (select value::date from app_config where key = 'horario') then interval '2 hours' else interval '0' end) at time zone 'Europe/Madrid'
$$;

create or replace function tp_today() returns date
language sql stable set search_path = public as $$ select tp_dia(now()) $$;

-- Los juegos cierran una hora antes de la gala, sea a las 00:00 o a las 22:00
create or replace function tp_cierre(p_day date, p_reveal timestamptz) returns timestamptz
language sql stable security definer set search_path = public as $$
  select case when p_day >= (select value::date from app_config where key = 'cierre') and (p_reveal at time zone 'Europe/Madrid')::time in ('00:00', '22:00')
    then p_reveal - interval '1 hour' else p_reveal end
$$;

-- «¿Quién es más probable que…?» se destapa a la vez que se cierran los juegos
create or replace function tp_quien_cierre(p_day date) returns timestamptz
language sql stable security definer set search_path = public as $$
  select (p_day + case when p_day >= (select value::date from app_config where key = 'horario') then time '21:00' else time '23:00' end) at time zone 'Europe/Madrid'
$$;

-- El resto de funciones solo cambian de cuenta: se parchean sobre lo que haya, para no pisar otros cambios
do $$
declare c record; def text;
begin
  for c in select * from (values
    ('start_attempt', $q$'Los juegos de hoy se han cerrado a las 23:00. A las 00:00 se abre el siguiente.'$q$, $q$'Los juegos de hoy ya se han cerrado. A las % se abre el siguiente.', to_char(d.reveal_at at time zone 'Europe/Madrid', 'HH24:MI')$q$),
    ('answer_question', $q$'El trivial de hoy se ha cerrado a las 23:00.'$q$, $q$'El trivial de hoy ya se ha cerrado.'$q$),
    ('finish_mission', $q$(created_at at time zone 'Europe/Madrid')::date$q$, 'tp_dia(created_at)'),
    ('spin_ruleta', $q$(created_at at time zone 'Europe/Madrid')::date$q$, 'tp_dia(created_at)'),
    ('tp_rasca', $q$(created_at at time zone 'Europe/Madrid')::date$q$, 'tp_dia(created_at)'),
    ('tp_traga', $q$(created_at at time zone 'Europe/Madrid')::date$q$, 'tp_dia(created_at)'),
    ('get_casino', $q$(created_at at time zone 'Europe/Madrid')::date$q$, 'tp_dia(created_at)'),
    ('get_casino', $q$nd::timestamp at time zone 'Europe/Madrid'$q$, 'tp_abre(nd)'),
    ('tp_salon_hoy', $q$(finished_at at time zone 'Europe/Madrid')::date$q$, 'tp_dia(finished_at)'),
    ('get_teaser', $q$n.day::timestamp at time zone 'Europe/Madrid'$q$, 'tp_abre(n.day)'),
    ('get_trophy_stats', $q$(m.created_at at time zone 'Europe/Madrid')::date$q$, 'tp_dia(m.created_at)'),
    -- medallas: madrugar y apurar se miden desde que se abre el día; *_at es la hora del reloj que se enseña
    ('get_medal_stats', $q$(x.started_at at time zone 'Europe/Madrid') - x.day::timestamp as t from$q$, $q$x.started_at - tp_abre(x.day) as t from$q$),
    ('get_medal_stats', $q$      'quit',$q$, $q$      'first_at', (select started_at from a where a.player_id = p.id order by t limit 1),
      'last_at', (select started_at from a where a.player_id = p.id order by t desc limit 1),
      'quit',$q$)
  ) as v(f, de, a)
  loop
    select pg_get_functiondef(oid) into def from pg_proc where proname = c.f and pronamespace = 'public'::regnamespace and position(c.de in prosrc) > 0;
    if def is null and c.f = 'spin_ruleta' then continue; end if; -- desde la 029 la ruleta no tiene tope diario
    if def is null then raise exception '030: no encuentro en % el texto %', c.f, c.de; end if;
    execute replace(def, c.de, c.a);
  end loop;
end $$;

-- Se enciende para el 24 de diciembre. Las galas del 24-dic al 1-ene pasan a las 22:00; la del 2-ene sigue a las 13:00.
insert into app_config(key, value) values ('horario', '2026-12-24') on conflict (key) do nothing;
update app_config set value = '12:00,16:00,18:00' where key = 'cortes';
update days set reveal_at = tp_abre(day + 1) where day between '2026-12-24' and '2027-01-01' and reveal_at = (day + 1)::timestamp at time zone 'Europe/Madrid';

-- Avisos (en UTC; en Madrid es una hora más): los de la noche del 23 al 24 se quedan como estaban
do $$
begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then return; end if;
  perform cron.schedule('tp-hype', '0 22 23 12 *', $c$select tp_notify('hype')$c$),
    cron.schedule('tp-morning', '1 23 20-23 12 *', $c$select tp_notify('morning')$c$),
    cron.schedule('tp-reminder', '0 17 24-31 12 *', $c$select tp_notify('reminder')$c$),  -- 18:00
    cron.schedule('tp-reminder-26', '0 17 1 1 *', $c$select tp_notify('reminder')$c$),
    cron.schedule('tp-hype-21', '0 20 24-31 12 *', $c$select tp_notify('hype')$c$),       -- 21:00
    cron.schedule('tp-hype-jan', '0 20 1 1 *', $c$select tp_notify('hype')$c$),
    cron.schedule('tp-morning-22', '1 21 24-31 12 *', $c$select tp_notify('morning')$c$), -- 22:01
    cron.schedule('tp-morning-jan', '1 21 1 1 *', $c$select tp_notify('morning')$c$);
end $$;
