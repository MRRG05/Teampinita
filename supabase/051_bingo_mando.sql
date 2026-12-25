-- Quién lleva el mando del bingo (sacar el bombo, empezar, avisar y guardarlo). Hasta ahora solo podía el admin, que es «Modo pruebas»,
-- y sus partidas no las ve el grupo. Ahora lo dice la clave 'bingo_manda' de app_config: ids separados por comas, o 'todos'.
-- Para abrirlo a todo el grupo: update app_config set value = 'todos' where key = 'bingo_manda';
set local lock_timeout = '3s';

create or replace function bg_manda(me players) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(me.is_admin, false) or exists (select 1 from app_config where key = 'bingo_manda' and (value = 'todos' or me.id::text = any(string_to_array(replace(value, ' ', ''), ','))))
$$;

create or replace function bg_mando(p_id int, p_pin text) returns players language plpgsql stable security definer set search_path = public as $$
declare me players;
begin
  me := tp_auth(p_id, p_pin);
  if not bg_manda(me) then raise exception 'El bombo lo saca otra persona'; end if;
  return me;
end $$;
revoke all on function bg_manda(players), bg_mando(int, text) from public, anon, authenticated;

-- Lo demás de estas funciones queda como en la 050: solo cambia a quién se le pide permiso
do $$
declare x record; d text;
begin
  for x in select * from (values
      ('bingo_abrir(int, text, numeric)', 'me := tp_admin(p_id, p_pin);', 'me := bg_mando(p_id, p_pin);'),
      ('bingo_empezar(int, text, bigint)', 'me := tp_admin(p_id, p_pin);', 'me := bg_mando(p_id, p_pin);'),
      ('bingo_anular(int, text, bigint)', 'me := tp_admin(p_id, p_pin);', 'me := bg_mando(p_id, p_pin);'),
      ('bingo_avisar(int, text, bigint)', 'me := tp_admin(p_id, p_pin);', 'me := bg_mando(p_id, p_pin);'),
      ('get_bingo(int, text, bigint)', '''mando'', me.is_admin,', '''mando'', bg_manda(me),')) t(f, antes, luego) loop
    d := pg_get_functiondef(x.f::regprocedure);
    if position(x.antes in d) = 0 then raise exception 'No encuentro el permiso en %', x.f; end if;
    execute replace(d, x.antes, x.luego);
  end loop;
end $$;

insert into app_config(key, value) select 'bingo_manda', id::text from players where name = 'Miguel' on conflict (key) do nothing;
