import { useEffect, useState } from 'react'

// Pantalla completa. No la hay en el iPhone ni dentro de páginas que no la dejan (como el enlace del ensayo): ahí «puede» es falso y el botón no sale
let negada = false
export function usePantalla() {
  const lee = () => ({ puede: !negada && !!document.fullscreenEnabled, llena: !!document.fullscreenElement }), [p, setP] = useState(lee)
  useEffect(() => { const f = () => setP(lee()); document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f) }, [])
  const cambia = async () => { try { await (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: 'hide' })); if (document.fullscreenElement) screen.orientation?.lock?.('landscape')?.catch(() => {}) } catch { negada = true } setP(lee()) }
  return { ...p, cambia }
}
export const sal = () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}) }
