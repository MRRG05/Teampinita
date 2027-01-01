import { useEffect, useMemo, useRef, useState } from 'react'
import { Avatar } from '../caras'
import { isMusicOff, isMuted, setMusicOff, setMuted } from '../games/sfx'
import { COSA } from '../polvorones/arte'
import { ARMAS, EQUIPOS, GENTE, MAPAS, NIVELES, ORDEN, TODOS, armaDe } from '../polvorones/datos'
import { Robot } from '../polvorones/ia'
import { DT, Partida } from '../polvorones/motor'
import { Pintor } from '../polvorones/pinta'
import { Musica, suena, tap, tensa, tic } from '../polvorones/son'
import './polvorones.css'

// Pólvora y polvorones: dos equipos, un mapa que se rompe y un tiro por turno. Las reglas están en src/polvorones/.
const FOTOS = import.meta.glob('../assets/polvorones/*.webp', { eager: true, query: '?url', import: 'default' })
const foto = (k) => FOTOS[`../assets/polvorones/${k}.webp`]
const baraja = (l) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const q = Math.floor(Math.random() * (i + 1));[l[i], l[q]] = [l[q], l[i]] } return l }
const azar = (n, fijo) => { const l = baraja(TODOS.filter((k) => k !== fijo)); return [fijo ? [fijo, ...l.slice(0, n - 1)] : l.slice(0, n), fijo ? l.slice(n - 1, n * 2 - 1) : l.slice(n, n * 2)] }

// Un arma dibujada, para los botones
export function Dibujo({ k, size = 40 }) {
  const ref = useRef(null)
  useEffect(() => { const l = ref.current, d = Math.min(3, window.devicePixelRatio || 1); l.width = l.height = size * d; const c = l.getContext('2d'); c.lineCap = c.lineJoin = 'round'; c.scale((size * d) / 48, (size * d) / 48); c.translate(24, 25); COSA[k]?.(c, 0) }, [k, size])
  return <canvas ref={ref} className="pp-dib" style={{ width: size, height: size }} aria-hidden="true" />
}
const Cara = ({ k, size }) => <Avatar name={GENTE[k].name} size={size} />

export default function Polvorones({ me, onExit }) {
  const mio = TODOS.find((k) => GENTE[k].name === me?.name) || null
  const [modo, setModo] = useState('maquina'), [mapa, setMapa] = useState('pinos'), [nivel, setNivel] = useState('normal'), [n, setN] = useState(3)
  const [eq, setEq] = useState(() => azar(3, mio)), [cambia, setCambia] = useState(null), [juego, setJuego] = useState(null), [guia, setGuia] = useState(false)
  const tam = (q) => { setN(q); const l = baraja(TODOS.filter((k) => !eq.flat().includes(k))); setEq(eq.map((e) => { const s = e.slice(0, q); while (s.length < q) s.push(l.pop()); return s })) }
  const pon = (k) => { const [a, b] = cambia, antes = eq[a][b]; setEq(eq.map((e, i) => e.map((q, j) => (i === a && j === b ? k : q === k ? antes : q)))); setCambia(null) }
  const empieza = () => { tap(); setJuego({ id: Date.now(), mapa, semilla: Math.floor(Math.random() * 1e9), nivel, modo, equipos: eq }) }
  if (juego) return <Mesa key={juego.id} juego={juego} onSalir={() => setJuego(null)} onOtra={() => setJuego({ ...juego, id: Date.now(), semilla: Math.floor(Math.random() * 1e9) })} />
  return (
    <div className="pp-casa"><div className="pp-in">
      {onExit && <button className="pp-volver" onClick={onExit}>Salir</button>}
      <header><div className="pp-abanico" aria-hidden="true">{['roscon', 'mandarina', 'polvoron', 'pavo', 'turron'].map((k) => <Dibujo key={k} k={k} size={54} />)}</div>
        <h1>Pólvora <i>y</i> polvorones</h1><p>Dos equipos del grupo, un mapa que se rompe y un tiro por turno. Gana el último que quede en pie.</p></header>

      <div className="pp-seg dos" role="group" aria-label="Contra quién">{[['maquina', 'Contra la máquina', 'Tú llevas a los rojos'], ['dos', 'Dos en este móvil', 'Os lo vais pasando']].map(([k, a, b]) => <button key={k} aria-pressed={modo === k} onClick={() => { tap(); setModo(k) }}><b>{a}</b><small>{b}</small></button>)}</div>
      <div className="pp-mapas" role="group" aria-label="Mapa">{Object.entries(MAPAS).map(([k, m]) => <button key={k} aria-pressed={mapa === k} onClick={() => { tap(); setMapa(k) }}>{foto(k) ? <img src={foto(k)} alt="" /> : <span />}<b>{m.n}</b><small>{m.t}</small></button>)}</div>

      <div className="pp-equipos">{eq.map((e, i) => <section key={i} style={{ '--e': EQUIPOS[i].c, '--o': EQUIPOS[i].o }}><h2>{EQUIPOS[i].n}</h2><div>{e.map((k, j) => <button key={j} onClick={() => { tap(); setCambia([i, j]) }} aria-label={`Cambiar a ${GENTE[k].name}`}><Cara k={k} size={46} /><span>{GENTE[k].name}</span></button>)}</div></section>)}</div>
      <div className="pp-fila"><button className="pp-sec" onClick={() => { tap(); setEq(azar(n, mio)) }}>Mezclar equipos</button><div className="pp-seg tres" role="group" aria-label="Cuántos por equipo">{[2, 3, 4].map((q) => <button key={q} aria-pressed={n === q} onClick={() => { tap(); tam(q) }}><b>{q} y {q}</b></button>)}</div></div>
      {modo === 'maquina' && <div className="pp-seg tres" role="group" aria-label="Dificultad">{Object.entries(NIVELES).map(([k, x]) => <button key={k} aria-pressed={nivel === k} onClick={() => { tap(); setNivel(k) }}><b>{x.n}</b></button>)}</div>}
      <button className="pp-go" onClick={empieza}>¡Al ataque!</button>
      <button className="pp-sec ancho" onClick={() => setGuia(true)}>Cómo se juega y qué trae cada uno</button>
    </div>
      {cambia && <Hoja titulo={`¿Quién entra en ${EQUIPOS[cambia[0]].n}?`} onCerrar={() => setCambia(null)}><div className="pp-elige">{TODOS.map((k) => { const d = eq.findIndex((e) => e.includes(k)); return <button key={k} onClick={() => { tap(); pon(k) }} style={d >= 0 ? { '--e': EQUIPOS[d].c } : null} className={d >= 0 ? 'ya' : ''}><Cara k={k} size={44} /><b>{GENTE[k].name}</b><small>{GENTE[k].arma.n}</small></button> })}</div></Hoja>}
      {guia && <Guia onCerrar={() => setGuia(false)} />}
    </div>
  )
}

function Hoja({ titulo, children, onCerrar }) { return <div className="pp-tapa" onClick={(e) => e.target === e.currentTarget && onCerrar?.()}><div className="pp-hoja" role="dialog" aria-label={titulo}><h3>{titulo}</h3>{children}{onCerrar && <button className="pp-sec ancho" onClick={onCerrar}>Cerrar</button>}</div></div> }
function Guia({ onCerrar }) {
  return <Hoja titulo="Cómo se juega" onCerrar={onCerrar}><ul className="pp-pasos">
    <li><b>Apunta.</b> Pon el dedo en tu muñeco, estira hacia atrás como un tirachinas y suelta. Si vuelves al muñeco, no dispara.</li><li><b>Muévete.</b> Flechas para andar y el botón de saltar. Tienes 45 segundos y un solo tiro.</li><li><b>Mira el viento.</b> Arriba pone hacia dónde sopla y con cuánta fuerza.</li><li><b>Al agua se va fuera,</b> tenga la vida que tenga. Desde la ronda 7, además, el agua sube.</li><li><b>Recoge cajas.</b> Traen armas o caldo de puchero, que da 35 de vida. Las bolas de Navidad del suelo explotan si te acercas.</li><li><b>Mira el mapa</b> arrastrando con un dedo, y acércalo o aléjalo con dos. Con el móvil tumbado se ve más.</li></ul>
    <h4>El arma de cada uno, una por partida</h4><div className="pp-lista">{TODOS.map((k) => <div key={k}><Dibujo k={k} size={40} /><p><b>{GENTE[k].name}: {GENTE[k].arma.n}</b>{GENTE[k].arma.t}</p></div>)}</div>
    <h4>Las de todos</h4><div className="pp-lista">{ORDEN.map((k) => <div key={k}><Dibujo k={k} size={40} /><p><b>{ARMAS[k].n}</b>{ARMAS[k].t}</p></div>)}</div></Hoja>
}

// ---------- la partida ----------
function Mesa({ juego, onSalir, onOtra }) {
  const cv = useRef(null), mm = useRef(null), R = useRef(null), [ui, setUi] = useState(null), [pausa, setPausa] = useState(false), [guia, setGuia] = useState(false), [aviso, setAviso] = useState(null), [fin, setFin] = useState(null), [, repinta] = useState(0)
  const para = useRef(false); para.current = pausa || guia
  useEffect(() => {
    const j = new Partida({ mapa: juego.mapa, semilla: juego.semilla, equipos: juego.equipos.map((g, i) => ({ gente: g, robot: juego.modo === 'maquina' && i === 1 ? juego.nivel : null })), empieza: juego.modo === 'maquina' ? 0 : undefined })
    const P = new Pintor(cv.current), rob = j.eq.map((e) => (e.robot ? new Robot(j, e.robot) : null)), mus = new Musica(); let vivo = true, raf = 0, antes = 0, acc = 0, uiT = 0, seg = 99, finT = 0
    const S = R.current = { j, P, rob, tec: {}, carga: null, punto: null }
    const humano = () => j.activo && !j.eq[j.turno].robot
    S.humano = humano
    S.foto = () => { const c = j.activo; return { fase: j.fase, turno: j.turno, ronda: j.ronda, queda: Math.ceil(j.queda), viento: j.viento, arma: j.arma, humano: humano(), c: c && { k: c.k, eq: c.eq, suelo: c.suelo }, puede: Object.fromEntries([...ORDEN, 'especial'].map((k) => [k, c ? j.puede(k) : 0])), punto: !!S.punto, pavo: j.balas.some((b) => b.tipo === 'pavo'), vidas: j.eq.map((e) => ({ v: e.gente.reduce((a, q) => a + (q.vivo ? q.vida : 0), 0), g: e.gente.map((q) => ({ k: q.k, vivo: q.vivo })) })) } }
    const toma = () => { for (const e of j.ev.splice(0)) {
      P.suceso(e); suena(e)
      if (e.t === 'turno') { S.punto = null; S.ang = null; setAviso({ id: j.n, c: e.c.k, eq: e.c.eq, pasa: juego.modo === 'dos' }) } else if (e.t === 'marea') setAviso({ id: `m${j.n}`, txt: e.txt }); else if (e.t === 'tiempo') setAviso({ id: `t${j.n}`, txt: '¡Se acabó el tiempo!' }); else if (e.t === 'no') setAviso({ id: `n${Date.now()}`, txt: e.txt }); else if (e.t === 'fritos') setAviso({ id: `f${j.n}`, txt: 'Están todos fritos: pierden el turno' }); else if (e.t === 'fin') finT = 2.4
    } }
    const paso = (ms) => {
      raf = requestAnimationFrame(paso); const dt = Math.min(0.06, (ms - antes) / 1000 || 0.016); antes = ms; if (para.current) return
      acc += dt; let v = 0; while (acc >= DT && v++ < 5) { acc -= DT; const r = rob[j.turno]; if (r) P.mira = r.tick(DT); else teclas(S, DT); j.tick(); toma() } if (v >= 5) acc = 0
      if (humano()) { if (S.carga != null || S.ang != null) P.mira = { ang: S.ang, pot: S.carga ?? 0.02 }; else if (S.dedo) P.mira = S.dedo.pot > 0.1 ? S.dedo : null; else P.mira = S.punto; if (S.dedo?.pot > 0.1) tensa(S.dedo.pot) }
      if (j.fase !== 'juega') { if (P.mira && humano()) P.mira = null; S.dedo = null; S.carga = null; if (j.fase !== 'inicio') S.ang = null }
      P.pinta(dt); mus.tick(); const q = Math.ceil(j.queda); if (q !== seg) { seg = q; if (q <= 5 && q > 0 && j.fase === 'juega') tic() }
      if ((uiT -= dt) < 0) { uiT = 0.1; setUi(S.foto()); if (mm.current) P.minimapa(mm.current) } if (finT > 0 && (finT -= dt) <= 0) setFin({ gana: j.gana, l: [...j.gente].sort((a, b) => b.hecho - a.hecho).map((c) => ({ k: c.k, eq: c.eq, hecho: c.hecho, kos: c.kos, vivo: c.vivo })) })
    }
    const mide = () => P.mide(), ro = new ResizeObserver(mide); ro.observe(cv.current)
    P.nueva(j, juego.semilla).then(() => { if (!vivo) return; if (new URLSearchParams(location.search).get('bot')) window.__pp = S; setUi(S.foto()); antes = performance.now(); raf = requestAnimationFrame(paso) })
    const k = (e) => { const ab = e.type === 'keydown', t = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'Enter', 'a', 'd'].includes(t)) { if (/^(BUTTON|INPUT)$/.test(e.target.tagName) && (t === ' ' || t === 'Enter')) { e.target.blur?.() } e.preventDefault(); if (ab && !S.tec[t]) pulsa(t); S.tec[t] = ab; if (!ab && t === ' ') sueltaTecla() } else if (ab && humano() && /^[0-9]$/.test(t)) { const q = [...ORDEN, 'especial'][t === '0' ? 9 : +t - 1]; eligeArma(q) } else if (ab && t === 'e' && humano()) eligeArma('especial'); else if (ab && t === 'Escape') setPausa((p) => !p) }
    const pulsa = (t) => { if (!humano() || para.current) return; if (t === 'Enter') j.salta(); if (t === ' ') { const A = armaDe(j.arma, j.activo.k); if (j.fase === 'vuela') j.dispara(); else if (j.fase !== 'juega') return; else if (A.modo === 'tira') { S.ang ??= -Math.PI / 2 + j.activo.mira * 0.8; S.carga = 0 } else accion() } }
    const sueltaTecla = () => { if (S.carga != null && humano() && j.fase === 'juega') { const a = { ang: S.ang, pot: Math.max(0.08, S.carga) }; S.carga = null; j.dispara(a); S.ang = null } S.carga = null }
    const accion = S.accion = () => { if (!humano()) return; const A = armaDe(j.arma, j.activo.k); if (j.fase === 'vuela') return j.dispara(); if (A.modo === 'punto') { if (S.punto && j.dispara(S.punto)) S.punto = null } else if (A.modo === 'boton') j.dispara() }
    const eligeArma = S.elige = (q) => { if (!humano() || !j.elige(q)) return; tap(); S.punto = null; S.dedo = null; if (armaDe(q, j.activo.k).modo !== 'tira') S.ang = null; setUi(S.foto()) }
    window.addEventListener('keydown', k); window.addEventListener('keyup', k); const oculta = () => { if (document.hidden) setPausa(true) }; document.addEventListener('visibilitychange', oculta)
    return () => { vivo = false; cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener('keydown', k); window.removeEventListener('keyup', k); document.removeEventListener('visibilitychange', oculta); P.cierra() }
  }, [juego])

  // Un dedo: apuntar si se empieza en el muñeco, tocar un sitio o pasear el mapa. Dos: acercar y alejar
  const dedos = useRef(new Map()), gesto = useRef(null)
  const pos = (e) => { const r = cv.current.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
  const baja = (e) => {
    const S = R.current; if (!S || pausa) return; try { cv.current.setPointerCapture(e.pointerId) } catch { /* ya no está */ } const [x, y] = pos(e); dedos.current.set(e.pointerId, [x, y]); const { j, P } = S
    if (dedos.current.size === 2) { gesto.current = { t: 'zoom', d: 0 }; S.dedo = null; return }
    const c = j.activo; if (S.humano() && j.fase === 'juega' && armaDe(j.arma, c.k).modo === 'tira') { const [a, b] = P.aPantalla(c.x, c.y - 26); if (Math.hypot(a - x, b - y) < 64) { gesto.current = { t: 'apunta', x, y }; S.ang = null; j.mando = 0; P.mano = false; return } }
    gesto.current = { t: 'mueve', x, y, x0: x, y0: y }
  }
  const mueve = (e) => {
    const S = R.current, g = gesto.current; if (!S || !dedos.current.has(e.pointerId) || !g) return; const [x, y] = pos(e); dedos.current.set(e.pointerId, [x, y])
    if (g.t === 'zoom') { const [a, b] = [...dedos.current.values()]; if (!b) return; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (g.d) { S.P.mano = true; S.P.acerca(d / g.d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2) } g.d = d; return }
    if (g.t === 'apunta') { const dx = x - g.x, dy = y - g.y, l = Math.hypot(dx, dy); S.dedo = { ang: Math.atan2(-dy, -dx), pot: Math.min(1, l / 135), dedo: S.P.aMundo(x, y) }; return }
    if (Math.hypot(x - g.x0, y - g.y0) > 9 || g.va) { g.va = 1; S.P.arrastra(x - g.x, y - g.y); g.x = x; g.y = y }
  }
  const sube = (e) => {
    const S = R.current, g = gesto.current; dedos.current.delete(e.pointerId); if (!S || !g) return; const { j } = S
    if (g.t === 'apunta') { const d = S.dedo; S.dedo = null; if (e.type !== 'pointercancel' && d?.pot > 0.1 && S.humano()) j.dispara({ ang: d.ang, pot: d.pot }) } else if (g.t === 'mueve' && !g.va && e.type !== 'pointercancel' && S.humano() && j.fase === 'juega' && armaDe(j.arma, j.activo.k).modo === 'punto') { const [x, y] = S.P.aMundo(...pos(e)); S.punto = { x, y }; S.P.mano = true; tap(); setUi(S.foto()) }
    if (!dedos.current.size) gesto.current = null; else if (g.t === 'zoom') gesto.current = null
  }
  const anda = (d) => ({ onPointerDown: (e) => { e.currentTarget.setPointerCapture?.(e.pointerId); const S = R.current; if (S?.humano() && S.j.fase === 'juega') { S.j.mando = d; S.P.mano = false; S.ang = null } }, onPointerUp: () => { if (R.current) R.current.j.mando = 0 }, onPointerCancel: () => { if (R.current) R.current.j.mando = 0 }, onContextMenu: (e) => e.preventDefault() })
  useEffect(() => { const l = cv.current, f = (e) => { e.preventDefault(); const S = R.current; if (S) { S.P.mano = true; S.P.acerca(Math.exp(-e.deltaY * 0.0014), ...pos(e)) } }; l.addEventListener('wheel', f, { passive: false }); return () => l.removeEventListener('wheel', f) }, [])
  useEffect(() => { if (!aviso) return; const t = setTimeout(() => setAviso(null), aviso.c ? 1700 : 2000); return () => clearTimeout(t) }, [aviso])

  const u = ui, A = u?.c && armaDe(u.arma, u.c.k), toca = u?.humano && (u.fase === 'juega' || u.fase === 'inicio'), armas = useMemo(() => ['polvoron', 'especial', ...ORDEN.slice(1)], [])
  const total = juego.equipos[0].length * 100
  return (
    <div className="pp">
      <div className="pp-vista"><canvas ref={cv} className="pp-cv" onPointerDown={baja} onPointerMove={mueve} onPointerUp={sube} onPointerCancel={sube} onContextMenu={(e) => e.preventDefault()} />
        {!u && <p className="pp-carga">Amasando polvorones…</p>}
        {u && <div className="pp-top">
          <div className="pp-marca">{u.vidas.map((e, i) => <div key={i} className={`pp-eq e${i} ${u.turno === i && u.fase !== 'fin' ? 'toca' : ''}`} style={{ '--e': EQUIPOS[i].c, '--o': EQUIPOS[i].o }}><span className="pp-caras">{e.g.map((q) => <i key={q.k} className={q.vivo ? '' : 'no'}><Cara k={q.k} size={24} /></i>)}</span><span className="pp-vida"><u style={{ width: `${Math.min(100, (e.v / total) * 100)}%` }} /><b>{Math.round(e.v)}</b></span></div>)}
            <div className={`pp-reloj ${u.queda <= 8 && u.fase === 'juega' ? 'poco' : ''}`}>{u.fase === 'juega' || u.fase === 'inicio' ? u.queda : '·'}</div></div>
          <div className="pp-datos"><Viento v={u.viento} /><canvas ref={mm} className="pp-mini" width={264} height={104} onPointerDown={(e) => { const S = R.current, r = e.currentTarget.getBoundingClientRect(); if (S) { S.P.mano = true; S.P.cam.x = ((e.clientX - r.left) / r.width) * 2000; S.P.tope() } }} /><button className="pp-bt" aria-label="Pausa" onClick={() => setPausa(true)}><i className="pp-ii" /></button></div>
        </div>}
        {aviso && <div key={aviso.id} className="pp-aviso" style={aviso.c ? { '--e': EQUIPOS[aviso.eq].c, '--o': EQUIPOS[aviso.eq].o } : null}>{aviso.c ? <><Cara k={aviso.c} size={40} /><span><b>Turno de {GENTE[aviso.c].name}</b><small>{aviso.pasa ? `${EQUIPOS[aviso.eq].n}, coged el móvil` : EQUIPOS[aviso.eq].n}</small></span></> : <b>{aviso.txt}</b>}</div>}
      </div>
      <div className={`pp-panel ${toca ? '' : 'espera'}`}>
        <div className="pp-armas">{u && armas.map((k) => { const c = u.c, q = c ? armaDe(k, c.k) : ARMAS[k], n = u.puede[k]; if (!q || (k === 'gordo' && !n)) return null; return <button key={k} className={`${k === 'especial' ? 'suya' : ''} ${u.arma === k ? 'si' : ''}`} disabled={!toca || !n} onClick={() => R.current.elige(k)} aria-label={q.n} aria-pressed={u.arma === k}><Dibujo k={k === 'especial' ? c.k : k} size={42} />{n !== Infinity && <em>{n}</em>}</button> })}</div>
        <div className="pp-mandos">
          <button className="pp-mv" aria-label="Andar a la izquierda" disabled={!toca} {...anda(-1)}><Flecha g={180} /></button><button className="pp-mv" aria-label="Andar a la derecha" disabled={!toca} {...anda(1)}><Flecha g={0} /></button>
          <p className="pp-que">{!u ? '' : !u.humano && u.fase !== 'fin' ? <><b>{u.c ? `Juega ${GENTE[u.c.k].name}` : 'Un momento'}</b><span>Ve pensando tu próximo tiro.</span></> : A && toca ? <><b>{A.n}</b><span>{A.modo === 'tira' ? 'Estira de tu muñeco hacia atrás y suelta.' : A.modo === 'punto' ? (u.punto ? 'Confirma o toca otro sitio.' : 'Toca el sitio en el mapa.') : A.t}</span></> : u.pavo ? <><b>¡Corre, pavo!</b><span>Dale cuando esté donde quieres.</span></> : null}</p>
          {u?.humano && (u.pavo || (A && toca && A.modo !== 'tira')) && <button className="pp-dale" disabled={!u.pavo && A.modo === 'punto' && !u.punto} onClick={() => R.current.accion()}>{u.pavo ? '¡Pum!' : A.modo === 'punto' ? '¡Ahí!' : A.boton}</button>}
          <button className="pp-mv" aria-label="Saltar" disabled={!toca} onPointerDown={() => R.current?.humano() && R.current.j.salta()}><Flecha g={-90} /></button>
        </div>
      </div>
      {pausa && !guia && <Hoja titulo="Pausa"><button className="pp-go" onClick={() => setPausa(false)}>Seguir</button>
        {A && toca && <p className="pp-nota"><b>{A.n}.</b> {A.t}</p>}
        <div className="pp-fila"><button className="pp-sec" onClick={() => { setMuted(!isMuted()); repinta((x) => x + 1) }}>{isMuted() ? 'Poner sonido' : 'Quitar sonido'}</button><button className="pp-sec" onClick={() => { setMusicOff(!isMusicOff()); repinta((x) => x + 1) }}>{isMusicOff() ? 'Poner música' : 'Quitar música'}</button></div>
        <button className="pp-sec ancho" onClick={() => setGuia(true)}>Cómo se juega y qué trae cada uno</button><button className="pp-sec ancho" onClick={onSalir}>Dejar la partida</button></Hoja>}
      {guia && <Guia onCerrar={() => setGuia(false)} />}
      {fin && <Hoja titulo={fin.gana == null ? '¡Empate! No queda nadie' : juego.modo === 'maquina' ? (fin.gana === 0 ? '¡Has ganado!' : 'Gana la máquina') : `¡Ganan ${EQUIPOS[fin.gana].n}!`}>
        <ol className="pp-fin">{fin.l.map((c, i) => <li key={c.k} style={{ '--e': EQUIPOS[c.eq].c }} className={c.vivo ? '' : 'no'}><Cara k={c.k} size={34} /><b>{GENTE[c.k].name}{i === 0 && c.hecho > 0 && <small>El peligro del grupo</small>}</b><span>{c.hecho} de daño{c.kos ? <small>{c.kos === 1 ? '1 fuera' : `${c.kos} fuera`}</small> : null}</span></li>)}</ol>
        <button className="pp-go" onClick={onOtra}>Revancha</button><button className="pp-sec ancho" onClick={onSalir}>Cambiar equipos o mapa</button></Hoja>}
    </div>
  )
}
function teclas(S, dt) {
  const { j, tec } = S, c = j.activo; if (!c || j.fase !== 'juega') return
  if (tec.ArrowLeft || tec.a) { j.mando = -1; S.kb = 1 } else if (tec.ArrowRight || tec.d) { j.mando = 1; S.kb = 1 } else if (S.kb) { j.mando = 0; S.kb = 0 }
  if ((tec.ArrowUp || tec.ArrowDown) && armaDe(j.arma, c.k).modo === 'tira') { S.ang ??= -Math.PI / 2 + c.mira * 0.8; S.ang += (tec.ArrowUp ? -1 : 1) * (Math.cos(S.ang) < 0 ? -1 : 1) * dt * 1.1 }
  if (j.mando && S.ang != null && Math.sign(Math.cos(S.ang)) !== j.mando) S.ang = Math.PI - S.ang
  if (S.carga != null) { S.carga = Math.min(1, S.carga + dt / 1.5); tensa(S.carga) }
}
const Flecha = ({ g }) => <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" style={{ transform: `rotate(${g}deg)` }}><path d="M4 9h8V3l9 9-9 9v-6H4z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>
const Viento = ({ v }) => <div className="pp-viento" aria-label={v ? `Viento ${Math.round(Math.abs(v) * 10)} de 10 hacia la ${v < 0 ? 'izquierda' : 'derecha'}` : 'Sin viento'}><small>Viento {Math.round(Math.abs(v) * 10)}</small><span className={v < 0 ? 'iz' : ''}>{[1, 2, 3, 4, 5].map((i) => <i key={i} className={Math.abs(v) * 5 >= i - 0.5 ? 'si' : ''} />)}</span></div>
