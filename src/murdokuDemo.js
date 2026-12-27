// Servidor de mentira para el ensayo del Murdokupiña (/?murdoku=1): repite las reglas de supabase/120_murdoku.sql. Si se cambia una, cambiar la otra.
// Solo lleva los tres primeros casos; los demás están en la base de datos para no destriparlos.
import CASOS from './murdokuCasos.json'

const OTROS = { 1: ['Claudia', 'Pablo', 'Andrea Zapico', 'Mario', 'Carmen'], 2: ['Pablo', 'Claudia'], 3: [] }
// prueba: página suelta para enseñarlo fuera de la app. No sale quién más lo ha resuelto y lo que llevas se guarda en ese móvil (CLAVE).
const CLAVE = 'tp_mk_prueba'
export function servidorMurdoku({ prueba = false } = {}) {
  let mias = {}
  if (prueba) try { mias = JSON.parse(localStorage.getItem(CLAVE)) || {} } catch {}
  const de = (k) => (mias[k] ||= { pistas: [], fallos: 0, premio: null, resuelto: null })
  const guarda = () => { if (prueba) try { localStorage.setItem(CLAVE, JSON.stringify(mias)) } catch {} }
  const secreto = ({ q, sol, disfraz, fin }) => ({ q, sol, disfraz, fin })
  const copia = (x) => JSON.parse(JSON.stringify(x))
  return {
    murdoku: async () => copia({
      on: true, prueba, total: 10, abre: new Date(Date.now() + 9 * 36e5).toISOString(),
      casos: CASOS.map(({ q, sol, disfraz, fin, ...datos }) => ({ ...datos, yo: mias[datos.k] || null, final: mias[datos.k]?.resuelto ? { q, sol, disfraz, fin } : null, gente_ok: prueba ? [] : [...(OTROS[datos.k] || []), ...(mias[datos.k]?.resuelto ? ['Miguel'] : [])] })),
    }),
    murdokuPista: async (k, pos) => {
      const c = CASOS.find((x) => x.k === k), m = de(k)
      if (m.pistas.length >= 3) throw new Error('El becario ya no sabe más: eran tres pistas')
      const peso = (p) => (p === c.q || p === c.v ? 2 : 0) + (m.pistas.some((x) => x.p === p) ? 1 : 0)
      const r = Object.entries(c.sol).filter(([p, i]) => pos[p] !== i).sort((a, b) => peso(a[0]) - peso(b[0]))[0]
      if (!r) throw new Error('Están todos bien puestos. ¡Acusa!')
      m.pistas.push({ p: r[0], i: r[1] }); guarda()
      return copia({ p: r[0], i: r[1], pistas: m.pistas })
    },
    murdokuAcusa: async (k, pos, quien) => {
      const c = CASOS.find((x) => x.k === k), m = de(k), bien = Object.entries(c.sol).every(([p, i]) => pos[p] === i)
      if (m.resuelto) return copia({ ok: true, premio: m.premio, final: secreto(c) })
      if (!bien || quien !== c.q) { m.fallos++; guarda(); return { ok: false, sitios: bien, fallos: m.fallos } }
      m.resuelto = new Date().toISOString(); m.premio = Math.max(10, 50 - 10 * (m.fallos + m.pistas.length)); guarda()
      return copia({ ok: true, premio: m.premio, final: secreto(c) })
    },
  }
}
