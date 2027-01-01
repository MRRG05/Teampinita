import { useEffect, useRef } from 'react'

// Lo que queda fuera de la pantalla deja de moverse (casino.css, .cs-fuera): jugando abajo, el rótulo, las bombillas y el bote no gastan
export default function useParaFuera() {
  const ref = useRef(null)
  useEffect(() => {
    const caja = ref.current
    if (!caja || !window.IntersectionObserver) return
    const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('cs-fuera', !e.isIntersecting)), { rootMargin: '80px' })
    const mira = () => { for (const e of caja.children) io.observe(e) }
    mira()
    const mo = new MutationObserver(mira); mo.observe(caja, { childList: true }) // al cambiar de sala entran bloques nuevos
    return () => { io.disconnect(); mo.disconnect() }
  }, [])
  return ref
}
