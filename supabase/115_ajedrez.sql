-- Ajedrez entre dos, con piñitas (Miguel, 27-dic). No da puntos de la liga: de partidas, respuestas y muro no toca nada.
-- No redefine nada del casino: lo apostado sale y entra con filas what = 'ajedrez' de casino_mov, que tp_pinitas y tp_saldo ya suman.
-- Las reglas las lleva el servidor (jaque, mate, enroque, al paso, coronación y tablas): el móvil solo manda «e2e4».
-- Sin procesos de fondo: a quien se le acaba el tiempo se le pasa la partida cuando alguien mira.
-- Se enciende con: insert into app_config values ('ajedrez', '2026-12-28 10:00+01'); (desde cuándo se ve). Borrar esa clave lo esconde.
set local lock_timeout = '3s';

create table if not exists ajedrez (
  id bigserial primary key,
  player_a int not null references players on delete cascade, -- quien reta
  player_b int references players on delete cascade, -- null: para quien se atreva
  stake int not null check (stake >= 5),
  ritmo text not null check (ritmo in ('rapida', 'calma')),
  status text not null default 'open' check (status in ('open', 'juego', 'fin', 'no')), -- no = rechazado o retirado
  blancas int references players on delete cascade,
  tablero text not null default 'rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR' check (length(tablero) = 64), -- de a8 a h1; blancas en mayúscula
  turno text not null default 'w' check (turno in ('w', 'b')),
  enroque text not null default 'KQkq',
  paso int, -- casilla a la que se puede comer al paso
  cincuenta int not null default 0, -- medias jugadas sin comer ni mover peón
  claves text[] not null default '{}', -- posiciones desde la última jugada sin vuelta atrás, para la triple repetición
  jugadas text[] not null default '{}',
  legales text[] not null default '{}', -- las de quien mueve
  ms_w int not null default 600000,
  ms_b int not null default 600000,
  movido_at timestamptz,
  hasta timestamptz, -- cuándo se le acaba el tiempo a quien mueve
  tablas int, -- quién las ha ofrecido
  ganador int references players on delete cascade, -- null con status fin: tablas o anulada
  motivo text,
  visto_a timestamptz,
  visto_b timestamptz,
  v int not null default 1,
  created_at timestamptz not null default now(),
  fin_at timestamptz,
  check (player_a is distinct from player_b)
);
create index if not exists ajedrez_vivas on ajedrez(status) where status in ('open', 'juego');
alter table ajedrez enable row level security;
revoke all on ajedrez from anon, authenticated;

-- ---------- Reglas. Las casillas van de 1 (a8) a 64 (h1) ----------
create or replace function aj_casilla(n int) returns text language sql immutable as $$ select chr(97 + (n - 1) % 8) || (8 - (n - 1) / 8) $$;
create or replace function aj_num(c text) returns int language sql immutable as $$ select (8 - substr(c, 2, 1)::int) * 8 + ascii(c) - 96 $$;

-- ¿Ataca el color q ('w' o 'b') la casilla s?
create or replace function aj_atacada(b text, s int, q text) returns boolean language plpgsql immutable as $$
declare r int := (s - 1) / 8; c int := (s - 1) % 8; i int; k int; x int; y int; p text; dr int; dc int;
  d constant int[] := array[-1,0, 1,0, 0,-1, 0,1, -1,-1, -1,1, 1,-1, 1,1]; -- las cuatro primeras, de torre; las otras, de alfil
  h constant int[] := array[-2,-1, -2,1, -1,-2, -1,2, 1,-2, 1,2, 2,-1, 2,1];
begin
  for i in 0..7 loop
    x := r + h[2*i+1]; y := c + h[2*i+2];
    if x between 0 and 7 and y between 0 and 7 and substr(b, x*8+y+1, 1) = (case q when 'w' then 'N' else 'n' end) then return true; end if;
    dr := d[2*i+1]; dc := d[2*i+2]; k := 1;
    loop
      x := r + dr*k; y := c + dc*k;
      exit when x < 0 or x > 7 or y < 0 or y > 7;
      p := substr(b, x*8+y+1, 1);
      if p <> '.' then
        if (p = upper(p)) = (q = 'w') then
          p := lower(p);
          if p = 'q' or p = (case when i < 4 then 'r' else 'b' end) or (k = 1 and (p = 'k' or (p = 'p' and i >= 4 and dr = (case q when 'w' then 1 else -1 end)))) then return true; end if;
        end if;
        exit;
      end if;
      k := k + 1;
    end loop;
  end loop;
  return false;
end $$;

-- El tablero tras mover de f a t (con la torre del enroque, el peón comido al paso y la coronación)
create or replace function aj_mueve(b text, f int, t int, pr text) returns text language plpgsql immutable as $$
declare p text := substr(b, f, 1);
begin
  if lower(p) = 'p' and (f - t) % 8 <> 0 and substr(b, t, 1) = '.' then b := overlay(b placing '.' from ((f-1)/8)*8 + (t-1)%8 + 1 for 1); end if;
  if lower(p) = 'k' and abs(f - t) = 2 then
    b := overlay(b placing substr(b, case when t > f then f+3 else f-4 end, 1) from (f+t)/2 for 1);
    b := overlay(b placing '.' from case when t > f then f+3 else f-4 end for 1);
  end if;
  b := overlay(b placing '.' from f for 1);
  return overlay(b placing case when coalesce(pr, '') = '' then p when p = 'P' then upper(pr) else pr end from t for 1);
end $$;

-- Todas las jugadas legales de quien mueve
create or replace function aj_legales(b text, q text, enr text, ep int) returns text[] language plpgsql immutable as $$
declare res text[] := '{}'; o text := case q when 'w' then 'b' else 'w' end; ps text[] := '{}'; fs int[] := '{}'; ts int[] := '{}';
  s int; r int; c int; p text; l text; x int; y int; i int; k int; u int; z text; dir int := case q when 'w' then -1 else 1 end; n text; rey text := case q when 'w' then 'K' else 'k' end;
  d constant int[] := array[-1,0, 1,0, 0,-1, 0,1, -1,-1, -1,1, 1,-1, 1,1];
  h constant int[] := array[-2,-1, -2,1, -1,-2, -1,2, 1,-2, 1,2, 2,-1, 2,1];
begin
  for s in 1..64 loop
    p := substr(b, s, 1);
    continue when p = '.' or (p = upper(p)) <> (q = 'w');
    l := lower(p); r := (s-1)/8; c := (s-1)%8;
    if l = 'p' then
      u := s + 8*dir;
      if substr(b, u, 1) = '.' then
        fs := fs || s; ts := ts || u;
        if r = (case q when 'w' then 6 else 1 end) and substr(b, u + 8*dir, 1) = '.' then fs := fs || s; ts := ts || (u + 8*dir); end if;
      end if;
      foreach k in array array[-1, 1] loop
        if c + k between 0 and 7 then
          z := substr(b, u + k, 1);
          if u + k = ep or (z <> '.' and (z = upper(z)) <> (q = 'w')) then fs := fs || s; ts := ts || (u + k); end if;
        end if;
      end loop;
    else
      for i in 0..7 loop
        continue when (l = 'r' and i > 3) or (l = 'b' and i < 4);
        k := 1;
        loop
          if l = 'n' then x := r + h[2*i+1]; y := c + h[2*i+2]; else x := r + d[2*i+1]*k; y := c + d[2*i+2]*k; end if;
          exit when x < 0 or x > 7 or y < 0 or y > 7;
          u := x*8+y+1; z := substr(b, u, 1);
          exit when z <> '.' and (z = upper(z)) = (q = 'w');
          fs := fs || s; ts := ts || u;
          exit when z <> '.' or l in ('n', 'k');
          k := k + 1;
        end loop;
      end loop;
      if l = 'k' and s = (case q when 'w' then 61 else 5 end) and not aj_atacada(b, s, o) then
        if position((case q when 'w' then 'K' else 'k' end) in enr) > 0 and substr(b, s+1, 2) = '..' and not aj_atacada(b, s+1, o) then fs := fs || s; ts := ts || (s+2); end if;
        if position((case q when 'w' then 'Q' else 'q' end) in enr) > 0 and substr(b, s-3, 3) = '...' and not aj_atacada(b, s-1, o) then fs := fs || s; ts := ts || (s-2); end if;
      end if;
    end if;
  end loop;
  -- fuera las que dejan al rey propio en jaque
  for i in 1..coalesce(array_length(fs, 1), 0) loop
    n := aj_mueve(b, fs[i], ts[i], null);
    continue when aj_atacada(n, position(rey in n), o);
    z := aj_casilla(fs[i]) || aj_casilla(ts[i]);
    if lower(substr(b, fs[i], 1)) = 'p' and (ts[i] <= 8 or ts[i] > 56) then res := res || array[z||'q', z||'r', z||'b', z||'n']; else res := res || z; end if;
  end loop;
  return res;
end $$;

-- ¿Le quedan piezas para dar mate a q? Con el rey solo, o con un alfil o un caballo nada más, no
create or replace function aj_puede(b text, q text) returns boolean language sql immutable as $$
  select length(x) > 1 or x ~ '[QRP]' from (select upper(regexp_replace(b, case q when 'w' then '[^QRBNP]' else '[^qrbnp]' end, '', 'g')) as x) y
$$;
-- Tablas por falta de piezas: ninguno puede, o solo quedan alfiles del mismo color de casilla
create or replace function aj_muerta(b text) returns boolean language sql immutable as $$
  select b !~* '[qrp]' and (length(regexp_replace(b, '[.kK]', '', 'g')) <= 1
    or (b !~* 'n' and (select count(distinct ((s-1)/8 + (s-1)%8) % 2) from generate_series(1, 64) s where lower(substr(b, s, 1)) = 'b') = 1))
$$;

-- ---------- Partidas ----------
create or replace function aj_abierto() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from app_config where key = 'casino') and coalesce((select value::timestamptz <= now() from app_config where key = 'ajedrez'), false)
$$;
create or replace function aj_pieza(p text) returns text language sql immutable as $$
  select case lower(p) when 'p' then 'un peón' when 'n' then 'el caballo' when 'b' then 'el alfil' when 'r' then 'la torre' when 'q' then 'la dama' else 'el rey' end
$$;

-- Cierra la partida y reparte: quien gana se lleva lo de los dos; en tablas o anulada, cada uno lo suyo. La fila ya viene bloqueada.
create or replace function aj_cierra(g ajedrez, p_gana int, p_motivo text) returns void language plpgsql security definer set search_path = public as $$
declare q int; n text;
begin
  update ajedrez set status = 'fin', ganador = p_gana, motivo = p_motivo, fin_at = now(), hasta = null, tablas = null, legales = '{}', v = v + 1 where id = g.id and status = 'juego';
  if not found then return; end if;
  insert into casino_mov(player_id, what, amount, detail)
    select x, 'ajedrez', case when p_gana is null then g.stake else 2 * g.stake end, jsonb_build_object('partida', g.id) from unnest(array[g.player_a, g.player_b]) x where p_gana is null or x = p_gana;
  -- solo a quien no la está mirando
  for q in select x.id from (values (g.player_a, g.visto_a), (g.player_b, g.visto_b)) x(id, visto) where coalesce(x.visto, '-infinity') < now() - interval '40 seconds' loop
    select name into n from players where id = case q when g.player_a then g.player_b else g.player_a end;
    perform tp_casino_aviso(q, case when p_motivo = 'anulada' then '♟️ Partida anulada' when p_gana is null then '♟️ Tablas' when p_gana = q then '♟️ ¡Has ganado al ajedrez!' else '♟️ Has perdido al ajedrez' end,
      'Tu partida con ' || n || case when p_motivo = 'anulada' then ' no llegó a empezar. Recuperas tus ' || g.stake || ' piñitas.' when p_gana is null then ' acaba en tablas. Recuperas tus ' || g.stake || ' piñitas.'
        when p_gana = q then ' te da ' || g.stake || ' piñitas.' else ' te cuesta ' || g.stake || ' piñitas.' end, 'ajedrez-' || g.id);
  end loop;
end $$;

-- Se acabó el tiempo de quien movía. Sin las dos primeras jugadas, se anula; si el otro no tiene con qué dar mate, tablas
create or replace function aj_tiempo(g ajedrez) returns void language plpgsql security definer set search_path = public as $$
declare o text := case g.turno when 'w' then 'b' else 'w' end; neg int := case when g.blancas = g.player_a then g.player_b else g.player_a end;
begin
  if cardinality(g.jugadas) < 2 then perform aj_cierra(g, null, 'anulada');
  elsif aj_puede(g.tablero, o) then perform aj_cierra(g, case o when 'w' then g.blancas else neg end, 'tiempo');
  else perform aj_cierra(g, null, 'material'); end if;
end $$;
create or replace function aj_al_dia() returns void language plpgsql volatile security definer set search_path = public as $$
declare g ajedrez;
begin
  for g in select * from ajedrez where status = 'juego' and hasta < now() order by id for update skip locked loop perform aj_tiempo(g); end loop;
end $$;

create or replace function aj_json(g ajedrez) returns jsonb language sql stable set search_path = public as $$
  select jsonb_build_object('id', g.id, 'a', g.player_a, 'b', g.player_b, 'stake', g.stake, 'ritmo', g.ritmo, 'status', g.status, 'blancas', g.blancas, 'tablero', g.tablero, 'turno', g.turno,
    'toca', case when g.status = 'juego' then case when (g.turno = 'w') = (g.blancas = g.player_a) then g.player_a else g.player_b end end, 'n', cardinality(g.jugadas), 'ult', g.jugadas[cardinality(g.jugadas)],
    'hasta', case when g.status = 'open' then g.created_at + interval '24 hours' else g.hasta end, 'tablas', g.tablas, 'ganador', g.ganador, 'motivo', g.motivo, 'fin_at', g.fin_at, 'v', g.v)
$$;

-- Lo que se enseña al entrar: mis partidas, los retos, las de los demás y las últimas. La pide toda la app cada 45 s junto a get_casino
create or replace function get_ajedrez(p_id int, p_pin text) returns json language plpgsql volatile security definer set search_path = public set jit = off as $$
declare me players;
begin
  me := tp_auth(p_id, p_pin);
  if not aj_abierto() then return json_build_object('on', false); end if;
  perform aj_al_dia();
  return json_build_object('on', true, 'now', now(),
    'vivas', (select coalesce(jsonb_agg(aj_json(g) order by g.hasta), '[]') from ajedrez g where g.status = 'juego'),
    'retos', (select coalesce(jsonb_agg(aj_json(g) order by g.id desc), '[]') from ajedrez g where g.status = 'open' and g.created_at > now() - interval '24 hours' and (p_id in (g.player_a, g.player_b) or (g.player_b is null and not me.hidden))),
    'ultimas', (select coalesce(jsonb_agg(aj_json(g) order by g.fin_at desc), '[]') from (select * from ajedrez where status = 'fin' and motivo <> 'anulada' order by fin_at desc limit 12) g),
    'marca', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'g', x.g, 't', x.t, 'p', x.p) order by x.g desc, x.t desc, x.p), '[]') from (
      select p.id, count(*) filter (where g.ganador = p.id) as g, count(*) filter (where g.ganador is null) as t, count(*) filter (where g.ganador <> p.id) as p
      from ajedrez g join players p on p.id in (g.player_a, g.player_b) where g.status = 'fin' and g.motivo <> 'anulada' group by p.id) x));
end $$;

-- Una partida. p_v: la versión que ya tiene el móvil; si no ha cambiado nada, contesta solo eso
create or replace function ajedrez_ver(p_id int, p_pin text, p_game bigint, p_v int default null) returns json language plpgsql volatile security definer set search_path = public as $$
declare g ajedrez;
begin
  perform tp_auth(p_id, p_pin);
  select * into g from ajedrez where id = p_game;
  if not found or g.status not in ('juego', 'fin') then raise exception 'Esa partida ya no está'; end if;
  if g.status = 'juego' and g.hasta < now() then perform aj_al_dia(); select * into g from ajedrez where id = p_game; end if;
  if g.status = 'juego' and p_id in (g.player_a, g.player_b) and coalesce(case p_id when g.player_a then g.visto_a else g.visto_b end, '-infinity') < now() - interval '15 seconds' then
    update ajedrez set visto_a = case when p_id = player_a then now() else visto_a end, visto_b = case when p_id = player_b then now() else visto_b end where id = p_game;
  end if;
  if g.v = p_v then return json_build_object('v', g.v); end if;
  return aj_json(g) || jsonb_build_object('now', now(), 'jugadas', to_jsonb(g.jugadas), 'ms_w', g.ms_w, 'ms_b', g.ms_b, 'corre', cardinality(g.jugadas) >= 2,
    'jaque', g.status = 'juego' and aj_atacada(g.tablero, position((case g.turno when 'w' then 'K' else 'k' end) in g.tablero), case g.turno when 'w' then 'b' else 'w' end) or g.motivo = 'mate',
    'legales', case when g.status = 'juego' and p_id = (aj_json(g)->>'toca')::int then to_jsonb(g.legales) else '[]' end);
end $$;

create or replace function ajedrez_retar(p_id int, p_pin text, p_to int, p_stake int, p_ritmo text) returns void language plpgsql security definer set search_path = public as $$
declare me players;
begin
  me := tp_auth(p_id, p_pin);
  if not aj_abierto() then raise exception 'El ajedrez está cerrado'; end if;
  if me.hidden then raise exception 'Modo pruebas no puede retar a gente de verdad'; end if;
  perform pg_advisory_xact_lock(724018, p_id);
  if p_to = p_id or (p_to is not null and not exists (select 1 from players where id = p_to and not hidden)) then raise exception 'Elige a quién retas'; end if;
  if p_ritmo is null or p_ritmo not in ('rapida', 'calma') then raise exception 'Elige el ritmo'; end if;
  if (select count(*) from ajedrez where player_a = p_id and status = 'open' and created_at > now() - interval '24 hours') >= 3 then raise exception 'Máximo 3 retos esperando respuesta'; end if;
  if p_stake is null or p_stake < 5 then raise exception 'Lo mínimo son 5 piñitas'; end if;
  if p_stake > tp_saldo(p_id) then raise exception 'No te llegan las piñitas'; end if;
  insert into ajedrez(player_a, player_b, stake, ritmo) values (p_id, p_to, p_stake, p_ritmo);
  if p_to is not null then
    perform tp_casino_aviso(p_to, '♟️ ' || me.name || ' te reta al ajedrez', 'Se juega ' || p_stake || ' piñitas contigo, ' || case p_ritmo when 'rapida' then 'a 10 minutos cada uno' else 'con 24 horas por jugada' end || '. ¿Te atreves?', 'ajedrez-reto');
  end if;
end $$;

-- Aceptar: hasta aquí no se aparta nada, así que se mira el saldo de los dos
create or replace function ajedrez_aceptar(p_id int, p_pin text, p_game bigint) returns json language plpgsql security definer set search_path = public as $$
declare me players; g ajedrez; ini constant text := 'rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR'; bl int; q int;
begin
  me := tp_auth(p_id, p_pin);
  if not aj_abierto() then raise exception 'El ajedrez está cerrado'; end if;
  if me.hidden then raise exception 'Modo pruebas no puede jugar contra gente de verdad'; end if;
  select * into g from ajedrez where id = p_game;
  if not found then raise exception 'Ese reto ya no está'; end if;
  for q in select x from unnest(array[g.player_a, p_id]) x order by x loop perform pg_advisory_xact_lock(724018, q); end loop; -- siempre en el mismo orden
  select * into g from ajedrez where id = p_game for update;
  if g.status <> 'open' or g.created_at <= now() - interval '24 hours' then raise exception 'Ese reto ya no está'; end if;
  if g.player_a = p_id or (g.player_b is not null and g.player_b <> p_id) then raise exception 'Ese reto no es para ti'; end if;
  if g.stake > tp_saldo(p_id) then raise exception 'No te llegan las piñitas'; end if;
  if g.stake > tp_saldo(g.player_a) then raise exception 'A quien te reta ya no le llegan las piñitas'; end if;
  foreach q in array array[p_id, g.player_a] loop
    if (select count(*) from ajedrez where status = 'juego' and q in (player_a, player_b)) >= 5 then raise exception '%', case q when p_id then 'Ya tienes 5 partidas a medias. Acaba alguna antes' else 'Quien te reta ya tiene 5 partidas a medias' end; end if;
  end loop;
  -- colores: a suertes la primera vez; después, blancas para quien llevó negras la última
  select case when x.blancas = p_id then g.player_a else p_id end into bl from ajedrez x where x.status = 'fin' and x.motivo <> 'anulada' and least(x.player_a, x.player_b) = least(p_id, g.player_a) and greatest(x.player_a, x.player_b) = greatest(p_id, g.player_a) order by x.id desc limit 1;
  bl := coalesce(bl, case when random() < 0.5 then p_id else g.player_a end);
  insert into casino_mov(player_id, what, amount, detail) select x, 'ajedrez', -g.stake, jsonb_build_object('partida', g.id) from unnest(array[g.player_a, p_id]) x;
  update ajedrez set player_b = p_id, status = 'juego', blancas = bl, movido_at = now(), hasta = now() + case ritmo when 'rapida' then interval '10 minutes' else interval '24 hours' end,
    legales = aj_legales(ini, 'w', 'KQkq', null), claves = array[ini || 'wKQkq'], visto_b = now(), v = v + 1 where id = p_game returning * into g;
  perform tp_casino_aviso(g.player_a, '♟️ ' || me.name || ' acepta tu reto', case when bl = g.player_a then 'Llevas las blancas: mueves tú. ' else 'Mueve primero, con blancas. ' end || case g.ritmo when 'rapida' then 'Entra ya, que es a 10 minutos.' else 'Tenéis 24 horas por jugada.' end, 'ajedrez-' || g.id);
  return ajedrez_ver(p_id, p_pin, p_game);
end $$;

-- Retirar el mío o rechazar el que me han mandado
create or replace function ajedrez_quitar(p_id int, p_pin text, p_game bigint) returns void language plpgsql security definer set search_path = public as $$
begin
  perform tp_auth(p_id, p_pin);
  update ajedrez set status = 'no', fin_at = now() where id = p_game and status = 'open' and p_id in (player_a, player_b);
  if not found then raise exception 'Ese reto ya no está'; end if;
end $$;

-- p_n: cuántas jugadas había en el tablero que se estaba viendo. p_mov: 'e2e4' o 'e7e8q'
create or replace function ajedrez_mover(p_id int, p_pin text, p_game bigint, p_n int, p_mov text) returns json language plpgsql security definer set search_path = public as $$
declare me players; g ajedrez; f int; t int; p text; o text; nb text; ne text; np int; lg text[]; cl text; cs text[]; quieta boolean; yo text; ms int; riv int; visto timestamptz; jaque boolean; n int;
begin
  me := tp_auth(p_id, p_pin);
  select * into g from ajedrez where id = p_game for update;
  if not found or p_id not in (g.player_a, coalesce(g.player_b, 0)) then raise exception 'Esa partida no es tuya'; end if;
  if g.jugadas[p_n + 1] = p_mov and cardinality(g.jugadas) = p_n + 1 then return ajedrez_ver(p_id, p_pin, p_game); end if; -- la misma, mandada dos veces
  if g.status <> 'juego' then return ajedrez_ver(p_id, p_pin, p_game); end if;
  if g.hasta < now() then perform aj_tiempo(g); return ajedrez_ver(p_id, p_pin, p_game); end if;
  yo := case when g.blancas = p_id then 'w' else 'b' end; o := case yo when 'w' then 'b' else 'w' end;
  if g.turno <> yo or cardinality(g.jugadas) <> p_n then raise exception 'Todavía no te toca'; end if;
  if p_mov is null or not (p_mov = any(g.legales)) then raise exception 'Esa jugada no vale'; end if;
  f := aj_num(p_mov); t := aj_num(substr(p_mov, 3)); p := substr(g.tablero, f, 1);
  quieta := lower(p) <> 'p' and substr(g.tablero, t, 1) = '.';
  nb := aj_mueve(g.tablero, f, t, substr(p_mov, 5));
  -- se pierde el enroque al mover el rey o una torre, o si se la comen
  ne := g.enroque;
  if 61 in (f, t) then ne := translate(ne, 'KQ', ''); end if; if 5 in (f, t) then ne := translate(ne, 'kq', ''); end if;
  if 64 in (f, t) then ne := replace(ne, 'K', ''); end if; if 57 in (f, t) then ne := replace(ne, 'Q', ''); end if;
  if 8 in (f, t) then ne := replace(ne, 'k', ''); end if; if 1 in (f, t) then ne := replace(ne, 'q', ''); end if;
  np := case when lower(p) = 'p' and abs(f - t) = 16 then (f + t) / 2 end;
  lg := aj_legales(nb, o, ne, np);
  -- al paso solo cuenta si de verdad se puede comer (para la repetición)
  if np is not null and not exists (select 1 from unnest(lg) m where aj_num(substr(m, 3)) = np and lower(substr(nb, aj_num(m), 1)) = 'p') then np := null; end if;
  cl := nb || o || ne || coalesce(np::text, ''); cs := case when quieta then g.claves || cl else array[cl] end;
  n := cardinality(g.jugadas);
  ms := case yo when 'w' then g.ms_w else g.ms_b end;
  if g.ritmo = 'rapida' and n >= 2 then ms := least(600000, ms - (extract(epoch from now() - g.movido_at) * 1000)::int + 5000); end if; -- 5 segundos de regalo por jugada
  update ajedrez set tablero = nb, turno = o, enroque = ne, paso = np, cincuenta = case when quieta then cincuenta + 1 else 0 end, claves = cs, jugadas = jugadas || p_mov, legales = lg,
    ms_w = case yo when 'w' then ms else ms_w end, ms_b = case yo when 'b' then ms else ms_b end, movido_at = now(), tablas = case when tablas = p_id then tablas end,
    hasta = now() + case when ritmo = 'calma' then interval '24 hours' when n < 1 then interval '10 minutes' else (case o when 'w' then ms_w else ms_b end) * interval '1 millisecond' end,
    visto_a = case when p_id = player_a then now() else visto_a end, visto_b = case when p_id = player_b then now() else visto_b end, v = v + 1
    where id = p_game returning * into g;
  jaque := aj_atacada(nb, position((case o when 'w' then 'K' else 'k' end) in nb), yo);
  if cardinality(lg) = 0 then perform aj_cierra(g, case when jaque then p_id end, case when jaque then 'mate' else 'ahogado' end);
  elsif aj_muerta(nb) then perform aj_cierra(g, null, 'material');
  elsif (select count(*) from unnest(cs) c where c = cl) >= 3 then perform aj_cierra(g, null, 'repite');
  elsif g.cincuenta >= 100 then perform aj_cierra(g, null, 'cincuenta');
  else
    riv := case p_id when g.player_a then g.player_b else g.player_a end; visto := case p_id when g.player_a then g.visto_b else g.visto_a end;
    if coalesce(visto, '-infinity') < now() - interval '40 seconds' then
      perform tp_casino_aviso(riv, case when jaque then '♟️ ¡Jaque de ' || me.name || '!' else '♟️ Te toca contra ' || me.name end,
        'Ha movido ' || aj_pieza(p) || ' a ' || substr(p_mov, 3, 2) || '. ' || case g.ritmo when 'calma' then 'Tienes 24 horas para contestar.' else 'Tu reloj está corriendo.' end, 'ajedrez-' || g.id);
    end if;
  end if;
  return ajedrez_ver(p_id, p_pin, p_game);
end $$;

-- Ofrecer tablas, aceptarlas (si las ofrece el otro) o decir que no
create or replace function ajedrez_tablas(p_id int, p_pin text, p_game bigint, p_si boolean) returns json language plpgsql security definer set search_path = public as $$
declare g ajedrez;
begin
  perform tp_auth(p_id, p_pin);
  select * into g from ajedrez where id = p_game for update;
  if not found or p_id not in (g.player_a, coalesce(g.player_b, 0)) then raise exception 'Esa partida no es tuya'; end if;
  if g.status = 'juego' then
    if g.hasta < now() then perform aj_tiempo(g);
    elsif p_si and g.tablas <> p_id then perform aj_cierra(g, null, 'pacto');
    elsif p_si and g.tablas is null and cardinality(g.jugadas) >= 2 then update ajedrez set tablas = p_id, v = v + 1 where id = p_game;
    elsif not p_si and g.tablas is not null then update ajedrez set tablas = null, v = v + 1 where id = p_game; end if;
  end if;
  return ajedrez_ver(p_id, p_pin, p_game);
end $$;

-- Rendirse. Antes de que hayan movido los dos, la partida se anula y nadie pierde nada
create or replace function ajedrez_rendirse(p_id int, p_pin text, p_game bigint) returns json language plpgsql security definer set search_path = public as $$
declare g ajedrez;
begin
  perform tp_auth(p_id, p_pin);
  select * into g from ajedrez where id = p_game for update;
  if not found or p_id not in (g.player_a, coalesce(g.player_b, 0)) then raise exception 'Esa partida no es tuya'; end if;
  if g.status = 'juego' then
    if cardinality(g.jugadas) < 2 then perform aj_cierra(g, null, 'anulada');
    else perform aj_cierra(g, case p_id when g.player_a then g.player_b else g.player_a end, 'rinde'); end if;
  end if;
  return ajedrez_ver(p_id, p_pin, p_game);
end $$;

-- get_varios: se le añade la lectura nueva sin tocar el resto, porque otras migraciones también la amplían
do $do$
declare d text := pg_get_functiondef('get_varios(int,text,text[])'::regprocedure);
begin
  if position('get_ajedrez' in d) = 0 then execute replace(d, '''get_casino''', '''get_casino'', ''get_ajedrez'''); end if;
end $do$;

do $do$
declare f text;
begin
  for f in select oid::regprocedure::text from pg_proc where pronamespace = 'public'::regnamespace and proname ~ '^(aj_|get_ajedrez$|ajedrez_)' loop
    execute 'revoke all on function ' || f || ' from public, anon, authenticated';
    if f ~ '^(get_ajedrez|ajedrez_)' then execute 'grant execute on function ' || f || ' to anon, authenticated'; end if;
  end loop;
end $do$;
