import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { DialogHost } from '../ui'
import { corto } from '../casino'
import { fanfarria } from '../fanfarria'
import Mono, { resumen } from './Mono'
import { dibujo, TURRON } from './arte'
import demo from './contenidoDemo'
import { BARRIOS, CASILLAS, amanece, deQuien, enBarrio, fortuna, jugar, nueva, orden, piensa, precioOpa, suyas } from './reglas'

// Ensayo: /?mono=1. Los otros 13 los mueve el móvil y no se guarda nada. Los nombres del grupo solo salen si la página trae su contenido.
const T = globalThis.MONO_CONTENIDO || demo
const GENTE = ['Miguel', 'Mabel', 'Cristi', 'Pablo', 'Antonio', 'Michel', 'Mario', 'Paula', 'Andrea Zapico', 'Alvarito', 'Carmen', 'Camille', 'Esther', 'Claudia'].map((name, id) => ({ id, name }))
const DIAS = 5, YO = 0
const empieza = () => amanece(nueva({ gente: GENTE, casas: T.casas, mazos: T.mazos }))

export default function MonoDemo() {
  const [S, setS] = useState(empieza), ref = useRef(S), [quieto, setQuieto] = useState(true), [aviso, setAviso] = useState(null), visto = useRef(0), [fin, setFin] = useState(false), [ronda, setRonda] = useState(0)
  const pon = (s) => { ref.current = s; setS(s) }
  const act = useCallback(async (a) => { const r = jugar(ref.current, YO, a); pon(r.S); return r }, [])

  // Los demás juegan mientras tú miras el tablero: uno cada segundo y pico, y no más de lo que toca según las tiradas que llevas gastadas
  const otro = useCallback((libre) => {
    const s = ref.current, tope = libre ? 0 : Math.max(0, s.J[YO].tir - 1), l = s.J.map((_, j) => j).filter((j) => j !== YO && s.J[j].tir > tope || (j !== YO && (s.J[j].pend.length || s.of.some((f) => f.a === j))))
    if (!l.length) return false
    const j = l[Math.floor(Math.random() * l.length)], a = piensa(s, j)
    if (!a) return false
    pon(jugar(s, j, a).S); return true
  }, [])
  useEffect(() => { if (!quieto || fin) return; const i = setInterval(() => { if (document.visibilityState === 'visible') otro() }, 1300); return () => clearInterval(i) }, [quieto, fin, otro])

  // Alguien quiere una calle tuya: una propuesta al día, para ver cómo es
  function proponen(s) {
    const mias = suyas(s, YO).filter((i) => !s.C[i].c)
    for (const i of mias) for (const c of BARRIOS[CASILLAS[i].b].c) {
      const o = deQuien(s, c)
      if (o == null || o === YO || s.C[c].c) continue
      const otra = suyas(s, o).find((x) => x !== c && !s.C[x].c && CASILLAS[x].b !== CASILLAS[i].b), mas = Math.min(s.J[o].din, Math.round(precioOpa(s, i) * (otra ? 0.6 : 1.1) / 10) * 10)
      if (mas > 0) try { return jugar(s, o, { k: 'oferta', pide: i, da: otra ?? null, mas }).S } catch { /* sigue buscando */ }
    }
    return s
  }
  function manana() {
    for (let k = 0; k < 900 && otro(true); k++);
    let s = ref.current
    if (s.dia >= DIAS) { pon(s); fanfarria.tachan(true); return setFin(true) }
    s = amanece(s)
    // de madrugada juega ya parte del grupo
    pon(s); for (let k = 0; k < 24; k++) { const j = 1 + Math.floor(Math.random() * 13), a = piensa(ref.current, j); if (a) pon(jugar(ref.current, j, a).S) }
    pon(proponen(ref.current))
    const L = resumen(ref.current, T, YO, visto.current)
    setAviso({ sobre: `Empieza el día ${ref.current.dia}`, img: dibujo('mensaje'), titulo: 'Mientras no estabas', texto: L.length ? 'Esto es lo que te toca a ti:' : 'Nadie ha caído en lo tuyo. Todavía.', lista: L, boton: 'A jugar', visto: () => { visto.current = ref.current.logn; setAviso(null) } })
  }
  const bienvenida = useMemo(() => ({ img: dibujo('salida'), sobre: 'Ensayo', titulo: 'Monopiñita', texto: `Los 14 en el mismo tablero durante ${DIAS} días, con 5 tiradas al día y sin esperar a nadie. Empiezas con tu calle y ${S.J[YO].din} turrones. Aquí los demás los mueve el móvil.`, boton: 'Empezar', visto: () => { visto.current = ref.current.logn; setAviso(null) } }), [ronda])
  useEffect(() => { setAviso(bienvenida) }, [bienvenida])

  const o = orden(S)
  return (
    <>
      <Mono key={ronda} S={S} yo={YO} T={T} act={act} aviso={aviso} dias={DIAS} onQuieto={setQuieto} onClose={() => { if (globalThis.MONO_CONTENIDO) { visto.current = 0; setFin(false); pon(empieza()); setRonda(ronda + 1) } else location.href = '/' }}
        vacio={<div className="mo-vacio"><p>No te quedan tiradas. El día nuevo se abre a las 22:00 con 5 más.</p><button className="mo-btn" onClick={manana}>{S.dia >= DIAS ? 'Ver quién gana' : 'Saltar a mañana'}<small>Solo en el ensayo</small></button></div>}>
      {fin && (
        <div className="mo-velo">
          <div className="mo-cartel bien">
            <small className="mo-sobre">Se acabó la partida</small>
            <h3>{o[0] === YO ? '¡Mandas en el tablero!' : `Manda ${corto(S.J[o[0]].name)}`}</h3>
            <ul>{o.slice(0, 5).concat(o.indexOf(YO) > 4 ? [YO] : []).map((j) => <li key={j}><b>{o.indexOf(j) + 1}.º</b>{S.J[j].name}<img src={TURRON} alt="" />{fortuna(S, j).toLocaleString('es-ES')}</li>)}</ul>
            <button className="mo-btn" onClick={() => { setFin(false); visto.current = 0; pon(empieza()); setRonda(ronda + 1) }}>Otra partida</button>
          </div>
        </div>
      )}
      </Mono>
      <DialogHost />
    </>
  )
}
