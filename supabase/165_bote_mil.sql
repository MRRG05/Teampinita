-- El bote de la ruleta se calienta más alto (Miguel, 30-dic: «subamos el bote. Que se caliente un poco más alto»)
--  - Se puede ganar desde 1.000 en vez de desde 500, y todos los saltos se doblan. Con 20 apostadas salta 1 de cada
--    150 (de 1.000 a 1.499), 80 (de 1.500 a 1.999), 40 (de 2.000 a 2.999) o 20 (3.000 o más).
--  - Con las tiradas de verdad del 26 al 30-dic, repetidas 4.000 veces: de media habría saltado con unas 1.650 en vez de 1.130,
--    y una vez cada día y medio o dos en vez de casi a diario.
--  - No toca lo que paga la ruleta, lo que entra en el bote ni lo que lleva acumulado.
-- Para volver a lo de antes: los mismos números a la mitad (están en la 037 y la 038).
begin;
set local lock_timeout = '3s';

create or replace function tp_bote_uno(b int) returns int language sql immutable as $$
  select case when b < 1000 then null when b < 1500 then 150 when b < 2000 then 80 when b < 3000 then 40 else 20 end
$$;

-- Igual que en la 038, con el mínimo nuevo
create or replace function tp_bote_json(p_player int) returns json language sql stable security definer set search_path = public as $$
  select case when tp_bote_abierto() or exists (select 1 from app_config c, players p where c.key = 'bote' and p.id = p_player and p.hidden) then (select json_build_object('hay', b, 'minimo', 1000, 'apuesta', 20, 'uno', tp_bote_uno(b), 'quedan', tp_bote_tiradas(p_player),
    'parte', tp_bote_cifra('parte'), 'diario', tp_bote_cifra('diario'), 'regalo', case when exists (select 1 from casino_mov where what = 'bote') then 0 else tp_bote_cifra('regalo') end,
    'ult', (select json_agg(x order by x.id desc) from (select id, player_id as who, amount as n, created_at as at from casino_mov where what = 'bote' order by id desc limit 5) x)) from (select tp_bote() as b) y) end
$$;
commit;
