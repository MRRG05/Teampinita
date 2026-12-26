import { createContext, useContext, useEffect, useLayoutEffect, useState } from 'react'
import './tumbado.css'

// La partida se juega con el móvil tumbado. Si la pantalla está de pie, se gira todo lo de dentro un cuarto de vuelta, con el borde de
// arriba del móvil a la izquierda; si ya está tumbada (o es un ordenador), se deja como está. Lo «fixed» de dentro se queda dentro
const mide = () => ({ w: window.innerWidth, h: window.innerHeight })
const Giro = createContext(false)
export const useGirado = () => useContext(Giro)
const AVISO = 'tp_quintowar_giro'

export default function Tumbado({ children }) {
  const [v, setV] = useState(mide), pie = v.h > v.w, [avisa, setAvisa] = useState(() => { try { return !localStorage.getItem(AVISO) } catch { return false } })
  useLayoutEffect(() => { const f = () => setV(mide()); f(); addEventListener('resize', f); return () => removeEventListener('resize', f) }, [])
  // Donde se deja, se pide de verdad la pantalla apaisada; al salir vuelve a como estaba
  useEffect(() => { try { screen.orientation?.lock?.('landscape')?.catch(() => {}) } catch { /* se gira con estilos */ } return () => { try { screen.orientation?.unlock?.() } catch { /* nada que soltar */ } } }, [])
  useEffect(() => { if (!avisa) return; if (!pie) return setAvisa(false); const t = setTimeout(() => { setAvisa(false); try { localStorage.setItem(AVISO, '1') } catch { /* saldrá otra vez */ } }, 3200); return () => clearTimeout(t) }, [avisa, pie])
  return (
    <Giro.Provider value={pie}>
      <div className={`tumbado ${pie ? 'girado' : ''}`} style={pie ? { width: v.h, height: v.w, transform: `translate(${v.w}px, 0) rotate(90deg)` } : { width: v.w, height: v.h }}>
        {children}
        {avisa && pie && <div className="tumba-aviso" role="status" onClick={() => setAvisa(false)}><svg viewBox="0 0 60 60" width="86" aria-hidden="true"><rect x="19" y="8" width="22" height="42" rx="4" fill="#fff6dc" stroke="#33210f" strokeWidth="3" /><path d="M26 44h8" stroke="#33210f" strokeWidth="2.500" strokeLinecap="round" /></svg><b>Gira el móvil</b><p>QuintoWar se juega tumbado.</p></div>}
      </div>
    </Giro.Provider>
  )
}
