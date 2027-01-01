-- Tragaperras (Miguel, 23-dic): tres rodillos, 20 tiradas al día de 5, 10 o 20 piñitas. Devuelve de media 95 de cada 100.
-- Cada tirada es una fila de casino_mov (what = 'tragaperras'), que tp_pinitas ya suma en «mesas». No toca partidas, puntos ni mensajes.
-- Se abre sola: app_config 'tragaperras' = primer día (tp_abierto, de la 026). Hasta entonces solo la ve «Modo pruebas».

-- Veces que se cobra lo apostado; las mismas cuentas que `premioTraga` en src/casino.js
create or replace function tp_traga_paga(r text[]) returns int language sql immutable as $$
  select case
    when r[1] = r[2] and r[2] = r[3] then case r[1] when 'pina' then 50 when 'cara' then 20 when 'estrella' then 12 when 'regalo' then 10 when 'campana' then 8 else 0 end
    when r[1] = r[2] or r[1] = r[3] then case r[1] when 'pina' then 5 when 'cara' then 3 when 'estrella' then 2 when 'regalo' then 1 else 0 end
    when r[2] = r[3] then case r[2] when 'pina' then 5 when 'cara' then 3 when 'estrella' then 2 when 'regalo' then 1 else 0 end
    else 0 end
$$;

create or replace function tp_traga(p_player int) returns json language sql stable security definer set search_path = public as $$
  select case when tp_abierto(p_player, 'tragaperras') then json_build_object(
    'quedan', greatest(0, 20 - (select count(*) from casino_mov where player_id = p_player and what = 'tragaperras' and (created_at at time zone 'Europe/Madrid')::date = tp_today())),
    -- los últimos premios buenos del grupo: solo los de tres iguales
    'premios', (select coalesce(json_agg(x), '[]') from (select m.id, m.player_id as who, m.detail->'r' as r, (m.detail->>'pays')::int as pays from casino_mov m join players p on p.id = m.player_id and not p.hidden
      where m.what = 'tragaperras' and (m.detail->>'pays')::int >= 8 * (m.detail->>'stake')::int order by m.id desc limit 8) x)) end
$$;

create or replace function play_tragaperras(p_id int, p_pin text, p_stake int) returns json
language plpgsql security definer set search_path = public as $$
declare rodillo text[] := '{pina,pina,cara,cara,cara,estrella,estrella,estrella,estrella,regalo,regalo,regalo,regalo,campana,campana,campana,campana,carbon,carbon,carbon}'; r text[]; pays int;
begin
  perform tp_auth(p_id, p_pin);
  if not exists (select 1 from app_config where key = 'casino') then raise exception 'El casino está cerrado'; end if;
  if not tp_abierto(p_id, 'tragaperras') then raise exception 'La tragaperras aún no ha abierto'; end if;
  if p_stake is null or p_stake not in (5, 10, 20) then raise exception 'Apuesta no válida'; end if;
  perform pg_advisory_xact_lock(724018, p_id); -- el mismo cerrojo que el resto del casino
  if (tp_traga(p_id)->>'quedan')::int < 1 then raise exception 'Se acabaron las 20 tiradas de hoy. Mañana, más.'; end if;
  if p_stake > (select saldo from tp_pinitas() where player_id = p_id) then raise exception 'No te llegan las piñitas'; end if;
  r := array[rodillo[1 + floor(random() * 20)::int], rodillo[1 + floor(random() * 20)::int], rodillo[1 + floor(random() * 20)::int]];
  pays := p_stake * tp_traga_paga(r);
  insert into casino_mov(player_id, what, amount, detail) values (p_id, 'tragaperras', pays - p_stake, jsonb_build_object('r', r, 'stake', p_stake, 'pays', pays));
  return json_build_object('r', r, 'stake', p_stake, 'pays', pays);
end $$;

-- get_casino dice si está abierta, cuántas tiradas quedan y los últimos premios: "traga"
do $$
declare def text := pg_get_functiondef('public.get_casino(int, text)'::regprocedure); a text := '''ruleta'', json_build_object(''quedan''';
begin
  if position('tp_traga(' in def) = 0 then
    if position(a in def) = 0 then raise exception 'get_casino: patrón no encontrado'; end if;
    execute replace(def, a, '''traga'', tp_traga(p_id), ' || a);
  end if;
end $$;

revoke all on function tp_traga_paga(text[]), tp_traga(int) from public, anon, authenticated;
revoke all on function play_tragaperras(int, text, int) from public;
grant execute on function play_tragaperras(int, text, int) to anon, authenticated;
notify pgrst, 'reload schema';
