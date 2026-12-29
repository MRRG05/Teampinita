import { Children, Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { sfx, isMuted, setMuted, isMusicOff, setMusicOff } from './sfx'
import { musica } from './musica'
import { nieve } from './portadaArt'
import './portada.css'

// Botón de sonido: todo → solo efectos (sin música) → silencio. Se recuerda entre partidas.
export function MuteBtn({ className = 'pill mute' }) {
  const [m, setM] = useState(isMuted() ? 2 : isMusicOff() ? 1 : 0), [tip, setTip] = useState(false)
  const tm = useRef(0)
  useEffect(() => {
    const lee = () => setM(isMuted() ? 2 : isMusicOff() ? 1 : 0)
    window.addEventListener('tp-sonido', lee); window.addEventListener('storage', lee) // 'storage': cambios hechos dentro de un juego de los alumnos
    return () => { clearTimeout(tm.current); window.removeEventListener('tp-sonido', lee); window.removeEventListener('storage', lee) }
  }, [])
  const next = (e) => {
    e.stopPropagation(); const n = (m + 1) % 3
    setMuted(n === 2); setMusicOff(n === 1); setM(n); setTip(true); if (n === 0) sfx.good(); // para oír al momento si funciona
    clearTimeout(tm.current); tm.current = setTimeout(() => setTip(false), 1100)
  }
  return <button className={className} aria-label="Sonido" onPointerDown={next}>{['🔊', '🔉', '🔇'][m]}{tip && <i className="mute-tip">{['Música y efectos', 'Solo efectos', 'Silencio'][m]}</i>}</button>
}

// Fondo de la portada: dirección de una imagen o función que lo pinta en un canvas (g, ancho, alto)
function Fondo({ bg }) {
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current; if (!c) return
    const w = c.clientWidth, h = c.clientHeight, d = Math.min(2, window.devicePixelRatio || 1)
    c.width = w * d; c.height = h * d; const g = c.getContext('2d'); g.scale(d, d); bg(g, w, h)
  }, [])
  return typeof bg === 'function' ? <canvas className="cv-bg" ref={ref} /> : <img className="cv-bg" src={bg} alt="" draggable={false} />
}

// Título letra a letra; las palabras no se parten
export function Titulo({ text }) {
  let n = 0
  return <h2 className={`cv-title ${text.length > 24 ? 'xl' : ''}`} aria-label={text}>{text.split(' ').map((w, i) => <Fragment key={i}>{i > 0 && ' '}<span aria-hidden="true">{[...w].map((c, j) => <i key={j} style={{ '--n': n++ }}>{c}</i>)}</span></Fragment>)}</h2>
}

// Bola de Navidad con el número
const BOLA = { 3: ['#ff8a94', '#e0283f', '#8c0f22'], 2: ['#fff0a8', '#ffc21f', '#b87400'], 1: ['#9df5bf', '#24a862', '#0c5a30'] }
function Bola({ n }) {
  const [a, b, c] = BOLA[n]
  return (
    <svg className="cb-ball" viewBox="0 0 200 420" aria-hidden="true">
      <defs><radialGradient id={`cb${n}`} cx="36%" cy="30%" r="75%"><stop offset="0" stopColor={a} /><stop offset=".45" stopColor={b} /><stop offset="1" stopColor={c} /></radialGradient></defs>
      <path d="M100 -300 V206" stroke="#ffe9a8" strokeWidth="3" />
      <path d="M92 208 a8 9 0 1 1 16 0" stroke="#ffe9a8" strokeWidth="5" fill="none" />
      <rect x="82" y="206" width="36" height="20" rx="5" fill="#ffd45a" stroke="#a87412" strokeWidth="3" />
      <circle cx="100" cy="314" r="92" fill={`url(#cb${n})`} />
      <path d="M12 340 q14 -14 29 0 t29 0 t29 0 t29 0 t29 0 t29 0 l-4 14 q-13 -12 -26 0 t-28 0 t-28 0 t-28 0 t-28 0 t-24 0z" fill="#fff" opacity=".22" />
      <path d="M40 268 Q58 236 92 232" stroke="#fff" strokeWidth="11" fill="none" strokeLinecap="round" opacity=".7" /><circle cx="33" cy="288" r="6" fill="#fff" opacity=".7" />
      <text x="100" y="362" textAnchor="middle" className="cb-num">{n}</text>
    </svg>
  )
}
const COPOS = ['#ffe066', '#ff5a6e', '#7dffb0', '#7fd3ff', '#fff']

function Cuenta({ n }) {
  return (
    <div className="cb" key={n}>
      <div className={`cb-flash f${n}`} />
      {n > 0
        ? <><Bola n={n} />{Array.from({ length: 12 }, (_, i) => <i key={i} className="cb-shard" style={{ '--a': `${i * 30 + 8}deg`, '--c': BOLA[n][i % 2] }} />)}</>
        : <><div className="cb-star" /><b className="cb-go">¡YA!</b>{Array.from({ length: 26 }, (_, i) => <i key={i} className="cb-conf" style={{ '--a': `${i * 13.8}deg`, '--d': `${150 + (i * 47) % 130}px`, '--c': COPOS[i % 5] }} />)}</>}
    </div>
  )
}

// Portada de cada juego: fondo propio, personajes, título y normas en tarjetas; al pulsar, cuenta atrás.
// cover: { bg, heroes: [{ src, h (% del alto), x, y (desplazamiento %), z, flip }], tint: [claro, oscuro], by, time, props: ['🎁'…] }
// music: pieza de musica.js. stay=false → el juego trae su propia música y esta se apaga al empezar.
export function Ready({ title, icon, cover = {}, music = 'jingle', stay = true, children, onGo }) {
  const [n, setN] = useState(null)
  const [i, setI] = useState(0)
  const cards = useMemo(() => {
    const flat = (c) => Children.toArray(c).flatMap((x) => (x.type === Fragment ? flat(x.props.children) : [x]))
    return flat(children)
  }, [children])
  const row = useRef(null), touched = useRef(false)
  const { bg = nieve(), heroes, tint = ['#ffe066', '#c2352b'], by, time, props = ['❄️', '⭐', '🎁'] } = cover

  useEffect(() => { musica.play(music, 0.75) }, [])
  useEffect(() => { // las normas pasan solas hasta que se tocan
    if (n != null || cards.length < 2) return
    const id = setInterval(() => {
      const r = row.current; if (!r || touched.current) return
      const k = Math.round(r.scrollLeft / r.clientWidth); r.scrollTo({ left: ((k + 1) % cards.length) * r.clientWidth, behavior: 'smooth' })
    }, 4200)
    return () => clearInterval(id)
  }, [n, cards.length])
  useEffect(() => {
    if (n == null) return
    if (n === 0) { sfx.start(); if (!stay) musica.stop(0.4); else musica.volume(1); const t = setTimeout(onGo, 650); return () => clearTimeout(t) }
    sfx.count(n)
    const t = setTimeout(() => setN(n - 1), 800)
    return () => clearTimeout(t)
  }, [n])
  const start = () => { musica.volume(stay ? 0.4 : 0.25); setN(3) }
  const goTo = (k) => { touched.current = true; row.current?.scrollTo({ left: k * row.current.clientWidth, behavior: 'smooth' }) }

  return (
    <div className={`cover ${n != null ? 'go' : ''}`} style={{ '--t1': tint[0], '--t2': tint[1] }}>
      <div className={`cv-cam c${n ?? 9}`}><Fondo bg={bg} /></div>
      <div className="sc-snow" /><div className="sc-snow s2" /><div className="cv-shade" />
      <div className="cv-top">{by && <span className="cv-by">{by}</span>}<MuteBtn className="cv-mute" /></div>
      <div className="cv-stage">
        <div className="cv-rays" />
        {props.map((p, k) => <span key={k} className={`cv-prop p${k}`}>{p}</span>)}
        <div className="cv-cast" key={n ?? 'x'}>
          {heroes ? heroes.map((h, k) => <div key={k} className="cv-hero" style={{ '--x': `${h.x || 0}%`, '--h': `${h.h || 90}%`, '--y': `${h.y || 0}%`, '--k': k, zIndex: h.z || 1 }}><img src={h.src} alt="" draggable={false} style={h.flip ? { transform: 'scaleX(-1)' } : undefined} /></div>)
            : <div className="cv-icon">{icon || '🎮'}</div>}
        </div>
      </div>
      <Titulo text={title} />
      <div className="cv-foot">
        <div className="cv-how" ref={row} onPointerDown={() => { touched.current = true }} onScroll={(e) => setI(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
          {cards.map((c, k) => <div className="cv-slide" key={k}><div className="cv-card"><em>{k + 1}</em>{c}</div></div>)}
        </div>
        {cards.length > 1 && <div className="cv-dots">{cards.map((_, k) => <button key={k} className={k === i ? 'on' : ''} aria-label={`Norma ${k + 1}`} onClick={() => goTo(k)} />)}</div>}
        <button className="r2-play cv-play" disabled={n != null} onClick={start}><span className="r2-shine" />▶ ¡A JUGAR!{time && <small>{time}</small>}</button>
      </div>
      {n != null && <Cuenta n={n} key={n} />}
    </div>
  )
}
