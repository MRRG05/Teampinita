import { useEffect, useMemo, useState } from 'react'
import { BICHOS } from '../bichos'
import { Avatar } from '../caras'
import { useMascota } from '../mascota'
import { DialogHost } from '../ui'
import Mascota from './Mascota'
import { Huellas, Marca, MascotaCard } from './MascotaHoy'

// Ensayo de la mascota con un servidor de mentira en la memoria del móvil: /?mascota=1. No lee ni guarda nada; al recargar, empieza de cero.
// Hace las mismas cuentas que supabase/055_mascota.sql.
const NAMES = ['Miguel', 'Alvarito', 'Andrea Zapico', 'Antonio', 'Camille', 'Carmen', 'Claudia', 'Cristi', 'Esther', 'Mabel', 'Mario', 'Michel', 'Pablo', 'Paula']
const PESO = { propia: 6, lata: 5, calma: 5, pasear: 4, jugar: 4, comer: 3, guerra: 3, cuarto: 2, musica: 2, duchar: 1 }
const QUE = ['comer:heno', 'comer:turron', 'comer:calcetin', 'duchar', 'cuarto', 'jugar', 'jugar', 'pasear:corta', 'pasear:suelta', 'lata', 'musica', 'guerra', 'propia']
const rnd = (n) => Math.floor(Math.random() * n), de = (a) => a[rnd(a.length)], tope = (x) => Math.max(0, Math.min(100, x))
const fallo = (t) => { throw new Error(t) }

function servidor() {
  let reloj = 0, id = 0
  const ahora = () => Date.now() + reloj
  const m = { comida: 62, limpia: 58, cuarto: 48, marcha: 55, cafre: 38, turbo: 0, lio: null }, mov = []
  const apunta = (who, what, v, at = ahora()) => mov.unshift({ id: ++id, who, what, v, at: new Date(at).toISOString() })
  const gente = () => NAMES.map((name, i) => {
    const suyos = mov.filter((x) => x.who === name && !x.what.startsWith('lio')), n = {}
    suyos.forEach((x) => { const k = x.what.split(':')[0]; if (!['propia', 'calma'].includes(k)) n[k] = (n[k] || 0) + 1 })
    return { id: i + 1, name, emoji: '🎄', n: suyos.length, carino: Math.round(suyos.reduce((a, x) => a + PESO[x.what.split(':')[0]] * 0.94 ** ((ahora() - new Date(x.at)) / 864e5), 0)), estilo: Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] || null }
  }).sort((a, b) => b.carino - a.carino)
  const liarla = () => {
    const g = gente(), quien = de(g.slice(3)).name, antes = mov.find((x) => x.what.startsWith('lio'))?.what
    const que = de(['logo', 'menu', 'torcida', 'huellas', 'nombre'].filter((x) => `lio:${x}` !== antes))
    m.lio = { que, de: quien, at: ahora(), calman: [] }; m.cafre = 0; apunta(quien, `lio:${que}`, 0)
  }
  const cuida = (who, que) => {
    const k = que.split(':')[0]
    const mal = Math.random() < Math.max(0.25, Math.min(0.75, 0.4 + m.cafre / 300 - gente().find((g) => g.name === who).carino / 400)), f = mal ? 0.5 : 1
    const mas = (o) => Object.entries(o).forEach(([q, n]) => { m[q] = tope(m[q] + n) })
    if (k === 'comer') mas({ comida: 28 * f, cafre: que === 'comer:calcetin' ? 4 : 0 })
    if (k === 'duchar') mas({ limpia: 45 * f })
    if (k === 'cuarto') mas({ cuarto: 40 * f })
    if (k === 'jugar') mas({ marcha: 26 * f, cuarto: -4 })
    if (que.startsWith('pasear:corta')) mas({ marcha: 30 * f })
    if (que.startsWith('pasear:suelta')) mas({ marcha: 45, limpia: -8, cafre: 8 })
    if (k === 'lata') { mas({ marcha: 30, cafre: 16 }); m.turbo = ahora() }
    if (k === 'musica') mas({ marcha: 15, cafre: 12 })
    if (k === 'guerra') mas({ marcha: 25, cuarto: -30, cafre: 10 })
    if (k === 'propia') mas({ marcha: 12 * f, comida: 6 })
    if (!['lata', 'musica', 'guerra'].includes(k)) mas({ cafre: mal ? 2 : -4 })
    const v = rnd(3) + (mal ? 3 : 0); apunta(who, que, v)
    if (m.cafre >= 100 && !m.lio) liarla()
    return v
  }
  const otro = (yo) => { const q = de(QUE); cuida(de(NAMES.filter((n) => n !== yo)), q.startsWith('pasear') ? `${q}:${rnd(6)}` : q) }
  // unos cuantos ratos de los demás, para que no esté vacío
  ;['Antonio:duchar', 'Pablo:lata', 'Mabel:comer:turron', 'Claudia:jugar', 'Mario:pasear:corta:1', 'Pablo:propia', 'Claudia:musica', 'Claudia:pasear:suelta:0', 'Esther:cuarto', 'Mabel:propia', 'Claudia:propia'].forEach((x, i) => { const [w, ...q] = x.split(':'); apunta(w, q.join(':'), i % 6, ahora() - (12 - i) * 41 * 6e4) })
  let ratos = {}
  const foto = (yo) => ({
    on: true, now: new Date(ahora()).toISOString(), nombre: 'Turrona', bicho: Object.keys(BICHOS)[0], ...Object.fromEntries(['comida', 'limpia', 'cuarto', 'marcha', 'cafre'].map((k) => [k, Math.round(m[k])])),
    duerme: false, turbo: ahora() - m.turbo < 36e5, ratos: Math.max(0, 8 - (ratos[yo]?.n || 0)), propia: !ratos[yo]?.propia, total: mov.filter((x) => !x.what.startsWith('lio')).length,
    lio: m.lio && { que: m.lio.que, de: m.lio.de, hasta: new Date(m.lio.at + 72e5).toISOString(), calman: m.lio.calman, faltan: 3 - m.lio.calman.length, yo: m.lio.calman.includes(yo) },
    botin: [...new Set(mov.filter((x) => x.what.startsWith('lio')).map((x) => x.who))].slice(0, 4), diario: mov.slice(0, 14), gente: gente(),
  })
  const calma = (who) => { m.lio.calman.push(who); apunta(who, 'calma', rnd(3)); if (m.lio.calman.length >= 3) { m.lio = null; m.cafre = 0 } }
  return {
    foto,
    api: (yo) => ({
      mascota: async () => foto(yo),
      cuidar: async (que) => {
        await new Promise((r) => setTimeout(r, 150))
        const r = (ratos[yo] = ratos[yo] || { n: 0 })
        if (que === 'calma') { if (!m.lio) fallo('Ya está tranquila. Más o menos.'); calma(yo); return { ...foto(yo), v: mov[0].v } }
        if (m.lio) fallo('Ahora mismo no atiende a razones. Hay que calmarla.')
        if (que === 'propia') r.propia = true; else r.n++
        const v = cuida(yo, que); return { ...foto(yo), v }
      },
    }),
    horas(h) {
      reloj += h * 36e5
      const quedo = (k, n) => { m[k] = tope(m[k] - n * h) }
      quedo('comida', 6.2); quedo('limpia', 3.5); quedo('cuarto', 4); quedo('marcha', 6)
      if (m.lio && ahora() - m.lio.at > 72e5) m.lio = null
      if (!m.lio) { m.cafre = tope(m.cafre + h * (6 + (Math.min(m.comida, m.limpia, m.cuarto, m.marcha) < 25 ? 8 : 0))); if (m.cafre >= 100) liarla() }
      if (h >= 12) ratos = {}
    },
    demas(yo) { if (m.lio) calma(de(NAMES.filter((n) => n !== yo && !m.lio.calman.includes(n)))); else for (let i = 0; i < 6 && !m.lio; i++) otro(yo) },
    liarla() { if (!m.lio) liarla() },
    total(n) { const falta = n - mov.filter((x) => !x.what.startsWith('lio')).length; for (let i = 0; i < falta; i++) mov.push({ id: -i, who: de(NAMES), what: de(['comer:heno', 'jugar', 'pasear:corta:2', 'lata', 'duchar']), v: 0, at: new Date(ahora() - (2 + (i % 40) / 10) * 864e5).toISOString() }) },
  }
}

export default function MascotaDemo() {
  const [S] = useState(servidor), [yo, setYo] = useState('Miguel'), [open, setOpen] = useState(false)
  const A = useMemo(() => S.api(yo), [S, yo]), me = { id: NAMES.indexOf(yo) + 1, name: yo, emoji: '🎄' }
  const [d, put] = useMascota(A, '')
  const ya = () => put(S.foto(yo))
  const F = (t, f) => <button className="btn" onClick={() => { f(); ya() }}>{t}</button>
  useEffect(() => { if (new URLSearchParams(location.search).get('ver') === 'dentro') setOpen(true) }, [])
  return (
    <div className={`app ${d?.lio ? `lio-${d.lio.que}` : ''}`}>
      <Huellas d={d} />
      <header className="top"><Marca d={d} onOpen={() => setOpen(true)} /><span className="who-mini"><Avatar name={yo} size={28} mood="happy" /> {yo.split(' ')[0]}</span></header>
      <main>
        <MascotaCard d={d} me={me} onOpen={() => setOpen(true)} />
        <div className="panel">
          <h3>🧪 Ensayo de la mascota</h3>
          <p className="hint" style={{ marginTop: 0 }}>Nada de esto se guarda. Arriba está su tarjeta, tal como saldría en «Hoy». Entra en su cuarto y, cuando salgas, prueba con estos botones.</p>
          <div className="mc-demo">
            {F('Dejarla sola 5 horas', () => S.horas(5))}
            {F('Pasar al día siguiente', () => S.horas(17))}
            {F(d?.lio ? 'Que otro la calme' : 'Que pasen los demás', () => S.demas(yo))}
            {F('Que la líe ya', () => S.liarla())}
            {F('Darle toda la ropa', () => S.total(180))}
          </div>
          <label>Entrar como<select value={yo} onChange={(e) => setYo(e.target.value)}>{NAMES.map((n) => <option key={n}>{n}</option>)}</select></label>
          <p className="hint">Cada persona tiene un gesto que solo puede hacer ella, y a cada una la trata distinto.</p>
        </div>
      </main>
      <nav className="tabs">{[['🎮', 'Hoy'], ['🏆', 'Ranking'], ['🕹️', 'Salón'], ['🎰', 'Casino'], ['📜', 'Histórico'], ['💬', 'Muro'], ['🏅', 'Yo']].map(([i, l], k) => <button key={l} className={k ? '' : 'on'}><span>{i}</span>{l}</button>)}</nav>
      {open && d && <Mascota A={A} me={me} d={d} put={put} load={async () => {}} onClose={() => setOpen(false)} />}
      <DialogHost />
    </div>
  )
}
