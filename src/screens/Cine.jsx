import { useEffect, useState } from 'react'
import { useAtras, useWakeLock } from '../ui'
import { fmtShort } from '../util'
import './cine.css'

// El cine del Salón: todos los vídeos del malo ya estrenados (public/serie/<día>.mp4 con su carátula .jpg).
// Cada uno aparece solo cuando llega su hora de hype, aunque el archivo se haya subido antes. Si un día no tiene vídeo, no sale.
const PRIMERO = '2026-12-22', DIAS = 16
// Títulos: añadir el de cada capítulo cuando ya se haya estrenado (el repositorio es público). Sin título sale «Capítulo N».
const TITULOS = { '2026-12-22': 'El tráiler', '2026-12-23': 'El primer plan', '2026-12-24': 'La botica y el robo', '2026-12-25': 'Catorce bebés', '2026-12-26': 'La baza secreta', '2026-12-27': 'Algo está latiendo', '2026-12-28': 'Algo está pensando', '2026-12-29': 'Algo está despertando', '2026-12-30': 'Algo está hablando', '2026-12-31': 'Algo está contando', '2027-01-01': 'Algo tiene dientes' }
const estreno = (day) => Date.parse(`${day}T21:00:00+01:00`)
const CAPS = Array.from({ length: DIAS }, (_, i) => {
  const day = new Date(Date.parse(`${PRIMERO}T12:00:00Z`) + i * 86400000).toISOString().slice(0, 10)
  return { day, n: i + 1, titulo: TITULOS[day] || `Capítulo ${i + 1}` }
})
// Capítulos especiales, fuera de la numeración y con hora propia (public/serie/<day>.*). El número dice detrás de cuál van
export const NOCHEVIEJA = { day: 'nochevieja', n: 10.5, titulo: 'La hora de ???', pie: 'Especial de Nochevieja', desde: Date.parse('2026-12-31T22:30:00+01:00') }
CAPS.push({ day: 'quintowar', n: 5.5, titulo: 'QuintoWar', pie: 'Capítulo especial', desde: Date.parse('2026-12-26T13:00:00+01:00') }, NOCHEVIEJA)
CAPS.sort((a, b) => a.n - b.n)

export default function Cine() {
  const [now, setNow] = useState(Date.now)
  const [sin, setSin] = useState([]) // días sin vídeo subido
  const [ver, setVer] = useState(null)
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(i) }, [])
  useAtras(!!ver, () => setVer(null)) // aquí y no en la sala, para que siga puesto al pasar de un vídeo a otro
  const caps = CAPS.filter((c) => now >= (c.desde || estreno(c.day)) && !sin.includes(c.day))
  if (!caps.length) return null
  const sig = ver && caps.find((c) => c.n > ver.n)
  return (
    <div className="panel cn">
      <h3>🎬 Cine: los vídeos del malo</h3>
      <div className="cn-tira">
        {[...caps].reverse().map((c) => (
          <button key={c.day} onClick={() => setVer(c)} aria-label={c.pie ? `Ver ${c.titulo}, ${c.pie.toLowerCase()}` : `Ver ${c.titulo}, del ${fmtShort(c.day)}`}>
            <span className="cn-foto"><img src={`/serie/${c.day}.jpg`} alt="" draggable={false} onError={() => setSin((s) => [...s, c.day])} /><i>▶</i></span>
            <b>{c.titulo}</b>
            <small>{c.pie || <>{TITULOS[c.day] && c.n > 1 ? `Cap. ${c.n} · ` : ''}{fmtShort(c.day)}</>}</small>
          </button>
        ))}
      </div>
      {ver && <Sala key={ver.day} c={ver} sig={sig} onVer={setVer} onClose={() => setVer(null)} />}
    </div>
  )
}

// El vídeo a pantalla completa. Cuenta como una partida: la gala espera a que acabe y la pantalla no se apaga.
export function Sala({ c, sig, onVer, onClose, volver = 'Volver al Salón' }) {
  const [fin, setFin] = useState(false)
  const [mal, setMal] = useState(false)
  useWakeLock(true)
  return (
    <div className="cn-sala" role="dialog" aria-modal="true" aria-label={c.titulo}>
      <div className="cn-top"><b>{c.titulo}</b><button aria-label="Cerrar" onClick={onClose}>✕</button></div>
      <video src={`/serie/${c.day}.mp4`} poster={`/serie/${c.day}.jpg`} controls autoPlay playsInline onPlay={() => setFin(false)} onEnded={() => setFin(true)} onError={() => setMal(true)} />
      {mal && <p>No se ha podido cargar el vídeo. Mira si tienes conexión y vuelve a abrirlo.</p>}
      {fin && <div className="cn-pie">{sig && <button className="btn primary" onClick={() => onVer(sig)}>Siguiente: {sig.titulo}</button>}<button className="btn" onClick={onClose}>{volver}</button></div>}
    </div>
  )
}
