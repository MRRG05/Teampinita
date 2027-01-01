-- Mesa L (prácticas): póker barato para practicar, una persona contra dos elfos que lleva el servidor. Cada cual tiene la suya, siempre abierta.
-- No usa las mesas de verdad (poker_tables, poker_seats) ni el ranking del póker, y no toca nada de la liga ni redefine nada del casino.
--  - Los elfos deciden solo con sus dos cartas y las de la mesa: el_piensa no lee las del jugador, y el móvil no recibe las de ellos hasta que se enseñan.
--  - Se juega con piñitas de verdad: una fila de casino_mov por mano (what = 'elfos'), que tp_pinitas ya suma en «mesas».
--  - Es para aprender: en un día no se ganan ni se pierden más piñitas de las que diga app_config 'elfos' (60). Así no es una fábrica de piñitas, y practicar
--    sale barato. Pasado el tope se puede seguir jugando igual, pero ya no mueve el saldo. Subirlo o bajarlo: update app_config set value = '100' where key = 'elfos'; borrar la clave esconde la mesa.
--  - A quien no le llega para sentarse (menos de 20 piñitas), la casa le presta 20 fichas una vez al día: si gana, las devuelve y se queda el resto; si pierde, no debe nada.
set local lock_timeout = '3s';

create table if not exists elfos_mesas (
  player_id int primary key references players,
  sentado boolean not null default false,
  hand int not null default 0,
  stage text not null default 'wait' check (stage in ('wait','pre','flop','turn','river','show')),
  -- tres sitios: 1 la persona, 2 Polvorón (prudente), 3 Zambombo (farolero)
  stacks int[] not null default '{0,40,40}',
  bets int[] not null default '{0,0,0}', -- en esta ronda
  puts int[] not null default '{0,0,0}', -- en toda la mano
  st text[] not null default '{out,out,out}', -- in | allin | fold | out
  ya boolean[] not null default '{f,f,f}', -- ya ha hablado en esta ronda
  act text[] not null default '{null,null,null}',
  cards int[] not null default '{}', -- de dos en dos, por sitio
  deck int[] not null default '{}',
  board int[] not null default '{}',
  button int not null default 0,
  turn int,
  cur int not null default 0,
  sube int not null default 2,
  subidas int not null default 0,
  last jsonb,
  buyin int not null default 0,
  dia date, -- el día al que se refieren bruto y neto
  bruto int not null default 0, -- lo que lleva ganado o perdido hoy
  neto int not null default 0, -- lo que se le ha apuntado, con el tope
  mov bigint, -- la fila de casino_mov de la mano en marcha
  prestado int not null default 0, -- de lo que tiene delante, lo que es de la casa
  prestamo date -- el último día que se le prestó
);
alter table elfos_mesas enable row level security;
revoke all on elfos_mesas from public, anon, authenticated;
insert into app_config(key, value) values ('elfos', '60') on conflict (key) do nothing;

-- Los sitios, colocados como en una mesa de 8: la persona abajo y un elfo a cada lado
create or replace function el_silla(k int) returns int language sql immutable as $$ select (array[1, 4, 6])[k] $$;

-- La mesa tal como la ve la persona: igual que get_poker, para que la pinte la misma pantalla
create or replace function el_foto(m elfos_mesas) returns jsonb language sql stable set search_path = public as $$
  select jsonb_build_object('id', 'elfos', 'libre', true, 'prestado', m.prestado, 'name', 'Mesa L (prácticas)', 'cap', 8, 'secs', 30, 'desde', 20, 'hasta', 50, 'sb', 1, 'bb', 2, 'stage', m.stage, 'hand', m.hand, 'board', m.board,
    'button', el_silla(m.button), 'turn', el_silla(m.turn), 'cur', m.cur, 'min', m.cur + m.sube, 'left', 30, 'next', 0, 'last', case when m.stage = 'show' then m.last end, 'pot', m.puts[1] + m.puts[2] + m.puts[3],
    'seats', (select jsonb_agg(jsonb_build_object('seat', el_silla(k), 'id', case when k = 1 then m.player_id else 1 - k end, 'stack', m.stacks[k], 'buyin', case when k = 1 then m.buyin else 0 end,
        'status', m.st[k], 'bet', m.bets[k], 'act', m.act[k], 'cards', case when k = 1 and m.st[1] <> 'out' then m.cards[1:2] end) order by k) from generate_series(1, 3) k where k > 1 or m.sentado))
$$;

-- Apunta en el saldo cómo va la mano (p_va, sin contar lo de antes), sin pasar del tope del día, ni ganando ni perdiendo
create or replace function el_apunta(m elfos_mesas, p_va int, p_fin boolean) returns elfos_mesas language plpgsql security definer set search_path = public as $$
declare tope int := (select value::int from app_config where key = 'elfos'); n int;
begin
  -- con fichas prestadas solo cuenta lo que pase de lo que hay que devolver
  if m.prestado > 0 then p_va := greatest(0, m.stacks[1] - m.prestado) - greatest(0, m.stacks[1] - p_va - m.prestado); end if;
  n := greatest(-tope, least(tope, m.bruto + p_va)) - m.neto;
  if m.mov is not null then update casino_mov set amount = n where id = m.mov;
  elsif n <> 0 then insert into casino_mov(player_id, what, amount, detail) values (m.player_id, 'elfos', n, jsonb_build_object('mano', m.hand)) returning id into m.mov; end if;
  if p_fin then m.bruto := m.bruto + p_va; m.neto := m.neto + n; m.mov := null; end if;
  return m;
end $$;

create or replace function el_mueve(m elfos_mesas, k int, p_act text, p_to int) returns elfos_mesas language plpgsql set search_path = public as $$
declare pay int := 0; j int;
begin
  if p_act = 'fold' then m.st[k] := 'fold'; m.act[k] := 'fold'; return m;
  elsif p_act = 'check' then
    if m.bets[k] < m.cur then raise exception 'Hay una apuesta: iguala, sube o retírate'; end if;
    m.act[k] := 'check';
  elsif p_act = 'call' then
    pay := least(m.stacks[k], m.cur - m.bets[k]);
    if pay <= 0 then raise exception 'No hay nada que igualar'; end if;
    m.act[k] := 'call';
  elsif p_act = 'raise' then
    pay := p_to - m.bets[k];
    if p_to is null or p_to <= m.cur or pay > m.stacks[k] then raise exception 'Esa subida no vale'; end if;
    if p_to < m.cur + m.sube and pay < m.stacks[k] then raise exception 'Tienes que subir al menos hasta %', m.cur + m.sube; end if;
    m.act[k] := case when m.cur = 0 then 'bet' else 'raise' end;
    m.sube := greatest(m.sube, p_to - m.cur); m.cur := p_to; m.subidas := m.subidas + 1;
    for j in 1..3 loop m.ya[j] := false; end loop;
  else raise exception 'Jugada no válida'; end if;
  m.ya[k] := true; m.stacks[k] := m.stacks[k] - pay; m.bets[k] := m.bets[k] + pay; m.puts[k] := m.puts[k] + pay;
  if m.stacks[k] = 0 then m.st[k] := 'allin'; m.act[k] := 'allin'; end if;
  return m;
end $$;

-- Lo que hace un elfo. Se imagina unas cuantas veces cómo podría acabar la mano, con cartas al azar para lo que no ve, y según eso y lo que cuesta, decide.
create or replace function el_piensa(m elfos_mesas, k int, out o_act text, out o_to int) language plpgsql volatile set search_path = public as $$
declare mias int[] := m.cards[2 * k - 1:2 * k]; loco boolean := k = 3; n int; pide int := least(m.stacks[k], m.cur - m.bets[k]); bote int := m.puts[1] + m.puts[2] + m.puts[3];
  va float; hi int; lo int; f int; d int[]; yo int; el int; g float := 0; i int; j int; r float := random(); precio float; puede boolean;
begin
  select count(*) - 1 into n from unnest(m.st) x where x in ('in', 'allin');
  puede := exists (select 1 from generate_series(1, 3) q where q <> k and m.st[q] = 'in') and m.stacks[k] > pide and m.subidas < 4; -- ¿queda alguien que pueda contestar a una subida?
  if m.stage = 'pre' then
    hi := greatest(mias[1] % 13, mias[2] % 13); lo := least(mias[1] % 13, mias[2] % 13);
    va := case when hi = lo then 0.5 + 0.03 * hi else 0.26 + 0.02 * hi + 0.011 * lo + case when mias[1] / 13 = mias[2] / 13 then 0.04 else 0 end + case hi - lo when 1 then 0.03 when 2 then 0.015 else 0 end end;
    if n > 1 then va := va ^ 1.45; end if;
  else
    f := 5 - cardinality(m.board);
    for i in 1..20 loop
      select array_agg(c) into d from (select c from generate_series(0, 51) c where c <> all (mias || m.board) order by random() limit f + 2 * n) x;
      yo := pk_rank(mias || m.board || d[1:f]); el := 0;
      for j in 1..n loop el := greatest(el, pk_rank(m.board || d[1:f] || d[f + 2 * j - 1:f + 2 * j])); end loop;
      g := g + case when yo > el then 1 when yo = el then 0.5 else 0 end;
    end loop;
    va := g / 20;
  end if;
  va := va + (random() - 0.5) * case when loco then 0.24 else 0.14 end; -- nadie calcula tan bien
  o_act := 'check';
  if pide <= 0 then
    if puede and (va > 1.0 / (n + 1) + case when loco then 0.12 else 0.2 end and r < 0.8 or r < case when loco then 0.2 else 0.05 end) then o_act := 'raise'; o_to := m.cur + greatest(m.sube, (bote * (0.3 + 0.35 * random()))::int); end if;
  else
    precio := pide::float / (bote + pide);
    if puede and (va > case when loco then 0.68 else 0.75 end and r < 0.65 or r < case when loco then 0.06 else 0.01 end and pide * 3 <= bote) then o_act := 'raise'; o_to := m.cur + greatest(m.sube, ((bote + pide) * (0.35 + 0.35 * random()))::int);
    elsif va > precio + (case when loco then 0 else 0.06 end) + (case when pide > bote / 2 then 0.05 else 0 end) or pide <= 1 or pide = 2 and va > 0.2 then o_act := 'call';
    else o_act := 'fold'; end if;
  end if;
  if o_act = 'raise' and o_to - m.bets[k] >= m.stacks[k] * 0.7 then -- es casi todo lo que tiene: o va con todo, o no sube
    if va > 0.7 then o_to := m.bets[k] + m.stacks[k]; else o_act := case when pide > 0 then 'call' else 'check' end; end if;
  end if;
end $$;

-- Reparte el bote, con botes laterales, y apunta lo ganado o perdido
create or replace function el_fin(m elfos_mesas, p_seguidas int) returns elfos_mesas language plpgsql security definer set search_path = public as $$
declare vivos int[]; rk int[] := '{0,0,0}'; win int[] := '{0,0,0}'; nivel int; antes int := 0; bote int; resto int; w int[]; k int; i int; solo boolean;
begin
  select array_agg(x order by (x - m.button + 5) % 3) into vivos from generate_series(1, 3) x where m.st[x] in ('in', 'allin');
  solo := cardinality(vivos) = 1; resto := m.puts[1] + m.puts[2] + m.puts[3];
  if solo then win[vivos[1]] := resto;
  else
    foreach k in array vivos loop rk[k] := pk_rank(m.cards[2 * k - 1:2 * k] || m.board); end loop;
    for nivel in select distinct m.puts[x] from unnest(vivos) x order by 1 loop
      select sum(least(p, nivel) - least(p, antes)) into bote from unnest(m.puts) p;
      select array_agg(x order by o) into w from unnest(vivos) with ordinality u(x, o) where m.puts[x] >= nivel and rk[x] = (select max(rk[y]) from unnest(vivos) y where m.puts[y] >= nivel);
      i := 0;
      foreach k in array w loop win[k] := win[k] + bote / cardinality(w) + case when i < bote % cardinality(w) then 1 else 0 end; i := i + 1; end loop;
      resto := resto - bote; antes := nivel;
    end loop;
    win[w[1]] := win[w[1]] + resto; -- lo que puso de más quien se retiró
  end if;
  for k in 1..3 loop m.stacks[k] := m.stacks[k] + win[k]; end loop;
  m.last := jsonb_build_object('hand', m.hand, 'board', m.board, 'seguidas', p_seguidas, 'solo', solo, 'seats', (select jsonb_agg(jsonb_build_object('seat', el_silla(x), 'id', case when x = 1 then m.player_id else 1 - x end, 'win', win[x], 'net', win[x] - m.puts[x],
    'cards', case when not solo and x = any (vivos) then m.cards[2 * x - 1:2 * x] end, 'rank', case when not solo and x = any (vivos) then rk[x] / 1000000 end) order by x) from generate_series(1, 3) x where m.puts[x] > 0));
  m.stage := 'show'; m.turn := null;
  return el_apunta(m, win[1] - m.puts[1], true);
end $$;

-- Sigue la mano hasta que le toque a la persona o se acabe. Devuelve una foto por cada cosa que pasa, para que el móvil las enseñe una detrás de otra.
create or replace function el_sigue(inout m elfos_mesas, inout pasos jsonb) language plpgsql security definer set search_path = public as $$
declare vivos int; ins int[]; pend int[]; seguidas int := 0; j int; k int; a text; h int;
begin
  loop
    select count(*) filter (where m.st[x] in ('in', 'allin')), array_agg(x) filter (where m.st[x] = 'in'), array_agg(x) filter (where m.st[x] = 'in' and (not m.ya[x] or m.bets[x] < m.cur)) into vivos, ins, pend from generate_series(1, 3) x;
    if vivos <= 1 then m := el_fin(m, 0); pasos := pasos || el_foto(m); return; end if;
    if cardinality(ins) = 1 and m.bets[ins[1]] >= m.cur then pend := null; end if; -- no tiene con quién apostar
    if pend is not null then
      select x into m.turn from unnest(pend) x order by (x - m.turn + 5) % 3 limit 1;
      pasos := pasos || el_foto(m);
      if m.turn = 1 then return; end if;
      select o_act, o_to into a, h from el_piensa(m, m.turn);
      m := el_mueve(m, m.turn, a, h);
      continue;
    end if;
    if m.stage = 'river' then m := el_fin(m, seguidas); pasos := pasos || el_foto(m); return; end if;
    k := case when m.stage = 'pre' then 3 else 1 end;
    m.board := m.board || m.deck[1:k]; m.deck := m.deck[k + 1:]; m.stage := case m.stage when 'pre' then 'flop' when 'flop' then 'turn' else 'river' end;
    m.bets := '{0,0,0}'; m.cur := 0; m.sube := 2; m.subidas := 0; m.turn := m.button;
    for j in 1..3 loop m.ya[j] := coalesce(cardinality(ins), 0) <= 1; if m.st[j] = 'in' then m.act[j] := null; end if; end loop;
    if coalesce(cardinality(ins), 0) <= 1 then seguidas := seguidas + 1; end if;
  end loop;
end $$;

create or replace function el_reparte(m elfos_mesas) returns elfos_mesas language plpgsql security definer set search_path = public as $$
declare d int[]; s int; g int; k int;
begin
  if m.stacks[1] < 1 then raise exception 'Te has quedado sin fichas: recarga para seguir'; end if;
  for k in 2..3 loop m.stacks[k] := case when m.stacks[k] < 20 then 40 else least(m.stacks[k], 90) end; end loop; -- los elfos recargan solos, y no se amontonan
  select array_agg(c order by gen_random_uuid()) into d from generate_series(0, 51) c;
  m.cards := d[1:6]; m.deck := d[7:]; m.board := '{}'; m.hand := m.hand + 1; m.stage := 'pre'; m.last := null;
  m.st := '{in,in,in}'; m.ya := '{f,f,f}'; m.act := '{null,null,null}'; m.bets := '{0,0,0}'; m.puts := '{0,0,0}';
  m.button := m.button % 3 + 1; s := m.button % 3 + 1; g := s % 3 + 1;
  m.stacks[s] := m.stacks[s] - 1; m.bets[s] := 1; m.puts[s] := 1; m.act[s] := 'sb';
  m.bets[g] := least(2, m.stacks[g]); m.puts[g] := m.bets[g]; m.stacks[g] := m.stacks[g] - m.bets[g]; m.act[g] := 'bb';
  for k in 1..3 loop if m.stacks[k] = 0 then m.st[k] := 'allin'; end if; end loop;
  m.cur := 2; m.sube := 2; m.subidas := 1; m.turn := g;
  return m;
end $$;

-- p_que: ver | sit (sentarse o recargar con p_n) | presta (20 fichas de la casa) | sigue (otra mano) | fold | check | call | raise (hasta p_n) | sale
create or replace function elfos(p_id int, p_pin text, p_que text, p_mano int default null, p_n int default null) returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare me players; m elfos_mesas; pasos jsonb := '[]'; tope int; libres int; saldo_ int; juega boolean; x record;
begin
  me := tp_auth(p_id, p_pin);
  select value::int into tope from app_config where key = 'elfos';
  if tope is null then raise exception 'Los elfos están de descanso'; end if;
  insert into elfos_mesas(player_id) values (p_id) on conflict do nothing;
  select * into m from elfos_mesas where player_id = p_id for update;
  juega := m.stage not in ('wait', 'show');
  if not juega and m.dia is distinct from tp_today() then m.dia := tp_today(); m.bruto := 0; m.neto := 0; m.sentado := false; m.stage := 'wait'; m.stacks[1] := 0; m.buyin := 0; m.prestado := 0; end if; -- día nuevo, cuenta nueva
  if p_que in ('sit', 'sigue', 'presta') then
    if juega then raise exception 'Espera a que acabe la mano'; end if;
    saldo_ := (select saldo from tp_pinitas() where player_id = p_id);
    libres := saldo_ + greatest(0, m.bruto - m.neto) + least(m.prestado, m.stacks[1]); -- lo que puede tener en la mesa: su saldo, lo que lleve ganado por encima del tope y lo que es de la casa
    if p_que = 'sit' then
      if p_n is null or p_n < 1 or m.stacks[1] + p_n not between 20 and 50 then raise exception 'En esta mesa se juega con entre 20 y 50 piñitas'; end if;
      if m.stacks[1] + p_n > libres then raise exception 'No te llegan las piñitas'; end if;
      m.prestado := least(m.prestado, m.stacks[1]); -- lo que pone ahora es suyo
      m.stacks[1] := m.stacks[1] + p_n; m.buyin := m.buyin + p_n; m.sentado := true;
    elsif p_que = 'presta' then
      if saldo_ >= 20 or m.stacks[1] > 1 then raise exception 'La casa solo presta a quien no le llega para sentarse'; end if;
      if m.prestamo = tp_today() then raise exception 'Hoy ya te ha prestado la casa. Mañana, otra vez'; end if;
      m.stacks[1] := m.stacks[1] + 20; m.buyin := m.buyin + 20; m.prestado := m.prestado + 20; m.prestamo := tp_today(); m.sentado := true;
    elsif not m.sentado then raise exception 'No estás en la mesa';
    else m.stacks[1] := greatest(0, least(m.stacks[1], libres)); end if; -- por si se ha gastado las piñitas en otra cosa
    m := el_reparte(m);
    select * into x from el_sigue(m, pasos); m := x.m; pasos := x.pasos;
  elsif p_que in ('fold', 'check', 'call', 'raise') then
    if not m.sentado or not juega or m.turn is distinct from 1 or p_mano is distinct from m.hand then raise exception 'Ahora no te toca'; end if;
    m := el_mueve(m, 1, p_que, p_n);
    select * into x from el_sigue(m, pasos); m := x.m; pasos := x.pasos;
  elsif p_que = 'sale' then
    if juega and m.sentado then m := el_apunta(m, -m.puts[1], true); end if; -- a media mano, pierde lo que haya puesto
    m.sentado := false; m.stage := 'wait'; m.stacks[1] := 0; m.buyin := 0; m.prestado := 0; m.st := '{out,out,out}'; m.board := '{}'; m.last := null; m.puts := '{0,0,0}'; m.bets := '{0,0,0}';
  elsif p_que = 'ver' then pasos := pasos || el_foto(m);
  else raise exception 'Jugada no válida'; end if;
  if m.stage not in ('wait', 'show') then m := el_apunta(m, -m.puts[1], false); end if; -- lo que tiene puesto en el bote ya no está en su saldo
  update elfos_mesas set sentado = m.sentado, hand = m.hand, stage = m.stage, stacks = m.stacks, bets = m.bets, puts = m.puts, st = m.st, ya = m.ya, act = m.act, cards = m.cards, deck = m.deck, board = m.board, button = m.button,
    turn = m.turn, cur = m.cur, sube = m.sube, subidas = m.subidas, last = m.last, buyin = m.buyin, dia = m.dia, bruto = m.bruto, neto = m.neto, mov = m.mov, prestado = m.prestado, prestamo = m.prestamo where player_id = p_id;
  if m.stacks[1] < 20 and m.stage in ('wait', 'show') then saldo_ := (select saldo from tp_pinitas() where player_id = p_id); else saldo_ := null; end if; -- solo hace falta si va corto de fichas
  return jsonb_build_object('sentado', m.sentado, 'hoy', m.neto, 'tope', tope, 'pasos', pasos,
    'saldo', greatest(0, saldo_ + greatest(0, m.bruto - m.neto) + least(m.prestado, m.stacks[1]) - m.stacks[1]), -- con cuánto más podría recargar
    'presta', coalesce(saldo_ < 20 and m.stacks[1] < 2 and m.prestamo is distinct from tp_today(), false)); -- ¿le prestaría la casa?
end $$;

revoke all on function el_silla(int), el_foto(elfos_mesas), el_apunta(elfos_mesas, int, boolean), el_mueve(elfos_mesas, int, text, int), el_piensa(elfos_mesas, int), el_fin(elfos_mesas, int), el_sigue(elfos_mesas, jsonb), el_reparte(elfos_mesas) from public, anon, authenticated;
revoke all on function elfos(int, text, text, int, int) from public;
grant execute on function elfos(int, text, text, int, int) to anon, authenticated;
