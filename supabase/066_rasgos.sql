-- Más rasgos para el muñeco (Miguel, 24-dic: «faltan muchas como el color azul en los ojos»): colores de ojos, tonos de pelo y de piel, peinados, gafas y barbas.
-- Solo añade artículos a la tienda: no toca tablas, funciones, precios de antes ni lo que cada uno lleva puesto. Los dibujos están en src/muneco.js (022).
-- Los tonos de piel naturales son gratis. Aplicarla justo antes de publicar la app: sin ella, estas piezas salen con candado.
insert into shop_items(id, kind, price) values
  ('ojos-celestes','ojos',15), ('ojos-marinos','ojos',15), ('ojos-turquesas','ojos',15), ('ojos-marrones','ojos',15), ('ojos-avellana','ojos',15), ('ojos-grises','ojos',15), ('ojos-violetas','ojos',20), ('ojos-dispares','ojos',25), ('ojos-pestanasazul','ojos',30), ('ojos-pestanasverde','ojos',30), ('ojos-pestanasmiel','ojos',30),
  ('pelo-chocolate','pelo',10), ('pelo-avellana','pelo',10), ('pelo-trigo','pelo',10), ('pelo-ceniza','pelo',10), ('pelo-cobrizo','pelo',10), ('pelo-caoba','pelo',10), ('pelo-blanco','pelo',10), ('pelo-naranja','pelo',20), ('pelo-turquesa','pelo',20), ('pelo-mechas','pelo',30),
  ('corte-degradado','corte',20), ('corte-entradas','corte',15), ('corte-ricitos','corte',25), ('corte-pixie','corte',20), ('corte-surfero','corte',25), ('corte-medio','corte',25), ('corte-ondas','corte',30), ('corte-alta','corte',25), ('corte-semi','corte',30),
  ('piel-clara','piel',0), ('piel-dorada','piel',0), ('piel-morena','piel',0), ('piel-oscura','piel',0), ('piel-ebano','piel',0), ('piel-lunar','piel',15),
  ('gafas-negras','gafas',25), ('gafas-carey','gafas',25), ('gafas-azules','gafas',25), ('gafas-metal','gafas',25), ('gafas-gatunas','gafas',30), ('gafas-aviador','gafas',35),
  ('barba-corta','barba',20), ('barba-candado','barba',20), ('barba-fino','barba',20), ('barba-patillas','barba',15),
  ('comp-aros','comp',20), ('comp-perlas','comp',20)
on conflict (id) do nothing;
