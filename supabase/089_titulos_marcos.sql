-- Más títulos y marcos en la tienda (Miguel, 25-dic). Los precios de antes no cambian; los tres últimos van en la sección de lujo.
-- Solo añade artículos: no toca tablas, funciones ni datos. Los dibujos están en src/tiendaArt.js y los nombres en src/casino.js. Aplicarla antes de publicar la app.
insert into shop_items(id, kind, price) values
  ('marco-caramelo','marco',50), ('marco-bolas','marco',60), ('marco-acebo','marco',80), ('marco-lunares','marco',90), ('marco-pina','marco',100), ('marco-palos','marco',120),
  ('marco-azulejo','marco',140), ('marco-rosco','marco',150), ('marco-fichas','marco',160), ('marco-neon','marco',220), ('marco-galaxia','marco',350),
  ('t-turron','titulo',30), ('t-pijama','titulo',30), ('t-taper','titulo',40), ('t-llegando','titulo',40), ('t-visto','titulo',50), ('t-torrija','titulo',50), ('t-bizum','titulo',60),
  ('t-villancico','titulo',60), ('t-rebujito','titulo',70), ('t-suerte','titulo',70), ('t-farol','titulo',80), ('t-revancha','titulo',80), ('t-sofa','titulo',90),
  ('t-giralda','titulo',120), ('t-caseta','titulo',160), ('t-gordo','titulo',200), ('t-nervion','titulo',280), ('t-banca','titulo',350),
  ('marco-aurora','marco',650), ('t-mito','titulo',700), ('marco-dragon','marco',900)
on conflict (id) do nothing;
