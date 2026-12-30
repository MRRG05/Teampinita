import { useEffect, useMemo, useRef, useState } from 'react'
import { Avatar, Muneco } from '../caras'
import { corto } from '../casino'
import { crupierSrc } from '../crupier'
import { MuteBtn, Titulo } from '../games/portada'
import { isMuted } from '../games/sfx'
import { listNames } from '../liga'
import { MESA, SECCIONES, guion, num, secciones } from '../noticias'
import { CIUDAD, COCHE, COPA, GLOBO, SOFA, donBoca, pinaBoca, pinaCabeza, pinaCuerpo, pinaManos, pinaParpados } from '../noticiasArt'
import { noticiasSon } from '../noticiasSon'
import { PINITA } from '../tiendaArt'
import { useAtras, useOcupado } from '../ui'
import { fmtDay } from '../util'
import { NOTICIAS } from './Novedades'
import './noticias.css'

// PiñaNews: el telediario de la jornada, con la Señorita Piña. Los planos pasan solos; a la derecha se adelanta, a la izquierda se vuelve y con el dedo puesto se para.
const CLUBES = Object.values(import.meta.glob('../futbolClubes.js', { eager: true }))[0] // los escudos de la Piñampions, si están
const DIA = 864e5, CABECERA = 5200, CORTINILLA = 950, MIN = 3400
const CARA = { cabecera: 'normal', titulares: 'normal', podio: 'alegre', tabla: 'normal', salon: 'alegre', pique: 'picara', duplex: 'picara', gana: 'sorpresa', pierde: 'pena', vacio: 'pena', motor: 'alegre', copa: 'alegre', liga: 'normal', sofa: 'picara', novedades: 'alegre', fin: 'alegre' }
const leer = (t) => 900 + t.length * 58 // lo que se tarda en leer una frase, si no se oye

export default function Noticias({ n, b, me, onClose, goWall }) {
  const g = useMemo(() => {
    const sale = Date.parse(n.sale)
    return guion(n, b, NOTICIAS.filter((x) => x.desde && x.desde <= sale && x.desde > sale - DIA))
  }, [n, b])
  const secs = useMemo(() => secciones(g), [g])
  const [at, setAt] = useState({ i: 0, j: 0, vez: 0 }) // plano, frase y cuántas veces se ha saltado
  const [corte, setCorte] = useState(false) // la cortinilla entre secciones
  const [pausa, setPausa] = useState(false)
  const [fin, setFin] = useState(false)
  const desde = useRef(0), antes = useRef(null)
  const p = g.planos[at.i], f = p.frases[at.j]
  useOcupado(true); useAtras(true, onClose)

  useEffect(() => {
    noticiasSon.prepara(g.planos.flatMap((x) => x.frases.map((y) => y.clip)))
    const oculta = () => { if (document.hidden) setPausa(true) }
    document.addEventListener('visibilitychange', oculta)
    return () => { document.removeEventListener('visibilitychange', oculta); noticiasSon.calla(); noticiasSon.musica(false) }
  }, [g])
  useEffect(() => { noticiasSon.pausa(pausa) }, [pausa])

  useEffect(() => {
    if (pausa || fin) return
    let vivo = true, tm
    const luego = (fn, ms) => { tm = setTimeout(() => vivo && fn(), ms) }
    const sigue = () => (at.j < p.frases.length - 1 ? setAt((x) => ({ ...x, j: x.j + 1 })) : at.i < g.planos.length - 1 ? setAt((x) => ({ ...x, i: x.i + 1, j: 0 })) : setFin(true))
    const habla = async () => {
      setCorte(false)
      if (at.j === 0) desde.current = Date.now()
      const ms = await noticiasSon.di(f.clip, () => vivo)
      if (!vivo) return
      const ultima = at.j === p.frases.length - 1, dura = ms ? ms + (ultima ? 750 : 160) : leer(f.txt)
      luego(sigue, ultima ? Math.max(dura, MIN - (Date.now() - desde.current)) : dura)
    }
    const nueva = antes.current !== p.sec
    antes.current = p.sec
    if (p.tipo === 'cabecera') { noticiasSon.musica(false); noticiasSon.golpe('cabecera'); luego(sigue, CABECERA) }
    else {
      noticiasSon.musica(true)
      if (nueva && at.j === 0 && p.sec !== 'inicio' && p.sec !== 'fin') { setCorte(true); noticiasSon.golpe('corte'); luego(habla, CORTINILLA) }
      else habla()
    }
    return () => { vivo = false; clearTimeout(tm); noticiasSon.calla() }
  }, [at, pausa, fin, g])

  const ir = (i) => { setCorte(false); setPausa(false); setFin(false); antes.current = null; setAt((x) => ({ i: Math.max(0, Math.min(g.planos.length - 1, i)), j: 0, vez: x.vez + 1 })) }
  // Un toque corto pasa de plano; con el dedo puesto se para hasta que se suelta
  const dedo = useRef(null)
  const baja = (e) => { if (fin) return; const d = (dedo.current = { x: e.clientX, y: e.clientY, para: false }); d.tm = setTimeout(() => { d.para = true; setPausa(true) }, 260) }
  const sube = (e) => {
    const d = dedo.current; dedo.current = null
    if (!d) return
    clearTimeout(d.tm)
    if (d.para) return setPausa(false)
    if (e.type !== 'pointerup' || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 24) return
    if (pausa) return setPausa(false)
    const r = e.currentTarget.getBoundingClientRect()
    if (e.clientX - r.left < r.width * 0.3) ir(at.i - 1)
    else if (at.i === g.planos.length - 1) setFin(true)
    else ir(at.i + 1)
  }

  const cerca = p.tipo === 'fin' || fin || (p.tipo === 'titulares' && at.j === 0) // plano corto: solo ella, sin pantalla
  const don = !!f?.don
  return (
    <div className={`nt ${cerca ? 'cerca' : ''} ${pausa ? 'pausa' : ''} s-${p.sec}`} role="dialog" aria-modal="true" aria-label="PiñaNews">
      <img className="nt-ciudad" src={CIUDAD()} alt="" draggable={false} />
      <div className="nt-luces" aria-hidden="true"><i /><i /><i /></div>
      <div className="nt-toca" onPointerDown={baja} onPointerUp={sube} onPointerCancel={sube} onPointerLeave={sube} onContextMenu={(e) => e.preventDefault()}>
        {p.tipo === 'cabecera' ? <Cabecera dia={n.dia} /> : <>
          {!cerca && <div className={`nt-muro t-${p.tipo}`} key={`${at.i}-${at.vez}`}><Grafico p={p} n={n} me={me} don={don} pausa={pausa} /></div>}
          <div className="nt-plato">
            <Presentadora cara={don ? 'normal' : CARA[p.tipo]} habla={!!f && !don && !corte && !pausa && !fin} clave={`${at.i}.${at.j}.${at.vez}`} dura={f ? leer(f.txt) : 0} />
            <div className="nt-mesa"><b>PIÑA<i>NEWS</i></b></div>
            <img className="nt-manos" src={pinaManos()} alt="" draggable={false} />
          </div>
          <div className="nt-abajo">
            {!fin && <div className="nt-rotulo" key={`r${at.i}`}><em>{don ? 'Don Piña, desde el casino' : SECCIONES[p.sec]}</em><b>{p.titulo}</b>{p.sub && <small>{p.sub}</small>}</div>}
            {!fin && f && <p className={`nt-dice ${don ? 'don' : ''}`}>{f.txt}</p>}
          </div>
        </>}
      </div>
      {corte && <div className="nt-corte" key={p.sec} aria-hidden="true"><i /><i /><i /><b>{SECCIONES[p.sec]}</b></div>}
      <div className="nt-arriba">
        <div className="nt-barra"><span className="nt-logo"><img src={GLOBO()} alt="" />PIÑA<i>NEWS</i></span>{pausa && <span className="nt-parada">En pausa</span>}<MuteBtn className="cv-mute" /><button className="nt-x" aria-label="Cerrar" onClick={onClose}>✕</button></div>
        <div className="nt-tramos">{secs.map((s) => {
          const de = g.planos.findIndex((x) => x.sec === s), cuantos = g.planos.filter((x) => x.sec === s).length, v = fin ? 1 : Math.max(0, Math.min(1, (at.i - de + 1) / cuantos))
          return <button key={s} className={p.sec === s && !fin ? 'on' : ''} onClick={() => ir(de)}><i><u style={{ transform: `scaleX(${v})` }} /></i>{SECCIONES[s]}</button>
        })}</div>
      </div>
      {fin && <div className="nt-fin"><button className="cs-go" onClick={goWall}>Comentar en el muro</button><div><button onClick={() => ir(0)}>Ver otra vez</button><button onClick={onClose}>Cerrar</button></div></div>}
      {p.tipo !== 'cabecera' && !fin && <Teletipo cosas={g.teletipo} />}
    </div>
  )
}

function Cabecera({ dia }) {
  return (
    <div className="nt-cab">
      <div className="nt-rayos" /><img className="nt-globo" src={GLOBO()} alt="" draggable={false} />
      <Titulo text="PIÑANEWS" />
      <p>{fmtDay(dia)}</p>
    </div>
  )
}

function Teletipo({ cosas }) {
  const t = cosas.join('   •   ')
  return <div className="nt-tele" aria-hidden="true"><b>ÚLTIMA HORA</b><div><p style={{ animationDuration: `${Math.max(14, t.length * 0.17)}s` }}><span>{t}   •   </span><span>{t}   •   </span></p></div></div>
}

// La boca sigue el volumen de la voz; sin sonido, se mueve lo que se tarda en leer la frase
function useBoca(habla, clave, dura) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current; if (!el) return
    const pon = (k) => { for (const x of el.querySelectorAll('[data-b]')) x.style.opacity = x.dataset.b === k ? 1 : 0 }
    pon('cerrada')
    if (!habla) return
    const t0 = performance.now(); let id, ult = 0, k = 'cerrada', oido = false
    const paso = (t) => {
      id = requestAnimationFrame(paso)
      if (t - ult < 75) return
      ult = t
      let v = noticiasSon.boca()
      if (v != null) oido = true
      else if (!oido && t - t0 < dura * 0.85 && (isMuted() || t - t0 > 1700)) { const s = (t - t0) / 1000; v = 0.32 + 0.4 * Math.sin(s * 15) * Math.sin(s * 5.3 + 1) }
      const q = v == null || v < 0.13 ? 'cerrada' : v < 0.55 ? 'poco' : 'mucho'
      if (q !== k) pon((k = q))
    }
    id = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(id)
  }, [habla, clave])
  return ref
}

function Presentadora({ cara, habla, clave, dura }) {
  const ref = useBoca(habla, clave, dura), oh = cara === 'sorpresa'
  return (
    <div className={`nt-pina ${habla ? 'habla' : ''}`} ref={ref}>
      <img src={pinaCuerpo()} alt="" draggable={false} />
      <div className="nt-cabeza">
        <img src={pinaCabeza(cara)} alt="La Señorita Piña" draggable={false} />
        {cara !== 'alegre' && <img className="nt-parp" src={pinaParpados()} alt="" draggable={false} />}
        {['cerrada', 'poco', 'mucho'].map((k) => <img key={k} data-b={k} src={pinaBoca(oh && k === 'mucho' ? 'oh' : k)} alt="" draggable={false} style={{ opacity: k === 'cerrada' ? 1 : 0 }} />)}
      </div>
    </div>
  )
}

function DonPina({ habla, clave, cara = 'normal' }) {
  const ref = useBoca(habla, clave, 4000)
  return <div className={`nt-don ${habla ? 'habla' : ''}`} ref={ref}><img src={crupierSrc(cara)} alt="Don Piña" draggable={false} />{['poco', 'mucho'].map((k) => <img key={k} data-b={k} src={donBoca(k)} alt="" draggable={false} style={{ opacity: 0 }} />)}</div>
}

// La cifra sube hasta su sitio
function Sube({ n, signo }) {
  const [v, setV] = useState(0)
  useEffect(() => {
    const t0 = performance.now(); let id
    const paso = (t) => { const x = Math.min(1, (t - t0) / 900); setV(Math.round(Math.abs(n) * (1 - (1 - x) ** 3))); if (x < 1) id = requestAnimationFrame(paso) }
    id = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(id)
  }, [n])
  return <>{signo && (n < 0 ? '−' : '+')}{num(v)}</>
}

const ORDEN = [3, 1, 0, 2, 4] // de izquierda a derecha: 4.º, 2.º, 1.º, 3.º y 5.º
const LLUVIA = Array.from({ length: 12 }, (_, i) => ({ left: `${(i * 37 + 5) % 96}%`, width: 16 + (i * 7) % 15, animationDelay: `${-((i * 0.53) % 2.6)}s`, animationDuration: `${2.2 + (i % 4) * 0.35}s` }))

// Lo que sale en la pantalla del plató
function Grafico({ p, n, me, don, pausa }) {
  const emo = (name) => n.gente.find((x) => x.name === name)?.emoji
  switch (p.tipo) {
    case 'titulares': return <div className="nt-tits">{p.titulares.map((x, i) => <div key={i} style={{ animationDelay: `${0.15 + i * 0.35}s` }}><Avatar name={x.who} emoji={emo(x.who)} size={50} mood="happy" /><span><small>{SECCIONES[x.sec]}</small><b>{x.t}</b></span></div>)}</div>
    case 'podio': return (
      <><p className="nt-pie">{p.juegos.join(' · ')}</p>
        <div className="nt-pod">{ORDEN.filter((i) => p.pod[i]).map((i) => { const x = p.pod[i]; return <div key={x.name} className={`p${x.place}`} style={{ '--d': `${(p.pod.length - 1 - i) * 0.16}s` }}><Avatar name={x.name} emoji={x.emoji} size={x.place === 1 ? 70 : 50} mood="happy" /><b>{corto(x.name)}</b><span><i>{x.place}</i>{num(x.total)}</span></div> })}</div></>
    )
    case 'tabla': return (
      <div className="nt-tabla"><div style={{ '--filas': Math.ceil(p.list.length / 2) }}>{p.list.map((x, i) => {
        const d = x.antes - x.place
        return <div key={x.name} className={`${x.place <= p.regalo && x.total > 0 ? 'reg' : ''} ${x.name === me?.name ? 'yo' : ''}`} style={{ animationDelay: `${i * 0.05}s` }}><i>{x.place}</i><span className="nt-cara"><Avatar name={x.name} emoji={x.emoji} size={24} mood="happy" />{d !== 0 && <u className={d > 0 ? 'su' : 'ba'}>{d > 0 ? '▲' : '▼'}{Math.abs(d)}</u>}</span><b>{corto(x.name)}</b><strong>{num(x.total)}</strong></div>
      })}</div><p>{p.comodin.length ? `🃏 Con comodín: ${listNames(p.comodin.map((x) => `${corto(x.who)} +${x.n}`))}` : 'En dorado, zona de regalo'}</p></div>
    )
    case 'salon': return (
      <div className="nt-salon">
        {p.sudoku.length > 0 && <div><small>Sudokupiña</small>{p.sudoku.map((x) => <p key={x.who}><i>{x.puesto}</i><Avatar name={x.who} emoji={emo(x.who)} size={34} mood="happy" /><b>{corto(x.who)}</b><strong>{x.t}</strong></p>)}</div>}
        {p.dosmil && <div className="dm"><small>2048</small><Avatar name={p.dosmil.who} emoji={emo(p.dosmil.who)} size={62} mood="happy" /><b>{corto(p.dosmil.who)}</b><strong>{num(p.dosmil.n)}</strong><em>{p.dosmil.record ? '¡Récord!' : `Ficha de ${p.dosmil.ficha}`}</em></div>}
      </div>
    )
    case 'pique': return <div className="nt-vs">{[p.a, p.b].map((x, i) => <div key={x.name} className={i ? 'der' : 'izq'}><Muneco name={x.name} mood="idle" /><b>{corto(x.name)}</b><span>{num(x.total)}</span></div>)}<strong>VS</strong></div>
    case 'duplex': { const max = Math.max(...p.mesas.map((m) => m.puesto)); return (
      <div className="nt-duplex"><DonPina habla={don && !pausa} clave={String(don)} cara="guino" /><div className="nt-mesas">{p.mesas.map((m, i) => <div key={m.juego}><small>{MESA[m.juego][0]} {MESA[m.juego][1]}</small><b>{num(m.puesto)}</b><i><u style={{ width: `${Math.max(3, (100 * m.puesto) / max)}%`, animationDelay: `${0.3 + i * 0.12}s` }} /></i></div>)}</div><em>En directo · Casino</em></div>
    ) }
    case 'gana': case 'pierde': { const mal = p.tipo === 'pierde'; return (
      <div className={`nt-uno ${mal ? 'mal' : ''}`}><div className="nt-lluvia" aria-hidden="true">{LLUVIA.map((s, i) => <img key={i} src={PINITA} alt="" style={s} />)}</div>{!mal && <div className="nt-rayos" />}<Muneco name={p.who} mood={mal ? 'idle' : 'happy'} /><div className="nt-cifra"><b><Sube n={p.n} signo /></b><span><img src={PINITA} alt="" />{corto(p.who)}</span></div></div>
    ) }
    case 'vacio': return <div className="nt-vacio"><DonPina cara="harto" /><p>Zzz…</p></div>
    case 'motor': return <div className="nt-pista">{p.pod.slice(0, 3).map((x, i) => <div key={x} className={`c${i}`} style={{ animationDelay: `${i * 0.25}s` }}><i>{i + 1}</i><span><Avatar name={x} emoji={emo(x)} size={36} mood="happy" /><img src={COCHE()} alt="" /></span><b>{corto(x)}</b></div>)}</div>
    case 'copa': { const de = (name) => { const id = n.gente.find((x) => x.name === name)?.id, e = p.clubes?.indexOf(id) + 1; return e > 0 && CLUBES ? CLUBES.club(e, p.clubes, n) : null }, lado = (name, gol) => { const c = name && de(name); return name && <div><Avatar name={name} emoji={emo(name)} size={34} mood="happy" /><b>{corto(name)}</b>{c && <small>{c.escudo} {c.name}</small>}{gol != null && <strong>{gol}</strong>}</div> }
      return <div className="nt-copa"><div className="nt-rayos" /><Muneco name={p.who} mood="happy" /><img className="nt-trofeo" src={COPA()} alt="" /><div className="nt-marca">{lado(p.who, p.goles?.[0])}{lado(p.otro, p.goles?.[1])}</div></div> }
    case 'liga': return <div className="nt-dos">{[p.liga && ['🏆', 'Gana la liga', p.liga], p.pichi && ['⚽', `${num(p.pichi.n)} ${p.pichi.n === 1 ? 'gol' : 'goles'}`, p.pichi.who]].filter(Boolean).map(([i, t, x]) => <div key={t}><Muneco name={x} mood="happy" /><b>{corto(x)}</b><span>{i} {t}</span></div>)}</div>
    case 'sofa': return <div className="nt-sofa"><img src={SOFA()} alt="" /><p>Zzz…</p></div>
    case 'novedades': return <div className="nt-nov">{p.cosas.map((x) => <div key={x.k}><span aria-hidden="true">{x.img(me)}</span><p><b>{x.nombre || x.t}</b><small>{x.s(false)}</small></p></div>)}</div>
    default: return null
  }
}
