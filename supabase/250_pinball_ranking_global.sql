-- Piñaball: ranking global (Miguel, 1-ene: «Como el piñaball no cambia cada día pondría un ranking global, no diario»).
-- Solo cambia lo que se enseña: get_pinball manda también la mejor marca de cada persona desde el primer día ('siempre') y la mía ('marca').
-- No toca partidas, premios ni saldos. El bote sigue siendo del día: 'rank' y 'mejor', los de hoy, dicen quién lo lleva, y valen para quien tenga abierta la app de antes.
set local lock_timeout = '3s';

-- La mejor marca de cada persona, de siempre. Si empatan, va delante quien la hizo antes (igual que pb_rank, que es la de un día)
create or replace function pb_siempre() returns table(player_id int, puntos bigint, at timestamptz)
language sql stable security definer set search_path = public as $$
  select * from (select distinct on (y.player_id) y.player_id, y.puntos, y.finished_at from pinball_plays y join players p on p.id = y.player_id and not p.hidden
    where y.puntos > 0 order by y.player_id, y.puntos desc, y.finished_at) x order by x.puntos desc, x.finished_at
$$;

create or replace function get_pinball(p_id int, p_pin text) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me players; hoy date := tp_today();
begin
  me := tp_auth(p_id, p_pin);
  if not pb_abierto(me) then return json_build_object('on', false, 'now', clock_timestamp(), 'abre', (select value::timestamptz from app_config where key = 'pinball')); end if;
  perform pb_pagar();
  return json_build_object('on', true, 'now', clock_timestamp(), 'day', hoy,
    'hoy', (select count(*) from pinball_plays where player_id = p_id and day = hoy),
    'mejor', coalesce((select max(puntos) from pinball_plays where player_id = p_id and day = hoy), 0),
    'marca', coalesce((select max(puntos) from pinball_plays where player_id = p_id), 0),
    'bote', pb_bote(hoy),
    'rank', (select coalesce(json_agg(json_build_object('id', r.player_id, 'puntos', r.puntos) order by r.puntos desc, r.at), '[]'::json) from pb_rank(hoy) r),
    'siempre', (select coalesce(json_agg(json_build_object('id', r.player_id, 'puntos', r.puntos) order by r.puntos desc, r.at), '[]'::json) from pb_siempre() r),
    'ayer', (select json_build_object('id', z.player_id, 'puntos', z.puntos, 'n', z.n) from pinball_botes z where z.day = hoy - 1 and z.player_id is not null),
    'record', (select json_build_object('id', y.player_id, 'puntos', y.puntos) from pinball_plays y join players p on p.id = y.player_id and not p.hidden where y.puntos > 0 order by y.puntos desc, y.finished_at limit 1));
end $$;

revoke all on function pb_siempre() from public, anon, authenticated;
