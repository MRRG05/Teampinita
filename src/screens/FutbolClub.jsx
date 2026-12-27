import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Avatar } from '../caras'
import { corto, quien } from '../casino'
import Confeti from '../confeti'
import { conEl } from '../futbol'
import { club, setMarcas } from '../futbolClubes'
import { BECARIO, CLAUSULA, JUGADORES, PRECIO, SEGUNDO, TOPE, TOPE_CLAUSULAS, esGente, ficha, nivelDe } from '../futbolJugadores'
import { sfx } from '../games/sfx'
import { notify, useAtras } from '../ui'
import { Pin } from './CasinoHoy'
import { Escudo, falta } from './FutbolLiga'
import { futbolista } from './estadioArt'
import { vestido } from './copaArt'
import './club.css'

// Tu club: el equipo de cada uno, su camiseta, las cláusulas y el mercado. Las reglas las hace cumplir la base de datos (098_futbol_copa.sql); aquí solo se avisa antes.
const cuando = (t) => new Date(t).toLocaleString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' }).replace(/, (\d\d:)/, ' a las $1')
const Estrellas = ({ n }) => <span className="fj-est" role="img" aria-label={`${n} ${n > 1 ? 'estrellas' : 'estrella'}`}>{'★'.repeat(n)}<i>{'★'.repeat(5 - n)}</i></span>
const suma = (ids) => ids.reduce((a, j) => a + nivelDe(j), 0)
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// La foto del equipo: los muñecos con la camiseta puesta, como salen en el campo. nombres: el primero, quien capitanea
export function Foto({ k, nombres, alto = 190, fiesta }) {
  const ref = useRef(null), que = nombres.join('|'), ropa = [k.c, k.c2, k.p, k.dibujo].join()
  useEffect(() => {
    const cv = ref.current, E = Math.min(2.6, Math.max(1.5, (cv.clientWidth / 360) * (devicePixelRatio || 1))), g = cv.getContext('2d'), sin = quieto(), n = nombres.length; cv.width = 360 * E; cv.height = alto * E
    const U = nombres.map((nombre, i) => ({ ...vestido({ ...k, nombre }, i + 1), brazalete: i === 0 && n > 1 })), s = n > 1 ? 1.32 : 2.1, sitio = n > 1 ? [[180, alto - 16], [102, alto - 26], [258, alto - 26], [36, alto - 34], [324, alto - 34]] : [[180, alto - 14]]
    let raf = 0, antes = 0
    const loop = () => {
      raf = requestAnimationFrame(loop); const ya = performance.now(); if (document.visibilityState !== 'visible' || ya - antes < 34) return; antes = ya
      const R = sin ? 1 : ya / 1000, suelo = alto - 62; g.setTransform(E, 0, 0, E, 0, 0)
      const l = g.createLinearGradient(0, 0, 0, suelo); l.addColorStop(0, '#0f2a63'); l.addColorStop(1, '#3d6fc4'); g.fillStyle = l; g.fillRect(0, 0, 360, suelo)
      g.fillStyle = 'rgba(255,255,255,.13)'; for (let i = 0; i < 90; i++) { g.beginPath(); g.arc((i * 47) % 360, suelo - 8 - Math.floor(i / 23) * 13, 4.6, 0, 7); g.fill() }
      for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#26994f' : '#1f8a45'; g.fillRect(i * 60, suelo, 60, 62) }
      g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(0, suelo + 3, 360, 2.4)
      for (const i of [3, 4, 1, 2, 0]) if (U[i]) { const [x, y] = sitio[i]; g.fillStyle = 'rgba(0,20,10,.28)'; g.beginPath(); g.ellipse(x, y, 17 * s, 4 * s, 0, 0, 7); g.fill(); g.save(); g.translate(x, y); g.scale(s, s); const salta = fiesta && !sin; futbolista(g, U[i], { p: salta ? 'fiesta' : 'posa', d: x > 180 ? -1 : 1, reloj: R + i * 0.4, mood: i === 0 || fiesta ? 'happy' : 'idle' }); g.restore() }
    }
    loop(); return () => cancelAnimationFrame(raf)
  }, [que, ropa, alto])
  return <canvas ref={ref} className="fj-foto" style={{ aspectRatio: `360 / ${alto}` }} role="img" aria-label={`${nombres.map((n) => n.split(' ')[0]).join(', ')}, con la camiseta ${conEl(k.name, 'de')}`} />
}
const Hoja = ({ cerrar, children }) => { useAtras(true, cerrar); return createPortal(<div className="modal-bg fj-fondo" onClick={cerrar}><div className="modal cs-felt fb fj-hoja" role="dialog" onClick={(e) => e.stopPropagation()}><button className="fj-x" aria-label="Cerrar" onClick={cerrar}>✕</button>{children}</div></div>, document.body) }

export default function MiClub({ A, d, me, ahora, saldo, onDatos }) {
  const [x, setX] = useState(null), [mal, setMal] = useState(false), [hoja, setHoja] = useState(null), vivo = useRef(true)
  const pon = useCallback((r) => { if (vivo.current && r?.on) { setMarcas(r.marcas); setX(r); onDatos(r) } return r }, [])
  const pedir = useCallback(async () => { try { pon(await A.club()); setMal(false) } catch { setMal(true) } }, [A])
  useEffect(() => { vivo.current = true; pedir(); return () => { vivo.current = false } }, [])
  // Con el mercado abierto se mira cada poco quién ha movido a quién; si no, solo cuando toca abrir o cerrar
  const v = x?.ventana, abierta = !!v && ahora >= +new Date(v.abre) && ahora < +new Date(v.cierra), cambia = v && +new Date(abierta ? v.cierra : v.abre)
  useEffect(() => { if (!abierta || hoja) return; const i = setInterval(() => { if (document.visibilityState === 'visible') pedir() }, 38000 + Math.random() * 9000); return () => clearInterval(i) }, [abierta, !!hoja])
  useEffect(() => { if (!cambia) return; const ms = cambia - ahora; if (ms > 2e9) return; const i = setTimeout(pedir, Math.max(300, ms) + Math.random() * 2500); return () => clearTimeout(i) }, [cambia])
  if (!x) return <div className="cs-felt cr fb center"><p className="cs-ask">{mal ? 'No se ha podido abrir el vestuario' : 'Abriendo el vestuario…'}</p>{mal && <button className="cs-go" onClick={pedir}>Probar otra vez</button>}</div>
  const e = x.clubes.indexOf(me.id) + 1; if (!e) return <div className="cs-felt cr fb center"><p className="cs-ask">Para tener club hay que ser del grupo.</p></div>
  const K = (id) => club(x.clubes.indexOf(id) + 1, x.clubes, d), k = K(me.id), eq = x.equipos[me.id] || [], total = suma(eq.map((f) => f.jug)), F = (j) => ficha(d, j), nombre = (j) => (esGente(j) ? quien(d, j).name : F(j).name)
  const once = [...eq, ...Array(Math.max(0, 4 - eq.length)).fill({ jug: BECARIO })], estrena = !x.marcas?.[me.id]
  const ladron = abierta && x.robos.find((r) => r[1] === me.id), perdido = ladron && x.fichajes.find((f) => f.de === me.id && f.quien === ladron[0])
  const ultimo = !abierta && x.fichajes.find((f) => f.quien === me.id), segundo = ultimo?.segundo && ultimo // lo último que ha pasado en el club es cosa del segundo
  const hace = async (f) => { try { const r = await f(); pon(r); return r } catch (err) { notify(err.message); pedir(); return null } }
  const ficharA = async (jug, de, por) => { const r = await hace(() => A.futbolFichar(jug, de, por)); if (r) { sfx.star(); setHoja({ que: 'oficial', jug, de, precio: r.fichajes[0]?.precio }) } return !!r }
  const abre = (que) => { sfx.tap(); setHoja(que) }
  return (
    <>
      <div className="cs-felt cr fb fj">
        <div className="fj-cab"><Escudo e={k} size={56} /><span><b>{k.name}</b><small>{total} de {TOPE} estrellas</small></span><button onClick={() => abre({ que: 'marca' })}>✏️ Cambiar</button></div>
        <div className="fj-marco"><Foto k={k} nombres={[me.name, ...once.map((f) => nombre(f.jug))]} /></div>
        {perdido && <p className="fj-robo">🏴‍☠️ <b>¡Te han robado!</b> {conEl(K(perdido.quien).name, 'El')} se lleva a {F(perdido.jug).name} y te deja {perdido.precio} piñitas.</p>}
        {segundo && <p className="fj-robo bien">📋 <b>Tu segundo ha fichado.</b> {segundo.por ? `No fichaste a nadie, así que trae a ${F(segundo.jug).name} y deja ir a ${F(segundo.por).name}` : `Te faltaba gente, así que trae a ${F(segundo.jug).name}`}. No te cuesta nada.</p>}
        {estrena && <button className="cs-go fj-estrena" onClick={() => abre({ que: 'marca' })}>Ponle nombre y camiseta<small>{conEl(k.name, 'El')} es prestado: el tuyo lo inventas tú</small></button>}
        <div className="fj-once">
          <p><Avatar name={me.name} emoji={me.emoji} size={46} mood="happy" /><b>Tú</b><Estrellas n={nivelDe(me.id)} /><small>Capitanía</small></p>
          {once.map((f, i) => <button key={i} onClick={() => abre({ que: 'ver', jug: f.jug })}><Avatar name={nombre(f.jug)} emoji="⚽" size={46} /><b className={F(f.jug).name.length > 9 ? 'largo' : ''}>{F(f.jug).name}</b><Estrellas n={nivelDe(f.jug)} /><small>{f.jug === BECARIO ? 'Hueco libre' : esGente(f.jug) ? 'Del grupo' : f.nuevo ? 'Recién llegado' : `Cláusula ${f.clausula}`}</small></button>)}
        </div>
        {eq.length < 4 && <p className="fl-nota fj-hueco">Te falta gente y juega el becario. {abierta ? 'Si no fichas a nadie, al cerrar el mercado lo hará tu segundo con lo que quede.' : v ? 'Podrás fichar cuando abra el mercado.' : ''}</p>}
      </div>
      <div className={`cs-felt cr fb fj-merc ${abierta ? 'abierto' : ''}`}>
        <div className="cs-close"><b>🔁 Mercado de fichajes</b><span>{abierta ? `Cierra en ${falta(+new Date(v.cierra) - ahora)}` : 'Cerrado'}</span></div>
        {!v ? <p className="cs-ask">No hay más mercados: con este equipo hasta el final.</p> : !abierta ? <><p className="cs-ask">Abre el {cuando(v.abre)}</p><p className="fl-nota" style={{ margin: 0 }}>Cierra el {cuando(v.cierra)}. Mientras tanto puedes mirar los equipos de los demás.</p></> : null}
        <Mercado {...{ x, d, me, K, F, nombre, eq, total, v, abierta }} saldo={saldo} onElige={(jug, de) => abre({ que: 'ficha', jug, de })} />
      </div>
      {(v || !x.fichajes.length) && <Clausulas key={eq.map((f) => `${f.jug}${f.clausula}`).join()} {...{ eq, F, nombre }} cerradas={abierta && v.robos} manda={(c) => hace(() => A.futbolClausulas(c))} />}
      {x.fichajes.length > 0 && <div className="panel"><h3>📝 Últimos fichajes</h3>{x.fichajes.slice(0, 12).map((f) => <div key={f.id} className="cs-line"><Avatar name={nombre(f.jug)} emoji="⚽" size={34} /><span><b>{F(f.jug).name}</b><em>{f.segundo ? `Lo ficha el segundo ${conEl(K(f.quien).name, 'de')}` : f.de ? `${conEl(K(f.quien).name, 'El')} se lo quita ${conEl(K(f.de).name, 'a')}` : `${conEl(K(f.quien).name, 'Al')}`}</em></span><span className="cs-pot">{f.segundo ? 'Gratis' : <Pin n={f.precio} />}</span></div>)}</div>}
      <Reglas />
      {hoja?.que === 'marca' && <Editor {...{ k, me, x, K }} nombres={[me.name, ...once.map((f) => nombre(f.jug))]} cerrar={() => setHoja(null)} manda={async (m) => { const r = await hace(() => A.futbolMarca(m)); if (r) { sfx.star(); setHoja(null) } }} />}
      {hoja?.que === 'ver' && <Hoja cerrar={() => setHoja(null)}><Tarjeta f={F(hoja.jug)} nombre={nombre(hoja.jug)} /></Hoja>}
      {hoja?.que === 'ficha' && <Trato {...{ x, F, nombre, eq, K, saldo, ficharA }} jug={hoja.jug} de={hoja.de} cerrar={() => setHoja(null)} />}
      {hoja?.que === 'oficial' && <Oficial k={k} f={F(hoja.jug)} nombre={nombre(hoja.jug)} de={hoja.de && K(hoja.de)} precio={hoja.precio} cerrar={() => setHoja(null)} />}
    </>
  )
}

const Tarjeta = ({ f, nombre }) => <div className="fj-tarj"><Avatar name={nombre} emoji="⚽" size={92} mood="happy" /><b>{f.nombre}</b><Estrellas n={f.nivel} /><p>{f.mania}</p></div>

// A quién se puede fichar. Libres, por estrellas; la gente del grupo, siempre; y a los de otros clubes, pagando su cláusula
function Mercado({ x, d, me, K, F, nombre, eq, total, v, abierta, saldo, onElige }) {
  const [vista, setVista] = useState(abierta ? 'libres' : 'clubes'), [nivel, setNivel] = useState(0), [todos, setTodos] = useState(false), pestana = abierta ? vista : 'clubes'
  const cogidos = new Set(Object.values(x.equipos).flat().map((f) => f.jug)), mios = new Set(eq.map((f) => f.jug)), cabe = (j) => (eq.length < 4 ? total : total - Math.min(...eq.map((f) => nivelDe(f.jug)))) + nivelDe(j) <= TOPE
  const libres = Object.values(JUGADORES).filter((j) => j.id !== BECARIO && !cogidos.has(j.id)).sort((a, b) => b.nivel - a.nivel || a.id - b.id), ven = libres.filter((j) => !nivel || j.nivel === nivel)
  const heRobado = x.robos.some((r) => r[0] === me.id), boton = (j, precio, de, pega) => <button key={j} disabled={!!pega} onClick={() => onElige(j, de)}><Avatar name={nombre(j)} emoji="⚽" size={44} /><span><b className={F(j).name.length > 9 ? 'largo' : ''}>{F(j).name}</b><Estrellas n={nivelDe(j)} /></span>{pega ? <small>{pega}</small> : <em className={precio > saldo ? 'caro' : ''}><Pin n={precio} /></em>}</button>
  return (
    <>
      {abierta && <div className="cs-kinds cr-tipos">{[['libres', '📋', 'Libres'], ['grupo', '👥', 'Del grupo'], ['clubes', '🏴‍☠️', 'Otros clubes']].map(([q, i, n]) => <button key={q} className={pestana === q ? 'on' : ''} aria-pressed={pestana === q} onClick={() => { sfx.tap(); setVista(q) }}><i>{i}</i>{n}</button>)}</div>}
      {pestana === 'libres' && <><div className="fj-filtro">{[0, 5, 4, 3, 2, 1].map((n) => <button key={n} className={nivel === n ? 'on' : ''} aria-pressed={nivel === n} aria-label={n ? `De ${n} estrellas` : 'Todos'} onClick={() => { sfx.tap(); setNivel(n) }}>{n ? `${n}★` : 'Todos'}</button>)}</div>
        <div className="fj-lista">{(todos ? ven : ven.slice(0, 12)).map((j) => boton(j.id, PRECIO[j.nivel], null, cabe(j.id) ? null : `Pasas de ${TOPE}★`))}</div>{!todos && ven.length > 12 && <button className="rl-otra fj-mas" onClick={() => { sfx.tap(); setTodos(true) }}>Ver los {ven.length}</button>}{!ven.length && <p className="cs-ask">De esos no queda nadie libre.</p>}</>}
      {pestana === 'grupo' && <><p className="fl-nota">Siempre tienen sitio, aunque ya jueguen en otros clubes.</p><div className="fj-lista">{x.clubes.filter((id) => id !== me.id).map((id) => boton(id, PRECIO[nivelDe(id)], null, mios.has(id) ? 'Ya está contigo' : cabe(id) ? null : `Pasas de ${TOPE}★`))}</div></>}
      {pestana === 'clubes' && <>{abierta && <p className="fl-nota">{!v.robos ? 'En este primer mercado no se le roba a nadie. En los siguientes, sí.' : heRobado ? 'Ya has robado a alguien: en este mercado no puedes más.' : 'Puedes robar a uno, y cada club solo puede perder a uno.'}</p>}
        {x.clubes.filter((id) => id !== me.id).map((id) => { const k = K(id), suyo = x.equipos[id] || [], perdio = x.robos.some((r) => r[1] === id); return (
          <details key={id} className="fj-club"><summary><Escudo e={k} size={32} /><span><b>{k.name}</b><small>{k.cap} · {suma(suyo.map((f) => f.jug)) + 4 - suyo.length}★{perdio ? ' · Ya le han robado' : ''}</small></span></summary>
            <div className="fj-lista">{suyo.map((f) => boton(f.jug, f.clausula, id, esGente(f.jug) ? 'Del grupo' : !abierta || !v.robos ? `Cláusula ${f.clausula}` : f.nuevo ? 'Recién llegado' : perdio || heRobado ? `Cláusula ${f.clausula}` : cabe(f.jug) ? null : `Pasas de ${TOPE}★`))}</div></details>) })}</>}
    </>
  )
}

// Cerrar un fichaje: a quién, por cuánto y quién deja el sitio
function Trato({ x, F, nombre, eq, K, jug, de, saldo, ficharA, cerrar }) {
  const f = F(jug), lleno = eq.length >= 4, total = suma(eq.map((y) => y.jug)), [por, setPor] = useState(null), [busy, setBusy] = useState(false)
  const precio = de ? x.equipos[de]?.find((y) => y.jug === jug)?.clausula : PRECIO[f.nivel], queda = (s) => total - (s ? nivelDe(s) : 0) + f.nivel
  if (precio == null) return <Hoja cerrar={cerrar}><Tarjeta f={f} nombre={nombre(jug)} /><p className="cs-ask">Se te han adelantado.</p></Hoja>
  return (
    <Hoja cerrar={cerrar}>
      <Tarjeta f={f} nombre={nombre(jug)} />
      {de && <p className="cs-ask">Las {precio} piñitas de la cláusula son para {K(de).cap}</p>}
      {lleno && <><p className="cs-ask">¿Quién le deja el sitio?</p><div className="fj-lista">{eq.map((y) => { const n = queda(y.jug); return <button key={y.jug} className={por === y.jug ? 'sel' : ''} aria-pressed={por === y.jug} disabled={n > TOPE} onClick={() => { sfx.tap(); setPor(y.jug) }}><Avatar name={nombre(y.jug)} emoji="⚽" size={44} /><span><b className={F(y.jug).name.length > 9 ? 'largo' : ''}>{F(y.jug).name}</b><Estrellas n={nivelDe(y.jug)} /></span><small>{n > TOPE ? `Pasas de ${TOPE}★` : `Quedas en ${n}★`}</small></button> })}</div></>}
      <button className="cs-go" disabled={busy || precio > saldo || (lleno && !por)} onClick={async () => { setBusy(true); if (!(await ficharA(jug, de, lleno ? por : null))) cerrar(); setBusy(false) }}>{precio > saldo ? `Te faltan ${precio - saldo} piñitas` : <>{de ? 'Robar' : 'Fichar'} por {precio}<small>{lleno && !por ? 'Elige antes quién sale' : `Tienes ${saldo}. Quien sale no se vende: se va`}</small></>}</button>
    </Hoja>
  )
}

function Oficial({ k, f, nombre, de, precio, cerrar }) {
  return <Hoja cerrar={cerrar}><div className="fj-ofi"><strong>¡OFICIAL!</strong><div className="fj-marco"><Foto k={k} nombres={[nombre]} alto={214} fiesta /></div><p><b>{f.nombre}</b> ya es {conEl(k.name, 'de')}</p><small>{de ? `${precio} piñitas para ${de.cap}, que no se lo cree` : `Por ${precio} piñitas`}</small><q>{f.mania}</q><button className="cs-go" onClick={cerrar}>A entrenar</button></div><Confeti power={120} y={0.3} /></Hoja>
}

// El nombre, el escudo y la camiseta. Se ve puesta en el equipo según se elige
const DIBUJOS = [['liso', 'Lisa'], ['rayas', 'Rayas'], ['aros', 'Aros'], ['banda', 'Banda'], ['mitad', 'Mitades']]
const COLORES = ['#ffffff', '#c9cfdc', '#23283a', '#e0243a', '#8d0d20', '#ff5fb0', '#ff8a2e', '#ffcf33', '#8fe04a', '#12924f', '#19b5a5', '#8fd0ff', '#2563d8', '#1c2f7a', '#7a3fc9', '#7b4524']
const ESCUDOS = ['🍍', '🦁', '🐺', '🦅', '🐂', '🐙', '🦖', '🐐', '🦐', '🦆', '🔥', '⚡', '⭐', '👑', '💀', '👻', '🤖', '👽', '🌵', '🌶️', '🍺', '🥐', '🍕', '🎸', '🎮', '🚀', '⚓', '🏴‍☠️', '🎅', '⛄', '💩']
function Editor({ k, me, x, K, nombres, manda, cerrar }) {
  const [m, setM] = useState({ name: k.name, abr: k.abr, escudo: k.escudo, c: k.c, c2: k.c2, p: k.p, dibujo: k.dibujo }), [busy, setBusy] = useState(false), suyas = useRef(false)
  const pon = (y) => setM((q) => ({ ...q, ...y })), limpio = m.name.replace(/\s+/g, ' ').trim(), siglas = (n) => (n.toUpperCase().replace(/^(REAL|CLUB|CD|FC|UD|ATL[EÉ]TICO|DEPORTIVO|LOS|LAS|EL|LA) +(?=\S{3})/, '').replace(/[^A-ZÑÁÉÍÓÚÜ0-9]/g, '') + 'XXX').slice(0, 3)
  const pega = limpio.length < 3 ? 'El nombre necesita tres letras' : !/^[A-ZÑÁÉÍÓÚÜ0-9]{3}$/.test(m.abr) ? 'Las siglas son tres letras' : x.clubes.some((id) => id !== me.id && K(id).name.toLowerCase() === limpio.toLowerCase()) ? 'Ese nombre ya lo tiene otro club' : null
  const muestras = (que, titulo) => <div className="fj-col"><h4>{titulo}</h4><div role="group" aria-label={titulo}>{[...new Set([...COLORES, k[que]])].map((c) => <button key={c} className={m[que] === c ? 'on' : ''} aria-label={c} aria-pressed={m[que] === c} style={{ background: c }} onClick={() => { sfx.tap(); pon({ [que]: c }) }} />)}</div></div>
  return (
    <Hoja cerrar={cerrar}>
      <div className="fj-edita">
        <div className="fj-cab"><Escudo e={m} size={52} /><span><b>{limpio || 'Sin nombre'}</b><small>{m.abr}</small></span></div>
        <div className="fj-marco"><Foto k={{ ...m, name: limpio }} nombres={nombres.slice(0, 3)} alto={150} /></div>
        <div className="fj-campos"><label>Nombre<input value={m.name} maxLength={20} autoCapitalize="words" onChange={(e) => pon({ name: e.target.value, ...(suyas.current ? {} : { abr: siglas(e.target.value) }) })} /></label>
          <label>Siglas<input value={m.abr} maxLength={3} autoCapitalize="characters" onChange={(e) => { suyas.current = true; pon({ abr: e.target.value.toUpperCase() }) }} /></label></div>
        <div className="fj-dib">{DIBUJOS.map(([q, n]) => <button key={q} className={m.dibujo === q ? 'on' : ''} aria-pressed={m.dibujo === q} onClick={() => { sfx.tap(); pon({ dibujo: q }) }}><Escudo e={{ ...m, dibujo: q, escudo: '' }} size={34} />{n}</button>)}</div>
        {muestras('c', 'Camiseta')}{m.dibujo !== 'liso' && muestras('c2', 'Segundo color')}{muestras('p', 'Pantalón')}
        <div className="fj-col fj-emo"><h4>Escudo</h4><div role="group" aria-label="Escudo">{[...new Set([k.escudo, ...ESCUDOS])].map((c) => <button key={c} className={m.escudo === c ? 'on' : ''} aria-pressed={m.escudo === c} onClick={() => { sfx.tap(); pon({ escudo: c }) }}>{c}</button>)}</div></div>
      </div>
      <button className="cs-go fj-fijo" disabled={busy || !!pega} onClick={async () => { setBusy(true); await manda({ ...m, name: limpio }); setBusy(false) }}>{pega || 'Guardar mi club'}</button>
    </Hoja>
  )
}

// Lo que hay que pagar por llevarse a cada uno. A la gente del grupo no se la roba
function Clausulas({ eq, F, nombre, cerradas, manda }) {
  const lista = eq.filter((f) => !esGente(f.jug)), [c, setC] = useState(() => Object.fromEntries(lista.map((f) => [f.jug, f.clausula]))), [busy, setBusy] = useState(false), van = Object.values(c).reduce((a, b) => a + b, 0), igual = lista.every((f) => c[f.jug] === f.clausula)
  if (!lista.length) return null
  const mueve = (j, n) => { sfx.tap(); setC({ ...c, [j]: Math.max(CLAUSULA[0], Math.min(CLAUSULA[1], c[j] + n)) }) }
  return (
    <div className="cs-felt cr fb fj-clau">
      <div className="cs-close"><b>🔒 Tus cláusulas</b><span className={van > TOPE_CLAUSULAS ? 'mal' : ''}>{van > TOPE_CLAUSULAS ? `Te pasas ${van - TOPE_CLAUSULAS}` : `Te quedan ${TOPE_CLAUSULAS - van}`}</span></div>
      <p className="fl-nota">Es lo que te pagan si te roban a alguien. Tienes {TOPE_CLAUSULAS.toLocaleString('es-ES', { useGrouping: 'always' })} para repartir, de {CLAUSULA[0]} a {CLAUSULA[1]} cada uno.{cerradas ? ' Con el mercado abierto no se tocan.' : ''}</p>
      {lista.map((f) => <p key={f.jug} className="fj-paso"><Avatar name={nombre(f.jug)} emoji="⚽" size={40} /><span><b>{F(f.jug).name}</b><Estrellas n={nivelDe(f.jug)} /></span><button aria-label={`Bajar la de ${F(f.jug).name}`} disabled={cerradas || c[f.jug] <= CLAUSULA[0]} onClick={() => mueve(f.jug, -50)}>−</button><strong>{c[f.jug]}</strong><button aria-label={`Subir la de ${F(f.jug).name}`} disabled={cerradas || c[f.jug] >= CLAUSULA[1]} onClick={() => mueve(f.jug, 50)}>+</button></p>)}
      {!cerradas && !igual && <button className="cs-go" disabled={busy || van > TOPE_CLAUSULAS} onClick={async () => { setBusy(true); if (await manda(c)) sfx.star(); setBusy(false) }}>{van > TOPE_CLAUSULAS ? 'Baja alguna' : 'Guardar las cláusulas'}</button>}
    </div>
  )
}

const Reglas = () => (
  <div className="panel rules"><h3>Las reglas</h3>
    <p><b>1. Tu club es tuyo.</b> El nombre, el escudo y la camiseta los pones tú, y los cambias cuando quieras.</p>
    <p><b>2. Sois cinco.</b> Tú, de delantera, y cuatro fichajes que no pasen de {TOPE} estrellas entre todos.</p>
    <p><b>3. Fichar es comprar.</b> Precio fijo en piñitas según las estrellas: {[1, 2, 3, 4, 5].map((n) => PRECIO[n]).join(', ')}. Quien llega ocupa el sitio de otro. La gente del grupo siempre está disponible, aunque se repita.</p>
    <p><b>4. Robar cuesta la cláusula.</b> La pone quien tiene al jugador, y se queda con las piñitas.</p>
    <p><b>5. Nadie lo roba todo.</b> En cada mercado, cada club roba a uno como mucho y pierde a uno como mucho. En el primero no se roba.</p>
    <p><b>¿Y si no entras?</b> Tu club juega igual. Si al cerrar el mercado no has fichado a nadie, o te falta gente, ficha tu segundo entrenador: uno por mercado, gratis, de lo que quede y sin pasar de {SEGUNDO} estrellas. De ahí para arriba, hay que fichar en persona.</p>
    <p>Más estrellas dan más opciones de ganar, pero en cada liga cuenta mucho cómo se levante el equipo.</p></div>)
