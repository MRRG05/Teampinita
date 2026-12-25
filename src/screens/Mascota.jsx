import { useEffect, useMemo, useRef, useState } from 'react'
import { bicho } from '../bichos'
import { Avatar } from '../caras'
import { sfx } from '../games/sfx'
import { ROPA, animo, balido, corto, cuenta, esFavorita, favorita, frase, propio, ropa, sucia, trato } from '../mascota'
import { notify, useAtras, useOcupado } from '../ui'
import { fmtLeft, fmtMsgTime } from '../util'
import { Calle, Cuarto, Lata, Trasto, TRASTOS, cuantos } from './MascotaArt'
import './mascota.css'

const de = (n) => Math.floor(Math.random() * n)
const lista = (a) => (a.length < 2 ? a[0] : `${a.slice(0, -1).join(', ')} y ${a[a.length - 1]}`)

// ---------- su cuarto ----------
const BARRAS = [['comida', '🥕', 'Barriga'], ['limpia', '🧼', 'Limpieza'], ['cuarto', '🛏️', 'Cuarto'], ['marcha', '⚡', 'Marcha']]
const CUIDAR = [['comer', '🥕', 'Darle de comer'], ['duchar', '🚿', 'Ducharla'], ['pasear', '🦮', 'Sacarla'], ['jugar', '🎾', 'Jugar'], ['cuarto', '🧹', 'Arreglarle el cuarto']]
const LIAR = [['lata', null, 'Darle una lata'], ['musica', '🔊', 'Ponerle reguetón'], ['guerra', '🪶', 'Guerra de almohadas']]
const COMIDA = [['heno', '🌾', 'Heno'], ['turron', '🍫', 'Turrón'], ['calcetin', '🧦', 'Un calcetín']]
const GESTO = { comer: 'come', duchar: 'sacude', cuarto: 'mira', jugar: 'embiste', pasear: 'salta', lata: 'vibra', musica: 'baila', guerra: 'embiste', propia: 'salta', calma: 'mimo' }

export default function Mascota({ A, me, d, put, load, onClose }) {
  const B = bicho(d.bicho), P = propio(d, me.name)
  const [modo, setModo] = useState(null) // lo que se está haciendo con ella: comer, duchar, cuarto, jugar, pasear, calma
  const [dice, setDice] = useState(() => frase(d, me))
  const [pasa, setPasa] = useState(null) // lo último que ha pasado, contado
  const [gesto, setGesto] = useState('') // animación en marcha
  const [vuela, setVuela] = useState(null) // lo que se le da, volando hacia ella
  const [busy, setBusy] = useState(false)
  const [estrena, setEstrena] = useState(null)
  const arriba = useRef(null), relojes = useRef([])
  const luego = (f, ms) => relojes.current.push(setTimeout(f, ms))
  useEffect(() => { load(); return () => relojes.current.forEach(clearTimeout) }, [])
  useOcupado(true)
  const cerrar = () => (modo && !busy ? setModo(null) : onClose())
  useAtras(true, cerrar)
  useEffect(() => { const k = (e) => e.key === 'Escape' && cerrar(); addEventListener('keydown', k); return () => removeEventListener('keydown', k) })

  const mood = animo(d), l = d.lio, fav = favorita(d), noche = d.duerme || new Date(Date.now() + d.offset).getHours() >= 19 || new Date(Date.now() + d.offset).getHours() < 7
  const puesta = ropa(d), quedan = d.ratos

  // Se manda al terminar el gesto; el servidor decide cómo se lo ha tomado
  async function hacer(que) {
    const k = que.split(':')[0], antes = d
    setBusy(true)
    try {
      const r = await A.cuidar(que)
      const mal = r.v > 2
      put(r); setModo(null); setPasa(cuenta(r, { who: me.name, what: que, v: r.v })); setVuela(null)
      setGesto(''); requestAnimationFrame(() => setGesto(mal && !['lata', 'musica'].includes(k) ? 'embiste' : GESTO[k]))
      luego(() => setGesto(''), k === 'musica' || k === 'lata' ? 3600 : 1500)
      balido(B.tono * (k === 'lata' ? 1.5 : mal ? 0.85 : 1), mal ? 1.4 : 1); if (mal) sfx.boom(); else sfx.star()
      setDice(r.lio && !antes.lio ? '¡Se acabó! ¡AHORA VAIS A VER!' : frase(r, me))
      const nueva = ROPA.find(([, n]) => antes.total < n && r.total >= n)
      if (nueva) setEstrena(nueva)
    } catch (e) { setModo(null); setVuela(null); notify(e.message); load() } finally { setBusy(false) }
  }
  const lanzar = (que, i) => { setVuela({ i, k: Date.now() }); sfx.flip(); setBusy(true); luego(() => hacer(que), 750) }
  const elegir = (k) => {
    if (busy) return
    sfx.tap(); setPasa(null); arriba.current?.scrollTo({ top: 0, behavior: 'smooth' })
    if (k === 'lata') return lanzar('lata', 'lata')
    if (k === 'musica') return lanzar('musica', '🎶')
    if (k === 'guerra') return lanzar('guerra', '🪶')
    if (k === 'propia') return lanzar('propia', P.i)
    const lleno = { comer: d.comida, duchar: d.limpia, cuarto: d.cuarto }[k]
    if (lleno >= 92) return notify({ comer: 'No le cabe nada más. Y mira que lo ha intentado.', duchar: 'Está limpia. Si la mojas otra vez, encoge.', cuarto: 'El cuarto está perfecto. Le está dando ansiedad.' }[k])
    setModo(k)
  }
  const tocar = () => { if (modo || busy) return; balido(B.tono * (0.85 + Math.random() * 0.4), 0.7); setDice(d.duerme ? B.DICE.dormida[de(2)] : Math.random() < 0.5 ? B.TOCAR[de(B.TOCAR.length)] : frase(d, me)); setGesto(''); requestAnimationFrame(() => setGesto('toque')); luego(() => setGesto(''), 500) }

  const Animal = (p) => <B.Bicho mood={mood} ropa={puesta} sucia={sucia(d)} id="mcb" {...p} />
  const bloqueo = d.duerme ? 'dormida' : l ? 'lio' : ''
  const yo = d.gente.find((g) => g.id === me.id)
  return (
    <div className="mc" role="dialog" aria-modal="true" aria-label={`El cuarto de ${d.nombre}`}>
      <div className="mc-scroll" ref={arriba}>
        <div className={`mc-escena ${mood} ${modo || ''}`}>
          {modo === 'pasear' ? <Calle noche={noche} /> : <Cuarto orden={d.cuarto} noche={noche} />}
          {modo !== 'pasear' && <>
            {fav && <div className={`mc-foto ${d.cuarto < 35 ? 'torcida' : ''}`} title={`Su ojito derecho: ${fav.name}`}><Avatar name={fav.name} emoji={fav.emoji} size={44} mood="happy" /></div>}
            <div className="mc-balda" aria-label={d.botin.length ? `Ha robado cosas a ${lista(d.botin.map(corto))}` : undefined}>{d.botin.map((n) => <span key={n}>{propio(d, n).ri}</span>)}</div>
            {modo !== 'cuarto' && TRASTOS.slice(0, cuantos(d.cuarto)).map((t, i) => <span key={i} className="mc-trasto" style={{ left: `${t.x}%`, top: `${t.y}%` }}><Trasto i={i} /></span>)}
          </>}
          <div className="mc-cab"><h2>{d.nombre}</h2><button className="mc-x" onClick={cerrar}>{modo ? 'Dejarlo' : 'Cerrar'}</button></div>
          {!modo && !vuela && <p className={`mc-dice ${mood}`} key={dice}>{dice}</p>}
          {!['duchar', 'jugar', 'pasear', 'calma'].includes(modo) && <button className={`mc-ella ${gesto}`} onClick={tocar} aria-label={`Tocar a ${d.nombre}`}><Animal /></button>}
          {vuela && <span className="mc-vuela" key={vuela.k}>{vuela.i === 'lata' ? <Lata /> : vuela.i}</span>}
          {gesto === 'baila' && <span className="mc-notas" aria-hidden="true"><i>🎵</i><i>🎶</i><i>🎵</i></span>}
          {(modo === 'duchar' || modo === 'calma') && <Frotar key={modo} ducha={modo === 'duchar'} Animal={Animal} listo={() => hacer(modo === 'duchar' ? 'duchar' : 'calma')} />}
          {modo === 'cuarto' && <Recoger orden={d.cuarto} listo={() => hacer('cuarto')} />}
          {modo === 'jugar' && <Torear Animal={Animal} tono={B.tono} listo={() => hacer('jugar')} />}
          {modo === 'pasear' && <Pasear B={B} Animal={Animal} busy={busy} elegir={hacer} />}
          {modo === 'comer' && !vuela && <div className="mc-menu">{COMIDA.map(([k, i, t]) => <button key={k} onClick={() => lanzar(`comer:${k}`, i)}><i>{i}</i>{t}</button>)}</div>}
        </div>

        <div className="mc-cuerpo-p">
          {pasa && <p className="mc-pasa" role="status">{pasa}</p>}
          {l && <div className="mc-lio">
            <b>La está liando por toda la app</b>
            <p>Le ha quitado {propio(d, l.de).robo} a {l.de === me.name ? 'ti' : corto(l.de)}. {l.calman.length > 0 && <>Ya lo {l.calman.length > 1 ? 'han' : 'ha'} intentado {lista(l.calman.map(corto))}. </>}{l.faltan > 1 ? `Hacen falta ${l.faltan} personas más` : 'Hace falta una persona más'} para calmarla, o esperar {fmtLeft(new Date(l.hasta) - Date.now() - d.offset)}.</p>
            {!d.duerme && (l.yo ? <p className="mc-nota">Tú ya has hecho lo que has podido. Avisa a alguien.</p> : !modo && <button className="mc-go" disabled={busy} onClick={() => { setPasa(null); setModo('calma'); arriba.current?.scrollTo({ top: 0, behavior: 'smooth' }) }}>Calmarla</button>)}
          </div>}

          <div className="mc-barras">
            {BARRAS.map(([k, i, t]) => <div key={k} className={d[k] < 25 ? 'mal' : ''}><span>{i} {t}</span><u><s style={{ transform: `scaleX(${d[k] / 100})` }} /></u></div>)}
            <div className="cafre"><span>😈 Mala leche <em>{l ? 'Desatada' : d.cafre >= 80 ? 'A punto de liarla' : d.cafre >= 45 ? 'Subiendo' : 'Lo normal en ella'}</em></span><u><s style={{ transform: `scaleX(${l ? 1 : d.cafre / 100})` }} /></u></div>
          </div>

          {bloqueo === 'dormida' && <p className="mc-nota grande">Duerme hasta las 8:00. Es el único rato en que no rompe nada, así que chitón.</p>}
          {!bloqueo && <>
            <h3>Cuidarla <small>{quedan > 0 ? `Hoy te ${quedan === 1 ? 'queda 1 rato' : `quedan ${quedan} ratos`} con ella` : 'Por hoy ya está. Mañana, más'}</small></h3>
            <div className="mc-acc">
              {CUIDAR.map(([k, i, t]) => <button key={k} disabled={busy || !!modo || quedan <= 0} onClick={() => elegir(k)}><i>{i}</i>{t}</button>)}
              <button className="propia" disabled={busy || !!modo || !d.propia} onClick={() => elegir('propia')}><i>{P.i}</i>{P.t}<small>{d.propia ? 'Solo tú' : 'Mañana, otra'}</small></button>
            </div>
            <h3>O liarla <small>Le sube la mala leche</small></h3>
            <div className="mc-acc liar">{LIAR.map(([k, i, t]) => <button key={k} disabled={busy || !!modo || quedan <= 0 || (k === 'lata' && d.turbo)} onClick={() => elegir(k)}><i>{i || <Lata />}</i>{k === 'lata' && d.turbo ? 'Aún le dura' : t}</button>)}</div>
          </>}

          <h3>A quién quiere <small>{yo ? `Tú: ${trato(d, yo).toLowerCase()}` : ''}</small></h3>
          <Gente d={d} me={me} B={B} />

          <h3>Su vestuario</h3>
          <Vestuario d={d} />

          {d.diario.length > 0 && <><h3>Lo que ha pasado</h3>
            <ul className="mc-diario">{d.diario.map((x) => <li key={x.id} className={x.what.startsWith('lio') ? 'lio' : ''}><span>{cuenta(d, x)}</span><small>{fmtMsgTime(x.at)}</small></li>)}</ul></>}
          <p className="mc-nota">{d.nombre} es de los catorce. Si la cuidáis, se porta mal. Si no la cuidáis, se porta peor. Nada de esto da puntos ni piñitas.</p>
        </div>
      </div>
      {estrena && <div className="mc-estrena" onClick={() => setEstrena(null)}><p>Lleváis {d.total} ratos con ella entre todos</p><B.Bicho mood="feliz" ropa={ROPA.slice(0, ROPA.indexOf(estrena) + 1).map(([k]) => k)} id="mce" /><h2>Estrena {estrena[2]}</h2><button className="mc-go">Le queda genial</button></div>}
    </div>
  )
}

function Gente({ d, me, B }) {
  const [todos, setTodos] = useState(false)
  const max = Math.max(20, d.gente[0]?.carino || 0), i = d.gente.findIndex((g) => g.id === me.id)
  const ver = todos ? d.gente : d.gente.filter((_, k) => k < 4 || k === i)
  return (
    <div className="mc-gente">
      {ver.map((g) => (
        <div key={g.id} className={g.id === me.id ? 'yo' : ''}>
          <Avatar name={g.name} emoji={g.emoji} size={42} mood={g.carino >= 25 ? 'happy' : 'idle'} />
          <span><b>{corto(g.name)}{esFavorita(d, g.id) ? ' 💛' : ''}</b><small>{trato(d, g)}{g.estilo && ` · ${B.ESTILO[g.estilo] || ''}`}</small><u><s style={{ transform: `scaleX(${g.carino / max})` }} /></u></span>
        </div>
      ))}
      {d.gente.length > ver.length || todos ? <button className="mc-link" onClick={() => setTodos(!todos)}>{todos ? 'Ver menos' : 'Ver a todos'}</button> : null}
    </div>
  )
}
function Vestuario({ d }) {
  const sig = ROPA.find(([, n]) => d.total < n), tiene = ROPA.filter(([, n]) => d.total >= n), antes = tiene.length ? tiene[tiene.length - 1][1] : 0
  return (
    <div className="mc-ropa">
      <p>{tiene.length ? <>Tiene {lista(tiene.map(([, , t]) => t))}. Cada día se pone lo que le da la gana.</> : 'De momento va con lo puesto.'}</p>
      {sig && <><u><s style={{ transform: `scaleX(${(d.total - antes) / (sig[1] - antes)})` }} /></u><small>Entre todos lleváis {d.total} {d.total === 1 ? 'rato' : 'ratos'}. Con {sig[1]}, estrena {sig[2]}.</small></>}
    </div>
  )
}

// ---------- los gestos ----------
// Ducharla (frotar hasta cubrirla de espuma) y calmarla (rascarle hasta que se le pase)
function Frotar({ ducha, Animal, listo }) {
  const [p, setP] = useState(0), [pomp, setPomp] = useState([])
  const r = useRef({ x: 0, y: 0, d: 0, n: 0, fin: false })
  const mover = (e) => {
    const q = r.current
    if (q.fin || (e.pointerType === 'mouse' && !e.buttons)) return
    const b = e.currentTarget.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, paso = Math.min(40, Math.hypot(x - q.x, y - q.y))
    q.x = x; q.y = y; q.d += paso
    if (q.d > (q.n + 1) * 34) { q.n++; setPomp((a) => [...a.slice(ducha ? -46 : -9), { k: q.n, x: x + de(24) - 12, y: y + de(24) - 12, s: 16 + de(26) }]); if (q.n % 5 === 0) (ducha ? sfx.splash : sfx.tap)() }
    const v = Math.min(1, q.d / (ducha ? 1500 : 1200)); setP(v)
    if (v >= 1) { q.fin = true; setTimeout(listo, 350) }
  }
  return (
    <div className={`mc-frotar ${ducha ? 'ducha' : 'calma'}`} onPointerDown={(e) => { const b = e.currentTarget.getBoundingClientRect(); r.current.x = e.clientX - b.left; r.current.y = e.clientY - b.top }} onPointerMove={mover}>
      {ducha && <svg className="mc-ducha" viewBox="0 0 120 200" aria-hidden="true"><path d="M60 0 V26" stroke="#8b98a8" strokeWidth="9" /><path d="M26 44 Q28 24 60 24 Q92 24 94 44Z" fill="#c9d3de" stroke="#33211a" strokeWidth="3" /><g className="mc-gotas" stroke="#8fd6ff" strokeWidth="5" strokeLinecap="round">{[34, 47, 60, 73, 86].map((x, i) => <path key={x} style={{ '--d': `${i * -0.13}s` }} d={`M${x} 54 v16`} />)}</g></svg>}
      <div className={`mc-ella ${p > 0 ? (ducha ? 'moja' : 'mimo') : ''}`}><Animal {...(ducha ? { mood: 'cabreo' } : p > 0.6 ? { mood: 'chula' } : {})} /></div>
      {pomp.map((b) => <span key={b.k} className={ducha ? 'mc-pompa' : 'mc-cora'} style={{ left: b.x, top: b.y, width: b.s, height: b.s, fontSize: b.s }}>{ducha ? '' : '💛'}</span>)}
      <div className="mc-guia"><b>{ducha ? 'Frótala con el dedo' : 'Ráscale con el dedo'}</b><u><s style={{ transform: `scaleX(${p})` }} /></u></div>
    </div>
  )
}
// Arreglarle el cuarto: tocar todo lo que hay por el suelo
function Recoger({ orden, listo }) {
  const [n] = useState(() => Math.max(4, cuantos(orden))), [fuera, setFuera] = useState([])
  const coger = (i) => { if (fuera.includes(i)) return; sfx.good(); const f = [...fuera, i]; setFuera(f); if (f.length === n) setTimeout(listo, 450) }
  return <>{TRASTOS.slice(0, n).map((t, i) => <button key={i} className={`mc-trasto coge ${fuera.includes(i) ? 'fuera' : ''}`} style={{ left: `${t.x}%`, top: `${t.y}%` }} aria-label="Recoger" onPointerDown={() => coger(i)} onClick={() => coger(i)}><Trasto i={i} /></button>)}<div className="mc-guia"><b>{fuera.length < n ? `Recoge lo del suelo: quedan ${n - fuera.length}` : '¡Limpio!'}</b></div></>
}
// Jugar: embiste tres veces y hay que apartarse en el último momento
const VUELTAS = [1500, 1200, 950]
function Torear({ Animal, tono, listo }) {
  const [i, setI] = useState(-1), [z, setZ] = useState(0), [sale, setSale] = useState(null), r = useRef({})
  useEffect(() => {
    if (i < 0 || i >= VUELTAS.length) return
    const s = r.current, t0 = performance.now(); s.vivo = true; s.z = 0
    const pinta = (now) => { if (!s.vivo) return; s.z = (now - t0) / VUELTAS[i]; setZ(Math.min(1, s.z)); if (s.z >= 1) return fin('tarde'); s.raf = requestAnimationFrame(pinta) }
    s.raf = requestAnimationFrame(pinta); balido(tono * 0.8, 0.8)
    return () => { s.vivo = false; cancelAnimationFrame(s.raf) }
  }, [i])
  const fin = (que) => {
    const s = r.current; if (!s.vivo) return
    s.vivo = false; setSale(que); if (que === 'ole') sfx.star(); else sfx.boom()
    s.t = setTimeout(() => { setSale(null); setZ(0); if (i + 1 >= VUELTAS.length) listo(); else setI(i + 1) }, 850)
  }
  useEffect(() => { const t = setTimeout(() => setI(0), 700); return () => { clearTimeout(t); clearTimeout(r.current.t) } }, [])
  const toca = () => { if (r.current.vivo) fin(r.current.z > 0.62 ? 'ole' : 'pronto') }
  const zz = z * z
  return (
    <div className={`mc-torear ${sale || ''}`} onPointerDown={toca}>
      <div className="mc-ella" style={sale ? undefined : { transform: `translateX(-50%) translateY(${zz * 12}%) scale(${0.72 + zz * 0.75}) rotate(${Math.sin(z * 22) * 4}deg)` }}><Animal mood="cabreo" /></div>
      {sale && <b className="mc-ole">{{ ole: '¡Olé!', pronto: 'Muy pronto', tarde: '¡Topetazo!' }[sale]}</b>}
      <div className={`mc-guia ${z > 0.62 && !sale ? 'ya' : ''}`}><b>{i < 0 ? 'Te va a embestir…' : z > 0.62 && !sale ? '¡Toca ahora!' : 'Toca cuando la tengas encima'}</b></div>
    </div>
  )
}
// Sacarla: a mitad del paseo se topa con algo, y cada uno decide si la sujeta o la suelta
function Pasear({ B, Animal, busy, elegir }) {
  const [n] = useState(() => de(B.PASEO.length)), [para, setPara] = useState(false), [suelta, setSuelta] = useState(null)
  useEffect(() => { const t = setTimeout(() => { setPara(true); balido(B.tono * 1.15, 0.8) }, 3000), p = setInterval(() => sfx.tap(), 420), q = setTimeout(() => clearInterval(p), 2900); return () => { clearTimeout(t); clearInterval(p); clearTimeout(q) } }, [])
  const va = (k) => { setSuelta(k === 'suelta'); setTimeout(() => elegir(`pasear:${k}:${n}`), k === 'suelta' ? 900 : 500) }
  return (
    <div className={`mc-paseo ${para && suelta == null ? 'para' : ''} ${suelta ? 'suelta' : ''}`}>
      {!suelta && <svg className="mc-correa" viewBox="0 0 400 360" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d="M-60 210 Q70 330 186 268" fill="none" stroke="#33211a" strokeWidth="9" strokeLinecap="round" /><path d="M-60 210 Q70 330 186 268" fill="none" stroke="#e23b4e" strokeWidth="5" strokeLinecap="round" /></svg>}
      <div className="mc-ella"><Animal mood={para ? 'liandola' : 'chula'} /></div>
      {para && suelta == null && <div className="mc-topa"><p>{B.PASEO[n][0]}</p><div><button disabled={busy} onClick={() => va('corta')}>Tirar de la correa</button><button className="mala" disabled={busy} onClick={() => va('suelta')}>Soltarla</button></div></div>}
      {!para && <div className="mc-guia"><b>De paseo…</b></div>}
    </div>
  )
}
