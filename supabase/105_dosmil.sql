-- El 2048 clásico, en el Salón (Miguel, 27-dic). Se juega cuando se quiera, sin intentos ni puntos para la liga.
-- Tiene ranking propio (la mejor partida de cada uno) y da unas pocas piñitas al llegar a 256, 512, 1024 y 2048, con un tope de 100 por día de juego.
-- Solo aparece si existe la clave 'dosmil' en app_config (cuándo se abre); antes de esa hora lo ve solo «Modo pruebas». Borrarla lo esconde.
-- No toca partidas, puntos ni mensajes. Lo que paga son filas 'regalo' de casino_mov, que tp_pinitas y tp_saldo ya suman.
set local lock_timeout = '3s';

create table if not exists dosmil (
  player_id int not null references players(id) on delete cascade,
  game bigint not null, -- lo pone el móvil: la hora a la que empezó esa partida
  score int not null, tile int not null, -- lo mejor que se ha apuntado de ella
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  primary key (player_id, game)
);
alter table dosmil enable row level security;
revoke all on dosmil from anon, authenticated;

create or replace function dm_abierto(me players) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from app_config where key = 'dosmil' and (me.hidden or now() >= value::timestamptz))
$$;

-- Piñitas que da en total una partida que ha llegado a esa ficha: 10 + 20 + 30 + 40
create or replace function dm_vale(p_tile int) returns int language sql immutable as $$
  select case when p_tile >= 2048 then 100 when p_tile >= 1024 then 60 when p_tile >= 512 then 30 when p_tile >= 256 then 10 else 0 end
$$;

create or replace function dm_hoy(p_player int) returns int language sql stable security definer set search_path = public as $$
  select coalesce(sum(amount), 0)::int from casino_mov where player_id = p_player and created_at > now() - interval '26 hours' and what = 'regalo' and detail ? 'dosmil' and tp_dia(created_at) = tp_today()
$$;

create or replace function dm_ver(me players) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('on', true, 'hoy', dm_hoy(me.id), 'tope', case when exists (select 1 from app_config where key = 'casino') then 100 else 0 end,
    'rank', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'name', x.name, 'emoji', x.emoji, 'score', x.score, 'tile', x.tile, 'rank', x.rank) order by x.rank, x.name), '[]'::jsonb)
      from (select p.id, p.name, p.emoji, max(d.score) as score, max(d.tile) as tile, rank() over (order by max(d.score) desc) as rank
        from dosmil d join players p on p.id = d.player_id and not p.hidden group by p.id) x))
$$;

create or replace function get_dosmil(p_id int, p_pin text) returns json language plpgsql stable security definer set search_path = public as $$
declare me players;
begin
  me := tp_auth(p_id, p_pin);
  if not dm_abierto(me) then return json_build_object('on', false); end if;
  return dm_ver(me)::json;
end $$;

-- Apunta cómo va una partida. Se puede repetir: se queda con lo mejor y cada ficha se paga una sola vez por partida
create or replace function save_dosmil(p_id int, p_pin text, p_game bigint, p_score int, p_tile int) returns json language plpgsql security definer set search_path = public as $$
declare me players; antes int; pago int := 0; k int;
begin
  me := tp_auth(p_id, p_pin);
  if not dm_abierto(me) then raise exception 'El 2048 no está abierto'; end if;
  k := case when p_tile between 2 and 131072 then round(log(2, p_tile))::int end;
  -- la ficha tiene que existir y los puntos, cuadrar con ella (de menos, si todo hubieran sido cuatros; de más, dieciséis fichas iguales)
  if p_game is null or p_score is null or k is null or (1 << k) <> p_tile or p_score < p_tile * (k - 2) or p_score > 16.0 * p_tile * (k - 1) then raise exception 'Esa partida no cuadra'; end if;
  perform pg_advisory_xact_lock(724018, p_id); -- el mismo cerrojo que el resto del casino
  select tile into antes from dosmil where player_id = p_id and game = p_game;
  insert into dosmil(player_id, game, score, tile) values (p_id, p_game, p_score, p_tile)
    on conflict (player_id, game) do update set score = greatest(dosmil.score, excluded.score), tile = greatest(dosmil.tile, excluded.tile), updated_at = now();
  if dm_vale(p_tile) > dm_vale(coalesce(antes, 0)) and exists (select 1 from app_config where key = 'casino') then
    pago := greatest(0, least(dm_vale(p_tile) - dm_vale(coalesce(antes, 0)), 100 - dm_hoy(p_id)));
    if pago > 0 then insert into casino_mov(player_id, what, amount, detail) values (p_id, 'regalo', pago, jsonb_build_object('dosmil', p_game, 'ficha', p_tile)); end if;
  end if;
  return (dm_ver(me) || jsonb_build_object('gana', pago))::json;
end $$;

revoke all on function dm_abierto(players), dm_vale(int), dm_hoy(int), dm_ver(players) from public, anon, authenticated;
revoke all on function get_dosmil(int, text), save_dosmil(int, text, bigint, int, int) from public;
grant execute on function get_dosmil(int, text), save_dosmil(int, text, bigint, int, int) to anon, authenticated;
