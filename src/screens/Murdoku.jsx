import { useEffect, useMemo, useRef, useState } from 'react'
import { Avatar, Muneco } from '../caras'
import { corto } from '../casino'
import Confeti from '../confeti'
import { fanfarria } from '../fanfarria'
import { MuteBtn, Titulo } from '../games/portada'
import { sfx, synth } from '../games/sfx'
import { COSAS, aSolas, esChica, fallan, plano, testimonio } from '../murdoku'
import { becarioSrc, cosaSrc, jarabeSrc, maloSrc, planoSrc } from '../murdokuArt'
import { SinAtras, ask, notify, useWakeLock } from '../ui'
import { fmtTime } from '../util'
import { Pin } from './CasinoHoy'
import './casino.css'
import './impostor.css'
import './murdoku.css'

const guarda = (me, k) => `tp_mk_${me.id}_${k}` // lo colocado y lo anotado se queda en el móvil
const leer = (me, k) => { try { return JSON.parse(localStorage.getItem(guarda(me, k))) || {} } catch { return {} } }
const vistas = 'tp_mk_normas'
const PREMIO = 50, MENOS = 10, MINIMO = 10

export default function Murdoku({ A, me, inicial, onClose, onPremio }) {
  const [x, setX] = useState(inicial), [k, setK] = useState(null), [fase, setFase] = useState('lista') // lista, intro, juego, final
  const [normas, setNormas] = useState(false), ref = useRef(null)
  const c = x.casos.find((q) => q.k === k)
  useWakeLock(true)
  useEffect(() => { const y = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = y } }, [])
  useEffect(() => { ref.current?.scrollTo(0, 0) }, [fase, k, normas])
  const recarga = () => A.murdoku().then((r) => r?.on && setX(r)).catch(() => {})
  const abre = (q) => { sfx.tap(); setK(q.k); setFase(q.yo?.resuelto ? 'final' : Object.keys(leer(me, q.k).pos || {}).length ? 'juego' : 'intro') }
  const cambia = (yo) => setX((v) => ({ ...v, casos: v.casos.map((q) => (q.k === k ? { ...q, ...yo } : q)) }))
  const atras = () => (normas ? setNormas(false) : fase === 'lista' ? onClose() : (setFase('lista'), setK(null), recarga()))
  const jugar = () => { sfx.tap(); setFase('juego'); if (!localStorage.getItem(vistas)) { localStorage.setItem(vistas, '1'); setNormas(true) } }
  return (
    <div className="im-show mk-show" role="dialog" aria-modal="true" aria-label="Murdokupiña">
      <SinAtras />
      <div className="im-top">
        <button onClick={atras} aria-label={fase === 'lista' && !normas ? 'Salir' : 'Volver'}>{fase === 'lista' && !normas ? '✕' : '←'}</button>
        <span>{normas ? 'Cómo se juega' : c ? `Caso ${c.k}: ${c.titulo}` : null}</span>
        {!normas && <button onClick={() => setNormas(true)} aria-label="Cómo se juega">?</button>}
        <MuteBtn className="im-mute" />
      </div>
      {normas && <div className="im-in" ref={ref}><Normas onVer={() => setNormas(false)} /></div>}
      {fase === 'juego' && c && <div className="mk-caja" hidden={normas}><Juego key={c.k} A={A} me={me} c={c} cambia={cambia} onResuelto={(r) => { cambia({ yo: { ...c.yo, premio: r.premio, resuelto: new Date().toISOString() }, final: r.final, nuevo: true, gente_ok: x.prueba ? [] : [...c.gente_ok.filter((n) => n !== me.name), me.name] }); setFase('final'); onPremio?.() }} /></div>}
      {!normas && fase !== 'juego' && (
        <div className="im-in" ref={ref}>
          {fase === 'lista' ? <Casos x={x} onAbre={abre} /> : fase === 'intro' ? <Intro c={c} onJugar={jugar} /> : <Final key={c.k} c={c} me={me} sig={x.casos.find((q) => q.k !== c.k && !q.yo?.resuelto)} onSig={(q) => { cambia({ nuevo: false }); abre(q) }} onLista={() => { cambia({ nuevo: false }); atras() }} />}
        </div>
      )}
    </div>
  )
}

const Caras = ({ gente, size = 24 }) => <span className="mk-caras">{gente.map((n) => <Avatar key={n} name={n} size={size} mood="happy" />)}</span>
const Lupas = ({ n }) => <span className="mk-lupas" role="img" aria-label={`Dificultad ${n} de 4`}>{[1, 2, 3, 4].map((i) => <i key={i} className={i <= n ? 'si' : ''}>🔍</i>)}</span>

function Casos({ x, onAbre }) {
  const hechos = x.casos.filter((c) => c.yo?.resuelto).length
  return (
    <div className="im-centro mk-lista">
      <img className="mk-malo" src={maloSrc()} alt="" />
      <Titulo text="Murdokupiña" />
      <p className="im-lema">??? se disfraza de uno de vosotros, duerme a otro con jarabe de fresa y le roba algo. Averigua quién no era quien decía ser.</p>
      <div className="mk-casos">
        {[...x.casos].reverse().map((c) => (
          <button key={c.k} className={c.yo?.resuelto ? 'hecho' : ''} onClick={() => onAbre(c)}>
            <img src={planoSrc(c)} alt="" />
            <span><small>Caso {c.k} · {c.lugar}</small><b>{c.titulo}</b><Lupas n={c.nivel} />{c.gente_ok.length > 0 && <Caras gente={c.gente_ok.slice(0, 7)} />}{c.gente_ok.length > 7 && <small>y {c.gente_ok.length - 7} más</small>}</span>
            {c.yo?.resuelto && <em>Resuelto</em>}
          </button>
        ))}
      </div>
      {x.casos.length < x.total && <p className="im-nota">{x.prueba ? `Estos son los ${x.casos.length} primeros casos.` : x.abre ? `El caso ${x.casos.length + 1} se abre a las ${fmtTime(x.abre)}.` : 'Mañana, otro caso.'} Son {x.total} en total y ninguno caduca.</p>}
      {hechos > 0 && <p className="im-nota">Llevas {hechos} de {x.prueba ? x.casos.length : x.total}.</p>}
    </div>
  )
}

function Intro({ c, onJugar }) {
  return (
    <div className="im-centro">
      <div className="mk-escena"><Muneco name={c.v} mood="idle" /><i>Zzz</i><img src={jarabeSrc()} alt="" /></div>
      <h2 className="im-h">{c.titulo}</h2>
      <p className="mk-cuento">{c.intro}</p>
      <div className="im-caja"><h3>Estaban allí</h3><Caras gente={c.gente.map((g) => g.p)} size={40} /><small>Uno de ellos es ??? disfrazado: quien se quedó a solas con {c.v}.</small></div>
      <button className="cs-go" onClick={onJugar}>Investigar<small>Hasta {PREMIO} piñitas. Cada pista o fallo resta {MENOS}</small></button>
    </div>
  )
}

const SE_PUEDE = ['silla', 'sofa', 'cama', 'alfombra', 'charco', 'banco'], NO = ['mesa', 'planta', 'nevera', 'caja', 'tele', 'arbol']
function Normas({ onVer }) {
  return (
    <div className="im-centro im-normas mk-normas">
      <h2 className="im-h">Coloca a cada uno donde estaba</h2>
      <ol>
        <li>En cada fila y en cada columna hay <b>una sola persona</b>.</li>
        <li>Se puede estar en el suelo o encima de esto:<span className="mk-cosas">{SE_PUEDE.map((k) => <img key={k} src={cosaSrc(k)} alt={COSAS[k][0]} />)}</span></li>
        <li>El resto de muebles ocupa sitio y ahí no cabe nadie:<span className="mk-cosas">{NO.map((k) => <img key={k} src={cosaSrc(k)} alt={COSAS[k][0]} />)}</span></li>
        <li><b>Al lado</b> es arriba, abajo, izquierda o derecha, y sin pared de por medio. En diagonal no vale.</li>
        <li>De la víctima no hay pistas, pero sabes una cosa: estaba en una sala <b>con una sola persona</b>. Esa persona es ??? disfrazado.</li>
      </ol>
      <div className="im-caja mk-trucos"><h3>Cómo se maneja</h3>
        <p>Toca a alguien de la lista y luego la casilla. Para quitarlo, toca su casilla otra vez.</p>
        <p>Con ✏️ apuntas caras pequeñas donde podría estar. Con nadie elegido, ✏️ pone una ✕.</p>
        <p>Todos los casos se sacan pensando, sin probar suerte.</p>
      </div>
      <button className="cs-go" onClick={onVer}>Entendido</button>
    </div>
  )
}

function Juego({ A, me, c, cambia, onResuelto }) {
  const m = useMemo(() => plano(c), [c.k]), n = c.n
  const [ini] = useState(() => leer(me, c.k))
  const [pos, setPos] = useState(ini.pos || {}), [nota, setNota] = useState(ini.nota || {}) // nota: casilla → nombres apuntados, o 'x'
  const [sel, setSel] = useState(null), [lapiz, setLapiz] = useState(false), [aviso, setAviso] = useState(''), [acusa, setAcusa] = useState(false), [busy, setBusy] = useState(false)
  const pasos = useRef([]), [, pinta] = useState(0), tm = useRef()
  useEffect(() => { try { localStorage.setItem(guarda(me, c.k), JSON.stringify({ pos, nota })) } catch {} }, [pos, nota])
  useEffect(() => () => clearTimeout(tm.current), [])
  const fijos = Object.fromEntries((c.yo?.pistas || []).map((p) => [p.p, p.i])) // lo que ha dicho el becario no se puede mover
  const di = (t) => { setAviso(t); clearTimeout(tm.current); tm.current = setTimeout(() => setAviso(''), 2600) }
  const apunta = (p, q) => { pasos.current = [...pasos.current.slice(-60), { pos, nota }]; if (p) setPos(p); if (q) setNota(q); pinta((v) => v + 1) }
  const quien = Object.fromEntries(Object.entries(pos).map(([p, i]) => [i, p]))
  const filas = {}, cols = {}
  for (const i of Object.values(pos)) { const y = (i / n) | 0, z = i % n; filas[y] = (filas[y] || 0) + 1; cols[z] = (cols[z] || 0) + 1 }
  const choca = (i) => filas[(i / n) | 0] > 1 || cols[i % n] > 1
  const todos = c.gente.every((g) => pos[g.p] != null)

  const toca = (i) => {
    const hay = quien[i]
    if (!m.libre[i]) { sfx.bad(); return di(`Ahí no cabe nadie: ${/^un/.test(COSAS[m.cosa[i]][0]) ? 'hay' : 'está'} ${COSAS[m.cosa[i]][0]}.`) }
    if (lapiz) {
      if (hay) return
      const v = nota[i] || [], w = sel ? (v === 'x' ? [sel] : v.includes(sel) ? v.filter((p) => p !== sel) : [...v, sel]) : v === 'x' ? [] : 'x'
      sfx.flip(); return apunta(null, { ...nota, [i]: w })
    }
    if (!sel) { if (hay) { sfx.tap(); return setSel(hay) } return di('Primero elige a alguien de la lista.') }
    if (sel in fijos) return di(`${sel} no se mueve: lo ha dicho el becario.`)
    if (hay && hay !== sel) { sfx.tap(); return setSel(hay) }
    const p = { ...pos }
    if (p[sel] === i) { delete p[sel]; sfx.flip() } else { p[sel] = i; synth.tone(300, 0.09, 'triangle', 0.13, 190); navigator.vibrate?.(12) }
    apunta(p)
  }
  const deshacer = () => { const u = pasos.current.pop(); if (!u) return; sfx.flip(); setPos({ ...u.pos, ...fijos }); setNota(u.nota); pinta((v) => v + 1) }
  const borrar = async () => { if (await ask('¿Quitas a todo el mundo y todo lo apuntado?', { ok: 'Quitar todo' })) { apunta({ ...fijos }, {}); setSel(null) } }
  const pista = async () => {
    const van = c.yo?.pistas?.length || 0
    if (van >= 3) return notify('El becario ya no sabe más: eran tres pistas.')
    if (!await ask(`El becario te dice dónde estaba alguien, a cambio de ${MENOS} piñitas menos de premio. Te ${van === 2 ? 'queda 1 pista' : `quedan ${3 - van} pistas`}.`, { ok: 'Que hable' })) return
    setBusy(true)
    try {
      const r = await A.murdokuPista(c.k, pos), p = { ...pos }
      for (const [q, i] of Object.entries(p)) if (i === r.i && q !== r.p) delete p[q]
      cambia({ yo: { fallos: 0, ...c.yo, pistas: r.pistas } }); apunta({ ...p, [r.p]: r.i }); setSel(r.p); sfx.star()
      di(`Becario: «${r.p} estaba ahí. Yo no he dicho nada.»`)
    } catch (e) { notify(e.message) }
    setBusy(false)
  }
  const senala = async (p) => {
    setBusy(true)
    try {
      const mal = fallan(c, m, pos).length, solo = aSolas(m, pos, c.v), r = await A.murdokuAcusa(c.k, pos, p)
      if (r.ok) { localStorage.removeItem(guarda(me, c.k)); return onResuelto(r) }
      cambia({ yo: { pistas: [], ...c.yo, fallos: r.fallos } }); setAcusa(false); sfx.bad()
      const chocan = Object.values(pos).some(choca)
      notify(r.sitios ? `Todos están en su sitio, pero ${p} no estaba a solas con ${c.v}. Mira otra vez su sala.`
        : chocan ? 'Hay dos personas en la misma fila o columna.'
          : mal ? `Algo no cuadra: ${mal === 1 ? 'hay 1 persona' : `hay ${mal} personas`} donde su pista no se cumple.` : solo ? 'Algo no cuadra. Repasa las pistas.' : `Las pistas se cumplen, pero ${c.v} tiene que estar a solas con una única persona.`)
    } catch (e) { notify(e.message) }
    setBusy(false)
  }
  const premio = Math.max(MINIMO, PREMIO - MENOS * ((c.yo?.pistas?.length || 0) + (c.yo?.fallos || 0)))
  return (
    <div className="mk-juego" style={{ '--n': n }}>
      <div className="mk-plano">
        <img src={planoSrc(c)} alt={`Plano: ${c.lugar}`} draggable={false} />
        <div className="mk-red">
          {m.zona.map((_, i) => {
            const p = quien[i], v = nota[i], y = (i / n) | 0, z = i % n, tachada = !p && m.libre[i] && (filas[y] || cols[z])
            return (
              <button key={i} className={`${p ? 'con' : ''} ${p && p === sel ? 'sel' : ''} ${p && choca(i) ? 'mal' : ''} ${tachada ? 'no' : ''}`} onClick={() => toca(i)}
                aria-label={`Fila ${y + 1}, columna ${z + 1}${m.cosa[i] ? `, ${COSAS[m.cosa[i]][0]}` : ''}${p ? `, ${p}` : ''}`}>
                {p ? <span key={p} className="mk-ficha"><Avatar name={p} size={40} mood={p === c.v ? 'idle' : 'happy'} />{p in fijos && <u>📌</u>}</span>
                  : v === 'x' ? <b className="mk-x">✕</b> : v?.length ? <span className="mk-notas">{v.slice(0, 4).map((q) => <Avatar key={q} name={q} size={40} />)}</span> : null}
              </button>
            )
          })}
        </div>
      </div>
      <div className="mk-barra">
        <button className={lapiz ? 'on' : ''} aria-pressed={lapiz} onClick={() => { sfx.tap(); setLapiz(!lapiz) }}>✏️<small>Apuntar</small></button>
        <button onClick={deshacer} disabled={!pasos.current.length}>↩️<small>Deshacer</small></button>
        <button onClick={borrar} disabled={!Object.keys(pos).length && !Object.keys(nota).length}>🧹<small>Quitar todo</small></button>
        <button onClick={pista} disabled={busy}><img src={becarioSrc()} alt="" /><small>Pista</small></button>
      </div>
      <div className="mk-pistas">
        {todos && <button className="cs-go mk-acusar" disabled={busy} onClick={() => { sfx.go(); setAcusa(true) }}>¡Ya sé quién es!<small>Premio: {premio} piñitas</small></button>}
        {[...c.gente].sort((a, b) => (b.p === c.v) - (a.p === c.v)).map((g) => {
          const v = g.p === c.v, on = sel === g.p
          return (
            <button key={g.p} className={`mk-pista ${on ? 'on' : ''} ${pos[g.p] != null ? 'ya' : ''} ${v ? 'vic' : ''}`} aria-pressed={on} onClick={() => { sfx.tap(); setSel(on ? null : g.p) }}>
              <Avatar name={g.p} size={42} mood={v ? 'idle' : 'happy'} />
              <span><b>{g.p}{v && <em>La víctima</em>}</b><strong>{v ? 'A solas con una única persona: ???' : `${testimonio(c, g)}.`}</strong><small>{v ? `Se quedó ${esChica(g.p) ? 'dormida' : 'dormido'}. Falta ${c.robo}.` : `«${g.d}»`}</small></span>
              {pos[g.p] != null && <i aria-label="Ya colocado">✓</i>}
            </button>
          )
        })}
      </div>
      {aviso && <div className="mk-aviso" role="status">{aviso}</div>}
      {acusa && (
        <div className="modal-bg" onClick={() => !busy && setAcusa(false)}>
          <div className="mk-acusa" onClick={(e) => e.stopPropagation()}>
            <h3>¿Quién estaba a solas con {c.v}?</h3>
            <p>Esa persona es ??? disfrazado.</p>
            <div>{c.gente.filter((g) => g.p !== c.v).map((g) => <button key={g.p} disabled={busy} onClick={() => senala(g.p)}><Muneco name={g.p} /><b>{g.p}</b></button>)}</div>
            <button className="btn" disabled={busy} onClick={() => setAcusa(false)}>Seguir mirando</button>
          </div>
        </div>
      )}
    </div>
  )
}

// El desenlace: se señala a alguien, se le cae el disfraz y se escapa
function Final({ c, me, sig, onSig, onLista }) {
  const f = c.final, nuevo = !!c.nuevo, [p, setP] = useState(nuevo ? 0 : 2) // 0 señalado, 1 tiembla, 2 descubierto
  const [l, setL] = useState(nuevo ? 0 : f.fin.length)
  const ellos = esChica(f.q)
  useEffect(() => {
    if (!nuevo) return
    fanfarria.redoble(2.4)
    const a = setTimeout(() => setP(1), 1000), b = setTimeout(() => { setP(2); sfx.boom(); fanfarria.tachan(true) }, 2500)
    return () => { clearTimeout(a); clearTimeout(b) }
  }, [])
  useEffect(() => { // el diálogo sale solo, frase a frase
    if (p < 2 || l >= f.fin.length) return
    const t = setTimeout(() => { setL(l + 1); synth.tone(f.fin[l][0] === 'm' ? 110 : 420, 0.12, 'triangle', 0.09, f.fin[l][0] === 'm' ? 80 : 560) }, l ? Math.min(3200, 900 + f.fin[l - 1][1].length * 38) : 1500)
    return () => clearTimeout(t)
  }, [p, l])
  const acabado = p === 2 && l >= f.fin.length
  return (
    <div className="im-centro mk-final">
      {nuevo && p === 2 && <Confeti power={90} />}
      <div className={`mk-foco p${p}`}>{p < 2 ? <Muneco name={f.q} mood="happy" /> : <><img src={maloSrc()} alt="" /><Muneco name={f.q} mood="idle" className="mk-careta" /></>}</div>
      <h2 className="im-h">{p < 2 ? `¿Era ${f.q}?` : `¡No era ${f.q}! ¡Era ???!`}</h2>
      {p === 2 && <p className="im-lema">Llevaba {f.disfraz}. {ellos ? 'La verdadera' : 'El verdadero'} {f.q} no estuvo allí.</p>}
      {p === 2 && (
        <div className="mk-dialogo" aria-live="polite">
          {f.fin.slice(0, l).map(([q, t], i) => <p key={i} className={q}><img src={q === 'm' ? maloSrc() : becarioSrc()} alt={q === 'm' ? '???' : 'El becario'} /><span>{t}</span></p>)}
        </div>
      )}
      {p === 2 && !acabado && <button className="im-btn" onClick={() => setL(f.fin.length)}>Saltar</button>}
      {acabado && (
        <>
          <p className="mk-huye">{f.huye || `Se ha escapado, y se lleva ${c.robo}.`}</p>
          {c.yo?.premio > 0 && <p className="arc-gana"><Pin n={c.yo.premio} sign /> piñitas</p>}
          <div className="im-caja"><h3>Así estaban</h3><Solucion c={c} /></div>
          {c.gente_ok.length > 0 && <div className="im-caja"><h3>Han resuelto este caso</h3><Caras gente={c.gente_ok} size={36} /><small>{c.gente_ok[0] === me.name ? 'Has llegado antes que nadie.' : `${corto(c.gente_ok[0])} fue la primera persona en resolverlo.`}</small></div>}
          {sig && <button className="cs-go" onClick={() => onSig(sig)}>Siguiente caso<small>{sig.titulo}</small></button>}
          <button className="im-btn" onClick={onLista}>Ver todos los casos</button>
        </>
      )}
    </div>
  )
}
function Solucion({ c }) {
  const s = Object.fromEntries(Object.entries(c.final.sol).map(([p, i]) => [i, p]))
  return (
    <div className="mk-plano quieto" style={{ '--n': c.n }}>
      <img src={planoSrc(c)} alt="" />
      <div className="mk-red">{Array.from({ length: c.n * c.n }, (_, i) => <span key={i} className={s[i] === c.final.q ? 'malo' : ''}>{s[i] && <span className="mk-ficha"><Avatar name={s[i]} size={40} /></span>}</span>)}</div>
    </div>
  )
}
