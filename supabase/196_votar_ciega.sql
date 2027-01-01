-- Votar la ciega en la mesa (idea de Miguel, 30-dic): «cuando llevemos x manos se ofrezca subir la ciega y se vote en esa misma mesa con la gente que haya dentro. Como mucho dos veces».
--  - Cada 10 manos (columna vota) sale la votación, a la vez que se reparte, y dura dos manos. Vota quien esté sentado con fichas y sin irse; se puede cambiar el voto.
--  - Sube con más de la mitad de los que haya en ese momento, y quien no vota no suma. Se cuenta al repartir, nunca a mitad de mano. Si no sale, se vuelve a ofrecer a las 10 manos.
--  - Los pasos son los de escalones: dos subidas como mucho. Con 15 minutos sin repartir, vuelve al principio.
--  - Sustituye a la subida por tiempo en las mesas que tengan vota. La Gran Mesa Piñita (3) sigue como estaba.
-- Para volver a la subida por tiempo en la Jamón Ibérico: update poker_tables set vota = null, voto = null, jugado = 0, escalones = '[[2,5,400],[3,6,400],[5,10,500],[10,20,600]]' where id = 4;
-- Y para dejar fijas la Turrón y la Mazapán: update poker_tables set vota = null, voto = null, escalones = null, sb = 1, bb = 2, hasta = 200 where id in (1, 2);
set local lock_timeout = '3s';
alter table poker_tables add column if not exists vota int check (vota > 0), add column if not exists nivel int not null default 0, add column if not exists manos int not null default 0,
  add column if not exists voto jsonb; -- {"mano": la primera en que se vota, "v": {"id": true o false}}

create or replace function pk_sube(t_id int) returns void language plpgsql security definer set search_path = public as $$
declare t poker_tables; j int; e jsonb; gente int; si int; no int;
begin
  select * into t from poker_tables where id = t_id;
  if t.escalones is null then return; end if;
  if t.vota is not null then
    if t.repartida is null or t.repartida < now() - interval '15 minutes' then t.nivel := 0; t.manos := 0; t.voto := null;
    elsif t.voto is not null then
      select count(*), count(*) filter (where (t.voto->'v'->>player_id::text)::boolean), count(*) filter (where not (t.voto->'v'->>player_id::text)::boolean) into gente, si, no from poker_seats where table_id = t_id and stack > 0 and not leaving;
      if si * 2 > gente then t.nivel := t.nivel + 1; t.manos := 0; t.voto := null;
      elsif no * 2 >= gente or t.hand > (t.voto->>'mano')::int then t.manos := 0; t.voto := null; end if; -- t.hand es la que acaba de terminar
    end if;
    t.nivel := least(t.nivel, jsonb_array_length(t.escalones) - 1);
    if t.voto is null and t.manos >= t.vota and t.nivel < jsonb_array_length(t.escalones) - 1 then t.voto := jsonb_build_object('mano', t.hand + 1, 'v', '{}'::jsonb); end if;
    e := t.escalones->t.nivel;
    update poker_tables set nivel = t.nivel, manos = t.manos + 1, voto = t.voto, repartida = now(), sb = (e->>0)::int, bb = (e->>1)::int, hasta = (e->>2)::int where id = t_id;
    return;
  end if;
  j := case when t.repartida is null or t.repartida < now() - interval '1 hour' then 0 else t.jugado + least(180, extract(epoch from now() - t.repartida))::int end; -- una mano no pasa de tres minutos
  e := t.escalones->least(jsonb_array_length(t.escalones) - 1, j / (t.cada * 60));
  update poker_tables set jugado = j, repartida = now(), sb = (e->>0)::int, bb = (e->>1)::int, hasta = (e->>2)::int where id = t_id;
exception when others then return;
end $$;

-- Lo que se ve de la votación. A quién ha votado qué no se dice: solo cuántos, y lo mío
create or replace function pk_voto(t poker_tables, p_id int) returns json language sql stable set search_path = public as $$
  select json_build_object('sb', t.escalones->(t.nivel + 1)->0, 'bb', t.escalones->(t.nivel + 1)->1, 'de', count(*), 'si', count(*) filter (where (t.voto->'v'->>player_id::text)::boolean), 'no', count(*) filter (where not (t.voto->'v'->>player_id::text)::boolean), 'mio', t.voto->'v'->p_id::text)
    from poker_seats where t.vota is not null and t.voto is not null and table_id = t.id and (stack > 0 or status = 'allin' and t.stage not in ('wait', 'show')) and not leaving having count(*) > 0
$$;

create or replace function poker_vota(p_id int, p_pin text, p_si boolean) returns void language plpgsql security definer set search_path = public as $$
declare t poker_tables;
begin
  perform tp_auth(p_id, p_pin);
  select t2.* into t from poker_tables t2 where t2.id = (select table_id from poker_seats where player_id = p_id) for update;
  if t.id is null or not exists (select 1 from poker_seats where player_id = p_id and table_id = t.id) then raise exception 'Siéntate primero'; end if;
  if p_si is null then raise exception 'Vota sí o no'; end if;
  if t.vota is null or t.voto is null then raise exception 'Esa votación ya ha acabado'; end if;
  update poker_tables set voto = jsonb_set(voto, array['v', p_id::text], to_jsonb(p_si)) where id = t.id;
end $$;
revoke all on function pk_sube(int), pk_voto(poker_tables, int) from public, anon, authenticated;
revoke all on function poker_vota(int, text, boolean) from public;
grant execute on function poker_vota(int, text, boolean) to anon, authenticated;

do $$
declare f text; a text;
begin
  f := pg_get_functiondef('pk_subida(poker_tables)'::regprocedure); a := 'where t.escalones is not null and';
  if position('t.vota is null' in f) = 0 then
    if position(a in f) = 0 then raise exception 'La función pk_subida no es como se esperaba'; end if;
    execute replace(f, a, 'where t.vota is null and t.escalones is not null and');
  end if;
  f := pg_get_functiondef('get_poker(int,text,int)'::regprocedure);
  if position('pk_voto' in f) = 0 then
    if position('''sube'', pk_subida(t),' in f) = 0 or position('''tope'', case when x.escalones is not null then x.escalones->-1 end,' in f) = 0 then raise exception 'La función get_poker no es como se esperaba'; end if;
    f := replace(f, '''sube'', pk_subida(t),', '''sube'', pk_subida(t), ''vota'', t.vota, ''voto'', pk_voto(t, p_id),');
    f := replace(f, '''tope'', case when x.escalones is not null then x.escalones->-1 end,', '''tope'', case when x.escalones is not null and x.vota is null then x.escalones->-1 end, ''vota'', x.vota,');
    execute f;
  end if;
end $$;

update poker_tables set vota = 10, escalones = '[[1,2,200],[2,4,300],[4,8,400]]', nivel = 0, manos = 0, voto = null where id in (1, 2);
update poker_tables set vota = 10, escalones = '[[2,5,400],[5,10,500],[10,20,600]]', nivel = 0, manos = 0, voto = null where id = 4;
