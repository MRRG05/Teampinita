-- Atuendos de lujo para el muñeco (Miguel, 25-dic: «habría que hacer unos pocos más de lujo»), de 500 a 1.000 como el resto de lo de lujo (035).
-- Solo añade artículos a la tienda: no toca tablas, funciones ni precios de antes. Los dibujos están en src/muneco.js. Aplicarla antes de publicar la app.
insert into shop_items(id, kind, price) values
  ('ropa-chandal','ropa',500), ('ropa-manton','ropa',550), ('ropa-lentejuelas','ropa',650), ('ropa-manto','ropa',800), ('ropa-diamantes','ropa',1000)
on conflict (id) do nothing;
