import { useEffect, useState } from 'react'
import { Avatar } from '../caras'
import { corto } from '../casino'
import { BLOQUES, PREGUNTAS, TOTAL, enTexto } from '../premios'
import { notify } from '../ui'
import './premios.css'

// Todo lo contestado, para copiarlo o descargarlo: persona a persona
const todo = (d, nombre, de) => d.gente.map((g) => `${g.name.toUpperCase()} (${g.hechas} de ${TOTAL}${g.fin ? ', entregado' : ''})\n${PREGUNTAS.map((p) => `${p.n}. ${p.q}\n   ${enTexto(p, de(g.id, p.n), nombre)}`).join('\n')}`).join('\n\n\n')

// Respuestas de los Premios Team Piñita, solo para Miguel
export default function PremiosAdmin({ A }) {
  const [d, setD] = useState(null)
  const [quien, setQuien] = useState(null) // persona abierta; si no hay, se ve por pregunta
  const [n, setN] = useState(1)
  const [ver, setVer] = useState(false)
  useEffect(() => { A.adminPremios().then(setD).catch(() => {}) }, []) // si el servidor aún no lo conoce, no sale nada
  if (!d) return null
  const nombre = (id) => d.gente.find((g) => g.id === id)?.name || '¿?', de = (id, q) => d.resp.find((r) => r.p === id && r.q === q)?.r
  const p = PREGUNTAS[n - 1], g = quien && d.gente.find((x) => x.id === quien), hay = d.resp.length > 0
  const rs = d.resp.filter((r) => r.q === n), votos = p.voto ? Object.entries(rs.reduce((a, r) => ({ ...a, [r.r.a]: (a[r.r.a] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1]) : []
  const baja = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([todo(d, nombre, de)], { type: 'text/plain;charset=utf-8' })); a.download = 'premios-team-pinita-2026.txt'; a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 5000)
  }
  return (
    <div className="panel">
      <h3>🏆 Premios Team Piñita 2026</h3>
      <p style={{ margin: 0 }}>{!d.desde ? 'Todavía sin fecha: el grupo no lo ve.' : Date.now() < Date.parse(d.desde) ? 'Programado: el grupo aún no lo ve.' : `Han entregado ${d.gente.filter((x) => x.fin).length} de ${d.gente.length}.`}</p>
      <button className="btn" style={{ marginTop: 10 }} aria-expanded={ver} onClick={() => setVer(!ver)}>{ver ? 'Cerrar las respuestas' : 'Ver las respuestas'}</button>
      {ver && <>
        <p className="hint">Toca a alguien para leer todo lo suyo. Si las ves antes de contestar tú, ya no vas a ciegas.</p>
        <div className="pa-gente">{d.gente.map((x) => <button key={x.id} className={`${x.fin ? 'ok' : ''} ${quien === x.id ? 'sel' : ''}`} aria-pressed={quien === x.id} onClick={() => setQuien(quien === x.id ? null : x.id)}><Avatar name={x.name} emoji={x.emoji} size={40} mood={x.fin ? 'happy' : 'idle'} />{corto(x.name)}<small>{x.fin ? '✓' : `${x.hechas}/${TOTAL}`}</small></button>)}</div>
        <div className="pa-modos">
          <button className="btn small" disabled={!hay} onClick={() => navigator.clipboard.writeText(todo(d, nombre, de)).then(() => notify('Copiado todo ✅'), () => notify('Este móvil no deja copiar. Prueba con Descargar.'))}>📋 Copiar todo</button>
          <button className="btn small" disabled={!hay} onClick={baja}>⬇️ Descargar</button>
          {g && <button className="btn small" onClick={() => setQuien(null)}>Ver por preguntas</button>}
        </div>
        {g ? PREGUNTAS.map((q) => { const r = de(g.id, q.n); return <div key={q.n} className="pa-r"><b>{q.n}. {q.q}</b><p className={r ? '' : 'no'}>{enTexto(q, r, nombre)}</p></div> })
          : <>
            <select value={n} aria-label="Pregunta" onChange={(e) => setN(+e.target.value)}>{BLOQUES.map((b, i) => <optgroup key={b.name} label={b.name}>{PREGUNTAS.filter((q) => q.b === i).map((q) => <option key={q.n} value={q.n}>{q.n}. {q.q}</option>)}</optgroup>)}</select>
            {votos.length > 0 && <div className="pa-votos">{votos.map(([id, v]) => <div key={id}><Avatar name={nombre(+id)} size={30} /><b>{corto(nombre(+id))}</b><i style={{ width: `${(v / votos[0][1]) * 100}%` }} />{v}</div>)}</div>}
            {rs.length ? rs.map((r) => <div key={r.p} className="pa-r"><b>{nombre(r.p)}</b><p>{enTexto(p, r.r, nombre)}</p></div>) : <p className="hint">Aún no ha contestado nadie.</p>}
          </>}
      </>}
    </div>
  )
}
