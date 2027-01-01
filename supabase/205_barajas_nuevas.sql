-- Ocho barajas más en la tienda (Miguel, 31-dic: «tienes libertad creativa para nuevas cartas de póker y blackjack»). Solo de adorno: cada uno ve la suya.
-- Solo añade artículos: no toca tablas, funciones, datos ni precios de antes. Los dibujos están en src/barajas/.
-- La app las enseña sola desde BARAJAS_DESDE (src/casino.js). El orden con la app da igual: sin precio, o antes de su hora, no se ve nada.
set local lock_timeout = '3s';
insert into shop_items(id, kind, price) values
  ('baraja-pixel','baraja',200), ('baraja-espanola','baraja',250), ('baraja-negra','baraja',300), ('baraja-feria','baraja',350),
  ('baraja-leyenda','baraja',400), ('baraja-superpina','baraja',400), ('baraja-bandolero','baraja',400), ('baraja-equipo','baraja',500)
on conflict (id) do nothing;
