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

## Casino Piñita
Apuestas, ruleta, retos y tienda con piñitas, monedas de mentira que no dan puntos ni ventaja en la liga (`supabase/017_casino.sql`, `src/casino.js`, `src/screens/Casino.jsx`). Solo aparece si existe la clave `casino` en `app_config` (primer día por el que se puede apostar). Ensayo sin guardar nada: `/?casino=1`.

Volver a jugar en el Salón a juegos de días ya cerrados da piñitas (`supabase/021_salon.sql`, `033_salon_300.sql`): 30 por partida y 300 al día como mucho. Se guarda en `salon_plays`, aparte de `attempts`, así que no toca la liga.

Ranking de cada juego (`supabase/031_marcas.sql`, `src/screens/Marcas.jsx`): en Histórico › Por juego sale la mejor marca de cada uno en los juegos ya cerrados, juntando `attempts` y `salon_plays`. Las partidas del Salón se guardan siempre, aunque ya se tenga el tope de piñitas. No da puntos.

«¿Quién es más probable que…?» (`supabase/025_quien.sql`, `src/screens/Quien.jsx`): cada día, una pregunta en la sala de apuestas. Votar da 5 piñitas y se puede apostar hasta 50 a quién saldrá, al triple. Se destapa al cerrarse los juegos y nunca se dice quién ha votado a quién. Solo aparece los días que tienen pregunta en `quien_days`; las preguntas no están en el repo para no destriparlas.

Rasca y gana gratis (`supabase/026_rasca.sql`, `src/screens/Rasca.jsx`): 3 boletos al día, desde el día que diga la clave `rasca` de `app_config`. Con menos de 20 piñitas toca siempre (de 30 a 100); con más, 6 de cada 10 veces (de 10 a 100). Las monedas para rascar (`supabase/028_monedas.sql`, `src/screens/Lamina.jsx`) se compran en la tienda y solo cambian el dibujo.

Tragaperras (`supabase/027_tragaperras.sql`, `src/screens/Tragaperras.jsx`): 25 tiradas al día de 5, 10 o 20 piñitas, desde el día que diga la clave `tragaperras` de `app_config`. Tres piñas pagan 50 veces lo apostado; de media devuelve 114 de cada 100 (`034_tragaperras_25.sql`). Los premios están en `TRAGA` (`src/casino.js`) y en `tp_traga_paga`: si se cambian, en los dos sitios.

Sala de póker en directo (`supabase/018_poker.sql`, `src/poker.js`, `src/screens/Poker.jsx`): Texas Hold'em de 2 a 8 por mesa. Las cartas tapadas solo salen del servidor para su dueño y las mesas avanzan cuando alguien las mira, sin procesos de fondo. Va aparte del resto del casino: solo aparece si existe la clave `poker` en `app_config`. Cada mesa tiene sus plazas, sus segundos por turno y, si hace falta, hora de abrir y de cerrar (`supabase/042_gran_mesa.sql`): la Gran Mesa Piñita es de 14. `src/pokerDemo.js` es la mesa de mentira del ensayo y `src/screens/pokerFx.js`, las animaciones: comparan cada foto de la mesa con la anterior y no mandan nada al servidor.

Muñeco a medida (`supabase/022_munecos.sql`, `src/muneco.js`, `src/screens/Editor.jsx`): cada uno cambia el pelo, los adornos, la cara y la ropa del suyo desde «Yo» o la tienda. Los dibujos están en `muneco.js` y los precios en la base de datos; una pieza sin precio sale a oscuras y con candado, y se estrena con `insert into shop_items(id, kind, price) values ('comp-halo', 'comp', 60)`. Quien no ha tocado nada sigue saliendo con su archivo de `src/assets/caras`. Ensayo sin guardar nada: `/?muneco=1`.

## La mascota
Una para los catorce (`supabase/055_mascota.sql`, `src/mascota.js`, `src/screens/Mascota.jsx`). Hay que darle de comer, ducharla, sacarla, jugar con ella y arreglarle el cuarto; también se le pueden dar bebidas energéticas. Coge cariño a quien más la trata y cada persona tiene un gesto propio. Cuando se le llena la mala leche «la lía»: le quita algo a alguien y se nota en la cabecera y el menú de la app (solo dibujo) hasta que la calman tres personas o pasan 2 horas. No da puntos ni piñitas ni escribe en el muro. Aparece a la hora que diga la clave `mascota` de `app_config`; antes solo la ve «Modo pruebas», que tiene la suya aparte. Sus valores no se actualizan con ningún proceso: se calculan al leer. `get_mascota` viaja dentro de `get_varios`, así que no añade peticiones al abrir. El animal y todo lo que dice están en `src/bichos`; para cambiarlo, otro archivo allí y la columna `bicho`. El nombre es la columna `nombre`. Ensayo sin guardar nada: `/?mascota=1`.
