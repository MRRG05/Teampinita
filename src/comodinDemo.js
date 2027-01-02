// Ensayo del comodín sin servidor: las mismas cuentas que 150_comodin.sql y 220_comodin_4.sql, con marcas inventadas
const JUEGOS = [ // [día, juego, clave, título, a quién, la mejor marca de aquel día (inventada)]
  ['2026-12-28', 1, 'psico', 'El psicotécnico de Pablo', 'Pablo', 5200], ['2026-12-28', 2, 'arbol', 'Ayuda a las chicas a decorar el árbol', null, 4100],
  ['2026-12-27', 1, 'amor', 'Palabras de amor', 'Michel y Camille', 3900], ['2026-12-27', 2, 'ventanilla-del-taller', 'Ventanilla del Taller', null, 6200],
  ['2026-12-26', 1, 'equipaje', 'Equipaje perdido', 'Esther', 7400], ['2026-12-26', 2, 'defensa-polo-norte', 'Defensa del Polo Norte', null, 9800],
  ['2026-12-25', 1, 'paritorio', 'El paritorio de Cristina', 'Cristina', 6100], ['2026-12-25', 2, 'santa-bros', 'Santa Bros', null, 8600],
  ['2026-12-23', 1, 'bombero', 'Salvar a los renos del fuego', 'Antonio', 4300], ['2026-12-23', 2, 'regalo-o-carbon', '¡Regalo o Carbón!', null, 2100],
]
const PUESTOS = [10, 7, 8, 9, 3, 6, 5, 12, 1, 10] // cómo quedé yo en cada uno
const PUNTOS = [30, 20, 15, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1]
const PRECIOS = [0, 1000, 2000, 2500] // los de 220_comodin_4.sql
const pagan = (r) => (PUNTOS[r - 1] || 1) + 2
const marca = (max, r) => Math.round((max * (15 - r)) / 14)

// falta: hay un juego sin jugar (el de ayer). saldo: piñitas
export function servidorComodin({ falta, saldo }) {
  const js = JUEGOS.map(([day, slot, key, title, honoree, max], i) => {
    const jugado = !(falta && i === 2), rnk = PUESTOS[i]
    return { day, slot, key, title, honoree, max, jugado, rnk: jugado ? rnk : null, score: jugado ? marca(max, rnk) : null, puntos: jugado ? pagan(rnk) : 0 }
  })
  const mios = [], de = (day, slot) => js.find((j) => j.day === day && j.slot === slot)
  let dinero = saldo, sig = 1
  const quedan = (c) => Math.max(0, 1 - c.plays.length)
  const mejor = (c) => c.plays.filter((p) => p.pts != null).sort((a, b) => b.score - a.score)[0] || null
  const puesto = (j, s) => { const otros = Array.from({ length: 14 }, (_, i) => i + 1).filter((r) => r !== j.rnk).map((r) => marca(j.max, r)); return 1 + otros.filter((x) => x > s).length }
  const A = {
    ensayo: true,
    comodin: async () => ({
      on: true, now: new Date().toISOString(), hasta: '2027-01-05T21:00:00+01:00', saldo: dinero, usados: mios.length, precio: PRECIOS[mios.length] ?? null, caro: 1000, precios: PRECIOS, juegos: js.map(({ max, ...j }) => j),
      mios: mios.map((c) => ({ id: c.id, n: c.n, day: c.day, slot: c.slot, recupera: c.recupera, quedan: quedan(c), mejor: mejor(c), sumado: c.sumado })),
    }),
    comodinEmpezar: async (day, slot) => {
      let c = mios.find((x) => x.day === day && x.slot === slot)
      if (!c) { dinero -= PRECIOS[mios.length]; c = { id: mios.length + 1, n: mios.length + 1, day, slot, recupera: !de(day, slot).jugado, plays: [], sumado: 0 }; mios.push(c) }
      c.plays.push({ play: sig })
      return { play: sig++, n: c.plays.length, recupera: c.recupera, theme: {}, seed: Math.floor(Math.random() * 1e9) }
    },
    comodinAcabar: async (play, s) => {
      const c = mios.find((x) => x.plays.some((p) => p.play === play)), p = c.plays.find((x) => x.play === play), j = de(c.day, c.slot)
      const score = Math.round(s), rnk = puesto(j, score), pts = Math.max(0, pagan(rnk) - j.puntos)
      Object.assign(p, { score, rnk, pts })
      return { score, rnk, pts, quedan: quedan(c), mejor: Math.max(...c.plays.map((x) => x.pts ?? 0)) }
    },
    buena: (j) => Math.round(de(j.day, j.slot).max * 0.97), // para el botón de acabar ya: un segundo puesto
    gala: () => mios.forEach((c) => { c.sumado = mejor(c)?.pts || 0 }),
    enRanking: () => mios.filter((c) => c.sumado).map((c) => ({ ...c, title: de(c.day, c.slot).title })),
  }
  return A
}
