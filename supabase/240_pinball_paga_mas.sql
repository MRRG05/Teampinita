-- Piñaball: paga un poco más (Miguel, 1-ene: «Haz que pague un poco más sí»). Mismos premios con menos puntos: x1 desde 75.000
-- (antes 90.000), x1,5 desde 200.000 (antes 400.000) y x3 desde 1.000.000 (antes 1.500.000). Con las 27 primeras partidas de
-- verdad se habría cobrado el 109 % de lo apostado, en vez del 86 %. Nadie cobra menos que antes y lo ya cobrado no se toca.
-- Los mismos escalones, en ESCALONES de src/pinball/premios.js.
set local lock_timeout = '3s';
create or replace function pb_veces(p_puntos bigint) returns numeric language sql immutable as $$
  select case when p_puntos >= 4000000 then 10 when p_puntos >= 1000000 then 3 when p_puntos >= 200000 then 1.5 when p_puntos >= 75000 then 1 when p_puntos >= 30000 then 0.5 else 0 end
$$;
