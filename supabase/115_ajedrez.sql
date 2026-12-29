-- Ajedrez: entre dos, con piñitas o solo por el Elo, y contra la máquina (Miguel, 27-dic). No da puntos de la liga: de partidas, respuestas y muro no toca nada.
-- No redefine nada del casino: lo apostado sale y entra con filas what = 'ajedrez' de casino_mov, que tp_pinitas y tp_saldo ya suman.
-- Las reglas las lleva el servidor (jaque, mate, enroque, al paso, coronación, tablas y modos de juego): el móvil solo manda «e2e4».
-- Contra la máquina, lo que mueve ella lo piensa el móvil (src/ajedrezMotor.js) y aquí se comprueba que vale. Esas partidas no dan piñitas, solo Elo en su propia tabla.
-- El Elo de cada uno es 1000 más lo que ha ido ganando y perdiendo (mas_a, mas_b): no se guarda aparte. Solo cuenta el modo clásico.
-- Sin procesos de fondo: a quien se le acaba el tiempo se le pasa la partida cuando alguien mira.
-- Se enciende con: insert into app_config values ('ajedrez', '2026-12-28 10:00+01'); (desde cuándo se ve). Borrar esa clave lo esconde.
set local lock_timeout = '3s';

create table if not exists ajedrez (
  id bigserial primary key,
  player_a int not null references players on delete cascade, -- quien reta
  player_b int references players on delete cascade, -- null: para quien se atreva, o contra la máquina
  maquina text, -- nivel de la máquina (aj_nivel); null: entre personas
  stake int not null check (stake = 0 or (stake >= 5 and maquina is null)), -- 0: solo por el Elo
  ritmo text not null check (ritmo in ('bala', 'rapida', 'calma')),
  modo text not null default 'clasico' check (modo in ('clasico', 'loca', 'colina', 'jaques', 'peones')),
  status text not null default 'open' check (status in ('open', 'juego', 'fin', 'no')), -- no = rechazado o retirado
  blancas int references players on delete cascade, -- null contra la máquina: las lleva ella
  inicio text not null default 'rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR', -- cómo estaban las piezas al empezar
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
  jaques_w int not null default 0, -- los que ha dado cada lado, para el modo de los tres jaques
  jaques_b int not null default 0,
  movido_at timestamptz,
  hasta timestamptz, -- cuándo se le acaba el tiempo a quien mueve
  tablas int, -- quién las ha ofrecido
  ganador int references players on delete cascade, -- null con status fin: tablas o anulada
  motivo text,
  mas_a int, -- Elo que gana o pierde cada uno con esta partida; null si no cuenta
  mas_b int,
  visto_a timestamptz,
  visto_b timestamptz,
  v int not null default 1,
  created_at timestamptz not null default now(),
  fin_at timestamptz,
  check (player_a is distinct from player_b)
);
create index if not exists ajedrez_vivas on ajedrez(status) where status in ('open', 'juego');
create index if not exists ajedrez_a on ajedrez(player_a);
create index if not exists ajedrez_b on ajedrez(player_b);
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

-- Los ritmos: con cuánto se empieza y cuánto se regala por jugada (ms). «Con calma» no lleva reloj, sino un plazo por jugada
create or replace function aj_reloj(r text) returns int language sql immutable as $$ select case r when 'bala' then 180000 when 'rapida' then 600000 end $$;
create or replace function aj_regalo(r text) returns int language sql immutable as $$ select case r when 'bala' then 2000 when 'rapida' then 5000 end $$;
create or replace function aj_plazo(maq text) returns interval language sql immutable as $$ select case when maq is null then interval '24 hours' else interval '3 days' end $$;
-- Elo de cada nivel de la máquina, medido contra Stockfish (los de abajo, unos contra otros). Los mismos que en src/ajedrezBots.js
create or replace function aj_nivel(k text) returns int language sql immutable as $$ select case k when 'elfo' then 400 when 'nieve' then 700 when 'rodolfo' then 1000 when 'cascanueces' then 1300 when 'noel' then 1600 when 'pina' then 1900 end $$;
create or replace function aj_elo(p int, maq boolean, out elo int, out n int) language sql stable security definer set search_path = public as $$
  select 1000 + coalesce(sum(case p when player_a then mas_a else mas_b end), 0)::int, count(*)::int from ajedrez where p in (player_a, player_b) and mas_a is not null and (maquina is not null) = maq
$$;
-- Lo que cambia el Elo con un resultado (1, 0.5 o 0). Las diez primeras partidas mueven más, para llegar antes a su sitio
create or replace function aj_sube(yo int, otro int, n int, res numeric) returns int language sql immutable as $$ select round(case when n < 10 then 60 else 24 end * (res - 1 / (1 + power(10, (otro - yo) / 400.0))))::int $$;
-- Cómo se colocan las piezas. En la salida loca, la fila de atrás va barajada, igual para los dos y con los alfiles en casillas de distinto color
create or replace function aj_inicio(p_modo text) returns text language plpgsql volatile as $$
declare f text;
begin
  if p_modo = 'peones' then return '....k...pppppppp................................PPPPPPPP....K...'; end if;
  if p_modo <> 'loca' then return 'rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR'; end if;
  loop
    select string_agg(c, '' order by random()) into f from regexp_split_to_table('rnbqkbnr', '') c;
    exit when position('b' in f) % 2 <> (9 - position('b' in reverse(f))) % 2 and f <> 'rnbqkbnr';
  end loop;
  return f || 'pppppppp' || repeat('.', 32) || 'PPPPPPPP' || upper(f);
end $$;
-- El color de alguien y de quién es cada color. Contra la máquina, la persona es siempre player_a
-- Sin torres en su sitio no hay enroque
create or replace function aj_enroque(p_modo text) returns text language sql immutable as $$ select case when p_modo in ('loca', 'peones') then '' else 'KQkq' end $$;
create or replace function aj_color(g ajedrez, p int) returns text language sql immutable as $$ select case when g.blancas is not distinct from p then 'w' else 'b' end $$;
create or replace function aj_de(g ajedrez, c text) returns int language sql immutable as $$ select case when (g.blancas is not distinct from g.player_a) = (c = 'w') then g.player_a else g.player_b end $$;

-- Cierra la partida y reparte: quien gana se lleva lo de los dos; en tablas o anulada, cada uno lo suyo. La fila ya viene bloqueada.
-- p_gana null con motivo de victoria (mate, tiempo...) y máquina: gana ella
create or replace function aj_cierra(g ajedrez, p_gana int, p_motivo text) returns void language plpgsql security definer set search_path = public as $$
declare q int; n text; ea record; eb record; res numeric; ma int; mb int; tablas boolean := p_motivo in ('ahogado', 'pacto', 'repite', 'cincuenta', 'material', 'anulada');
begin
  if g.modo = 'clasico' and p_motivo <> 'anulada' then
    res := case when tablas then 0.5 when p_gana is not distinct from g.player_a then 1 else 0 end;
    select * into ea from aj_elo(g.player_a, g.maquina is not null);
    if g.maquina is null then select * into eb from aj_elo(g.player_b, false); mb := aj_sube(eb.elo, ea.elo, eb.n, 1 - res); else select aj_nivel(g.maquina) as elo into eb; end if;
    ma := aj_sube(ea.elo, eb.elo, ea.n, res);
  end if;
  update ajedrez set status = 'fin', ganador = p_gana, motivo = p_motivo, fin_at = now(), hasta = null, tablas = null, legales = '{}', claves = '{}', mas_a = ma, mas_b = mb, v = v + 1 where id = g.id and status = 'juego';
  if not found or g.maquina is not null then return; end if;
  if g.stake > 0 then
    insert into casino_mov(player_id, what, amount, detail)
      select x, 'ajedrez', case when p_gana is null then g.stake else 2 * g.stake end, jsonb_build_object('partida', g.id) from unnest(array[g.player_a, g.player_b]) x where p_gana is null or x = p_gana;
  end if;
  -- solo a quien no la está mirando
  for q in select x.id from (values (g.player_a, g.visto_a), (g.player_b, g.visto_b)) x(id, visto) where coalesce(x.visto, '-infinity') < now() - interval '40 seconds' loop
    select name into n from players where id = case q when g.player_a then g.player_b else g.player_a end;
    perform tp_casino_aviso(q, case when p_motivo = 'anulada' then '♟️ Partida anulada' when p_gana is null then '♟️ Tablas' when p_gana = q then '♟️ ¡Has ganado al ajedrez!' else '♟️ Has perdido al ajedrez' end,
      'Tu partida con ' || n || case when p_motivo = 'anulada' then ' no llegó a empezar.' when p_gana is null then ' acaba en tablas.' when p_gana = q then case when g.stake > 0 then ' te da ' || g.stake || ' piñitas.' else ' es tuya.' end
        else case when g.stake > 0 then ' te cuesta ' || g.stake || ' piñitas.' else ' se la lleva.' end end || case when p_gana is null and g.stake > 0 then ' Recuperas tus ' || g.stake || ' piñitas.' else '' end, 'ajedrez-' || g.id);
  end loop;
end $$;

-- ¿Le quedan a q piezas para ganar, según el modo?
create or replace function aj_opta(g ajedrez, q text) returns boolean language sql immutable as $$
  select g.modo = 'colina' or aj_puede(g.tablero, q) or (g.modo = 'jaques' and g.tablero ~ (case q when 'w' then '[BN]' else '[bn]' end))
$$;
-- Se acabó el tiempo de quien movía. Sin las dos primeras jugadas, se anula; si el otro no tiene con qué ganar, tablas.
-- Contra la máquina el tiempo es siempre de la persona: su móvil es el que mueve por las dos
create or replace function aj_tiempo(g ajedrez) returns void language plpgsql security definer set search_path = public as $$
declare o text := case when g.maquina is not null then case aj_color(g, g.player_a) when 'w' then 'b' else 'w' end when g.turno = 'w' then 'b' else 'w' end;
begin
  if cardinality(g.jugadas) < 2 then perform aj_cierra(g, null, 'anulada');
  elsif aj_opta(g, o) then perform aj_cierra(g, aj_de(g, o), 'tiempo');
  else perform aj_cierra(g, null, 'material'); end if;
end $$;
create or replace function aj_al_dia() returns void language plpgsql volatile security definer set search_path = public as $$
declare g ajedrez;
begin
  for g in select * from ajedrez where status = 'juego' and hasta < now() order by id for update skip locked loop perform aj_tiempo(g); end loop;
end $$;

create or replace function aj_json(g ajedrez) returns jsonb language sql stable set search_path = public as $$
  select jsonb_build_object('id', g.id, 'a', g.player_a, 'b', g.player_b, 'maquina', g.maquina, 'modo', g.modo, 'stake', g.stake, 'ritmo', g.ritmo, 'status', g.status, 'blancas', g.blancas, 'tablero', g.tablero, 'turno', g.turno,
    'toca', case when g.status = 'juego' then aj_de(g, g.turno) end, 'n', cardinality(g.jugadas), 'ult', g.jugadas[cardinality(g.jugadas)], 'mas', case when g.mas_a is not null then jsonb_build_array(g.mas_a, g.mas_b) end,
    'hasta', case when g.status = 'open' then g.created_at + interval '24 hours' else g.hasta end, 'tablas', g.tablas, 'ganador', g.ganador, 'motivo', g.motivo, 'fin_at', g.fin_at, 'v', g.v)
$$;

-- El ranking por Elo: entre personas o contra la máquina. hoy: lo ganado o perdido en las últimas 24 horas
create or replace function aj_ranking(maq boolean) returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'elo', x.elo, 'n', x.n, 'g', x.g, 't', x.t, 'p', x.n - x.g - x.t, 'hoy', x.hoy, 'top', x.top) order by x.elo desc, x.n desc, x.id), '[]') from (
    select p.id, 1000 + sum(m.mas)::int as elo, count(*)::int as n, count(*) filter (where g.ganador = p.id)::int as g, count(*) filter (where g.motivo in ('ahogado', 'pacto', 'repite', 'cincuenta', 'material'))::int as t,
      coalesce(sum(m.mas) filter (where g.fin_at > now() - interval '24 hours'), 0)::int as hoy, (array_agg(g.maquina order by aj_nivel(g.maquina) desc) filter (where g.ganador = p.id))[1] as top
    from ajedrez g join players p on p.id in (g.player_a, g.player_b) and not p.hidden cross join lateral (select case p.id when g.player_a then g.mas_a else g.mas_b end as mas) m
    where g.mas_a is not null and (g.maquina is not null) = maq group by p.id) x
$$;

-- Lo que se enseña al entrar: mis partidas, los retos, las de los demás, las últimas y los dos rankings. La pide toda la app cada 45 s junto a get_casino
create or replace function get_ajedrez(p_id int, p_pin text) returns json language plpgsql volatile security definer set search_path = public set jit = off as $$
declare me players;
begin
  me := tp_auth(p_id, p_pin);
  if not aj_abierto() then return json_build_object('on', false); end if;
  perform aj_al_dia();
  return json_build_object('on', true, 'now', now(),
    'vivas', (select coalesce(jsonb_agg(aj_json(g) order by g.hasta), '[]') from ajedrez g where g.status = 'juego' and g.maquina is null),
    'retos', (select coalesce(jsonb_agg(aj_json(g) order by g.id desc), '[]') from ajedrez g where g.status = 'open' and g.created_at > now() - interval '24 hours' and (p_id in (g.player_a, g.player_b) or (g.player_b is null and not me.hidden))),
    'ultimas', (select coalesce(jsonb_agg(aj_json(g) order by g.fin_at desc), '[]') from (select * from ajedrez where status = 'fin' and motivo <> 'anulada' and maquina is null order by fin_at desc limit 12) g),
    'elo', aj_ranking(false),
    'maq', json_build_object('viva', (select aj_json(g) from ajedrez g where g.status = 'juego' and g.maquina is not null and g.player_a = p_id), 'elo', aj_ranking(true),
      'ultimas', (select coalesce(jsonb_agg(aj_json(g) order by g.fin_at desc), '[]') from (select * from ajedrez where status = 'fin' and motivo <> 'anulada' and maquina is not null and player_a = p_id order by fin_at desc limit 6) g),
      'yo', (select coalesce(jsonb_object_agg(x.maquina, jsonb_build_array(x.g, x.n)), '{}') from (select maquina, count(*) filter (where ganador = p_id) as g, count(*) as n from ajedrez where player_a = p_id and maquina is not null and status = 'fin' and motivo <> 'anulada' and modo = 'clasico' group by maquina) x)));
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
  if g.maquina is not null and p_id <> g.player_a then raise exception 'Esa partida no es tuya'; end if;
  if g.v = p_v then return json_build_object('v', g.v); end if;
  return aj_json(g) || jsonb_build_object('now', now(), 'inicio', g.inicio, 'jaques', jsonb_build_array(g.jaques_w, g.jaques_b), 'jugadas', to_jsonb(g.jugadas), 'ms_w', g.ms_w, 'ms_b', g.ms_b, 'corre', cardinality(g.jugadas) >= 2,
    'jaque', g.status = 'juego' and aj_atacada(g.tablero, position((case g.turno when 'w' then 'K' else 'k' end) in g.tablero), case g.turno when 'w' then 'b' else 'w' end) or g.motivo = 'mate',
    'legales', case when g.status = 'juego' and p_id = aj_de(g, g.turno) then to_jsonb(g.legales) else '[]' end);
end $$;

create or replace function ajedrez_retar(p_id int, p_pin text, p_to int, p_stake int, p_ritmo text, p_modo text) returns void language plpgsql security definer set search_path = public as $$
declare me players;
begin
  me := tp_auth(p_id, p_pin);
  if not aj_abierto() then raise exception 'El ajedrez está cerrado'; end if;
  if me.hidden then raise exception 'Modo pruebas no puede retar a gente de verdad'; end if;
  perform pg_advisory_xact_lock(724018, p_id);
  if p_to = p_id or (p_to is not null and not exists (select 1 from players where id = p_to and not hidden)) then raise exception 'Elige a quién retas'; end if;
  if p_ritmo is null or p_ritmo not in ('bala', 'rapida', 'calma') then raise exception 'Elige el ritmo'; end if;
  if p_modo is null or p_modo not in ('clasico', 'loca', 'colina', 'jaques', 'peones') then raise exception 'Elige el modo'; end if;
  if (select count(*) from ajedrez where player_a = p_id and status = 'open' and created_at > now() - interval '24 hours') >= 3 then raise exception 'Máximo 3 retos esperando respuesta'; end if;
  if p_stake is null or (p_stake <> 0 and p_stake < 5) then raise exception 'Lo mínimo son 5 piñitas'; end if;
  if p_stake > tp_saldo(p_id) then raise exception 'No te llegan las piñitas'; end if;
  insert into ajedrez(player_a, player_b, stake, ritmo, modo) values (p_id, p_to, p_stake, p_ritmo, p_modo);
  if p_to is not null then
    perform tp_casino_aviso(p_to, '♟️ ' || me.name || ' te reta al ajedrez', case when p_stake > 0 then 'Se juega ' || p_stake || ' piñitas contigo, ' else 'Sin piñitas de por medio, ' end || case p_ritmo when 'bala' then 'a 3 minutos cada uno' when 'rapida' then 'a 10 minutos cada uno' else 'con 24 horas por jugada' end
      || case p_modo when 'loca' then ' y con las piezas barajadas' when 'colina' then ', al rey de la colina' when 'jaques' then ', a tres jaques' when 'peones' then ' y solo con peones' else '' end || '. ¿Te atreves?', 'ajedrez-reto');
  end if;
end $$;

-- Aceptar: hasta aquí no se aparta nada, así que se mira el saldo de los dos
create or replace function ajedrez_aceptar(p_id int, p_pin text, p_game bigint) returns json language plpgsql security definer set search_path = public as $$
declare me players; g ajedrez; ini text; enr text; bl int; q int;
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
    if (select count(*) from ajedrez where status = 'juego' and maquina is null and q in (player_a, player_b)) >= 5 then raise exception '%', case q when p_id then 'Ya tienes 5 partidas a medias. Acaba alguna antes' else 'Quien te reta ya tiene 5 partidas a medias' end; end if;
  end loop;
  -- colores: a suertes la primera vez; después, blancas para quien llevó negras la última
  select case when x.blancas = p_id then g.player_a else p_id end into bl from ajedrez x where x.status = 'fin' and x.motivo <> 'anulada' and x.maquina is null and least(x.player_a, x.player_b) = least(p_id, g.player_a) and greatest(x.player_a, x.player_b) = greatest(p_id, g.player_a) order by x.id desc limit 1;
  bl := coalesce(bl, case when random() < 0.5 then p_id else g.player_a end);
  if g.stake > 0 then insert into casino_mov(player_id, what, amount, detail) select x, 'ajedrez', -g.stake, jsonb_build_object('partida', g.id) from unnest(array[g.player_a, p_id]) x; end if;
  ini := aj_inicio(g.modo); enr := aj_enroque(g.modo);
  update ajedrez set player_b = p_id, status = 'juego', blancas = bl, movido_at = now(), hasta = now() + case ritmo when 'calma' then aj_plazo(null) else interval '10 minutes' end,
    inicio = ini, tablero = ini, enroque = enr, legales = aj_legales(ini, 'w', enr, null), claves = array[ini || 'w' || enr], ms_w = coalesce(aj_reloj(ritmo), 0), ms_b = coalesce(aj_reloj(ritmo), 0), visto_b = now(), v = v + 1 where id = p_game returning * into g;
  perform tp_casino_aviso(g.player_a, '♟️ ' || me.name || ' acepta tu reto', case when bl = g.player_a then 'Llevas las blancas: mueves tú. ' else 'Mueve primero, con blancas. ' end || case g.ritmo when 'bala' then 'Entra ya, que es a 3 minutos.' when 'rapida' then 'Entra ya, que es a 10 minutos.' else 'Tenéis 24 horas por jugada.' end, 'ajedrez-' || g.id);
  return ajedrez_ver(p_id, p_pin, p_game);
end $$;

-- Contra la máquina: empieza al momento, de una en una y sin piñitas. p_color: 'w', 'b' o null (a suertes)
create or replace function ajedrez_maquina(p_id int, p_pin text, p_nivel text, p_ritmo text, p_modo text, p_color text) returns json language plpgsql security definer set search_path = public as $$
declare ini text; enr text; n bigint;
begin
  perform tp_auth(p_id, p_pin);
  if not aj_abierto() then raise exception 'El ajedrez está cerrado'; end if;
  perform pg_advisory_xact_lock(724018, p_id);
  if aj_nivel(p_nivel) is null then raise exception 'Elige contra quién'; end if;
  if p_ritmo is null or p_ritmo not in ('bala', 'rapida', 'calma') then raise exception 'Elige el ritmo'; end if;
  if p_modo is null or p_modo not in ('clasico', 'loca', 'colina', 'jaques', 'peones') then raise exception 'Elige el modo'; end if;
  perform aj_al_dia();
  if exists (select 1 from ajedrez where player_a = p_id and maquina is not null and status = 'juego') then raise exception 'Ya tienes una a medias contra la máquina. Acábala antes'; end if;
  ini := aj_inicio(p_modo); enr := aj_enroque(p_modo);
  insert into ajedrez(player_a, maquina, stake, ritmo, modo, status, blancas, inicio, tablero, enroque, legales, claves, ms_w, ms_b, movido_at, hasta, visto_a)
    values (p_id, p_nivel, 0, p_ritmo, p_modo, 'juego', case when coalesce(p_color, case when random() < 0.5 then 'w' else 'b' end) = 'w' then p_id end, ini, ini, enr, aj_legales(ini, 'w', enr, null), array[ini || 'w' || enr],
      coalesce(aj_reloj(p_ritmo), 0), coalesce(aj_reloj(p_ritmo), 0), now(), now() + case p_ritmo when 'calma' then aj_plazo(p_nivel) else interval '10 minutes' end, now()) returning id into n;
  return ajedrez_ver(p_id, p_pin, n);
end $$;

-- Retirar el mío o rechazar el que me han mandado
create or replace function ajedrez_quitar(p_id int, p_pin text, p_game bigint) returns void language plpgsql security definer set search_path = public as $$
begin
  perform tp_auth(p_id, p_pin);
  update ajedrez set status = 'no', fin_at = now() where id = p_game and status = 'open' and p_id in (player_a, player_b);
  if not found then raise exception 'Ese reto ya no está'; end if;
end $$;

-- p_n: cuántas jugadas había en el tablero que se estaba viendo. p_mov: 'e2e4' o 'e7e8q'. Contra la máquina, la persona manda también las de ella
create or replace function ajedrez_mover(p_id int, p_pin text, p_game bigint, p_n int, p_mov text) returns json language plpgsql security definer set search_path = public as $$
declare me players; g ajedrez; jw int; jb int; gana int; maq boolean; tarda int := 0; f int; t int; p text; o text; nb text; ne text; np int; lg text[]; cl text; cs text[]; quieta boolean; yo text; ms int; riv int; visto timestamptz; jaque boolean; n int;
begin
  me := tp_auth(p_id, p_pin);
  select * into g from ajedrez where id = p_game for update;
  if not found or p_id not in (g.player_a, coalesce(g.player_b, 0)) then raise exception 'Esa partida no es tuya'; end if;
  if g.jugadas[p_n + 1] = p_mov and cardinality(g.jugadas) = p_n + 1 then return ajedrez_ver(p_id, p_pin, p_game); end if; -- la misma, mandada dos veces
  if g.status <> 'juego' then return ajedrez_ver(p_id, p_pin, p_game); end if;
  if g.hasta < now() then perform aj_tiempo(g); return ajedrez_ver(p_id, p_pin, p_game); end if;
  yo := g.turno; o := case yo when 'w' then 'b' else 'w' end; maq := g.maquina is not null and aj_de(g, yo) is null;
  if (aj_de(g, yo) is distinct from p_id and not maq) or cardinality(g.jugadas) <> p_n then raise exception 'Todavía no te toca'; end if;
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
  if g.ritmo <> 'calma' and n >= 2 and not maq then ms := least(aj_reloj(g.ritmo), ms - (extract(epoch from now() - g.movido_at) * 1000)::int + aj_regalo(g.ritmo)); end if; -- con unos segundos de regalo por jugada
  -- la máquina contesta en un momento: si el móvil de la persona tarda más de 15 segundos en mandarlo, corre el reloj de la persona
  if maq and g.ritmo <> 'calma' and n >= 2 then tarda := greatest(0, (extract(epoch from now() - g.movido_at) * 1000)::int - 15000); end if;
  jaque := aj_atacada(nb, position((case o when 'w' then 'K' else 'k' end) in nb), yo);
  jw := g.jaques_w + (jaque and yo = 'w')::int; jb := g.jaques_b + (jaque and yo = 'b')::int;
  update ajedrez set tablero = nb, turno = o, enroque = ne, paso = np, cincuenta = case when quieta then cincuenta + 1 else 0 end, claves = cs, jugadas = jugadas || p_mov, legales = lg,
    ms_w = case yo when 'w' then ms else ms_w - tarda end, ms_b = case yo when 'b' then ms else ms_b - tarda end, jaques_w = jw, jaques_b = jb, movido_at = now(), tablas = case when tablas = p_id then tablas end,
    hasta = now() + case when ritmo = 'calma' then aj_plazo(maquina) when n < 1 then interval '10 minutes' when g.maquina is not null and not maq then (15000 + ms) * interval '1 millisecond' else ((case o when 'w' then g.ms_w else g.ms_b end) - tarda) * interval '1 millisecond' end,
    visto_a = case when p_id = player_a then now() else visto_a end, visto_b = case when p_id = player_b then now() else visto_b end, v = v + 1
    where id = p_game returning * into g;
  gana := aj_de(g, yo);
  if g.modo = 'colina' and lower(p) = 'k' and t in (28, 29, 36, 37) then perform aj_cierra(g, gana, 'colina'); -- d5, e5, d4 y e4
  elsif g.modo = 'jaques' and greatest(jw, jb) > 2 then perform aj_cierra(g, gana, 'jaques');
  elsif cardinality(lg) = 0 then perform aj_cierra(g, case when jaque then gana end, case when jaque then 'mate' else 'ahogado' end);
  elsif (case g.modo when 'colina' then false when 'jaques' then nb !~ '[^.kK]' else aj_muerta(nb) end) then perform aj_cierra(g, null, 'material');
  elsif (select count(*) from unnest(cs) c where c = cl) >= 3 then perform aj_cierra(g, null, 'repite');
  elsif g.cincuenta >= 100 then perform aj_cierra(g, null, 'cincuenta');
  elsif g.maquina is null then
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
    elsif p_si and g.tablas is null and g.maquina is null and cardinality(g.jugadas) >= 2 then update ajedrez set tablas = p_id, v = v + 1 where id = p_game;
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

-- ---------- Las piezas y los tableros de la tienda (solo de adorno; se compran con buy_item y se llevan con wear_item) ----------
alter table shop_items drop constraint if exists shop_items_kind_check;
alter table shop_items add constraint shop_items_kind_check check (kind in ('gorro','marco','titulo','muro','broma','limpiar','pelo','corte','compcol','comp','ojos','gafas','barba','piel','ropacol','ropa','moneda','tapete','entrada','trono','baraja','piezas','tablero'));
alter table worn drop constraint if exists worn_kind_check;
alter table worn add constraint worn_kind_check check (kind in ('gorro','marco','titulo','muro','pelo','corte','compcol','comp','ojos','gafas','barba','piel','ropacol','ropa','moneda','tapete','entrada','trono','baraja','piezas','tablero'));
insert into shop_items(id, kind, price) values
  ('piezas-navidad','piezas',150), ('piezas-neon','piezas',200), ('piezas-careto','piezas',300), ('piezas-oro','piezas',400),
  ('tablero-verde','tablero',60), ('tablero-hielo','tablero',80), ('tablero-caramelo','tablero',80), ('tablero-neon','tablero',150), ('tablero-marmol','tablero',300)
on conflict (id) do nothing;
