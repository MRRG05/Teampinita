import { useMemo, useState } from 'react'
import { DialogHost } from '../ui'
import Pinapoly from './Pinapoly'
import demo from './contenidoDemo'
import { espera, piensa, vivos } from './reglas'
import { estrena, resuelve } from './servidor'

// Ensayo de las mesas en directo sin base de datos: /?mono=1. El «servidor» es el de verdad (servidor.js) metido en la página, y a los demás los mueve ella.
const T = globalThis.MONO_CONTENIDO || demo
const GENTE = ['Miguel', 'Alvarito', 'Andrea Zapico', 'Antonio', 'Carmen', 'Claudia', 'Cristi', 'Esther', 'Mabel', 'Mario', 'Michel', 'Paula', 'Pablo', 'Camille'].map((name, k) => ({ id: k + 1, name }))
const YO = GENTE[0], LLAVE = 'pinapoly_ensayo', azar = (l) => l[Math.floor(Math.random() * l.length)], dormir = (ms) => new Promise((r) => setTimeout(r, ms))

function servidor() {
  let mesas = [], n = 1
  const oyen = new Map() // canal → función
  try { mesas = JSON.parse(localStorage.getItem(LLAVE)) || []; n = Math.max(0, ...mesas.map((m) => m.id)) + 1 } catch { /* se empieza de cero */ }
  const guarda = () => { try { localStorage.setItem(LLAVE, JSON.stringify(mesas.filter((m) => m.estado === 'viva'))) } catch { /* sin sitio */ } }
  const de = (id) => mesas.find((m) => m.id === id), avisa = (m, k, p) => oyen.get(m.canal)?.(k, p)
  const ve = (m) => ({ id: m.id, v: m.v, estado: m.estado, host: m.host, op: m.op, gente: m.gente, canal: m.canal, prueba: false, ronda: m.pub?.ronda, pausa: m.meta.pausa ?? null, acaba: m.meta.acaba ?? null })
  const nueva = (host, op) => { const m = { id: n++, v: 0, estado: 'sala', host: host.id, op, gente: [host], canal: `e${n}`, meta: {}, jug: [] }; mesas.push(m); return m }
  const pon = (m, r) => { Object.assign(m, { ...r, s: JSON.parse(JSON.stringify(r.s)), v: m.v + 1 }); m.jug = [...m.jug, { v: m.v, ev: r.ev, S: r.pub }].slice(-10); guarda(); avisa(m, 'v', structuredClone({ v: m.v, ev: r.ev, S: r.pub, meta: r.meta, estado: r.estado })); mueve(m) }
  const juega = (m, id, a) => { const r = a.k === 'empieza' ? estrena(m, id, T.mazos, Date.now()) : resuelve(m, id, a, T.mazos, Date.now()); if (r) pon(m, r); return r }
  // Los demás: deciden a su ritmo, y de vez en cuando sueltan algo
  function mueve(m) {
    clearTimeout(m.t)
    if (m.estado !== 'viva' || m.meta.pausa) return
    if (m.s.sub) { // subasta abierta: cualquiera de los que siguen, a su ritmo. Si solo falto yo, manda el reloj
      const S = { ...m.s, mazos: T.mazos }, l = S.sub.l.filter((j) => j !== S.sub.de && S.J[j].id !== YO.id), j = azar(l)
      if (l.length) m.t = setTimeout(() => { if (m.estado === 'viva' && !m.meta.pausa) { const a = piensa(S, j); if (a) try { juega(m, S.J[j].id, a) } catch { /* ya no toca */ } } }, 900 + Math.random() * 2200)
      return
    }
    const S = { ...m.s, mazos: T.mazos }, e = espera(S), o = vivos(S).find((j) => S.J[j].id !== YO.id && S.of.some((f) => f.a === j)), j = o ?? e.j
    if (S.J[j].id === YO.id || m.meta.auto[S.J[j].id]) return
    const ult = m.jug.at(-1).ev, pasos = ult.reduce((t, x) => t + ({ dados: 900, mueve: 1300, cae: 400, compra: 1100, adjudica: 1100, tarjeta: 2600, renta: 1300, casa: 700, pago: 1000, encarcela: 1500 }[x.k] || 120), 0)
    if (ult.some((x) => ['renta', 'quiebra', 'trato'].includes(x.k)) && Math.random() < 0.5) setTimeout(() => avisa(m, 'r', { id: azar(m.gente.filter((g) => g.id !== YO.id)).id, e: azar(['😂', '🤑', '😭', '👏', '🐍']) }), pasos)
    m.t = setTimeout(() => { if (m.estado === 'viva' && !m.meta.pausa) { const a = piensa(S, j); if (a) try { juega(m, S.J[j].id, a) } catch { /* ya no toca */ } } }, pasos + 900 + Math.random() * 900)
  }
  const llegan = async (m, cuantos) => { for (let k = 0; k < cuantos; k++) { await dormir(900 + Math.random() * 1300); if (m.estado !== 'sala' || m.gente.length >= 8 || !m.gente.some((g) => g.id === YO.id)) return; m.gente = [...m.gente, azar(GENTE.filter((g) => !m.gente.some((x) => x.id === g.id)))]; avisa(m, 'sala', {}) } }
  const mabel = nueva(GENTE[8], { min: 30, bote: true, calma: false }); mabel.gente = [GENTE[8], GENTE[3]]
  const falla = (t) => { throw new Error(t) }
  return {
    canal: (nombre, { alAvisar, alCambiar }) => { oyen.set(nombre, alAvisar); setTimeout(() => alCambiar?.(true), 200); return { di: () => {}, cierra: () => oyen.delete(nombre) } },
    pinapoly: async () => ({ on: true, now: new Date().toISOString(), premio: { por: 25, segundo: 10 }, mesas: mesas.filter((m) => ['sala', 'viva'].includes(m.estado)).map(ve), rank: [{ id: 9, name: 'Mabel', gana: 2, juega: 3 }, { id: 4, name: 'Antonio', gana: 1, juega: 3 }] }),
    pinapolyTextos: async () => T,
    pinapolyMesa: async (id, v) => { const m = de(id) || falla('Esa mesa ya no está'), b = { mesa: ve(m), meta: m.meta, now: new Date().toISOString() }; if (m.estado === 'viva' && !m.t) mueve(m); if (m.estado === 'sala' || v === m.v) return b; const l = m.jug.filter((j) => j.v > v); return structuredClone(v >= 0 && m.v - v <= 6 && l.length === m.v - v ? { ...b, jugadas: l } : { ...b, S: m.pub }) },
    pinapolyAbre: async (op) => { const m = nueva(YO, op); llegan(m, 3); return m.id },
    pinapolyEntra: async (id) => { const m = de(id); if (!m.gente.some((g) => g.id === YO.id)) m.gente = [...m.gente, YO]; llegan(m, 1).then(async () => { await dormir(1800); if (m.estado === 'sala' && m.gente.some((g) => g.id === YO.id)) juega(m, m.host, { k: 'empieza' }) }) },
    pinapolySale: async (id) => { const m = de(id); m.gente = m.gente.filter((g) => g.id !== YO.id); if (!m.gente.length) m.estado = 'nula' },
    pinapolyJuega: async (id, a) => { await dormir(150); const m = de(id), r = juega(m, YO.id, a); return structuredClone(r ? { v: m.v, ev: r.ev, S: r.pub, meta: r.meta, estado: r.estado, now: Date.now() } : { nada: true, now: Date.now() }) },
  }
}

export default function PinapolyDemo() {
  const [hay, setHay] = useState(true), A = useMemo(servidor, []), x = useMemo(() => ({ on: true, premio: { por: 25, segundo: 10 }, mesas: [], rank: [] }), [])
  return <>{hay && <Pinapoly A={A} me={YO} inicial={x} nota="Ensayo: a los demás los mueve tu móvil" onClose={() => { setHay(false); setTimeout(() => setHay(true), 300) }} />}<DialogHost /></>
}
