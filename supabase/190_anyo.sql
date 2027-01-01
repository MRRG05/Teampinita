-- Colección 2027 de la tienda (Miguel, 30-dic: «hora de hacer nuevos cosméticos […] especial 2027»). Todo de adorno.
-- Solo añade artículos: no toca tablas, funciones, datos ni precios de antes. Los dibujos están en src/anyoArt.js, src/muneco.js y src/barajas/nochevieja.js.
-- La app la vende sola del 30-dic a las 22:00 al 6-ene a las 22:00 (ANYO_DESDE y ANYO_HASTA en src/casino.js). El orden con la app da igual: sin precio, o antes de su hora, no se ve nada.
set local lock_timeout = '3s';
insert into shop_items(id, kind, price) values
  ('gorro-diadema','gorro',120), ('gorro-cava','gorro',180), ('gorro-reloj','gorro',450),
  ('ropa-uvas','ropa',90), ('ropa-campanadas','ropa',600), ('ropa-discoteca','ropa',700), ('trono-fuegos','trono',900),
  ('marco-uvas','marco',150), ('marco-anyo','marco',250), ('marco-fuegos','marco',400),
  ('t-gimnasio','titulo',40), ('t-tercera','titulo',50), ('t-veintiseis','titulo',50), ('t-mismacara','titulo',80), ('t-churros','titulo',100), ('t-anazo','titulo',150),
  ('muro-cava','muro',120), ('muro-fuegos','muro',200),
  ('baraja-nochevieja','baraja',300), ('moneda-anyo','moneda',40), ('corchazo','broma',30)
on conflict (id) do nothing;
