-- La frase del día (Miguel, 23-dic): cada uno completa la misma frase hasta que se cierran los juegos, se vota sin nombres
-- en la hora de hype y los autores se descubren en la gala. Da piñitas, nunca puntos de la liga.
-- Solo añade tablas y funciones, y nada de aquí borra filas (quitar la frase la deja vacía): no toca partidas, puntos ni mensajes, ni redefine nada del casino.
-- El repositorio es público: las frases NO van aquí, se cargan a mano en la tabla. Un día sin frase no enseña nada.
-- Quitar la de un día sin borrar nada: update frases set active = false where day = '…';
create table if not exists frases (
  day date primary key references days on delete cascade,
  text text not null check (text like '%\_\_\_%'), -- el hueco se escribe ____
  active boolean not null default true,
  paid_at timestamptz -- cuándo se repartieron las piñitas
);
create table if not exists frase_answers (
  id uuid primary key default gen_random_uuid(), -- al azar: un número seguido diría quién escribió primero
  day date not null references frases on delete cascade,
  player_id int not null references players on delete cascade,
  body text check (length(body) between 1 and 90), -- null: la ha quitado
  updated_at timestamptz not null default now(),
  unique (day, player_id)
);
create table if not exists frase_votes (
  day date not null references frases on delete cascade,
  player_id int not null references players on delete cascade,
  answers uuid[] not null, -- sus favoritas; cambiar de idea sustituye la lista entera
  updated_at timestamptz not null default now(),
  primary key (day, player_id)
);
alter table frases enable row level security;
alter table frase_answers enable row level security;
alter table frase_votes enable row level security;
revoke all on frases, frase_answers, frase_votes from anon, authenticated;

-- Día abierto con frase. Los que no tienen hora de hype (el 2 de enero) no pueden votarse, así que tampoco salen.
create or replace function tp_frase_day() returns days
language sql stable security definer set search_path = public as $$
  select d.* from days d join frases f on f.day = d.day and f.active
  where d.day = tp_today() and d.counts and now() < d.reveal_at and tp_cierre(d.day, d.reveal_at) < d.reveal_at
$$;

-- Con menos de 3 respuestas no hay votación. Cuantas más haya, más favoritas se eligen (de 1 a 3).
create or replace function tp_frase_max(p_n int) returns int language sql immutable as $$
  select case when p_n < 3 then 0 else least(3, (p_n - 1) / 2) end
$$;

-- Votos y puesto de cada respuesta de un día. Los empates comparten puesto (y premio); sin votos no hay puesto.
create or replace function tp_frase_puestos(p_day date) returns table(answer_id uuid, player_id int, votes int, place int)
language sql stable security definer set search_path = public as $$
  with v as (select a.id, a.player_id, (select count(*) from frase_votes x where x.day = a.day and a.id = any(x.answers))::int as n from frase_answers a where a.day = p_day and a.body is not null)
  select v.id, v.player_id, v.n, case when v.n > 0 then (1 + (select count(*) from v w where w.n > v.n))::int end from v
$$;

-- Reparto: 10 por escribir, 5 por votar y 50, 25 y 10 para las tres más votadas. Se hace solo, una vez, cuando alguien entra tras la gala.
create or replace function tp_frase_pagar() returns void
language plpgsql volatile security definer set search_path = public as $$
declare f date;
begin
  for f in select x.day from frases x join days d on d.day = x.day where x.active and x.paid_at is null and now() >= d.reveal_at order by x.day loop
    update frases set paid_at = now() where day = f and paid_at is null;
    if not found then continue; end if; -- lo acaba de pagar otra persona que ha entrado a la vez
    insert into casino_mov(player_id, what, amount, detail)
      select z.player_id, 'frase', sum(z.n)::int, jsonb_build_object('day', f, 'place', max(z.place))
      from (
        select p.player_id, 10 + coalesce((array[50, 25, 10])[p.place], 0) as n, p.place from tp_frase_puestos(f) p
        union all
        select v.player_id, 5, null::int from frase_votes v where v.day = f and cardinality(v.answers) > 0
      ) z group by z.player_id;
  end loop;
end $$;

create or replace function get_frase(p_id int, p_pin text) returns json
language plpgsql volatile security definer set search_path = public as $$
declare d days; cierre timestamptz; n int; hoy json;
begin
  perform tp_auth(p_id, p_pin);
  perform tp_frase_pagar();
  d := tp_frase_day();
  if d.day is not null then
    cierre := tp_cierre(d.day, d.reveal_at);
    select count(*) into n from frase_answers where day = d.day and body is not null;
    hoy := json_build_object('day', d.day, 'text', (select text from frases where day = d.day), 'close_at', cierre, 'reveal_at', d.reveal_at, 'n', n,
      'mine', (select body from frase_answers where day = d.day and player_id = p_id),
      'vota', now() >= cierre,
      'max', case when now() >= cierre then tp_frase_max(n) end,
      -- durante la votación: textos sin nombre y en un orden distinto para cada persona
      'answers', case when now() >= cierre then (select coalesce(json_agg(json_build_object('id', id, 'body', body, 'mine', player_id = p_id) order by md5(id::text || p_id)), '[]'::json) from frase_answers where day = d.day and body is not null) end,
      'votes', coalesce((select to_json(v.answers) from frase_votes v where v.day = d.day and v.player_id = p_id), '[]'::json));
  end if;
  return json_build_object('on', hoy is not null or exists (select 1 from frase_answers where body is not null), 'today', hoy,
    'past', (select coalesce(json_agg(json_build_object('day', f.day, 'text', f.text,
        'gana', (select m.amount from casino_mov m where m.player_id = p_id and m.what = 'frase' and m.detail->>'day' = f.day::text),
        'answers', (select json_agg(json_build_object('name', p.name, 'emoji', p.emoji, 'body', a.body, 'votes', r.votes, 'place', r.place) order by r.votes desc, p.name)
                    from tp_frase_puestos(f.day) r join frase_answers a on a.id = r.answer_id join players p on p.id = a.player_id)
      ) order by f.day desc), '[]'::json)
      from frases f join days x on x.day = f.day where f.active and now() >= x.reveal_at and exists (select 1 from frase_answers a where a.day = f.day and a.body is not null)));
end $$;

-- Escribirla, cambiarla o quitarla (texto vacío) mientras los juegos estén abiertos
create or replace function save_frase(p_id int, p_pin text, p_text text) returns void
language plpgsql volatile security definer set search_path = public as $$
declare d days := tp_frase_day(); me players; t text := btrim(regexp_replace(coalesce(p_text, ''), '\s+', ' ', 'g'));
begin
  me := tp_auth(p_id, p_pin);
  if me.hidden then raise exception 'En Modo pruebas no se puede escribir la frase'; end if;
  if d.day is null then raise exception 'Hoy no hay frase'; end if;
  if now() >= tp_cierre(d.day, d.reveal_at) then raise exception 'La frase de hoy ya se ha cerrado. Ahora toca votar.'; end if;
  if length(t) > 90 then raise exception 'Máximo 90 letras'; end if;
  insert into frase_answers(day, player_id, body) values (d.day, p_id, nullif(t, '')) on conflict (day, player_id) do update set body = excluded.body, updated_at = now();
end $$;

-- Las favoritas de una persona, todas de una vez. Se pueden cambiar hasta la gala.
create or replace function vote_frase(p_id int, p_pin text, p_answers uuid[]) returns void
language plpgsql volatile security definer set search_path = public as $$
declare d days := tp_frase_day(); me players; ids uuid[]; tope int;
begin
  me := tp_auth(p_id, p_pin);
  if me.hidden then raise exception 'En Modo pruebas no se puede votar'; end if;
  if d.day is null then raise exception 'La votación ya se ha cerrado'; end if;
  if now() < tp_cierre(d.day, d.reveal_at) then raise exception 'Se vota a partir de las %', to_char(tp_cierre(d.day, d.reveal_at) at time zone 'Europe/Madrid', 'HH24:MI'); end if;
  select coalesce(array_agg(distinct x), '{}') into ids from unnest(p_answers) x;
  select tp_frase_max(count(*)::int) into tope from frase_answers where day = d.day and body is not null;
  if cardinality(ids) > tope then raise exception 'Puedes elegir % como mucho', tope; end if;
  if exists (select 1 from unnest(ids) x left join frase_answers a on a.id = x and a.day = d.day and a.body is not null where a.id is null) then raise exception 'Esa frase no es de hoy'; end if;
  if exists (select 1 from frase_answers where id = any(ids) and player_id = p_id) then raise exception 'No vale votar la tuya'; end if;
  insert into frase_votes(day, player_id, answers) values (d.day, p_id, ids) on conflict (day, player_id) do update set answers = excluded.answers, updated_at = now();
end $$;

revoke all on function tp_frase_day(), tp_frase_max(int), tp_frase_puestos(date), tp_frase_pagar(),
  get_frase(int, text), save_frase(int, text, text), vote_frase(int, text, uuid[]) from public, anon, authenticated;
grant execute on function get_frase(int, text), save_frase(int, text, text), vote_frase(int, text, uuid[]) to anon, authenticated;
