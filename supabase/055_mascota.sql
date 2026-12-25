-- La mascota del grupo (Miguel, 24-dic): una para todos. Hay que darle de comer, ducharla, sacarla, jugar y arreglarle el cuarto… o no.
-- Coge cariño a quien más trata con ella y, cuando se le llena la mala leche, la lía por la app hasta que la calman entre varios.
-- Solo añade: no toca partidas, puntos, muro ni piñitas. Aparece a partir de la hora que diga la clave «mascota» de app_config:
--   insert into app_config values ('mascota', '2026-12-27 10:00+01');
-- Antes de esa hora solo la ve «Modo pruebas», que tiene la suya aparte (id 2). Borrar la clave la esconde sin perder nada.
set local lock_timeout = '3s';

create table if not exists mascota (
  id int primary key check (id in (1, 2)), -- 1: la del grupo; 2: la de «Modo pruebas»
  nombre text not null default 'Turrona', bicho text not null default 'cabra',
  at timestamptz not null default now(), -- momento al que corresponden los valores de abajo; lo que ha bajado desde entonces se calcula al leer
  comida real not null default 70, limpia real not null default 65, cuarto real not null default 55, marcha real not null default 60, cafre real not null default 35,
  turbo_at timestamptz, -- última bebida energética
  lio text, lio_victima int references players on delete set null, lio_at timestamptz -- la trastada en marcha
);
insert into mascota(id) values (1), (2) on conflict do nothing;
create table if not exists mascota_mov (
  id bigint generated always as identity primary key,
  mascota int not null references mascota, player_id int references players on delete cascade,
  what text not null, v int not null default 0, at timestamptz not null default now() -- v: qué frase toca; de 3 en adelante, le ha salido rebelde
);
create index if not exists mascota_mov_at on mascota_mov(mascota, at);
alter table mascota enable row level security; alter table mascota_mov enable row level security;
revoke all on mascota, mascota_mov from anon, authenticated;

-- Horas que lleva despierta desde el 1 de enero: duerme de 1:00 a 8:00 y mientras no le baja nada
create or replace function tp_vela(p_ts timestamptz) returns double precision language sql stable as $$
  select (l::date - date '2026-01-01') * 17 + least(extract(epoch from l::time) / 3600, 17) from (select (p_ts at time zone 'Europe/Madrid') - interval '8 hours' as l) x
$$;
create or replace function tp_mascota_duerme() returns boolean language sql stable as $$
  select (now() at time zone 'Europe/Madrid')::time between '01:00' and '07:59:59'
$$;
-- Cuándo puede verla cada uno: null si aún no
create or replace function tp_mascota_de(p_player int) returns int
language sql stable security definer set search_path = public as $$
  select case when p.hidden then 2 when now() >= c.value::timestamptz then 1 end from players p, app_config c where p.id = p_player and c.key = 'mascota'
$$;

-- Cómo está ahora mismo (sin guardar nada). A la trastada le quedan 2 horas como mucho.
create or replace function tp_mascota_ve(m mascota) returns mascota
language plpgsql stable security definer set search_path = public as $$
declare d timestamptz; h double precision; c double precision; turbo double precision := 0;
begin
  if m.id = 1 then d := greatest(m.at, (select value::timestamptz from app_config where key = 'mascota')); else d := m.at; end if;
  h := greatest(0, tp_vela(now()) - tp_vela(d));
  m.comida := greatest(0, m.comida - 6.2 * h); m.limpia := greatest(0, m.limpia - 3.5 * h);
  m.cuarto := greatest(0, m.cuarto - 4 * h); m.marcha := greatest(0, m.marcha - 6 * h);
  if m.lio is not null and now() > m.lio_at + interval '2 hours' then d := m.lio_at + interval '2 hours'; m.lio := null; m.cafre := 0; end if;
  if m.lio is null then
    c := greatest(0, tp_vela(now()) - tp_vela(d));
    if m.turbo_at is not null then turbo := greatest(0, extract(epoch from least(now(), m.turbo_at + interval '1 hour') - greatest(d, m.turbo_at)) / 3600); end if;
    m.cafre := least(100, m.cafre + c * (6 + case when least(m.comida, m.limpia, m.cuarto, m.marcha) < 25 then 8 else 0 end) + 12 * turbo);
  end if;
  m.at := now();
  return m;
end $$;

-- Lo que quiere a cada uno: cada rato con ella suma (y pesa menos según pasan los días). La ducha no le hace gracia; las latas, muchísima.
create or replace function tp_mascota_gente(p_m int) returns table(player_id int, n int, carino int, estilo text)
language sql stable security definer set search_path = public as $$
  select player_id, count(*)::int,
    round(sum(case split_part(what, ':', 1) when 'propia' then 6 when 'lata' then 5 when 'calma' then 5 when 'pasear' then 4 when 'jugar' then 4 when 'comer' then 3 when 'guerra' then 3 when 'cuarto' then 2 when 'musica' then 2 else 1 end
      * power(0.94, extract(epoch from now() - at) / 86400)))::int,
    mode() within group (order by split_part(what, ':', 1)) filter (where what not in ('propia', 'calma'))
  from mascota_mov where mascota = p_m and player_id is not null and what not like 'lio:%' group by player_id
$$;

-- Empieza una trastada: le quita algo a alguien, con más papeletas para quien menos la trata
create or replace function tp_mascota_lia(p_m int) returns void
language plpgsql security definer set search_path = public as $$
declare quien int; que text;
begin
  select p.id into quien from players p left join tp_mascota_gente(p_m) g on g.player_id = p.id
    where not p.hidden and p.id is distinct from (select lio_victima from mascota where id = p_m) order by random() * (4 + coalesce(g.carino, 0)) limit 1;
  select x into que from unnest(array['logo', 'menu', 'torcida', 'huellas', 'nombre']) x
    where 'lio:' || x is distinct from (select what from mascota_mov where mascota = p_m and what like 'lio:%' order by id desc limit 1) order by random() limit 1;
  update mascota set lio = que, lio_victima = quien, lio_at = now(), cafre = 0 where id = p_m;
  insert into mascota_mov(mascota, player_id, what) values (p_m, quien, 'lio:' || que);
end $$;
-- Ni durmiendo ni alrededor de la gala
create or replace function tp_mascota_puede_liar(m mascota) returns boolean language sql stable security definer set search_path = public as $$
  select m.lio is null and m.cafre >= 100 and not tp_mascota_duerme() and (m.id = 2 or (now() at time zone 'Europe/Madrid')::time not between '20:30' and '22:30')
$$;

create or replace function tp_mascota_json(p_id int, m mascota) returns json
language sql stable security definer set search_path = public set jit = off as $$
  with hoy as (select * from mascota_mov where mascota = m.id and player_id = p_id and at > now() - interval '26 hours' and tp_dia(at) = tp_today() and what not like 'lio:%'),
  calman as (select c.player_id, c.id from mascota_mov c where c.mascota = m.id and c.what = 'calma' and m.lio is not null and c.at >= m.lio_at)
  select json_build_object('on', true, 'now', now(), 'nombre', m.nombre, 'bicho', m.bicho,
    'comida', round(m.comida), 'limpia', round(m.limpia), 'cuarto', round(m.cuarto), 'marcha', round(m.marcha), 'cafre', round(m.cafre),
    'duerme', tp_mascota_duerme(), 'turbo', coalesce(m.turbo_at > now() - interval '1 hour', false),
    'ratos', greatest(0, 8 - (select count(*) from hoy where what not in ('propia', 'calma'))), 'propia', not exists (select 1 from hoy where what = 'propia'),
    'total', (select count(*) from mascota_mov where mascota = m.id and what not like 'lio:%'),
    'lio', case when m.lio is not null then json_build_object('que', m.lio, 'de', (select name from players where id = m.lio_victima), 'hasta', m.lio_at + interval '2 hours',
      'faltan', greatest(0, 3 - (select count(*) from calman)), 'calman', (select coalesce(json_agg(p.name order by c.id), '[]'::json) from calman c join players p on p.id = c.player_id), 'yo', exists (select 1 from calman where player_id = p_id)) end,
    'botin', (select coalesce(json_agg(x.name order by x.id desc), '[]'::json) from (select max(v.id) as id, p.name from mascota_mov v join players p on p.id = v.player_id where v.mascota = m.id and v.what like 'lio:%' group by p.name order by 1 desc limit 4) x),
    'diario', (select coalesce(json_agg(json_build_object('id', x.id, 'who', p.name, 'what', x.what, 'v', x.v, 'at', x.at) order by x.id desc), '[]'::json)
      from (select * from mascota_mov where mascota = m.id order by id desc limit 14) x left join players p on p.id = x.player_id),
    'gente', (select coalesce(json_agg(json_build_object('id', p.id, 'name', p.name, 'emoji', p.emoji, 'n', coalesce(g.n, 0), 'carino', coalesce(g.carino, 0), 'estilo', g.estilo) order by coalesce(g.carino, 0) desc, p.name), '[]'::json)
      from players p left join tp_mascota_gente(m.id) g on g.player_id = p.id where (m.id = 2 and p.id = p_id) or not p.hidden))
$$;

create or replace function get_mascota(p_id int, p_pin text) returns json
language plpgsql security definer set search_path = public as $$
declare n int; m mascota;
begin
  perform tp_auth(p_id, p_pin);
  n := tp_mascota_de(p_id);
  if n is null then return json_build_object('on', false); end if;
  select * into m from mascota where id = n;
  m := tp_mascota_ve(m);
  -- Solo se escribe si le toca liarla; si otra persona la está tocando en este instante, no se espera: ya la liará en la siguiente
  if tp_mascota_puede_liar(m) then
    perform 1 from mascota where id = n for update skip locked;
    if found then
      select * into m from mascota where id = n;
      m := tp_mascota_ve(m);
      if tp_mascota_puede_liar(m) then
        update mascota set (at, comida, limpia, cuarto, marcha) = (now(), m.comida, m.limpia, m.cuarto, m.marcha) where id = n;
        perform tp_mascota_lia(n);
        select * into m from mascota where id = n;
      end if;
    end if;
  end if;
  return tp_mascota_json(p_id, m);
end $$;

-- Un rato con ella. p_que: comer:heno|turron|calcetin, duchar, cuarto, jugar, pasear:corta|suelta:0-5 (a quién se encuentra), lata, musica, guerra, propia (el gesto de cada uno) o calma
create or replace function cuidar_mascota(p_id int, p_pin text, p_que text) returns json
language plpgsql security definer set search_path = public as $$
declare n int; m mascota; k text := split_part(p_que, ':', 1); mal boolean; f real; val int; quiere int; j json;
begin
  perform tp_auth(p_id, p_pin);
  n := tp_mascota_de(p_id);
  if n is null then raise exception 'Todavía no ha llegado'; end if;
  if p_que is null or p_que !~ '^(comer:(heno|turron|calcetin)|pasear:(corta|suelta):[0-5]|duchar|cuarto|jugar|lata|musica|guerra|propia|calma)$' then raise exception 'Eso no se le puede hacer'; end if;
  select * into m from mascota where id = n for update;
  m := tp_mascota_ve(m);
  j := tp_mascota_json(p_id, m);
  if tp_mascota_duerme() then raise exception 'Está durmiendo hasta las 8:00. Ni se te ocurra.'; end if;
  if k = 'calma' then
    if m.lio is null then raise exception 'Ya está tranquila. Más o menos.'; end if;
    if (j->'lio'->>'yo')::boolean then raise exception 'Tú ya lo has intentado. Tiene que venir otra persona.'; end if;
    insert into mascota_mov(mascota, player_id, what, v) values (n, p_id, 'calma', floor(random() * 3)) returning v into val;
    -- en «Modo pruebas» no hay más gente: se calma a la primera
    if (j->'lio'->>'faltan')::int <= 1 or n = 2 then m.lio := null; m.cafre := 0; end if;
  else
    if m.lio is not null then raise exception 'Ahora mismo no atiende a razones. Hay que calmarla.'; end if;
    if k = 'propia' then
      if not (j->>'propia')::boolean then raise exception 'Lo tuyo, una vez al día'; end if;
    elsif (j->>'ratos')::int <= 0 then raise exception 'Por hoy ya habéis tenido bastante los dos. Mañana más.'; end if;
    if k = 'lata' and (j->>'turbo')::boolean then raise exception 'Aún le dura la última lata. Mírale los ojos.'; end if;
    if (k = 'comer' and m.comida >= 92) or (k = 'duchar' and m.limpia >= 92) or (k = 'cuarto' and m.cuarto >= 92) then
      raise exception '%', case k when 'comer' then 'No le cabe nada más. Y mira que lo ha intentado.' when 'duchar' then 'Está limpia. Si la mojas otra vez, encoge.' else 'El cuarto está perfecto. Le está dando ansiedad.' end; end if;
    -- cuanto más la quiere alguien, menos se le rebela; pero nunca se porta bien del todo
    select coalesce(max(carino), 0) into quiere from tp_mascota_gente(n) where player_id = p_id;
    mal := random() < greatest(0.25, least(0.75, 0.4 + m.cafre / 300 - quiere / 400.0));
    f := case when mal then 0.5 else 1 end;
    if k = 'comer' then m.comida := m.comida + 28 * f; if p_que = 'comer:calcetin' then m.cafre := m.cafre + 4; end if;
    elsif k = 'duchar' then m.limpia := m.limpia + 45 * f;
    elsif k = 'cuarto' then m.cuarto := m.cuarto + 40 * f;
    elsif k = 'jugar' then m.marcha := m.marcha + 26 * f; m.cuarto := m.cuarto - 4;
    elsif p_que like 'pasear:corta%' then m.marcha := m.marcha + 30 * f;
    elsif p_que like 'pasear:suelta%' then m.marcha := m.marcha + 45; m.limpia := m.limpia - 8; m.cafre := m.cafre + 8;
    elsif k = 'lata' then m.marcha := m.marcha + 30; m.turbo_at := now(); m.cafre := m.cafre + 16;
    elsif k = 'musica' then m.marcha := m.marcha + 15; m.cafre := m.cafre + 12;
    elsif k = 'guerra' then m.marcha := m.marcha + 25; m.cuarto := m.cuarto - 30; m.cafre := m.cafre + 10;
    elsif k = 'propia' then m.marcha := m.marcha + 12 * f; m.comida := m.comida + 6; end if;
    if k in ('comer', 'duchar', 'cuarto', 'jugar', 'pasear', 'propia') then m.cafre := m.cafre + case when mal then 2 else -4 end; end if;
    val := floor(random() * 3) + case when mal then 3 else 0 end;
    insert into mascota_mov(mascota, player_id, what, v) values (n, p_id, p_que, val);
  end if;
  update mascota set at = now(), comida = greatest(0, least(100, m.comida)), limpia = greatest(0, least(100, m.limpia)), cuarto = greatest(0, least(100, m.cuarto)),
    marcha = greatest(0, least(100, m.marcha)), cafre = greatest(0, least(100, m.cafre)), turbo_at = m.turbo_at, lio = m.lio where id = n returning * into m;
  if tp_mascota_puede_liar(m) then perform tp_mascota_lia(n); select * into m from mascota where id = n; end if;
  return (tp_mascota_json(p_id, m)::jsonb || jsonb_build_object('v', val))::json;
end $$;

revoke all on function tp_vela(timestamptz), tp_mascota_duerme(), tp_mascota_de(int), tp_mascota_ve(mascota), tp_mascota_gente(int), tp_mascota_lia(int), tp_mascota_puede_liar(mascota), tp_mascota_json(int, mascota) from public, anon, authenticated;
revoke all on function get_mascota(int, text), cuidar_mascota(int, text, text) from public;
grant execute on function get_mascota(int, text), cuidar_mascota(int, text, text) to anon, authenticated;

-- get_mascota viaja con las demás lecturas al abrir la app. Se añade a la lista que haya en ese momento, sin pisar lo que hayan puesto otros.
do $do$
declare d text := pg_get_functiondef('get_varios(int,text,text[])'::regprocedure);
begin
  if d like '%''get_mascota''%' then return; end if;
  if d not like '%''get_casino''%' then raise exception 'get_varios ha cambiado: añade get_mascota a mano'; end if;
  execute replace(d, '''get_casino''', '''get_casino'', ''get_mascota''');
end $do$;
