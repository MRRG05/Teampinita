# Team Piñita · Liga Navideña 🎄

App web instalable (PWA) para la liga de minijuegos del grupo: un minijuego al día del 21 al 26 de diciembre, pregunta del día, ranking con podio, histórico, muro de piques y panel de admin.

- Frontend: React + Vite (`npm install`, `npm run dev`, `npm run build`).
- Backend: Supabase (proyecto `team-pinita`). Todo pasa por funciones RPC en `supabase/*.sql`; las tablas están cerradas al público.
- Publicación: Vercel (importar el repositorio, sin configuración extra).
- Demo de cada juego sin guardar nada: `/?demo=reflejos|memoria|punteria|palabras|mates|atrapa`.
- Trofeos (`src/trofeos.js`, `supabase/016_trofeos.sql`): se calculan a partir de partidas y muro, sin dar puntos. Ensayo con datos inventados: `/?trofeos=1`.

## Puntos
Cada día: 1º 30 · 2º 20 · 3º 15 · 4º 12 · 5º 10 · 6º 9 … hasta 1. +2 por jugar, +5 por acertar la pregunta. Vale el mejor de 3 intentos; hay 1 partida de prueba que no cuenta. Los resultados se revelan a medianoche (el 26 a las 13:00, editable desde Admin).

## Casino Piñita
Apuestas, ruleta, retos y tienda con piñitas, monedas de mentira que no dan puntos ni ventaja en la liga (`supabase/017_casino.sql`, `src/casino.js`, `src/screens/Casino.jsx`). Solo aparece si existe la clave `casino` en `app_config` (primer día por el que se puede apostar). Ensayo sin guardar nada: `/?casino=1`.

Sala de póker en directo (`supabase/018_poker.sql`, `src/poker.js`, `src/screens/Poker.jsx`): Texas Hold'em de 2 a 8 por mesa. Las cartas tapadas solo salen del servidor para su dueño y las mesas avanzan cuando alguien las mira, sin procesos de fondo. Va aparte del resto del casino: solo aparece si existe la clave `poker` en `app_config`. `src/pokerDemo.js` es la mesa de mentira del ensayo.
