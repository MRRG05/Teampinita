import { useEffect, useRef, useState } from 'react'
import Confeti from '../confeti'
import { fanfarria } from '../fanfarria'
import { sfx } from '../games/sfx'
import { FUERA, RUEDA, colorDe, corto, marcar, nivelBote, quien } from '../casino'
import { notify, useOcupado, useWakeLock } from '../ui'
import Bote, { Reventon } from './Bote'
import { Pin } from './CasinoHoy'

const HEX = { verde: '#1f9a55', rojo: '#d0203a', negro: '#1d1822' }, STEP = 360 / 37, SECS = 5.2
const pt = (r, deg) => { const a = ((deg - 90) * Math.PI) / 180; return `${(100 + r * Math.cos(a)).toFixed(2)} ${(100 + r * Math.sin(a)).toFixed(2)}` }
const Rueda = () => (
  <svg viewBox="0 0 200 200" aria-hidden="true">
    <circle cx="100" cy="100" r="99" fill="#6b3a16" /><circle cx="100" cy="100" r="95" fill="#f0b93a" /><circle cx="100" cy="100" r="92" fill="#4a240c" />
    {RUEDA.map((n, i) => (
      <g key={n}>
        <path d={`M${pt(80, (i - 0.5) * STEP)} A80 80 0 0 1 ${pt(80, (i + 0.5) * STEP)} L${pt(42, (i + 0.5) * STEP)} A42 42 0 0 0 ${pt(42, (i - 0.5) * STEP)}Z`} fill={HEX[colorDe(n)]} stroke="#f0c860" strokeWidth=".7" />
        <text transform={`rotate(${i * STEP} 100 100)`} x="100" y="30" textAnchor="middle" fontSize={n ? 8.6 : 9} fontWeight="900" fill="#fff" fontFamily="system-ui,sans-serif">{n || '🍍'}</text>
      </g>
    ))}
    <circle cx="100" cy="100" r="42" fill="#7a4419" stroke="#f0c860" strokeWidth="1.6" />
    {[0, 1, 2, 3].map((i) => <g key={i} transform={`rotate(${i * 90} 100 100)`}><rect x="97.500" y="66" width="5" height="34" rx="2.500" fill="#f0c860" /><circle cx="100" cy="66" r="4.500" fill="#ffe9a8" /></g>)}
    <circle cx="100" cy="100" r="14" fill="#ffd45a" stroke="#a96c00" strokeWidth="2" /><text x="100" y="107" textAnchor="middle" fontSize="17">🍍</text>
  </svg>
)

export default function Ruleta({ A, me, d, reload, setHold }) {
  const [ficha, setFicha] = useState(5)
  const [bets, setBets] = useState({})
  const [last, setLast] = useState(null) // lo apostado en la tirada anterior, para repetir
  const [spin, setSpin] = useState(null) // { turn, ball } grados acumulados
  const [rolling, setRolling] = useState(false)
  const [res, setRes] = useState(null)
  const [show, setShow] = useState(false) // la rueda, a pantalla completa
  const [bote, setBote] = useState(0) // me lo he llevado
  const alive = useRef(true), boteAntes = useRef(null), timers = useRef([]), antes = useRef(0)
  useEffect(() => { alive.current = true; return () => { alive.current = false; timers.current.forEach(clearTimeout); setHold(null) } }, [])
  const total = Object.values(bets).reduce((a, x) => a + x, 0)
  useOcupado(total > 0)
  useEffect(() => { const i = setInterval(() => document.visibilityState === 'visible' && reload(), 15000); return () => clearInterval(i) }, [reload]) // para ver crecer el bote con lo que pierden los demás
  useWakeLock(show) // que ni la gala ni nada tape la rueda mientras gira
  function put(k) {
    if (rolling) return
    const base = bets, sum = total, isN = /^\d+$/.test(k), v = isN ? Math.min(10, (base[k] || 0) + ficha) : (base[k] || 0) + ficha, next = sum - (base[k] || 0) + v
    if (v === base[k]) return notify('En un número, como mucho 10 piñitas.')
    if (next > 100) return notify('Como mucho, 100 piñitas por tirada.')
    if (next > d.yo.saldo) return notify('No te llegan las piñitas.')
    sfx.flip(); setBets({ ...base, [k]: v })
  }
  async function tirar(now) {
    const total = Object.values(now).reduce((a, x) => a + x, 0)
    if (rolling || !total) return
    setBets(now); setShow(true); setRolling(true); setRes(null); setHold(d.yo.saldo - total)
    let r
    try { r = await A.spin(now) } catch (e) { notify(e.message); setRolling(false); setShow(false); setHold(null); return reload() }
    if (!alive.current) return
    reload()
    await new Promise((ok) => setTimeout(ok, 60)) // que la rueda ya esté en pantalla antes de empujarla
    // la rueda acaba con el número arriba; la bola da vueltas al revés y también acaba arriba
    const stop = -RUEDA.indexOf(r.n) * STEP, from = spin?.turn || 0
    setSpin({ turn: from - ((((from - stop) % 360) + 360) % 360) + 360 * 4, ball: (spin?.ball || 0) - 360 * 9 })
    const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches, secs = quiet ? 0.4 : SECS
    if (!quiet) for (let t = 0, gap = 70; t < secs * 1000 - 200; t += gap, gap *= 1.075) timers.current.push(setTimeout(sfx.tap, t))
    timers.current.push(setTimeout(() => {
      setRolling(false); setRes({ ...r, bets: now }); setLast(now); setHold(null)
      if (r.bote) { marcar(me.id, 'bote', -1); return setBote(r.bote) }
      if (r.pays > r.stake) fanfarria.tachan(r.pays >= r.stake * 5); else sfx.bad()
    }, secs * 1000))
  }
  const cell = (k, label, cls) => (
    <button key={k} className={cls} onClick={() => put(k)} aria-label={`${label}${bets[k] ? `, ${bets[k]} apostadas` : ''}`}>
      {label}{bets[k] > 0 && <i>{bets[k]}</i>}
    </button>
  )
  const net = res && res.pays - res.stake
  // mientras rueda, la tirada en curso aún no se enseña en "las últimas"
  const ultimas = rolling ? d.ruleta.ultimas.filter((x) => x.id <= antes.current) : d.ruleta.ultimas
  // ni el bote: si acaba de saltar, se vería vacío antes de parar la bola
  const b = rolling ? boteAntes.current : d.bote
  if (!rolling) boteAntes.current = d.bote
  if (!rolling) antes.current = d.ruleta.ultimas[0]?.id ?? 0
  return (
    <>
      {b && <Bote b={b} me={me} d={d} />}
      <div className="cs-felt rl">
        <div className="rl-media"><Rueda /></div>
        <div className="rl-res"><b>{total ? `${total} en la mesa` : 'Hagan juego'}</b></div>
        <div className="rl-board">
          <div className="rl-nums">{cell('0', '🍍 0', 'verde cero')}{Array.from({ length: 36 }, (_, i) => cell(String(i + 1), String(i + 1), colorDe(i + 1)))}</div>
          <div className="rl-out">{FUERA.map(([k, l]) => cell(k, l, ['rojo', 'negro'].includes(k) ? k : ''))}</div>
        </div>
        <div className="cs-fichas">{[1, 5, 10, 25].map((n) => <button key={n} className={`fi f${n} ${ficha === n ? 'on' : ''}`} aria-pressed={ficha === n} onClick={() => { sfx.tap(); setFicha(n) }}>{n}</button>)}
          <button className="fi all" disabled={rolling || (!total && !last)} onClick={() => setBets(total ? {} : last)}>{total ? 'Quitar' : 'Repetir'}</button></div>
        <button className="cs-go" disabled={rolling || total < 5 || total > d.yo.saldo} onClick={() => tirar(bets)}>{total < 5 ? 'Apuesta 5 o más' : total > d.yo.saldo ? 'No te llegan las piñitas' : `Girar con ${total}`}<small>{b?.hay >= b?.minimo && b.quedan > 0 ? (total < b.apuesta ? `Con ${b.apuesta} o más, optas al bote` : `Optas al bote de ${b.hay.toLocaleString('es-ES')}`) : 'Tiradas sin límite, hasta 100 piñitas cada una'}</small></button>
      </div>
      {ultimas.length > 0 && <div className="panel"><h3>Lo que ha ido saliendo</h3><div className="rl-hist">{ultimas.map((x) => <span key={x.id}><i className={`rl-n ${colorDe(x.n)}`}>{x.n || '🍍'}</i><small>{corto(quien(d, x.who).name)}</small><em className={x.amount > 0 ? 'up' : 'dn'}>{x.amount > 0 ? '+' : ''}{x.amount}</em></span>)}</div></div>}
      {b && <div className="panel rules">
        <h3>El bote de la Ruleta calentita</h3>
        <p>1 de cada 5 piñitas que se pierden en la ruleta y en la tragaperras va al bote, hasta 100 al día por persona.</p>
        <p>Cuando llega a {b.minimo}, puede saltar en cualquier tirada de {b.apuesta} o más, salga el número que salga. Quien lo saca se lo lleva entero y el bote vuelve a cero.</p>
        <p>Cuanto más apuestas, más opciones: con 100 tienes cinco veces las de 20. Y cuanto más lleno está, más fácil es que salte.{b.uno && ` Ahora, apostando 20, salta 1 de cada ${b.uno} veces.`}</p>
        <p>Cada día optas con tus 20 primeras tiradas de {b.apuesta} o más. Lo que paga la ruleta es lo de siempre.</p>
      </div>}
      <div className="panel rules">
        <h3>Lo que paga</h3>
        <p>Un número: 36 veces lo apostado. Una docena: 3 veces. Rojo, negro, par, impar y mitades: el doble.</p>
        <p>Si sale el 🍍 0, solo cobra quien haya apostado al 0. Hasta 100 piñitas por tirada y 10 por número.</p>
      </div>
      {show && (
        <div className={`rl-show ${b?.hay >= b?.minimo ? `bo-n${nivelBote(b.hay)}` : ''}`} role="dialog" aria-modal="true">
          {b?.hay >= b?.minimo && !bote && <div className="bo-chapa">🔥 Bote <Pin n={b.hay} /></div>}
          <div className="rl-stage">
            <div className="rl-wheel" style={{ transform: `rotate(${spin?.turn || 0}deg)` }}><Rueda /></div>
            <div className={`rl-ball ${rolling && spin ? 'go' : ''}`} style={{ transform: `rotate(${spin?.ball || 0}deg)` }}><i /></div>
          </div>
          <div className="rl-res" aria-live="polite">
            {!res ? <b>No va más…</b> : <><span className={`rl-n ${colorDe(res.n)}`}>{res.n || '🍍'}</span><b className={net > 0 ? 'up' : ''}>{net > 0 ? `¡Ganas ${net}!` : net === 0 ? 'Te quedas igual' : res.pays ? `Recuperas ${res.pays} de ${res.stake}` : 'La banca gana'}</b></>}
          </div>
          <div className="rl-pie">{res && <>
            <button className="cs-go" onClick={() => { setShow(false); setRes(null); setBets({}) }}>Volver a la mesa</button>
            {res.stake <= d.yo.saldo && <button className="rl-otra" onClick={() => tirar(res.bets)}>Repetir la misma ({res.stake})</button>}
          </>}</div>
          {bote > 0 && <Reventon n={bote} onClose={() => setBote(0)} />}
          {res && !bote && net > 0 && <Confeti power={net >= 50 ? 170 : 80} y={0.3} />}
        </div>
      )}
    </>
  )
}
