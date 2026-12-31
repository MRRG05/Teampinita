-- La Mesa Jamón, para los 14 y con ciegas que suben, como la Gran Mesa Piñita del 26 (Miguel, 30-dic). Empieza en sus 2 y 5 y acaba en el mismo tope, 10 y 20: un escalón cada 10 minutos de juego.
-- Lo hace todo pk_sube (075): se mira al repartir, y tras una hora parada vuelve al principio. Los turnos, de 20 segundos, como en la de 14.
-- Al ser de 14, la app le pone sola el tapete granate y la baraja de lujo de la Gran Mesa, que es lo que pidió Miguel («las cartas premium»).
-- Para dejarla como estaba, con 8 personas o menos sentadas en los sitios 1 a 8: update poker_tables set name = 'Mesa Jamón', cap = 8, secs = 30, escalones = null, sb = 2, bb = 5, hasta = 400 where id = 4;
set local lock_timeout = '3s';
update poker_tables set name = 'Mesa Jamón Ibérico', cap = 14, secs = 20, escalones = '[[2,5,400],[3,6,400],[5,10,500],[10,20,600]]', cada = 10, jugado = 0, repartida = null where id = 4;
