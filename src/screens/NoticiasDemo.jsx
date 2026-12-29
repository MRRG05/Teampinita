import { useState } from 'react'
import { enEnsayo } from '../casino'
import { rawCtx } from '../games/sfx'
import { pinaBoca, pinaCabeza, pinaCuerpo } from '../noticiasArt'
import { fmtEse } from '../util'
import Noticias from './Noticias'

// Ensayo de PiñaNews con una jornada inventada: /?noticias=1. Dos ediciones: con lo que hay ahora en la app y con la Piñampions. No guarda nada.
const NOMBRES = ['Miguel', 'Alvarito', 'Andrea Zapico', 'Antonio', 'Carmen', 'Claudia', 'Cristi', 'Esther', 'Mabel', 'Mario', 'Michel', 'Paula', 'Pablo', 'Camille']
const gente = NOMBRES.map((name, i) => ({ id: i + 1, name, emoji: '🎄' }))
const jornada = (day, title, title2, orden) => ({ day, title, title2, trivia: [{}, {}, {}], results: orden.map((id, i) => ({ name: NOMBRES[id - 1], emoji: '🎄', played: true, played2: true, q_pts: i % 5 === 0 ? 6 : 2, total: Math.max(5, 56 - i * 4 - (i % 3)) })) })
const days = [jornada('2026-12-26', 'Equipaje perdido', 'Defensa del Polo Norte', [12, 8, 5, 2, 9, 13, 3, 6, 1, 14, 10, 4, 7, 11]), jornada('2026-12-25', 'El paritorio', 'Santa Bros', [5, 3, 12, 10, 1, 2, 6, 8, 11, 4, 9, 14, 13, 7]), jornada('2026-12-24', 'La botica', 'Regalo Express', [3, 5, 9, 12, 7, 2, 10, 14, 1, 13, 8, 6, 11, 4])]
const comodines = [{ name: 'Carmen', points: 12, gala: '2026-12-26' }]
const ranking = gente.map((p) => ({ ...p, wins: 0, total: (p.name === 'Carmen' ? 12 : 0) + days.reduce((a, d) => a + d.results.find((r) => r.name === p.name).total, 0) })).sort((a, b) => b.total - a.total)
const casino = {
  puesto: 31240, veces: 912, gente: 11, golpe: { who: 13, juego: 'traga', n: 320 }, bote: [{ who: 8, n: 1240 }], olfato: null,
  mesas: [['blackjack', 402, 15120], ['ruleta', 281, 9860], ['traga', 122, 3100], ['poker', 74, 2230], ['bingo', 33, 930]].map(([juego, veces, puesto]) => ({ juego, veces, puesto, gente: 7 })),
  neto: [[8, 1105, 'ruleta'], [13, 410, 'traga'], [2, 96, 'poker'], [5, -40, 'bingo'], [4, -212, 'ruleta'], [10, -488, 'blackjack']].map(([who, n, en]) => ({ who, n, veces: 40, en })),
}
const salon = { sudoku: [[9, 493], [11, 534], [3, 825]].map(([who, secs], i) => ({ who, secs, puesto: i + 1 })), dosmil: { who: 4, n: 60552, ficha: 4096, record: true }, ajedrez: [{ a: 2, b: 7, tablas: false }] }
const gp = { podio: [14, 9, 4], bote: 400, para: [5, 12] }
const EDICIONES = {
  ahora: { salon, casino, deportes: { apuestas: 31, gente: 8, top: { who: 6, n: 185, aciertos: 3 }, gp } },
  completa: { salon, casino, deportes: { apuestas: 58, gente: 12, top: { who: 6, n: 240, aciertos: 5 }, gp, furbo: { copa: 11, liga: 3, final: [11, 7], marcador: [3, 2], pichichi: { who: 7, n: 9 }, clubes: gente.map((p) => p.id) } } },
}

export default function NoticiasDemo({ datos }) { // datos: otra jornada, para enseñar un ensayo con otras cifras
  const [ver, setVer] = useState(null)
  const x = datos || { n: { dia: '2026-12-26', sale: '2026-12-26T22:30:00+01:00', gente }, b: { days, ranking, revealed_days: 3, bonuses: [], comodines }, ediciones: EDICIONES }
  useState(enEnsayo)
  return (
    <div className="app"><main style={{ paddingTop: 18 }}>
      <button className="panel nt-hoy" onClick={() => { rawCtx(); setVer('ahora') }}>
        <span aria-hidden="true">{[pinaCuerpo(), pinaCabeza('alegre'), pinaBoca('poco')].map((s) => <img key={s} src={s} alt="" />)}</span>
        <span><b>PIÑA<i>NEWS</i><em>Nuevo</em></b><small>Lo del {fmtEse(x.n.dia)}, con la Señorita Piña</small></span><u aria-hidden="true">▶</u>
      </button>
      <div className="panel">
        <h3>🧪 Ensayo de PiñaNews</h3>
        <p>{datos ? 'La tarjeta de arriba es la que saldría en «Hoy», con la edición de verdad de esa jornada.' : 'La tarjeta de arriba es la que saldría en «Hoy». Los datos son inventados.'} No se guarda nada.</p>
        <button className="btn primary big" onClick={() => { rawCtx(); setVer('completa') }}>Con la Piñampions</button>
        <p className="hint">{datos ? 'Aquí los deportes son inventados: es como quedaría cuando el torneo esté en marcha.' : 'Como quedaría cuando el torneo esté en marcha.'} Toca a la derecha para adelantar, a la izquierda para volver y deja el dedo puesto para parar.</p>
      </div>
      {ver && <Noticias key={ver} n={{ ...x.n, datos: x.ediciones[ver] }} b={x.b} me={{ id: 1, name: 'Miguel', emoji: '🎄' }} onClose={() => setVer(null)} goWall={() => setVer(null)} />}
    </main></div>
  )
}
