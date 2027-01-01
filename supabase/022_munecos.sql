-- Muñecos a medida: cada uno le cambia a su cara el pelo, el complemento, las gafas, la ropa… pagando con piñitas.
-- Usa la tienda del casino (017): las piezas son artículos de shop_items, lo comprado va a purchases y lo puesto a worn, así que get_casino y tp_pinitas
-- ya las cuentan sin tocarlas. No da puntos ni toca partidas ni mensajes. Los dibujos y los nombres están en src/muneco.js; aquí, solo los precios.
alter table shop_items drop constraint if exists shop_items_kind_check, drop constraint if exists shop_items_price_check;
alter table shop_items add constraint shop_items_kind_check check (kind in ('gorro','marco','titulo','muro','broma','limpiar','pelo','corte','compcol','comp','ojos','gafas','barba','piel','ropacol','ropa')),
  add constraint shop_items_price_check check (price >= 0); -- 0: quitarse lo que uno lleva de serie es gratis
alter table worn drop constraint if exists worn_kind_check;
alter table worn add constraint worn_kind_check check (kind in ('gorro','marco','titulo','muro','pelo','corte','compcol','comp','ojos','gafas','barba','piel','ropacol','ropa'));

insert into shop_items(id, kind, price) values
  ('pelo-negro','pelo',10), ('pelo-castano','pelo',10), ('pelo-rubio','pelo',10), ('pelo-pelirrojo','pelo',10), ('pelo-canas','pelo',10), ('pelo-platino','pelo',15), ('pelo-rojo','pelo',20), ('pelo-rosa','pelo',20), ('pelo-verde','pelo',20), ('pelo-azul','pelo',20), ('pelo-morado','pelo',20), ('pelo-fuego','pelo',80), ('pelo-sirena','pelo',90), ('pelo-arcoiris','pelo',120),
  ('corte-calvo','corte',15), ('corte-rapado','corte',15), ('corte-corto','corte',20), ('corte-raya','corte',20), ('corte-revuelto','corte',20), ('corte-melena','corte',25), ('corte-flequillo','corte',25), ('corte-bob','corte',25), ('corte-coleta','corte',25), ('corte-mono','corte',25), ('corte-trenzas','corte',30), ('corte-coletas','corte',35), ('corte-princesa','corte',40), ('corte-rizos','corte',35), ('corte-mullet','corte',45), ('corte-tupe','corte',50), ('corte-cresta','corte',60), ('corte-afro','corte',70),
  ('compcol-rojo','compcol',10), ('compcol-rosa','compcol',10), ('compcol-naranja','compcol',10), ('compcol-amarillo','compcol',10), ('compcol-verde','compcol',10), ('compcol-turquesa','compcol',10), ('compcol-azul','compcol',10), ('compcol-morado','compcol',10), ('compcol-blanco','compcol',10), ('compcol-negro','compcol',10), ('compcol-oro','compcol',80), ('compcol-arcoiris','compcol',80),
  ('comp-nada','comp',0), ('comp-cinta','comp',15), ('comp-lazo','comp',20), ('comp-flor','comp',20), ('comp-diadema','comp',20), ('comp-boina','comp',25), ('comp-gorra','comp',30), ('comp-lana','comp',35), ('comp-gato','comp',45), ('comp-cascos','comp',50), ('comp-corona','comp',60),
  ('ojos-azules','ojos',15), ('ojos-verdes','ojos',15), ('ojos-miel','ojos',15), ('ojos-sueno','ojos',25), ('ojos-pestanas','ojos',30), ('ojos-corazones','ojos',50), ('ojos-estrellas','ojos',60),
  ('gafas-nada','gafas',0), ('gafas-redondas','gafas',20), ('gafas-pasta','gafas',25), ('gafas-sol','gafas',35), ('gafas-corazon','gafas',40), ('gafas-monoculo','gafas',55), ('gafas-fiesta','gafas',70),
  ('barba-nada','barba',0), ('barba-tresdias','barba',15), ('barba-perilla','barba',20), ('barba-bigote','barba',25), ('barba-barba','barba',35), ('barba-noel','barba',60),
  ('piel-pecas','piel',15), ('piel-moreno','piel',20), ('piel-gamba','piel',25), ('piel-grinch','piel',60), ('piel-helado','piel',60), ('piel-oro','piel',150),
  ('ropacol-rojo','ropacol',10), ('ropacol-rosa','ropacol',10), ('ropacol-naranja','ropacol',10), ('ropacol-amarillo','ropacol',10), ('ropacol-verde','ropacol',10), ('ropacol-turquesa','ropacol',10), ('ropacol-azul','ropacol',10), ('ropacol-morado','ropacol',10), ('ropacol-blanco','ropacol',10), ('ropacol-negro','ropacol',10), ('ropacol-oro','ropacol',80), ('ropacol-arcoiris','ropacol',80),
  ('ropa-rayas','ropa',25), ('ropa-lunares','ropa',30), ('ropa-camisa','ropa',35), ('ropa-sudadera','ropa',35), ('ropa-bufanda','ropa',40), ('ropa-pina','ropa',45), ('ropa-jersey','ropa',55), ('ropa-noel','ropa',70), ('ropa-esmoquin','ropa',90), ('ropa-heroe','ropa',100)
on conflict (id) do nothing;

-- Guarda el muñeco entero de una vez: p_look = {"pelo": "pelo-rosa", "comp": null, …}. null (o no mandarlo) = como venía de serie.
-- Compra lo que falte y lo pone; lo comprado se queda para siempre. O sale todo o no sale nada.
create or replace function save_look(p_id int, p_pin text, p_look jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare huecos text[] := '{pelo,corte,compcol,comp,ojos,gafas,barba,piel,ropacol,ropa}'; total int;
begin
  perform tp_auth(p_id, p_pin);
  if not exists (select 1 from app_config where key = 'casino') then raise exception 'La tienda está cerrada'; end if;
  perform pg_advisory_xact_lock(724018, p_id);
  if p_look is null or jsonb_typeof(p_look) <> 'object'
    or exists (select 1 from jsonb_each_text(p_look) l where l.value is not null and not exists (select 1 from shop_items s where s.id = l.value and s.kind = l.key and s.kind = any(huecos)))
    then raise exception 'Alguna de esas piezas no está en la tienda'; end if;
  select coalesce(sum(s.price), 0) into total from jsonb_each_text(p_look) l join shop_items s on s.id = l.value
    where not exists (select 1 from purchases c where c.player_id = p_id and c.item = s.id);
  if total > 0 and total > (select saldo from tp_pinitas() where player_id = p_id) then raise exception 'No te llegan las piñitas'; end if;
  insert into purchases(player_id, item, price) select p_id, s.id, s.price from jsonb_each_text(p_look) l join shop_items s on s.id = l.value
    where not exists (select 1 from purchases c where c.player_id = p_id and c.item = s.id);
  delete from worn where player_id = p_id and kind = any(huecos);
  insert into worn(player_id, kind, item) select p_id, l.key, l.value from jsonb_each_text(p_look) l where l.value is not null;
end $$;
revoke all on function save_look(int, text, jsonb) from public;
grant execute on function save_look(int, text, jsonb) to anon, authenticated;
