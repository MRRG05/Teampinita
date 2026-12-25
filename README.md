# Team Piñita · Liga Navideña 🎄

App web instalable (PWA) para la liga de minijuegos del grupo: un minijuego al día del 21 al 26 de diciembre, pregunta del día, ranking con podio, histórico, muro de piques y panel de admin.

- Frontend: React + Vite (`npm install`, `npm run dev`, `npm run build`).
- Backend: Supabase (proyecto `team-pinita`). Todo pasa por funciones RPC en `supabase/*.sql`; las tablas están cerradas al público.
- Publicación: Vercel (importar el repositorio, sin configuración extra).
- Demo de cada juego sin guardar nada: `/?demo=reflejos|memoria|punteria|palabras|mates|atrapa`.
- Trofeos (`src/trofeos.js`, `supabase/016_trofeos.sql`): se calculan a partir de partidas y muro, sin dar puntos. Ensayo con datos inventados: `/?trofeos=1`.

## Puntos
Cada día: 1º 30 · 2º 20 · 3º 15 · 4º 12 · 5º 10 · 6º 9 … hasta 1. +2 por jugar, +5 por acertar la pregunta. Vale el mejor de 3 intentos (si una partida se corta, se devuelve el intento, una vez por juego y día); hay 1 partida de prueba que no cuenta. Los juegos y el trivial se cierran a las 21:00; a las 22:00 se revelan los resultados y se abre el día siguiente (el 2 de enero, cierre y resultados a las 13:00). El 23 de diciembre fue la única jornada con cierre a las 23:00 y gala a las 00:00.

El **día de juego** no es el del calendario: el 25 empieza el 24 a las 22:00. En la base de datos, `tp_dia(momento)`, `tp_abre(día)` y `tp_today()` (`supabase/030_horario_22.sql`); en la app, `diaJuego()` (`src/util.js`). Usarlas siempre que algo vaya «por días».

## Lecturas agrupadas
Lo que la app pide casi a la vez viaja en una sola petición, `get_varios(id, pin, lista)` (`supabase/041_carga_ligera.sql`). En `src/api.js`, las lecturas van con `leer('get_…')` y lo que guarda algo, con `guardar(…)`. Una lectura nueva sin más datos que id y pin hay que añadirla también a la lista de `get_varios`; si no, la app recibe «Error de conexión» cuando se pide junto a otras.

## Hora de hype y ranking provisional
Con `supabase/020_hora_hype.sql` y dos claves en `app_config`: `cierre` (primer día que se cierra una hora antes de la gala) y `cortes` (horas a las que se actualiza el ranking, `12:00,16:00,18:00`). Del cierre a la gala el ranking se tapa y «Hoy» enseña la pista del día siguiente y el vídeo del malo: `public/serie/<día>.mp4` (720x1280, unos 4 MB) con su carátula `<día>.jpg`. Si no hay archivo de ese día, no sale nada.

Todos los vídeos ya estrenados se guardan en el Salón, en el cine (`src/screens/Cine.jsx`): cada uno aparece a las 21:00 de su día (el del 2-ene, a las 13:00), aunque el archivo se suba antes. El título se añade en `TITULOS` después del estreno. Ensayo: `/?cine=1`.

## Casino Piñita
Apuestas, ruleta, retos y tienda con piñitas, monedas de mentira que no dan puntos ni ventaja en la liga (`supabase/017_casino.sql`, `src/casino.js`, `src/screens/Casino.jsx`). Solo aparece si existe la clave `casino` en `app_config` (primer día por el que se puede apostar). Ensayo sin guardar nada: `/?casino=1`.

Volver a jugar en el Salón a juegos de días ya cerrados da piñitas (`supabase/021_salon.sql`, `033_salon_300.sql`): 30 por partida y 300 al día como mucho. Se guarda en `salon_plays`, aparte de `attempts`, así que no toca la liga.

Ranking de cada juego (`supabase/031_marcas.sql`, `src/screens/Marcas.jsx`): en Histórico › Por juego sale la mejor marca de cada uno en los juegos ya cerrados, juntando `attempts` y `salon_plays`. Las partidas del Salón se guardan siempre, aunque ya se tenga el tope de piñitas. No da puntos.

«¿Quién es más probable que…?» (`supabase/025_quien.sql`, `src/screens/Quien.jsx`): cada día, una pregunta en la sala de apuestas. Votar da 5 piñitas y se puede apostar hasta 50 a quién saldrá, al triple. Se destapa al cerrarse los juegos y nunca se dice quién ha votado a quién. Solo aparece los días que tienen pregunta en `quien_days`; las preguntas no están en el repo para no destriparlas.

Rasca y gana gratis (`supabase/026_rasca.sql`, `src/screens/Rasca.jsx`): 3 boletos al día, desde el día que diga la clave `rasca` de `app_config`. Con menos de 20 piñitas toca siempre (de 30 a 100); con más, 6 de cada 10 veces (de 10 a 100). Las monedas para rascar (`supabase/028_monedas.sql`, `src/screens/Lamina.jsx`) se compran en la tienda y solo cambian el dibujo.

Tragaperras (`supabase/027_tragaperras.sql`, `src/screens/Tragaperras.jsx`): 25 tiradas al día de 5, 10 o 20 piñitas, desde el día que diga la clave `tragaperras` de `app_config`. Tres piñas pagan 50 veces lo apostado; de media devuelve 114 de cada 100 (`034_tragaperras_25.sql`). Los premios están en `TRAGA` (`src/casino.js`) y en `tp_traga_paga`: si se cambian, en los dos sitios.

Sala de póker en directo (`supabase/018_poker.sql`, `src/poker.js`, `src/screens/Poker.jsx`): Texas Hold'em de 2 a 8 por mesa. Las cartas tapadas solo salen del servidor para su dueño y las mesas avanzan cuando alguien las mira, sin procesos de fondo. Va aparte del resto del casino: solo aparece si existe la clave `poker` en `app_config`. Cada mesa tiene sus plazas, sus segundos por turno y, si hace falta, hora de abrir y de cerrar (`supabase/042_gran_mesa.sql`): la Gran Mesa Piñita es de 14. `src/pokerDemo.js` es la mesa de mentira del ensayo y `src/screens/pokerFx.js`, las animaciones: comparan cada foto de la mesa con la anterior y no mandan nada al servidor.

Mesa de blackjack (`supabase/065_blackjack.sql`, `src/blackjack.js`, `src/screens/Blackjack.jsx`): todo el grupo a la vez contra la banca, de 5 a 100 piñitas por ronda. Nadie espera turno y la mesa avanza cuando alguien la mira, sin procesos de fondo. Cada carta sale de una baraja entera, así que contar cartas no sirve; jugando perfecto vuelven 99,3 de cada 100. Se abre a la hora que diga la clave `blackjack` de `app_config` (antes, solo la ve «Modo pruebas», en una mesa aparte). El marcador del día (quién gana más, rachas y mejor ronda) va en `bj_gente`, de seis a seis de la mañana, y se pone a cero solo. Ensayo sin guardar nada: `/?blackjack=1` (y `&gente=13` para verla llena).

Carreras con apuestas (`supabase/060_carreras.sql`, `src/carreras.js`, `src/screens/Carreras.jsx`): cada 3 minutos sale una, de renos (`hipodromoArt.js`) o de coches (`circuitoArt.js`) por turnos. Solo aparecen desde el momento que diga la clave `carreras` de `app_config`; antes las ve «Modo pruebas». No hay procesos de fondo ni una fila por carrera: quién corre, las cuotas y el orden de llegada salen de una semilla secreta y del número de carrera, y el orden no se manda hasta que se cierran las apuestas. Con él y la hora del servidor, cada móvil dibuja la misma carrera con unas 4 consultas por carrera. Las cuotas son justas (1 / probabilidad, sin parte para la casa) y las 15 primeras apuestas de cada persona al día pagan un 10 % más: así compensa apostar un poco, pero no repetir sin parar. La carrera de coches se simula en `src/carrerasCoches.js` (vueltas, boxes e imprevistos, que nunca cambian el orden) sobre los trazados de `src/carrerasPista.js`: seis formas, en espejo o boca abajo, con cuatro ambientes. Se paga con filas `what = 'carrera'` de `casino_mov` cuando alguien mira. Si se cambian los tiempos o el orden de `RENOS`, en los dos sitios. Ensayo sin guardar nada: `/?carreras=1`.

Bingo en directo (`supabase/050_bingo.sql`, `src/bingo.js`, `src/screens/Bingo.jsx`, `src/screens/Bombo.jsx`, `src/bombo3d.js`): solo aparece desde el momento que diga la clave `bingo` de `app_config`; antes lo ve «Modo pruebas», cuyas partidas van aparte. El admin saca el bombo y empieza; cada persona juega con 1 cartón (gratis) o 2, marca a mano y canta línea o bingo con un botón. La app no da ninguna pista: quien no se da cuenta pierde la ocasión y la partida sigue hasta que alguien cante. `bingo_cantar` recibe la hora en que se pulsó, para el bombo tres segundos después y `bg_al_dia` da el veredicto a la hora que toca, lo pida quien lo pida; una falsa alarma son 5 bolas sin cantar. Si salen las 90 y nadie canta bingo, el bote pasa a la siguiente. Los móviles reciben las bolas del próximo minuto y las sacan con la hora del servidor; en juego preguntan cada 2 s largos si ha cambiado algo (`bingo_pulso`, un número). Si se cambia `bg_van`, también `van()` en `src/bingo.js`. Los premios van a `casino_mov` (`what = 'bingo'`). El bombo es de three.js y se carga aparte; sin WebGL sale uno en 2D. La voz son clips de `src/voz`, uno por bola, con los motes de `src/bingoMotes.js`. Ensayo sin guardar nada: `/?bingo=1`.

Muñeco a medida (`supabase/022_munecos.sql`, más rasgos en `066_rasgos.sql`, `src/muneco.js`, `src/screens/Editor.jsx`): cada uno cambia el pelo, los adornos, la cara y la ropa del suyo desde «Yo» o la tienda. Los dibujos están en `muneco.js` y los precios en la base de datos; una pieza sin precio sale a oscuras y con candado, y se estrena con `insert into shop_items(id, kind, price) values ('comp-halo', 'comp', 60)`. Quien no ha tocado nada sigue saliendo con su archivo de `src/assets/caras`. Ensayo sin guardar nada: `/?muneco=1`.

## El impostor
Juego de grupo en el Salón (`supabase/070_impostor.sql`, `src/screens/Impostor.jsx`): todos reciben la misma palabra menos uno o varios, que disimulan; se dan pistas (de viva voz o escritas, si hay alguien en casa) y se vota. No cuenta para la liga ni mueve piñitas. Solo aparece si existe la clave `impostor` en `app_config` (cuándo se abre); antes de esa hora ya se pueden meter palabras. La palabra y los papeles no salen del servidor hasta el final. Las palabras van en la tabla `im_words`, no en el repo. Ensayo sin guardar nada: `/?impostor=1`.
