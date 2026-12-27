import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { sfx } from '../games/sfx'
import { useAtras, useOcupado, useWakeLock } from '../ui'
import Aprende from './Aprende'
import Carta, { DON, Don } from './Carta'
import Equipos from './Equipos'
import Fechas from './Fechas'
import Guerra, { cuando } from './Guerra'
import Malo from './Malo'
import Practica from './Practica'
import { Cara, gorro, src } from './Tablero'
import Tumbado from './Tumbado'
import { prepara } from './figuras'
import { intro } from './historia'
import { creaMapa } from './mapa'
import { sal } from './pantalla'
import { nueva, suyos } from './reglas'
import { contenido, descifra, ponFechas, tablero } from './sitio'
import { EQ, LOS, TUYA, mayus } from './textos'
import './zonas.css'
import './quintowar.css'

// QuintoWar dentro de la app: portada con la historia, los equipos, las reglas, la partida de práctica y la de verdad.
// x: lo que dice el servidor { abierto, manda, llave, plan, partida }. Quien manda lo ve antes que nadie y lo abre desde aquí
export default function QuintoWar({ A, me, x, onCambia, onClose }) {
  const [listo, setListo] = useState(false), [err, setErr] = useState(''), [ve, setVe] = useState(null), [ocupado, setOcupado] = useState(false), [carta, setCarta] = useState(null)
  useEffect(() => { let vivo = true; setErr(''); descifra(x.llave).then(() => vivo && setListo(true)).catch(() => vivo && setErr('No se ha podido cargar. Mira si tienes conexión.')); return () => { vivo = false } }, [x.llave, err === 'otra'])
  ponFechas(x.plan)
  useEffect(() => sal, [])
  useEffect(() => { if (S) prepara(S.J.filter((j) => !j.extra).map((j) => [j]), true) }, [listo])
  useWakeLock(true); useOcupado(true); useAtras(true, () => (carta ? setCarta(null) : ve ? setVe(null) : onClose()))
  const T = listo ? contenido() : null, M = useMemo(() => T && creaMapa(T.zonas), [T]), S = useMemo(() => T && nueva(M, T.gente), [T])
  const yo = T ? Math.max(0, T.gente.findIndex((g) => g[0] === (me.hidden || me.tester ? 'Miguel' : me.name))) : 0
  // La primera vez, el malo cuenta su plan antes que nada
  useEffect(() => { if (!listo) return; let ya = true; try { ya = localStorage.getItem('tp_quintowar_malo'); localStorage.setItem('tp_quintowar_malo', '1') } catch { /* sin sitio donde guardar */ } if (!ya) setVe('malo') }, [listo])
  const abre = (k) => { sfx.tap(); setVe(k) }
  async function puerta(si) { setOcupado(true); setErr(''); try { await A.zonasAbrir(si); await onCambia(); if (si) sfx.level() } catch (e) { setErr(e.message) } finally { setOcupado(false) } }

  const P = x.partida, sale = () => { onCambia(); abre(null) }
  const j = S?.J[yo], fecha = x.plan && !P && new Date(`${x.plan.empieza}T12:00`).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })
  return createPortal(
    <div className="qw">
      {!listo ? <div className="zo-velo"><div className="qw-carga">{err && err !== 'otra' ? <><p>{err}</p><button className="zo-btn" onClick={() => setErr('otra')}>Otra vez</button></> : <p>Desplegando el mapa…</p>}<button className="zo-btn papel" onClick={onClose}>Volver</button></div></div>
        : ve === 'practica' ? <Tumbado><Practica T={T} M={M} yo={yo} onSalir={() => abre(null)} /></Tumbado>
        : ve === 'guerra' ? <Tumbado><Guerra A={A} T={T} M={M} me={me} plan={x.plan} onSalir={sale} /></Tumbado>
        : ve === 'aprende' ? <Tumbado><Aprende T={T} M={M} yo={yo} onFin={() => abre('practica')} onSalir={() => abre(null)} /></Tumbado>
        : (
          <div className="qw-portada">
            <div className="qw-mapa" style={{ backgroundImage: `url(${tablero()})` }} />
            <button className="zo-salir" onClick={onClose} aria-label="Cerrar QuintoWar">×</button>
            <header><h1>{T.titulo[0]}</h1><p>{T.titulo[1]}</p></header>
            <div className="qw-bandos">
              {[0, 1].map((e) => <section key={e} className={`e${e} ${e === j.eq ? 'mio' : ''}`}><h2>{EQ[e]}</h2><span>{suyos(S, e).map((q) => <button key={q.id} className={q.id === yo ? 'yo' : ''} onClick={() => { sfx.tap(); setCarta(q) }} aria-label={`Carta de ${q.name}`}><img src={src(q, 'happy')} alt="" />{gorro(q) && <img className="gorro" src={gorro(q)} alt="" />}</button>)}</span></section>)}
            </div>
            <button className="qw-yo" onClick={() => { sfx.tap(); setCarta(j) }}><Cara j={j} s={58} /><span><small>Vas con {LOS[j.eq]}. Tu habilidad:</small><b><Don k={j.pod} s={20} />{DON[j.pod][0]}</b>{mayus(TUYA[j.pod])}.</span></button>
            <nav>
              {P && <button className="zo-btn grande qw-guerra" onClick={() => abre('guerra')}>{P.estado === 'fin' ? 'Cómo acabó la guerra' : 'Entrar en la guerra'}<small>{P.estado === 'fin' ? `Niñas ${P.pts[0]}, niños ${P.pts[1]}` : `Turno ${P.turno}, se descubre ${cuando(P.cierra)}.${P.falta ? ' Te falta mover.' : ' Ya has movido.'}`}</small></button>}
              <button className={`zo-btn ${P ? 'papel' : 'grande'}`} onClick={() => abre('practica')}>Partida de práctica</button>
              <button className="zo-btn papel" onClick={() => abre('aprende')}>Cómo se juega, en un minuto</button>
              <div className="zo-pie"><button className="zo-btn papel" onClick={() => abre('equipos')}>Los equipos</button><button className="zo-btn papel" onClick={() => abre('malo')}>El plan de «???»</button></div>
            </nav>
            <p className="qw-nota">{P ? '' : fecha ? `La guerra empieza el ${fecha}, a las ${x.plan.horas[0]}:00.` : 'La guerra de verdad empezará pronto.'} La práctica es contra el móvil y no cuenta para nada.</p>
            {x.manda && <section className="qw-llave"><p><b>{x.abierto ? 'Abierto para todo el grupo.' : 'Cerrado: de momento solo lo ves tú.'}</b> {x.abierto ? 'Sale en «Hoy» y en el Salón.' : 'Al abrirlo saldrá en «Hoy» y en el Salón de cada móvil.'}</p>{err && <p role="alert">{err}</p>}<button className={`zo-btn ${x.abierto ? 'papel' : ''}`} disabled={ocupado} onClick={() => puerta(!x.abierto)}>{x.abierto ? 'Volver a esconderlo' : 'Abrir para todo el grupo'}</button></section>}
            {x.manda && x.now && P?.estado !== 'fin' && <Fechas key={JSON.stringify(x.plan)} plan={x.plan} viva={P?.estado === 'viva'} onPon={async (f) => { await A.zonasFechas(f); await onCambia() }} />}
          </div>
        )}
      {ve === 'equipos' && <Equipos S={S} T={T} yo={yo} jefes={false} onCierra={() => setVe(null)} />}
      {carta && <Carta j={carta} T={T} tu={carta.id === yo} onCierra={() => setCarta(null)} />}
      {ve === 'malo' && <Malo frases={intro(T)} fin="Seguir" onFin={() => setVe(null)} />}
    </div>, document.body)
}
