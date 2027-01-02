import { useCallback, useRef, useState } from 'react'
import { Avatar } from '../caras'
import Confeti from '../confeti'
import { sfx } from '../games/sfx'
import { DialogHost, ask } from '../ui'
import Mono, { Tur } from './Mono'
import { dibujo } from './arte'
import demo from './contenidoDemo'
import { espera, fortuna, jugar, nueva, orden, piensa, vivos } from './reglas'
import './mono.css'

// Contra la máquina: a los demás los mueve el móvil y no se guarda nada fuera de él. Es el ensayo (/?mono=1) y «Practicar» dentro de la sala. Los nombres de las calles del grupo solo salen si la página trae su contenido.
const PRUEBA = globalThis.MONO_CONTENIDO || demo
const GENTE = ['Miguel', 'Mabel', 'Cristi', 'Pablo', 'Antonio', 'Michel', 'Mario', 'Paula', 'Andrea Zapico', 'Alvarito', 'Carmen', 'Camille', 'Esther', 'Claudia'].map((name, id) => ({ id, name }))
const LLAVE = 'mono_ensayo2'
const guarda = (S) => { try { S ? localStorage.setItem(LLAVE, JSON.stringify(S)) : localStorage.removeItem(LLAVE) } catch { /* sin memoria, se juega igual */ } }
const vieja = () => { try { const S = JSON.parse(localStorage.getItem(LLAVE)); return S?.gana == null ? S : null } catch { return null } }

export default function MonoDemo({ T = PRUEBA, me, onClose }) {
  const gente = me ? [{ id: 0, name: me.name }, ...GENTE.filter((p) => p.name !== me.name).map((p) => ({ ...p, id: p.id || 99 }))] : GENTE
  const [ini, setIni] = useState(null), [van, setVan] = useState([1, 3, 4]), [bote, setBote] = useState(false), [ant, setAnt] = useState(vieja)
  const empieza = (S) => { sfx.start(); guarda(S); setIni(S) }
  if (ini) return <Mesa T={T} key={ini.J.map((p) => p.id).join() + ini.ronda} ini={ini} salir={() => { setAnt(vieja()); setIni(null) }} />
  return (
    <div className="mnp playing mo-inicio">
      {onClose && <button className="mo-x mo-sal" aria-label="Volver" onClick={onClose}>✕</button>}
      <h2 className="mo-tit">{[...'Piñapoly'].map((l, i) => <i key={i} style={{ '--n': i }}>{l}</i>)}</h2>
      <div className="mo-ficha">
        {ant && <button className="mo-btn" onClick={() => empieza(ant)}>Seguir la partida<small>Ronda {ant.ronda}, con {ant.J.length === 2 ? 'un rival' : `${ant.J.length - 1} rivales`}</small></button>}
        <h3>{ant ? 'O empieza otra' : '¿Contra quién juegas?'}</h3>
        <p className="mo-nota">Elige de 1 a 7 rivales. Los mueve el móvil.</p>
        <div className="mo-quien">{gente.slice(1).map((p) => { const on = van.includes(p.id); return <button key={p.id} className={on ? 'on' : ''} aria-pressed={on} disabled={!on && van.length >= 7} onClick={() => { sfx.tap(); setVan(on ? van.filter((x) => x !== p.id) : [...van, p.id]) }}><Avatar name={p.name} size={44} mood={on ? 'happy' : 'idle'} /><b>{p.name.split(' ')[0]}</b></button> })}</div>
        <button className={`mo-op ${bote ? 'on' : ''}`} role="switch" aria-checked={bote} onClick={() => { sfx.tap(); setBote(!bote) }}><i /><span><b>Bote en la casilla de descanso</b><small>Las multas se guardan allí y se las lleva quien cae. No es de las reglas oficiales.</small></span></button>
        <button className={`mo-btn ${ant ? 'no' : ''}`} disabled={!van.length} onClick={() => empieza(nueva({ gente: gente.filter((p) => !p.id || van.includes(p.id)), mazos: T.mazos, op: { bote } }))}>Empezar</button>
      </div>
      {!me && <DialogHost />}
    </div>
  )
}

function Mesa({ T, ini, salir }) {
  const [S, setS] = useState(ini), ref = useRef(ini), bus = useRef(null), yo = ini.J.findIndex((p) => p.id === 0), [final, setFinal] = useState(null)
  const pon = (r) => { ref.current = r.S; setS(r.S); guarda(r.S.gana == null ? r.S : null); return r }
  const act = useCallback(async (a) => pon(jugar(ref.current, yo, a)), [])
  // Cuando la pantalla ha terminado de contar lo anterior, juega el siguiente
  const libre = useCallback(() => {
    const s = ref.current
    if (s.gana != null) { setFinal({ j: s.gana }); return }
    const e = espera(s), j = !s.sub && vivos(s).find((q) => q !== yo && s.of.some((f) => f.a === q))
    const q = typeof j === 'number' ? j : e.j
    if (q === yo) return
    const t = setTimeout(() => {
      let a = piensa(s, q)
      if (a?.k === 'oferta' && a.a === yo && pedidas.current[a.pido + '-' + q] >= s.ronda - 5) a = { k: 'terminar' } // no insistir con lo mismo
      if (a?.k === 'oferta' && a.a === yo) pedidas.current[a.pido + '-' + q] = s.ronda
      if (a) bus.current?.(pon(jugar(s, q, a)))
    }, e.k === 'subasta' ? 450 : 350)
    return () => clearTimeout(t)
  }, [])
  const pedidas = useRef({})
  const l = final && orden(S), g = final?.j ?? l?.[0]
  return (
    <>
      <Mono S={S} yo={yo} T={T} act={act} bus={bus} onLibre={libre} pausa={!!final} onClose={async () => { if (S.gana != null) return salir(); if (await ask('La partida se queda guardada en este móvil.', { ok: 'Salir', cancel: 'Seguir jugando' })) salir() }}>
        {final && (
          <div className="mo-velo">
            <div className="mo-cartel bien">
              <small className="mo-sobre">Se acabó la partida</small>
              <div className="mo-pic">{g === yo ? <img src={dibujo('salida')} alt="" /> : <Avatar name={S.J[g].name} size={104} mood="happy" />}</div>
              <h3>{g === yo ? '¡Has ganado!' : `Gana ${S.J[g].name}`}</h3>
              <ul>{l.map((j, k) => <li key={j}><b>{k + 1}.º</b><Avatar name={S.J[j].name} size={28} />{S.J[j].name}<span>{S.J[j].fuera ? 'En la ruina' : <Tur n={fortuna(S, j)} />}</span></li>)}</ul>
              <button className="mo-btn" onClick={salir}>Otra partida</button>
            </div>
            {g === yo && <Confeti power={180} rain={4} y={0.4} />}
          </div>
        )}
      </Mono>
      {!me && <DialogHost />}
    </>
  )
}
