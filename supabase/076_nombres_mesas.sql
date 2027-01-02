-- Los nombres de las mesas de póker, sin el «del» (Miguel, 25-dic). Solo cambia el nombre: ni asientos, ni manos, ni piñitas.
set local lock_timeout = '3s';
update poker_tables set name = case id when 1 then 'Mesa Turrón' when 2 then 'Mesa Mazapán' when 4 then 'Mesa Jamón' when 5 then 'Gran Mesa Marisco' end where id in (1, 2, 4, 5);
