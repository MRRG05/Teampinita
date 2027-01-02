import { useState } from 'react'
import { plural } from './textos'
import { turnosEnTotal } from './config'

// Cuándo se juega la partida de verdad. Solo le sale a quien la lleva, y se puede cambiar con la partida en marcha
const HORAS = Array.from({ length: 15 }, (_, i) => i + 9)
export default function Fechas({ plan, viva, onPon }) {
  const [f, setF] = useState(() => plan || { empieza: '', acaba: '', horas: [16, 17, 18, 19, 20, 21] }), [seguro, setSeguro] = useState(false), [ocupado, setOcupado] = useState(false), [err, setErr] = useState('')
  const vale = f.empieza && f.acaba && f.acaba >= f.empieza && f.horas.length > 0, igual = JSON.stringify(plan) === JSON.stringify(f), cambia = (x) => { setF({ ...f, ...x }); setSeguro(false); setErr('') }
  async function pon(p) { setOcupado(true); setErr(''); try { await onPon(p); if (!p) setF({ ...f, empieza: '', acaba: '' }) } catch (e) { setErr(e.message) } finally { setOcupado(false); setSeguro(false) } }
  return (
    <section className="qw-llave qw-fechas">
      <p><b>La guerra de verdad.</b> {viva ? 'Está en marcha. Si cambias algo, vale desde el turno siguiente.' : plan ? 'Se crea sola el primer día. Aún puedes cambiar las fechas o quitarlas.' : 'Pon los días y las horas de los turnos y se crea sola el primer día.'}</p>
      <div className="dias"><label>Empieza<input type="date" value={f.empieza} disabled={viva} onChange={(e) => cambia({ empieza: e.target.value })} /></label><label>Acaba<input type="date" value={f.acaba} min={f.empieza} onChange={(e) => cambia({ acaba: e.target.value })} /></label></div>
      <div className="horas" role="group" aria-label="Horas de los turnos">{HORAS.map((h) => <button key={h} className={f.horas.includes(h) ? 'on' : ''} aria-pressed={f.horas.includes(h)} onClick={() => cambia({ horas: f.horas.includes(h) ? f.horas.filter((x) => x !== h) : [...f.horas, h].sort((a, b) => a - b) })}>{h}</button>)}</div>
      {vale && <p>{plural(f.horas.length, 'turno', 'turnos')} al día, {turnosEnTotal(f)} en total.</p>}
      {err && <p role="alert">{err}</p>}
      <button className="zo-btn" disabled={!vale || igual || ocupado} onClick={() => (seguro ? pon(f) : setSeguro(true))}>{igual ? 'Fechas guardadas' : seguro ? 'Sí, guardar. Las verá todo el grupo' : 'Guardar fechas'}</button>
      {plan && !viva && <button className="zo-btn papel" disabled={ocupado} onClick={() => pon(null)}>Quitar las fechas</button>}
    </section>
  )
}
