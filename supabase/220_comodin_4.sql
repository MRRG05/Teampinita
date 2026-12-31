-- Hasta cuatro comodines por persona (Miguel, 31-dic): el tercero, a 2000 piñitas, y el cuarto, a 2500. El resto de las reglas no cambia.
-- No toca los comodines ya jugados ni el ranking. No se ofrecen hasta la hora de la clave 'comodin_mas' de app_config: '2027-01-01 22:00+01'.
set local lock_timeout = '3s';

alter table comodines drop constraint if exists comodines_n_check, add constraint comodines_n_check check (n between 1 and 4);

-- null = no se ofrece
create or replace function tp_comodin_precio(p_n int) returns int
language sql stable security definer set search_path = public as $$
  select case when p_n = 1 then 0
    when p_n = 2 then (select value::int from app_config where key = 'comodin_segundo')
    when p_n in (3, 4) and exists (select 1 from app_config where key = 'comodin_mas' and value::timestamptz <= now()) then case p_n when 3 then 2000 else 2500 end end
$$;

create or replace function get_comodin(p_id int, p_pin text) returns json
language plpgsql stable security definer set search_path = public as $$
declare llevo int;
begin
  perform tp_auth(p_id, p_pin);
  if not tp_comodin_abierto() then return json_build_object('on', false); end if;
  select count(*) into llevo from comodines where player_id = p_id;
  return json_build_object('on', true, 'now', now(), 'hasta', tp_comodin_fin(), 'saldo', tp_saldo(p_id),
    'usados', llevo, 'precio', tp_comodin_precio(llevo + 1), 'caro', tp_comodin_precio(2),
    'precios', (select json_agg(tp_comodin_precio(i) order by i) from generate_series(1, 4) i where tp_comodin_precio(i) is not null), -- lo que cuesta cada uno de los que hay
    -- los que ya se han abierto, con sus partidas
    'mios', (select coalesce(json_agg(json_build_object('id', c.id, 'n', c.n, 'day', c.day, 'slot', c.slot, 'recupera', c.recupera, 'quedan', tp_comodin_quedan(c.id),
        'mejor', (select json_build_object('score', p.score, 'rnk', p.rnk, 'pts', p.pts) from comodin_plays p where p.comodin_id = c.id and p.finished_at is not null order by p.score desc, p.id limit 1),
        'sumado', coalesce((select t.pts from tp_comodin_cuenta() t where t.player_id = c.player_id and t.day = c.day and t.slot = c.slot), 0)) order by c.n), '[]'::json)
      from comodines c where c.player_id = p_id),
    'juegos', (select coalesce(json_agg(json_build_object('day', j.day, 'slot', j.slot, 'key', case j.slot when 1 then d.game_key else d.game2_key end,
        'title', case j.slot when 1 then d.title else d.title2 end, 'honoree', case j.slot when 1 then d.honoree end,
        'jugado', j.jugado, 'score', j.score, 'rnk', j.rnk, 'puntos', j.puntos) order by j.day desc, j.slot), '[]'::json)
      from tp_comodin_juegos(p_id) j join days d on d.day = j.day));
end $$;

create or replace function comodin_empezar(p_id int, p_pin text, p_day date, p_slot int, p_precio int) returns json
language plpgsql security definer set search_path = public as $$
declare c comodines; j record; d days; llevo int; k int; v bigint;
begin
  perform tp_auth(p_id, p_pin);
  if not tp_comodin_abierto() then raise exception 'Los comodines están cerrados'; end if;
  perform pg_advisory_xact_lock(724018, p_id); -- el mismo cerrojo que el resto del casino: aquí se gastan piñitas
  select * into c from comodines where player_id = p_id and day = p_day and slot = p_slot;
  if not found then
    select * into j from tp_comodin_juegos(p_id) x where x.day = p_day and x.slot = p_slot;
    if not found then raise exception 'Ese juego todavía no se puede rehacer'; end if;
    select count(*) into llevo from comodines where player_id = p_id;
    k := tp_comodin_precio(llevo + 1);
    if k is null then raise exception 'Ya has gastado todos tus comodines'; end if;
    if p_precio is distinct from k then raise exception 'El precio ha cambiado. Vuelve a entrar en el comodín.'; end if;
    if k > 0 then
      if tp_saldo(p_id) < k then raise exception 'No te llegan las piñitas'; end if;
      insert into casino_mov(player_id, what, amount, detail) values (p_id, 'comodin', -k, jsonb_build_object('day', p_day, 'slot', p_slot));
    end if;
    insert into comodines(player_id, n, day, slot, recupera, price) values (p_id, llevo + 1, p_day, p_slot, not j.jugado, k) returning * into c;
  end if;
  if tp_comodin_quedan(c.id) <= 0 then raise exception 'Ya no te quedan intentos con este comodín'; end if;
  select * into d from days where day = p_day;
  insert into comodin_plays(comodin_id) values (c.id) returning id into v;
  select count(*) into k from comodin_plays where comodin_id = c.id;
  return json_build_object('play', v, 'n', k, 'recupera', c.recupera, 'theme', coalesce(case p_slot when 1 then d.theme else d.theme2 end, '{}'::jsonb),
    'seed', extract(doy from p_day)::int * 7919 + (k + 10) * 104729 + p_slot * 31337); -- igual para todos, y distinta de las de la liga
end $$;
