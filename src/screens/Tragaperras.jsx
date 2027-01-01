import { useEffect, useRef, useState } from 'react'
import { Avatar } from '../caras'
import { GRATIS, RODILLO, RODILLO_B, TIRADAS, corto, marcar, premioTraga, quien, tragaPremios } from '../casino'
import Confeti from '../confeti'
import { fanfarria } from '../fanfarria'
import { Titulo } from '../games/portada'
import { sfx, synth } from '../games/sfx'
import { BRASA, MALO, PINITA, ceniceroSrc, copaSrc, simboloSrc } from '../tiendaArt'
import { notify, useAtras, useOcupado } from '../ui'
import { Barra, Cofre, Ronda } from './Bonus'
import { Pin } from './CasinoHoy'
import Doble, { DOBLE_MAX } from './Doble'
import Estreno from './Estreno'

const azar = (l = RODILLO) => l[Math.floor(Math.random() * l.length)]
const NOMBRE = { pina: 'piña', cara: 'tu cara', estrella: 'estrella', regalo: 'regalo', campana: 'campana', carbon: 'carbón', bonus: 'bonus' }
const DOS = { bonus: '¡Dos BONUS!', pina: '¡Dos piñas!', cara: '¡Dos veces tu cara!', estrella: '¡Dos estrellas!', regalo: '¡Dos regalos!', campana: '¡Dos campanas!' }
const TRES = { pina: '¡¡Tres piñas!!', cara: '¡Tres como tú!', estrella: '¡Tres estrellas!', regalo: '¡Tres regalos!', campana: '¡Tres campanas!' }
// Lo que suelta «???» cuando asoma a reírse
const RIE = ['Eso, para mi saco', 'Gracias por la propina', 'Tú sigue, tú sigue', 'Ay, qué penita me das', 'Con esto pago al becario', 'La máquina y yo te queremos']
const vibra = (p) => { try { navigator.vibrate?.(p) } catch {} }
// Cada rodillo, al pararse: un golpe seco, y una campanita que sube si va coincidiendo
const golpe = (i, bien) => { synth.tone(150, 0.16, 'sine', 0.26, 55); synth.noise(0.05, 0.16, 1600, 300); if (bien) synth.tone([660, 880, 1320][i], 0.35, 'triangle', 0.1, null, 0.03); vibra(bien ? 35 : 18) }
const Simbolo = ({ k, p }) => (k === 'cara' ? <Avatar name={p.name} emoji={p.emoji} size={56} mood="happy" /> : <img src={simboloSrc(k)} alt="" draggable={false} />)
// Bombillas por todo el marco, en orden, para que las luces corran alrededor
const ARRIBA = 14, LADO = 14
const LUCES = [...Array.from({ length: ARRIBA }, (_, i) => [(100 * i) / ARRIBA, 0]), ...Array.from({ length: LADO }, (_, i) => [100, (100 * i) / LADO]), ...Array.from({ length: ARRIBA }, (_, i) => [100 - (100 * i) / ARRIBA, 100]), ...Array.from({ length: LADO }, (_, i) => [0, 100 - (100 * i) / LADO])]
const FOCOS = [[8, 9, 46, '#ff4fa0'], [84, 5, 60, '#ffc93a'], [94, 38, 38, '#39d5ff'], [2, 46, 54, '#a05cff'], [88, 66, 50, '#ff5a3c'], [10, 74, 40, '#39d5ff'], [48, 2, 34, '#a05cff']]
// Las casillas de un rodillo, de arriba abajo: las tres que se quedan a la vista y, detrás, las que pasan hasta llegar a las de antes
const tira = (k, antes, n, l) => [azar(l), k, azar(l), ...Array.from({ length: n }, () => azar(l)), ...antes]

export default function Tragaperras({ A, me, d, reload, setHold, onMas }) {
  const [stake, setStake] = useState(5)
  const [rod, setRod] = useState(() => ['cara', 'pina', 'cara'].map((k) => ({ id: 0, c: [azar(), k, azar()], s: 0 })))
  const [gira, setGira] = useState(false)
  const [res, setRes] = useState(null)
  const [cuenta, setCuenta] = useState(0) // el premio va subiendo en el marcador
  const [paro, setParo] = useState(3) // cuántos rodillos se han parado ya
  const [casi, setCasi] = useState(null) // van dos iguales y falta el tercero: cuál es
  const [bote, setBote] = useState(false) // la fiesta de los tres iguales, a pantalla completa
  const [extra, setExtra] = useState(null) // la ronda bonus o el cofre, después de parar los rodillos
  const [dobla, setDobla] = useState(false) // la última tirada aún se puede doblar
  const [doble, setDoble] = useState(0) // lo que se juega al doble o nada
  const alive = useRef(true), timers = useRef([]), antes = useRef([]), barra = useRef(null)
  useEffect(() => { alive.current = true; marcar(me.id, 'traga', 1); return () => { alive.current = false; timers.current.forEach(clearTimeout); setHold(null) } }, [])
  useOcupado(gira || bote || !!extra)
  useAtras(bote, () => setBote(false))
  const { quedan } = d.traga, saldo = d.yo.saldo
  const premios = gira ? antes.current : d.traga.premios // el premio en curso no se enseña hasta que paran los rodillos
  if (!gira) antes.current = d.traga.premios
  const bonus = gira || extra ? barra.current && { ...barra.current, lleva: extra?.[1].cofre ? barra.current.tope : barra.current.lleva } : d.traga.bonus // la barra tampoco se adelanta
  if (!gira && !extra) barra.current = d.traga.bonus
  const luego = (f, ms) => timers.current.push(setTimeout(f, ms))

  async function tirar() {
    if (gira || extra) return
    timers.current = []; setGira(true); setRes(null); setDobla(false); setCuenta(0); setParo(0); setCasi(null); setHold(saldo - stake); sfx.boom()
    let r
    try { r = await A.traga(stake) } catch (e) { notify(e.message); setGira(false); setParo(3); setHold(null); return reload() }
    if (!alive.current) return
    reload()
    const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches, dos = r.r[0] === r.r[1] && r.r[0] !== 'carbon' // con dos iguales, el tercero se hace de rogar
    const S = quiet ? [0.2, 0.3, 0.4] : [1.1, 1.7, dos ? 4.6 : 2.3]
    setRod((v) => v.map((x, i) => ({ id: x.id + 1, c: tira(r.r[i], x.c.slice(0, 3), Math.round(S[i] * 13), d.traga.bonus ? RODILLO_B : RODILLO), s: S[i], lento: i === 2 && dos && !quiet })))
    S.forEach((s, i) => luego(() => { setParo(i + 1); golpe(i, r.r[i] !== 'carbon' && r.r.slice(0, i).includes(r.r[i])) }, s * 920)) // al 92 % toca su sitio y rebota
    if (!quiet) { for (let t = 60; t < 1650; t += 85) luego(sfx.tap, t); if (dos) {
      luego(() => { setCasi(r.r[0]); fanfarria.redoble(2.4) }, S[1] * 920 + 120)
      for (let t = 1900, g = 420; t < 4100; t += g, g = Math.max(230, g * 0.9)) luego(() => { synth.tone(74, 0.2, 'sine', 0.3, 42); vibra(22) }, t)
    } }
    luego(() => {
      const p = premioTraga(r.r)
      if (r.ronda) { // tres BONUS: el premio se cuenta en la ronda
        setGira(false); setCasi(null); setRes({ ...r, ...p, malo: null }); setCuenta(r.pays); return setExtra(['ronda', r])
      }
      if (r.cofre) { setExtra(['llena', r]); luego(() => setExtra(['cofre', r]), 1300) } // que dé tiempo a ver la barra llena
      if (quiet) setCuenta(r.pays); else for (let i = 0; i <= 14; i++) luego(() => { setCuenta(Math.round((r.pays * i) / 14)); if (r.pays > r.stake) synth.tone(880 + i * 70, 0.06, 'square', 0.03) }, i * (p.n === 3 ? 110 : 45))
      setGira(false); setCasi(null); setHold(r.cofre ? saldo - r.stake + r.pays : null)
      const malo = !r.pays && (p.n === 3 || Math.random() < 0.3) ? RIE[Math.floor(Math.random() * RIE.length)] : null
      setRes({ ...r, ...p, malo })
      if (p.n === 3 && r.pays) setBote(true)
      if (r.doble) setDobla(true)
      if (malo) return [330, 294, 262, 220].forEach((f, i) => synth.tone(f, 0.16, 'sawtooth', 0.07, f * 0.8, i * 0.17))
      if (r.pays > r.stake) fanfarria.tachan(p.veces >= 8); else if (r.pays) sfx.good(); else sfx.bad()
    }, S[2] * 1000 + 120)
  }

  const cierra = () => { sfx.tap(); const [q, r] = extra; if (q === 'ronda' && r.cofre) return setExtra(['cofre', r]); setExtra(null); setHold(null) }
  const gana = res && res.pays > res.stake
  const dice = extra?.[0] === 'ronda' ? '¡¡RONDA BONUS!!' : casi ? `${DOS[casi]} A ver…` : gira ? '¡Suerte!' : !res ? 'Tira de la palanca'
    : res.malo && res.n !== 3 ? `«???»: ${res.malo}` : res.n === 3 && res.k === 'carbon' ? 'Tres de carbón. Algo habrás hecho'
      : res.n === 3 && res.k === 'pina' ? '¡¡TRES PIÑAS!!'
        : gana ? '¡Premio!' : res.pays ? 'Recuperas lo tuyo' : 'Nada. La siguiente es la buena'
  const q = Math.min(1, Math.ceil((quedan / TIRADAS) * 10) / 10) // la copa y el cigarrillo duran lo que las tiradas del día
  const no = quedan < 1 ? 'Sin tiradas por ahora' : saldo < stake ? 'No te llegan las piñitas' : null
  return (
    <>
      {d.traga.bonus && <Estreno A={A} me={me} juego="traga" nombre="la tragaperras mejorada" pausa={gira || bote || !!extra} reload={reload} />}
      <div className={`tg ${casi ? 'gira casi' : gira ? 'gira' : gana ? (res.n === 3 ? 'gana bote' : 'gana') : ''}`}>
        <div className="tg-focos" aria-hidden="true">{FOCOS.map(([x, y, s, c], i) => <i key={i} style={{ left: `${x}%`, top: `${y}%`, width: s, height: s, background: c, animationDelay: `${-i * 0.9}s` }} />)}</div>
        <div className="tg-rayos" aria-hidden="true" />
        <div className="tg-maq">
          <div className="tg-rotulo" aria-hidden="true"><i>★</i>{[...'Piñita Loca'].map((c, i) => <span key={i} style={{ '--i': i }}>{c === ' ' ? '\u00a0' : c}</span>)}<i>★</i></div>
          <div className="tg-cuerpo">
            <div className="tg-luces" aria-hidden="true">{LUCES.map(([x, y], i) => <i key={i} className={`l${i % 3}`} style={{ left: `${x}%`, top: `${y}%`, '--i': i % 6 }} />)}</div>
            <div className="tg-caja">
              <div className="tg-rod">
                {rod.map((x, i) => (
                  <div key={i} className={res?.veces > 0 && res.r[i] === res.k ? 'si' : gira ? (paro > i ? 'paro' : 'va') : ''}>
                    <div key={x.id} className={`tg-tira ${x.lento ? 'lento' : ''}`} style={{ '--n': x.c.length - 3, animationDuration: `${x.s}s` }}>{x.c.map((k, j) => <span key={j}><Simbolo k={k} p={me} /></span>)}</div>
                  </div>
                ))}
                <u aria-hidden="true" />
              </div>
            </div>
            <div className="tg-led"><b aria-live="polite">{dice}</b>{gana && <strong>{cuenta}</strong>}</div>
            {dobla && gana && !gira && !extra && res.pays <= DOBLE_MAX && <button className="db-boton" onClick={() => { sfx.tap(); setDobla(false); setDoble(res.pays) }}>¿Doble o nada con {res.pays}?</button>}
            {bonus && <Barra {...bonus} />}
            <div className="tg-mandos">
              <div className="cs-fichas tg-fichas">{[5, 10, 20].map((n) => <button key={n} className={`fi f${n === 20 ? 25 : n} ${stake === n ? 'on' : ''}`} disabled={gira} aria-pressed={stake === n} aria-label={`Apostar ${n}`} onClick={() => { sfx.tap(); setStake(n) }}>{n}</button>)}</div>
              <button className="cs-go" disabled={gira || !!extra || !!no} onClick={tirar}>{no || <>Tirar por {stake}<small>{quedan === 1 ? 'Te queda 1 tirada' : `Te quedan ${quedan} tiradas`}</small></>}</button>
            </div>
            <Palanca gira={gira} no={!!no || !!extra} onTira={tirar} />
          </div>
        </div>
        {d.extra && quedan < 1 && !gira && <button className="rc-boton on tg-mas" onClick={onMas}>Consigue más tiradas</button>}
        {res?.malo && <div className="tg-malo" aria-hidden="true"><img src={MALO} alt="" draggable={false} /><b>JA</b><b>JA</b><b>JA</b></div>}
        <div className={`tg-mesa ${res?.malo ? 'roba' : ''}`} aria-hidden="true">
          <img className="tg-copa" src={copaSrc(q)} alt="" draggable={false} />
          <span className="tg-pila">{[0, 1, 2, 3].map((i) => <img key={i} src={PINITA} alt="" draggable={false} style={{ '--i': i }} />)}</span>
          <span className="tg-cen"><img src={ceniceroSrc(q)} alt="" draggable={false} />{q > 0 && <span className="tg-humo" style={{ left: `${BRASA(q) - 4}%` }}><i /><i /><i /><i /></span>}</span>
          {gana && <span className="tg-chorro">{Array.from({ length: res.n === 3 ? 18 : 8 }, (_, i) => <img key={i} src={PINITA} alt="" style={{ '--x': `${((i * 53) % 150) - 75}px`, animationDelay: `${i * 0.07}s` }} />)}</span>}
        </div>
      </div>
      {bote && res && <Bote res={res} cuenta={cuenta} me={me} onClose={() => { sfx.tap(); setBote(false) }} />}
      {doble > 0 && <Doble A={A} me={me} n={doble} onClose={() => { setDoble(0); setRes(null); setHold(null); reload() }} />}
      {extra?.[0] === 'ronda' && <Ronda ronda={extra[1].ronda} stake={extra[1].stake} Simbolo={Simbolo} me={me} onClose={cierra} />}
      {extra?.[0] === 'cofre' && !bote && <Cofre n={extra[1].cofre} onClose={cierra} />}
      <div className="panel">
        <h3>Lo que paga por {stake}</h3>
        <table className="tg-tabla"><thead><tr><th /><th>Tres iguales</th><th>Dos iguales</th></tr></thead><tbody>
          {bonus && <tr><td><Simbolo k="bonus" p={me} /><span>Bonus</span></td><td><b className="tb-gratis">{GRATIS} tiradas gratis</b></td><td><Pin n={stake} /></td></tr>}
          {tragaPremios().map(([k, tres, dos]) => <tr key={k}><td><Simbolo k={k} p={me} /><span>{NOMBRE[k][0].toUpperCase() + NOMBRE[k].slice(1)}</span></td><td>{tres ? <Pin n={tres * stake} /> : 'Nada'}</td><td>{dos ? <Pin n={dos * stake} /> : 'Nada'}</td></tr>)}
        </tbody></table>
        <p className="hint">Cuenta la fila del centro y da igual el orden. Puedes tirar {TIRADAS} veces al día, y las tiradas extra que ganes no caducan.</p>
        {bonus && <p className="hint">En la ronda bonus todo paga el doble. El cofre se llena con {bonus.tope} tiradas, no se vacía de un día para otro y da entre 2 y 10 veces lo que apuestes de media.</p>}
      </div>
      {premios.length > 0 && <div className="panel"><h3>Los últimos premios gordos</h3>{premios.map((x) => { const p = quien(d, x.who); return <div key={x.id} className="tg-premio"><Avatar name={p.name} emoji={p.emoji} size={36} mood="happy" /><b>{corto(p.name)}</b><span aria-label={x.r.map((k) => NOMBRE[k]).join(', ')}>{x.r.map((k, i) => <Simbolo key={i} k={k} p={p} />)}</span><Pin n={x.pays} /></div> })}</div>}
    </>
  )
}

// La palanca se arrastra hacia abajo con el dedo; al soltarla abajo, tira. También vale tocarla.
function Palanca({ gira, no, onTira }) {
  const [p, setP] = useState(0) // cuánto está bajada, de 0 a 1
  const [golpe, setGolpe] = useState(false)
  const D = useRef(null), arrastre = useRef(false)
  useEffect(() => { if (!gira) return; setGolpe(true); const t = setTimeout(() => setGolpe(false), 260); return () => clearTimeout(t) }, [gira])
  const mueve = (e) => {
    const d = D.current; if (!d) return
    const q = Math.min(1, Math.max(0, (e.clientY - d.y) / d.largo))
    if (q > 0.08) arrastre.current = true
    if (q > 0.7 !== d.lista) { d.lista = q > 0.7; if (d.lista) { synth.noise(0.05, 0.2, 2600, 500); vibra(20) } }
    setP(q)
  }
  const suelta = (e) => { const d = D.current; D.current = null; setP(0); if (d?.lista && e.type === 'pointerup') onTira() }
  return (
    <button className={`tg-palanca ${D.current ? 'mano' : ''}`} style={{ '--p': golpe ? 1 : p }} aria-label="Tirar de la palanca" disabled={gira || no}
      onPointerDown={(e) => { arrastre.current = false; D.current = { y: e.clientY, largo: e.currentTarget.clientHeight * 0.75, lista: false }; e.currentTarget.setPointerCapture?.(e.pointerId) }}
      onPointerMove={mueve} onPointerUp={suelta} onPointerCancel={suelta} onClick={() => { if (!arrastre.current) onTira() }}><i /><b /></button>
  )
}

// Tres iguales con premio: fiesta a pantalla completa. Se cierra tocando en cualquier parte.
function Bote({ res, cuenta, me, onClose }) {
  const gordo = res.k === 'pina', listo = cuenta >= res.pays
  return (
    <div className={`tg-bote ${gordo ? 'gordo' : ''}`} role="dialog" aria-modal="true" aria-label="Premio gordo" onClick={() => listo && onClose()}>
      <div className="tg-bote-rayos" aria-hidden="true" />
      <div className="tg-lluvia" aria-hidden="true">{Array.from({ length: gordo ? 30 : 16 }, (_, i) => <img key={i} src={gordo && i % 3 === 0 ? simboloSrc('pina') : PINITA} alt="" style={{ left: `${(i * 37) % 97}%`, width: 24 + ((i * 13) % 22), animationDelay: `${((i * 29) % 40) / 14}s`, animationDuration: `${2 + ((i * 17) % 10) / 7}s` }} />)}</div>
      <Titulo text={TRES[res.k]} />
      <div className="tg-bote-tres">{[0, 1, 2].map((i) => <span key={i} style={{ '--i': i }}><Simbolo k={res.k} p={me} /></span>)}</div>
      <div className="tg-bote-n"><Pin n={cuenta} /></div>
      <p>{res.veces} veces lo que has puesto</p>
      <button className="cs-go" disabled={!listo} onClick={onClose}>¡A la saca!</button>
      <Confeti power={gordo ? 260 : 150} rain={gordo ? 5 : 0} y={0.38} />
    </div>
  )
}
