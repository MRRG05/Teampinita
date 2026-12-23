-- Objetos de lujo (Miguel, 24-dic): algo por lo que ahorrar, de 500 a 1.000. Los precios de antes no cambian.
-- Son artículos de la tienda (017): se compran con buy_item y se llevan con wear_item, sin tocar ninguna función. Solo de adorno.
alter table shop_items drop constraint if exists shop_items_kind_check;
alter table shop_items add constraint shop_items_kind_check check (kind in ('gorro','marco','titulo','muro','broma','limpiar','pelo','corte','compcol','comp','ojos','gafas','barba','piel','ropacol','ropa','moneda','tapete','entrada','trono'));
alter table worn drop constraint if exists worn_kind_check;
alter table worn add constraint worn_kind_check check (kind in ('gorro','marco','titulo','muro','pelo','corte','compcol','comp','ojos','gafas','barba','piel','ropacol','ropa','moneda','tapete','entrada','trono'));

insert into shop_items(id, kind, price) values
  ('ventisca','marco',500), ('tapete','tapete',500), ('magnate','titulo',550), ('alfombra','entrada',600), ('diamantes','gorro',750), ('trono','trono',1000)
on conflict (id) do nothing;
