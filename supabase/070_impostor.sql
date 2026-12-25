-- El impostor: todos reciben la misma palabra en su móvil menos uno (o varios), que tiene que disimular. Se dan pistas y se vota.
-- No toca nada de la liga, del muro ni del casino: solo tablas y funciones nuevas.
-- La palabra y quién es el impostor no salen del servidor hasta que acaba la partida: get_impostor solo manda a cada uno lo suyo.
-- Pocas consultas: la partida lleva un número de versión (v) y, si el móvil ya tiene esa, la respuesta son cuatro datos.
-- Se enciende con: insert into app_config values ('impostor', '2026-12-26 11:00+01'). Antes de esa hora solo se pueden meter palabras.
-- Las palabras van en la base de datos, no aquí: el repositorio es público y quien lo mirase haría trampas.
set local lock_timeout = '3s';

create table if not exists im_words (
  id bigserial primary key,
  word text not null check (char_length(word) between 2 and 40),
  clave text not null unique, -- sin tildes ni mayúsculas, para no repetir
  cat text not null,
  author int references players, -- null = de la casa
  at timestamptz not null default now(),
  used_at timestamptz
);
create table if not exists im_games (
  id bigserial primary key,
  v int not null default 1,
  host int not null references players,
  estado text not null default 'sala' check (estado in ('sala', 'pistas', 'votar', 'adivina', 'fin', 'nula')),
  escrito boolean not null default false, -- pistas escritas (hay gente en casa) o de viva voz
  ayuda boolean not null default true, -- el impostor sabe el tema de la palabra
  n_imp int not null default 0, -- 0 = según la gente que haya
  word_id bigint references im_words,
  ronda int not null default 1, -- votaciones
  vuelta int not null default 1, -- de pistas; en una ronda puede haber varias
  turno int, -- a quién le toca escribir
  adivina int, -- impostor pillado que se la está jugando
  fallos int not null default 0,
  max_fallos int not null default 2,
  rondas jsonb not null default '[]', -- lo que ya se ha votado, que es público
  ganan text check (ganan in ('grupo', 'impostor')),
  opened_at timestamptz not null default now(),
  called_at timestamptz,
  changed_at timestamptz not null default now()
);
create unique index if not exists im_una on im_games((1)) where estado not in ('fin', 'nula'); -- una partida cada vez
create table if not exists im_players (
  game_id bigint not null references im_games,
  player_id int not null references players,
  at timestamptz not null default clock_timestamp(),
  orden int,
  impostor boolean not null default false,
  fuera int, -- ronda en la que lo echaron
  intento text, -- la palabra que dijo al pillarlo
  acierto boolean,
  pts int not null default 0,
  primary key (game_id, player_id)
);
create table if not exists im_pistas (
  game_id bigint not null references im_games,
  vuelta int not null,
  player_id int not null references players,
  texto text not null,
  at timestamptz not null default clock_timestamp(),
  primary key (game_id, vuelta, player_id)
);
create table if not exists im_votos (
  game_id bigint not null references im_games,
  ronda int not null,
  player_id int not null references players,
  a int not null references players,
  primary key (game_id, ronda, player_id)
);
alter table im_words enable row level security;
alter table im_games enable row level security;
alter table im_players enable row level security;
alter table im_pistas enable row level security;
alter table im_votos enable row level security;
revoke all on im_words, im_games, im_players, im_pistas, im_votos from public, anon, authenticated;
revoke all on sequence im_words_id_seq, im_games_id_seq from public, anon, authenticated;

-- «El Árbol de Navidad» → «arbol de navidad»
create or replace function im_clave(p text) returns text language sql immutable as $$
  select regexp_replace(btrim(regexp_replace(lower(translate(p, 'áàäâéèëêíìïîóòöôúùüûñçÁÀÄÂÉÈËÊÍÌÏÎÓÒÖÔÚÙÜÛÑÇ', 'aaaaeeeeiiiioooouuuuncAAAAEEEEIIIIOOOOUUUUNC')), '[^a-z0-9]+', ' ', 'g')), '^(el|la|los|las|un|una|unos|unas) (?=.)', '')
$$;

-- ¿Ha dicho la palabra? Se perdonan las tildes, los artículos, alguna letra y decir solo el principio («árbol» por «árbol de Navidad»)
create or replace function im_vale(p_dice text, p_word text) returns boolean language plpgsql immutable set search_path = public as $$
declare a text := im_clave(p_dice); b text := im_clave(p_word); fila int[]; otra int[]; i int; j int;
begin
  if a = '' then return false; end if;
  if a = b or replace(a, ' ', '') = replace(b, ' ', '') then return true; end if;
  if (char_length(a) >= 5 and starts_with(b, a || ' ')) or (char_length(b) >= 5 and starts_with(a, b || ' ')) then return true; end if;
  if char_length(b) < 4 or abs(char_length(a) - char_length(b)) > 2 then return false; end if;
  fila := array(select generate_series(0, char_length(b)));
  for i in 1..char_length(a) loop
    otra := array[i];
    for j in 1..char_length(b) loop
      otra := otra || least(fila[j + 1] + 1, otra[j] + 1, fila[j] + case when substr(a, i, 1) = substr(b, j, 1) then 0 else 1 end);
    end loop;
    fila := otra;
  end loop;
  return fila[char_length(b) + 1] <= case when char_length(b) >= 8 then 2 else 1 end;
end $$;

create or replace function im_abierto(me players) returns boolean language sql stable security definer set search_path = public as $$
  select not me.hidden and exists (select 1 from app_config where key = 'impostor' and now() >= value::timestamptz)
$$;

-- Lleva el mando quien abrió la partida, el admin y, si se queda parada dos minutos, cualquiera que esté jugando
create or replace function im_mando(g im_games, me players) returns boolean language sql stable security definer set search_path = public as $$
  select me.id = g.host or me.is_admin or (g.changed_at < now() - interval '2 minutes' and exists (select 1 from im_players where game_id = g.id and player_id = me.id))
$$;

create or replace function im_imps(p_n int, p_quiero int) returns int language sql immutable as $$
  select case when p_quiero > 0 then least(p_quiero, greatest(1, (p_n - 1) / 3)) when p_n >= 8 then 2 else 1 end
$$;

-- Reparte el orden de hablar entre quienes siguen dentro y da el turno al primero si las pistas se escriben
create or replace function im_barajar(p_game bigint) returns void language plpgsql security definer set search_path = public as $$
begin
  update im_players p set orden = null where game_id = p_game;
  update im_players p set orden = q.o from (select player_id, row_number() over (order by gen_random_uuid()) as o from im_players where game_id = p_game and fuera is null) q
    where p.game_id = p_game and p.player_id = q.player_id;
  update im_games set turno = case when escrito then (select player_id from im_players where game_id = p_game and orden = 1) end where id = p_game;
end $$;

create or replace function im_siguiente(p_game bigint) returns void language sql security definer set search_path = public as $$
  update im_games g set turno = (select n.player_id from im_players n join im_players t on t.game_id = g.id and t.player_id = g.turno where n.game_id = g.id and n.orden > t.orden order by n.orden limit 1) where g.id = p_game
$$;

-- Fin de la partida. Cada inocente suma 1 por cada voto suyo a un impostor y 1 si gana el grupo; cada impostor, 3 si ganan ellos.
create or replace function im_acabar(p_game bigint, p_ganan text) returns void language plpgsql security definer set search_path = public as $$
begin
  update im_games set estado = 'fin', ganan = p_ganan, turno = null, adivina = null where id = p_game;
  update im_players p set pts = case when p.impostor then case when p_ganan = 'impostor' then 3 else 0 end
    else (select count(*) from im_votos v join im_players x on x.game_id = v.game_id and x.player_id = v.a and x.impostor where v.game_id = p_game and v.player_id = p.player_id) + case when p_ganan = 'grupo' then 1 else 0 end end
    where p.game_id = p_game;
end $$;

create or replace function im_otra_ronda(p_game bigint) returns void language plpgsql security definer set search_path = public as $$
begin
  update im_games set estado = 'pistas', ronda = ronda + 1, vuelta = vuelta + 1, adivina = null where id = p_game;
  perform im_barajar(p_game);
end $$;

-- Quién vota: todos menos los impostores ya pillados. A quien echan por error le queda el voto, para que nadie se quede mirando.
create or replace function im_votan(p_game bigint) returns int language sql stable security definer set search_path = public as $$
  select count(*)::int from im_players where game_id = p_game and not (impostor and fuera is not null)
$$;

create or replace function im_recuento(p_game bigint) returns void language plpgsql security definer set search_path = public as $$
declare g im_games; s int; era boolean; f int;
begin
  select * into g from im_games where id = p_game;
  -- el más votado, si no hay empate arriba
  select case when count(*) = 1 then min(a) end into s from (select a, rank() over (order by count(*) desc) as r from im_votos where game_id = g.id and ronda = g.ronda group by a) q where r = 1;
  if s is not null then
    update im_players set fuera = g.ronda where game_id = g.id and player_id = s returning impostor into era;
  end if;
  f := g.fallos + case when era then 0 else 1 end;
  update im_games set fallos = f, turno = null, rondas = rondas || jsonb_build_object('r', g.ronda, 'sale', s, 'imp', coalesce(era, false), 'at', clock_timestamp() + interval '5 seconds',
    'votos', (select jsonb_agg(jsonb_build_object('p', player_id, 'a', a) order by a, player_id) from im_votos where game_id = g.id and ronda = g.ronda)) where id = g.id;
  if era then update im_games set estado = 'adivina', adivina = s where id = g.id;
  elsif f >= g.max_fallos then perform im_acabar(g.id, 'impostor');
  else perform im_otra_ronda(g.id); end if;
end $$;

-- Lo que ve cada uno. p_game y p_v: lo que ya tiene el móvil; si no ha cambiado nada, se contesta en corto.
create or replace function get_impostor(p_id int, p_pin text, p_game bigint default null, p_v int default null) returns json
language plpgsql volatile security definer set search_path = public set jit = off as $$
declare me players; g im_games; yo im_players; w im_words; ab text; pub boolean;
begin
  me := tp_auth(p_id, p_pin);
  select value into ab from app_config where key = 'impostor';
  if ab is null or me.hidden then return json_build_object('on', false); end if;
  if now() < ab::timestamptz then return json_build_object('on', true, 'abre', ab::timestamptz, 'now', clock_timestamp()); end if;
  select * into g from im_games where estado <> 'nula' order by id desc limit 1;
  if g.id = p_game and g.v = p_v then return json_build_object('igual', true, 'mando', im_mando(g, me), 'now', clock_timestamp()); end if;
  if g.id is null or (g.estado = 'fin' and g.changed_at < now() - interval '3 hours') then return json_build_object('on', true, 'now', clock_timestamp()); end if;
  select * into yo from im_players where game_id = g.id and player_id = p_id;
  pub := g.estado = 'fin';
  if g.estado <> 'sala' and yo.player_id is not null or pub then select * into w from im_words where id = g.word_id; end if;
  return json_build_object('on', true, 'now', clock_timestamp(), 'mando', im_mando(g, me), 'juego', json_build_object(
    'id', g.id, 'v', g.v, 'estado', g.estado, 'host', g.host, 'escrito', g.escrito, 'ayuda', g.ayuda, 'quiero', g.n_imp, 'ronda', g.ronda, 'vuelta', g.vuelta, 'turno', g.turno, 'adivina', g.adivina,
    'fallos', g.fallos, 'max_fallos', g.max_fallos, 'rondas', g.rondas, 'avisado', g.called_at is not null,
    'n_imp', case when g.estado = 'sala' then im_imps((select count(*)::int from im_players where game_id = g.id), g.n_imp) else (select count(*) from im_players where game_id = g.id and impostor) end,
    'gente', (select json_agg(json_build_object('id', p.player_id, 'name', q.name, 'emoji', q.emoji, 'orden', p.orden, 'fuera', p.fuera, 'imp', case when pub or p.fuera is not null then p.impostor end, 'intento', p.intento, 'pts', case when pub then p.pts end) order by p.orden nulls last, p.at)
      from im_players p join players q on q.id = p.player_id where p.game_id = g.id),
    'pistas', (select coalesce(json_agg(json_build_object('v', vuelta, 'p', player_id, 't', texto) order by at), '[]'::json) from im_pistas where game_id = g.id),
    'votaron', (select coalesce(json_agg(player_id), '[]'::json) from im_votos where game_id = g.id and ronda = g.ronda and g.estado = 'votar'), 'votan', im_votan(g.id),
    'yo', case when yo.player_id is not null and g.estado <> 'sala' then json_build_object('imp', yo.impostor, 'word', case when not yo.impostor or pub then w.word end, 'cat', case when g.ayuda or not yo.impostor then w.cat end,
      'voto', (select a from im_votos where game_id = g.id and ronda = g.ronda and player_id = p_id)) end,
    'fin', case when pub then json_build_object('ganan', g.ganan, 'word', w.word, 'cat', w.cat, 'de', (select name from players where id = w.author)) end,
    'marcador', case when g.estado in ('sala', 'fin') then (select coalesce(json_agg(json_build_object('id', id, 'name', name, 'emoji', emoji, 'pts', s, 'n', n) order by s desc, n, name), '[]'::json)
      from (select q.id, q.name, q.emoji, sum(p.pts) as s, count(*) as n from im_players p join im_games x on x.id = p.game_id and x.estado = 'fin' and x.changed_at > now() - interval '12 hours' join players q on q.id = p.player_id group by q.id) m) end));
end $$;

-- Abrir partida (quien la abre entra). Una que lleve media hora parada se quita de en medio.
create or replace function impostor_abrir(p_id int, p_pin text, p_escrito boolean default false) returns void language plpgsql security definer set search_path = public as $$
declare me players; v bigint;
begin
  me := tp_auth(p_id, p_pin);
  if not im_abierto(me) then raise exception 'El impostor todavía no está abierto'; end if;
  update im_games set estado = 'nula' where estado not in ('fin', 'nula') and changed_at < now() - interval '30 minutes';
  begin
    insert into im_games(host, escrito) values (p_id, p_escrito) returning id into v;
  exception when unique_violation then raise exception 'Ya hay una partida en marcha'; end;
  insert into im_players(game_id, player_id) values (v, p_id);
end $$;

create or replace function impostor_entrar(p_id int, p_pin text, p_game bigint) returns void language plpgsql security definer set search_path = public as $$
declare me players; g im_games;
begin
  me := tp_auth(p_id, p_pin);
  if not im_abierto(me) then raise exception 'El impostor todavía no está abierto'; end if;
  select * into g from im_games where id = p_game for update;
  if g.id is null or g.estado <> 'sala' then raise exception 'Esta partida ya ha empezado. ¡A la siguiente!'; end if;
  insert into im_players(game_id, player_id) values (g.id, p_id) on conflict do nothing;
  if found then update im_games set v = v + 1, changed_at = now() where id = g.id; end if;
end $$;

-- Irse antes de empezar, o quitar a otro si se lleva el mando. Si se va quien la abrió, el mando pasa al siguiente.
create or replace function impostor_salir(p_id int, p_pin text, p_game bigint, p_quien int default null) returns void language plpgsql security definer set search_path = public as $$
declare me players; g im_games; q int := coalesce(p_quien, p_id); h int;
begin
  me := tp_auth(p_id, p_pin);
  select * into g from im_games where id = p_game for update;
  if g.id is null or g.estado <> 'sala' then raise exception 'La partida ya ha empezado'; end if;
  if q <> p_id and not im_mando(g, me) then raise exception 'Eso solo puede hacerlo quien lleva la partida'; end if;
  delete from im_players where game_id = g.id and player_id = q;
  if not found then return; end if;
  select player_id into h from im_players where game_id = g.id order by (player_id = g.host) desc, at limit 1;
  update im_games set v = v + 1, changed_at = now(), host = coalesce(h, host), estado = case when h is null then 'nula' else estado end where id = g.id;
end $$;

create or replace function impostor_pista(p_id int, p_pin text, p_game bigint, p_texto text) returns void language plpgsql security definer set search_path = public as $$
declare me players; g im_games; t text := btrim(regexp_replace(p_texto, '\s+', ' ', 'g')); w text; yo im_players;
begin
  me := tp_auth(p_id, p_pin);
  select * into g from im_games where id = p_game for update;
  if g.id is null or g.estado <> 'pistas' or g.turno is distinct from p_id then raise exception 'Ahora no es tu turno'; end if;
  if char_length(t) not between 1 and 40 then raise exception 'La pista tiene que ser corta: una palabra o dos'; end if;
  select * into yo from im_players where game_id = g.id and player_id = p_id;
  select word into w from im_words where id = g.word_id;
  if not yo.impostor and (' ' || im_clave(t) || ' ') like ('% ' || im_clave(w) || ' %') then raise exception '¡Que estás diciendo la palabra! Da una pista'; end if;
  if exists (select 1 from im_pistas where game_id = g.id and im_clave(texto) = im_clave(t)) then raise exception 'Esa pista ya la ha dado alguien'; end if;
  insert into im_pistas(game_id, vuelta, player_id, texto) values (g.id, g.vuelta, p_id, t);
  perform im_siguiente(g.id);
  update im_games set v = v + 1, changed_at = now() where id = g.id;
end $$;

create or replace function impostor_voto(p_id int, p_pin text, p_game bigint, p_a int) returns void language plpgsql security definer set search_path = public as $$
declare me players; g im_games;
begin
  me := tp_auth(p_id, p_pin);
  select * into g from im_games where id = p_game for update;
  if g.id is null or g.estado <> 'votar' then raise exception 'La votación ya se ha cerrado'; end if;
  if p_a = p_id or not exists (select 1 from im_players where game_id = g.id and player_id = p_a and fuera is null) then raise exception 'A esa persona no se la puede votar'; end if;
  if not exists (select 1 from im_players where game_id = g.id and player_id = p_id and not (impostor and fuera is not null)) then raise exception 'En esta votación no votas'; end if;
  insert into im_votos(game_id, ronda, player_id, a) values (g.id, g.ronda, p_id, p_a) on conflict (game_id, ronda, player_id) do update set a = excluded.a;
  if (select count(*) from im_votos where game_id = g.id and ronda = g.ronda) >= im_votan(g.id) then perform im_recuento(g.id); end if;
  update im_games set v = v + 1, changed_at = now() where id = g.id;
end $$;

-- El impostor pillado dice la palabra. Si la acierta, ganan los impostores. p_texto null = se rinde
create or replace function im_responde(g im_games, p_texto text) returns void language plpgsql security definer set search_path = public as $$
declare ok boolean := false;
begin
  if p_texto is not null then select im_vale(p_texto, word) into ok from im_words where id = g.word_id; end if;
  update im_players set intento = p_texto, acierto = ok where game_id = g.id and player_id = g.adivina;
  if ok then perform im_acabar(g.id, 'impostor');
  elsif exists (select 1 from im_players where game_id = g.id and impostor and fuera is null) then perform im_otra_ronda(g.id);
  else perform im_acabar(g.id, 'grupo'); end if;
end $$;

create or replace function impostor_adivina(p_id int, p_pin text, p_game bigint, p_texto text) returns void language plpgsql security definer set search_path = public as $$
declare me players; g im_games; t text := btrim(regexp_replace(p_texto, '\s+', ' ', 'g'));
begin
  me := tp_auth(p_id, p_pin);
  select * into g from im_games where id = p_game for update;
  if g.id is null or g.estado <> 'adivina' or g.adivina <> p_id then raise exception 'Ahora no te toca'; end if;
  if char_length(t) not between 1 and 40 then raise exception 'Escribe la palabra que crees que es'; end if;
  perform im_responde(g, t);
  update im_games set v = v + 1, changed_at = now() where id = g.id;
end $$;

-- El mando. p_que: opciones, empezar, avisar, votar, vuelta, saltar, cerrar, rendir, buena, otra, anular. p_v: la versión que tenía
-- delante, para que dos toques seguidos (o dos personas a la vez) no hagan la misma cosa dos veces.
create or replace function impostor_mando(p_id int, p_pin text, p_game bigint, p_que text, p_v int, p_arg json default null) returns void language plpgsql security definer set search_path = public as $$
declare me players; g im_games; n int; k int; w im_words; nuevo bigint;
begin
  me := tp_auth(p_id, p_pin);
  select * into g from im_games where id = p_game for update;
  if g.id is null or not im_mando(g, me) then raise exception 'Eso solo puede hacerlo quien lleva la partida'; end if;
  -- mientras se vota o entra gente la versión cambia sola: ahí vale con que siga en el mismo punto
  if g.v <> p_v and p_que in ('vuelta', 'saltar', 'rendir', 'buena', 'otra') then return; end if;
  if p_que = 'opciones' and g.estado = 'sala' then
    update im_games set escrito = coalesce((p_arg->>'escrito')::boolean, escrito), ayuda = coalesce((p_arg->>'ayuda')::boolean, ayuda), n_imp = least(3, greatest(0, coalesce((p_arg->>'n_imp')::int, n_imp))) where id = g.id;
  elsif p_que = 'empezar' and g.estado = 'sala' then
    select count(*) into n from im_players where game_id = g.id;
    if n < 3 then raise exception 'Hacen falta al menos 3 personas'; end if;
    k := im_imps(n, g.n_imp);
    -- la mitad de las veces, si las hay, una palabra metida por el grupo; primero las que no han salido nunca
    select x.* into w from im_words x cross join (select random() < 0.5 as del_grupo) r
      order by (x.used_at is not null), case when r.del_grupo then x.author is null else false end, x.used_at, random() limit 1;
    if w.id is null then raise exception 'No hay palabras todavía'; end if;
    update im_words set used_at = now() where id = w.id;
    -- quien metió la palabra la reconocería al momento, así que nunca le toca ser impostor
    update im_players set impostor = player_id in (select player_id from im_players where game_id = g.id and player_id is distinct from w.author order by gen_random_uuid() limit k) where game_id = g.id;
    update im_games set estado = 'pistas', word_id = w.id, max_fallos = case when n <= 5 then 1 else 2 end where id = g.id;
    perform im_barajar(g.id);
  elsif p_que = 'avisar' and g.estado = 'sala' then
    if exists (select 1 from im_games where called_at > now() - interval '30 minutes') then raise exception 'Ya se ha avisado hace poco'; end if;
    update im_games set called_at = now() where id = g.id;
    begin
      perform net.http_post(url := 'https://rjjfeqijmxgwfekjopkp.supabase.co/functions/v1/avisar',
        headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select value from app_config where key = 'cron_secret')),
        body := jsonb_build_object('msgs', (select jsonb_agg(jsonb_build_object('player_id', p.id, 'title', '🕵️ Hay un impostor entre nosotros', 'body', me.name || ' ha abierto partida. Entra en el Salón, que empezamos.', 'url', '/?tab=salon', 'tag', 'impostor'))
          from players p where not p.hidden and not exists (select 1 from im_players where game_id = g.id and player_id = p.id))), timeout_milliseconds := 60000);
    exception when others then raise warning 'impostor avisar: %', sqlerrm; end;
  elsif p_que = 'votar' and g.estado = 'pistas' then update im_games set estado = 'votar', turno = null where id = g.id;
  elsif p_que = 'vuelta' and g.estado = 'pistas' and g.escrito then update im_games set vuelta = vuelta + 1 where id = g.id; perform im_barajar(g.id);
  elsif p_que = 'saltar' and g.estado = 'pistas' and g.turno is not null then perform im_siguiente(g.id);
  elsif p_que = 'cerrar' and g.estado = 'votar' then
    if not exists (select 1 from im_votos where game_id = g.id and ronda = g.ronda) then raise exception 'Todavía no ha votado nadie'; end if;
    perform im_recuento(g.id);
  elsif p_que = 'rendir' and g.estado = 'adivina' then perform im_responde(g, null);
  elsif p_que = 'buena' and g.estado = 'fin' and g.ganan = 'grupo' and exists (select 1 from im_players where game_id = g.id and intento is not null) then perform im_acabar(g.id, 'impostor');
  elsif p_que = 'otra' and g.estado = 'fin' then
    begin
      insert into im_games(host, escrito, ayuda, n_imp) values (g.host, g.escrito, g.ayuda, g.n_imp) returning id into nuevo;
    exception when unique_violation then return; end;
    insert into im_players(game_id, player_id, at) select nuevo, player_id, at from im_players where game_id = g.id;
  elsif p_que = 'anular' and g.estado not in ('fin', 'nula') then update im_games set estado = 'nula' where id = g.id;
  else return; end if;
  update im_games set v = v + 1, changed_at = now() where id = g.id;
end $$;

-- El bombo de palabras: cualquiera mete las suyas, y nadie ve las de los demás hasta que salen
create or replace function get_impostor_palabras(p_id int, p_pin text) returns json language plpgsql stable security definer set search_path = public as $$
begin
  perform tp_auth(p_id, p_pin);
  return json_build_object('total', (select count(*) from im_words), 'grupo', (select count(*) from im_words where author is not null),
    'mias', (select coalesce(json_agg(json_build_object('id', id, 'word', word, 'cat', cat, 'salio', used_at is not null) order by id desc), '[]'::json) from im_words where author = p_id));
end $$;

create or replace function impostor_palabra(p_id int, p_pin text, p_word text, p_cat text) returns void language plpgsql security definer set search_path = public as $$
declare me players; t text := btrim(regexp_replace(p_word, '\s+', ' ', 'g'));
begin
  me := tp_auth(p_id, p_pin);
  if me.hidden or not exists (select 1 from app_config where key = 'impostor') then raise exception 'El impostor todavía no está abierto'; end if;
  if char_length(t) not between 2 and 40 or im_clave(t) = '' then raise exception 'La palabra tiene que tener entre 2 y 40 letras'; end if;
  -- a media partida no: con el aviso de «ya está» el impostor podría ir tanteando cuál es
  if exists (select 1 from im_games g join im_players p on p.game_id = g.id and p.player_id = p_id where g.estado in ('pistas', 'votar', 'adivina')) then raise exception 'Espera a que acabe la partida y la metes'; end if;
  if p_cat not in ('Team Piñita', 'Navidad', 'Comida y bebida', 'Sitios', 'Famosos y personajes', 'Cine, tele y música', 'Cosas', 'Planes') then raise exception 'Elige un tema'; end if;
  if (select count(*) from im_words where author = p_id) >= 60 then raise exception 'Ya has metido 60. ¡Deja sitio a los demás!'; end if;
  begin
    insert into im_words(word, clave, cat, author) values (t, im_clave(t), p_cat, p_id);
  exception when unique_violation then raise exception 'Esa ya está en el bombo'; end;
end $$;

create or replace function impostor_quitar(p_id int, p_pin text, p_word bigint) returns void language plpgsql security definer set search_path = public as $$
begin
  perform tp_auth(p_id, p_pin);
  delete from im_words where id = p_word and author = p_id and used_at is null;
  if not found then raise exception 'Esa palabra ya ha salido y no se puede quitar'; end if;
end $$;

revoke all on function im_clave(text), im_vale(text, text), im_abierto(players), im_mando(im_games, players), im_imps(int, int), im_barajar(bigint), im_siguiente(bigint), im_acabar(bigint, text), im_otra_ronda(bigint), im_votan(bigint), im_recuento(bigint), im_responde(im_games, text) from public, anon, authenticated;
revoke all on function get_impostor(int, text, bigint, int), impostor_abrir(int, text, boolean), impostor_entrar(int, text, bigint), impostor_salir(int, text, bigint, int), impostor_pista(int, text, bigint, text), impostor_voto(int, text, bigint, int), impostor_adivina(int, text, bigint, text), impostor_mando(int, text, bigint, text, int, json), get_impostor_palabras(int, text), impostor_palabra(int, text, text, text), impostor_quitar(int, text, bigint) from public;
grant execute on function get_impostor(int, text, bigint, int), impostor_abrir(int, text, boolean), impostor_entrar(int, text, bigint), impostor_salir(int, text, bigint, int), impostor_pista(int, text, bigint, text), impostor_voto(int, text, bigint, int), impostor_adivina(int, text, bigint, text), impostor_mando(int, text, bigint, text, int, json), get_impostor_palabras(int, text), impostor_palabra(int, text, text, text), impostor_quitar(int, text, bigint) to anon, authenticated;
