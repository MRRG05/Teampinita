-- Monedas para rascar (Miguel, 23-dic): cambian el dibujo con el que se rasca y nada más; los premios los decide play_rasca igual para todos.
-- Son artículos de la tienda (017): lo comprado va a purchases y la elegida a worn, así que get_casino y tp_pinitas ya las cuentan sin tocarlas.
alter table shop_items drop constraint if exists shop_items_kind_check;
alter table shop_items add constraint shop_items_kind_check check (kind in ('gorro','marco','titulo','muro','broma','limpiar','pelo','corte','compcol','comp','ojos','gafas','barba','piel','ropacol','ropa','moneda'));
alter table worn drop constraint if exists worn_kind_check;
alter table worn add constraint worn_kind_check check (kind in ('gorro','marco','titulo','muro','pelo','corte','compcol','comp','ojos','gafas','barba','piel','ropacol','ropa','moneda'));

insert into shop_items(id, kind, price) values
  ('moneda-duro','moneda',10), ('moneda-euro','moneda',10), ('moneda-choco','moneda',15), ('moneda-jengibre','moneda',15), ('moneda-jamon','moneda',20), ('moneda-copo','moneda',20), ('moneda-pirata','moneda',25), ('moneda-careto','moneda',30), ('moneda-diamante','moneda',40)
on conflict (id) do nothing;
