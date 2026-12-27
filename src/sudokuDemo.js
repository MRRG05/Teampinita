import { normal } from './sudokuFabrica'

const CIERRA = (() => { const d = new Date(); d.setUTCHours(21, 0, 0, 0); if (d < Date.now()) d.setUTCDate(d.getUTCDate() + 1); return d.toISOString() })() // las 22:00 de aquí

// Servidor de mentira para el ensayo (/?sudoku=1): un sudoku nuevo cada vez y un ranking inventado. No guarda nada.
// Lo que lleva quien prueba (su sudoku a medias y sus tiempos) se queda en su móvil, para poder cerrar y volver como en la app.
// casi(): si es true, el sudoku sale a falta de cuatro casillas, para ver el final sin resolverlo entero.
export function servidorSudoku({ gente, ME, casi }) {
  const mi = gente.find((p) => p.id === ME).name, clave = `tp_sudoku_ensayo_${ME}`
  const g = (name) => { const { id, emoji } = gente.find((p) => p.name === name); return { id, name, emoji } }
  const rivales = [['Mabel', 412], ['Pablo', 497], ['Claudia', 655], ['Antonio', 803], ['Paula', 1022]].filter(([n]) => n !== mi).slice(0, 4).map(([n, secs]) => ({ ...g(n), secs }))
  // en el general, quien prueba sale con sus tiempos de verdad
  const medallas = [['Mabel', 3, 1, 0, 5, 398], ['Pablo', 1, 2, 1, 5, 455], ['Claudia', 0, 1, 1, 4, 610], ['Esther', 0, 1, 0, 2, 702], ['Antonio', 0, 0, 1, 3, 790], ['Paula', 0, 0, 0, 1, 1264]]
  let yo = null, sol = '', vez = 0, tiempos = []
  try { ({ yo, sol, vez, tiempos } = { yo, sol, vez, tiempos, ...JSON.parse(localStorage.getItem(clave)) }) } catch {}
  const apunta = () => { try { localStorage.setItem(clave, JSON.stringify({ yo, sol, vez, tiempos })) } catch {} }
  const puestos = () => { const l = [...rivales, ...(yo?.secs != null ? [{ ...g(mi), secs: yo.secs }] : [])].sort((a, b) => a.secs - b.secs); return l.map((r) => ({ ...r, puesto: 1 + l.filter((o) => o.secs < r.secs).length })) }
  const foto = () => ({
    on: true, now: new Date().toISOString(), day: `ensayo-${vez}`, hay: true, cierra: CIERRA, premios: { hecho: 30, podio: [50, 30, 20] },
    yo: yo && { ...yo, sol: yo.secs != null ? sol : null },
    hoy: [...puestos(), ...['Esther', ...(yo && yo.secs == null ? [mi] : [])].map((n) => ({ ...g(n), secs: null, puesto: null }))],
    ayer: [['Pablo', 455, 1], ['Mabel', 471, 2], ['Antonio', 521, 3]].map(([n, secs, puesto]) => ({ ...g(n), secs, puesto })),
    general: [...medallas.filter(([n]) => n !== mi), ...(tiempos.length ? [[mi, 0, 0, 0, tiempos.length, Math.min(...tiempos)]] : [])].map(([n, oro, plata, bronce, hechos, mejor]) => ({ ...g(n), oro, plata, bronce, hechos, mejor })),
  })
  return {
    otro() { yo = null; vez++; apunta() },
    tiempos: () => tiempos,
    sudoku: async () => foto(),
    async sudokuEmpezar() {
      if (!yo) {
        const s = normal(); sol = s.sol
        let quedan = casi() ? 4 : 81
        const huecos = [...s.pistas].map((c, i) => (c === '0' ? i : -1)).filter((i) => i >= 0).sort((a, b) => (a * 37) % 81 - (b * 37) % 81).filter(() => quedan-- > 0)
        yo = { desde: new Date().toISOString(), secs: null, pistas: [...sol].map((c, i) => (huecos.includes(i) ? '0' : c)).join('') }
        apunta()
      }
      return foto()
    },
    async sudokuAcabar(day, grid) {
      if (grid !== sol) throw Object.assign(new Error('Hay algún número mal'), { code: 'P0001' })
      yo.secs = Math.floor((Date.now() - new Date(yo.desde)) / 1000)
      if (!casi()) tiempos = [...tiempos, yo.secs]
      apunta()
      return { secs: yo.secs, gana: 30, puesto: puestos().find((r) => r.id === ME).puesto }
    },
  }
}
