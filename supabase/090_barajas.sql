-- Barajas en la tienda (Miguel, 26-dic): cada persona elige con cuál ve las cartas del póker y del blackjack. Solo de adorno.
-- Son artículos de la tienda (017): se compran con buy_item y se llevan con wear_item, sin tocar ninguna función. Aplicarla antes de publicar la app.
set local lock_timeout = '3s';
alter table shop_items drop constraint if exists shop_items_kind_check;
alter table shop_items add constraint shop_items_kind_check check (kind in ('gorro','marco','titulo','muro','broma','limpiar','pelo','corte','compcol','comp','ojos','gafas','barba','piel','ropacol','ropa','moneda','tapete','entrada','trono','baraja'));
alter table worn drop constraint if exists worn_kind_check;
alter table worn add constraint worn_kind_check check (kind in ('gorro','marco','titulo','muro','pelo','corte','compcol','comp','ojos','gafas','barba','piel','ropacol','ropa','moneda','tapete','entrada','trono','baraja'));

insert into shop_items(id, kind, price) values
  ('baraja-elegante','baraja',100), ('baraja-retro','baraja',150), ('baraja-neon','baraja',200), ('baraja-fiesta','baraja',250), ('baraja-lujosa','baraja',350), ('baraja-barroca','baraja',600)
on conflict (id) do nothing;
