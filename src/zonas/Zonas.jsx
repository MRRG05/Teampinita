import { useEffect, useMemo, useRef, useState } from 'react'
import { sfx } from '../games/sfx'
import Aprende from './Aprende'
import { Choque, useApertura } from './Apertura'
import Carta, { Don } from './Carta'
import { Batalla, Recoge } from './Combate'
import { prepara } from './figuras'
import { Hoja, Libro } from './Libro'
import Tablero, { Antifaz, Cara, Ico, Vista, nom, pc } from './Tablero'
import { CIFRAS as C } from './config'
import Malo, { Ojos } from './Malo'
import { OBRA, cizana, intro } from './historia'
import { la } from './mapa'
import { APOYOS, PODER, RECURSOS, apoyables, atacables, ataques, completo, destino, destinos, distrito, en, enBus, esPicaro, gasto, libre, lider, opciones, orden, otro, pega, puedeExprimir, quemado, suyos, tropa } from './reglas'
import { fondoDe } from './sitio'
import { EQ, HACE, LOS, NOMBRE, TUYA, a, junta, mayus, parte, plural, sucesos, zonasDe } from './textos'
import './zonas.css'

const ICONO = { mover: 'M3 9.500h9v-5l9 7.500l-9 7.500v-5h-9z', atacar: 'M4 3l9 9l-2 2l-9 -9v-2zM20 3h-2l-9 9l2 2l9 -9zM6 13l5 5l-2 2l-1.500 -1.500l-3 3l-2 -2l3 -3l-1.500 -1.500zM18 13l-5 5l2 2l1.500 -1.500l3 3l2 -2l-3 -3l1.500 -1.500z', apoyar: 'M12 2l8 3v7q0 7 -8 10q-8 -3 -8 -10v-7zM8.500 8.500v5h7v-5z', exprimir: 'M3 8q9 -8 18 0l-1.500 2q-3 -2.500 -6 -2.800v13.800h-3v-13.800q-3 .3 -6 2.800z', casa: 'M2 12l10 -9l10 9h-3v9h-14v-9z', duda: 'M12 2q7 0 7 6q0 4 -5 6v3h-4v-5q5 -1 5 -4q0 -2.500 -3 -2.500q-3 0 -3.500 3h-3.800q.5 -6.500 7.300 -6.500zM10 19h4v4h-4z' }
const Icono = ({ k, s = 22 }) => <svg viewBox="0 0 24 24" width={s} height={s} aria-hidden="true"><path d={ICONO[k]} fill="currentColor" fillRule="evenodd" /></svg>

// ---------- ¿cómo vamos? ----------
// hist: los últimos turnos tal y como los ve este equipo (loQueVe). Primero el marcador y luego cada turno sobre el mapa: qué se movió y cómo quedó
export function pasosRepaso(S, hist) { return [{ S, tipo: 'marca', ms: 4200 }, ...hist.flatMap((h) => [{ S: h.S, r: h, tipo: 'mueve', ms: 2600 }, { S: h.fin, r: h, tipo: 'queda', ms: 4200 }]), { S, tipo: 'malo', ms: 0 }] }
function Repaso({ S, M, T, mio, etapa, para, pasos, i, setI, onFin }) {
  // Pasa sola hasta que alguien vuelve atrás: desde ahí manda quien lee
  const p = pasos[i], d = S.pts[mio] - S.pts[otro(mio)], fin = i === pasos.length - 1, [mano, setMano] = useState(false)
  useEffect(() => { if (fin || para || mano) return; const t = setTimeout(() => setI(i + 1), p.ms); return () => clearTimeout(t) }, [i, para, mano])
  const s = p.r && sucesos(M, p.r), cambian = s?.filter((x) => x.cambia) || [], dis = [0, 1].map((e) => T.distritos.filter((_, k) => completo(S, M, k, e)).map((q) => q.n))
  return (
    <div className="zo-repaso" onClick={() => (fin ? onFin() : setI(i + 1))}>
      <div className="zo-tira alta">
        {p.tipo === 'marca' ? <div><h3>{d > 0 ? `Vais ${plural(d, 'punto', 'puntos')} por delante` : d < 0 ? `Vais ${plural(-d, 'punto', 'puntos')} por detrás` : 'Vais empatados'}</h3><p>Tenéis {plural(zonasDe(S, M, mio), 'zona', 'zonas')} y {LOS[otro(mio)]}, {zonasDe(S, M, otro(mio))}.{dis[mio].length > 0 && ` Vuestro distrito: ${junta(dis[mio])}.`}{dis[otro(mio)].length > 0 && ` El suyo: ${junta(dis[otro(mio)])}.`}{S.rem != null && ` ${S.rem === mio ? 'Atacáis' : 'Atacan'} con un dado más por la remontada.`}</p></div>
          : p.tipo === 'malo' ? <><Ojos /><div><h3>Mensaje de «???»</h3><p>«{cizana(S, mio)}»</p><p className="pista">{OBRA.etapas[etapa]}</p></div></>
          : p.tipo === 'mueve' ? <div><h3>Turno {p.S.turno}: los movimientos</h3><p>Las flechas rosas son de las niñas y las azules, de los niños.</p></div>
          : <div><h3>Turno {p.r.S.turno}: así quedó</h3><ul>{cambian.slice(0, 3).map((x) => <li key={x.z} className={`e${x.eq ?? 'x'}`}><b>{M.zonas[x.z].n}.</b> {x.txt}</li>)}{cambian.length > 3 ? <li>Y {plural(cambian.length - 3, 'zona más cambió', 'zonas más cambiaron')} de manos.</li> : !cambian.length && <li>Ninguna zona cambió de manos.</li>}</ul></div>}
      </div>
      <div className="zo-pie"><ol className="puntitos" aria-hidden="true">{pasos.map((_, k) => <li key={k} className={k <= i ? 'on' : ''} />)}</ol>{!fin && <button className="zo-btn papel pasa" onClick={(e) => { e.stopPropagation(); onFin() }}>Saltar</button>}{i > 0 && <button className="zo-btn papel" onClick={(e) => { e.stopPropagation(); sfx.tap(); setMano(true); setI(i - 1) }}>Atrás</button>}<button className="zo-btn" onClick={(e) => { e.stopPropagation(); sfx.tap(); fin ? onFin() : setI(i + 1) }}>{fin ? 'A jugar' : 'Siguiente'}</button></div>
    </div>
  )
}

// ---------- pantalla ----------
// manda: la persona lidera este turno. ya: quienes de su equipo ya han elegido, y no se les toca. hist: los dos últimos turnos.
// revela: lo que ve su equipo del turno que se acaba de jugar { planes, batallas, libres, cobro, fin, botones … }, cuando ya han cerrado los dos
export default function Zonas({ S, M, T, yo, plan, setPlan, manda, ya, hist = [], rival, revela, repasa, etapa = 0, cuento, onContado, onCierra, onEquipos, onSalir, apertura, onAbierto, reloj, caida }) {
  const [fase, setFase] = useState(0), [sel, setSel] = useState(null), [modo, setModo] = useState('mover'), [ficha, setFicha] = useState(null), [i, setI] = useState(-1), [hoja, setHoja] = useState(null), [foco, setFoco] = useState(null), [mas, setMas] = useState([]), [carta, setCarta] = useState(null), [busca, setBusca] = useState(null), ap = useApertura(apertura, onAbierto), [rep, setRep] = useState(repasa && hist.length ? 0 : null)
  const mio = S.J[yo].eq, jefe = lider(S, mio), activa = !revela, soyPic = esPicaro(S, yo), eres = useRef(null)
  const puedo = (j) => activa && j.eq === mio && (j.id === yo || (manda && !ya.includes(j.id)))
  useEffect(() => { if (ap.fase === 'espera' && !cuento) ap.arranca() }, [ap.fase, cuento])
  const abre = (id) => { setFicha(null); setModo(orden(plan, id).k === 'apoyar' ? 'apoyar' : orden(plan, id).k === 'atacar' ? 'atacar' : 'mover'); setSel(id) }
  useEffect(() => { setFoco({ todo: 1 }) }, [S.turno, !revela, rep == null])
  useEffect(() => { setFase(0); setFicha(null); setI(-1); setMas([]); const k = `${S.turno}-${yo}-${!revela}`; if (eres.current !== k) { eres.current = k; if (!revela && libre(S, plan, yo)) abre(yo); else setSel(null) } }, [S.turno, manda, !revela, yo])
  // Los fondos de las escenas, pedidos en cuanto se sabe dónde se pelea
  useEffect(() => { if (revela) for (const x of [...revela.batallas.map((b) => b.z), ...Object.values(revela.cobro[mio].de).flat()]) new Image().src = fondoDe(M.zonas[x].d) }, [revela])
  const pasos = useMemo(() => pasosRepaso(S, hist), [S, hist]), p = rep != null && activa ? pasos[rep] : null
  const A = useMemo(() => ataques(S, plan, mio), [S, plan]), prob = useMemo(() => Object.fromEntries(Object.keys(A).map((z) => [z, opciones(S, M, plan, mio, +z, 500)])), [A])
  const g = gasto(S, M, plan), queda = (r) => S.rec[mio][r] - g[r]
  const q = sel != null && activa && fase === 0 ? S.J[sel] : null, pica = q && esPicaro(S, q.id), hay = (z) => (S.o[z] === otro(mio) ? en(S, +z, otro(mio)).length : 0)
  const libreZ = (z) => S.o[z] == null || (!hay(z) && !C.dadosBarrio)
  const letreros = p ? (p.tipo === 'queda' ? Object.fromEntries(sucesos(M, p.r).map((x) => [x.z, { txt: x.corto, tono: x.eq == null ? 'nadie' : `e${x.eq}` }])) : {}) : activa ? Object.fromEntries(Object.entries(prob).map(([z, x]) => [z, libreZ(z) ? { txt: 'Libre', tono: 'si' } : { txt: pc(x), tono: x >= 0.7 ? 'si' : x >= 0.45 ? 'ya' : 'mal' }])) : {}
  // Zonas que se pueden tocar con la persona y la orden elegidas
  const validas = useMemo(() => {
    if (!q || p) return null
    const s = S.pos[q.id]
    if (modo === 'apoyar') return { ...(pica ? {} : { [s]: 'pie' }), ...Object.fromEntries(apoyables(S, M, q.id).map((z) => [z, 'apoyo'])) }
    if (modo === 'atacar') return Object.fromEntries(atacables(S, M, q.id).map((z) => [z, 'pie']))
    const D = destinos(S, M, q.id), sin = { ...plan, ord: { ...plan.ord } }; delete sin.ord[q.id]
    return Object.fromEntries([[s, 'pie'], ...Object.entries(D).filter(([, k]) => k === 'pie' || S.rec[mio].transporte - enBus(S, M, sin) > 0)])
  }, [q, modo, plan, p])

  const faltan = tropa(S, mio).concat(S.J[S.pic.quien[mio]] || []).filter((j) => puedo(j) && libre(S, plan, j.id))
  const ordena = (j, o) => {
    const ord = { ...plan.ord }, fijo = { ...plan.fijo }; delete ord[j]; delete fijo[j]; if (o) ord[j] = o; else fijo[j] = 1; setPlan({ ...plan, ord, fijo }); sfx.flip(); setFicha(null)
    const otra = manda && faltan.find((k) => k.id !== j); if (otra) { setModo('mover'); setSel(otra.id) } else setSel(null)
  }
  function va(z) {
    const s = S.pos[sel]
    if (!validas[z]) return setFicha({ txt: z === M.base[otro(mio)] ? 'La base del rival no se pisa.' : modo === 'apoyar' ? (pica ? 'Se apoya en tu zona o en una de al lado.' : 'Solo se apoya a una zona de al lado.') : modo === 'atacar' ? 'Se ataca la zona donde estás o una de al lado, si no es vuestra.' : pica ? 'Te cuelas de una zona a la de al lado.' : `${mayus(la(M.zonas[z]))} queda lejos. Haría falta transporte.` })
    if (modo !== 'mover') return ordena(sel, z === s && !pica ? null : { k: modo, z })
    if (!pica && z !== s && M.zonas[z].base == null && tropa(S, mio).filter((j) => j.id !== sel && destino(S, plan, j.id) === z).length >= C.aforo) return setFicha({ txt: `En ${la(M.zonas[z])} ya hay ${C.aforo}, que es lo que cabe.` })
    ordena(sel, z === s ? null : { k: 'mover', z })
  }
  const donde = (j) => { const o = orden(plan, j.id), z = M.zonas[o.z], P = esPicaro(S, j.id); return libre(S, plan, j.id) ? 'aún no ha elegido' : o.k === 'mover' ? `${P ? 'se cuela en' : 'va'} ${P ? la(z) : a(z)}` : o.k === 'apoyar' ? `apoya en ${la(z)}` : o.k === 'atacar' ? `ataca ${la(z)}` : o.k === 'exprimir' ? `exprime ${la(M.zonas[S.pos[j.id]])}` : S.pos[j.id] === M.base[mio] ? 'se queda en la base' : `${P ? 'se queda en' : 'vigila'} ${la(M.zonas[S.pos[j.id]])}` }
  // Lo que se cuenta de alguien en su carta. Del rival, solo dónde está
  const ubica = (j) => { const z = S.pos[j.id]; return j.eq === mio ? j.id === yo ? null : `Este turno ${donde(j)}.` : z == null || (esPicaro(S, j.id) && !S.pic.visto[j.eq]) ? 'Es su pícaro: no sabéis dónde está.' : z === M.base[j.eq] ? 'Está en su base.' : `Está en ${la(M.zonas[z])}.` }
  const sabe = (j) => S.pos[j.id] != null && !(j.eq !== mio && esPicaro(S, j.id) && !S.pic.visto[j.eq])
  const localiza = (j) => { setCarta(null); setBusca(j.id); setFoco({ z: S.pos[j.id], zoom: 1.7 }) }
  useEffect(() => { if (busca == null) return; const t = setTimeout(() => setBusca(null), 6000); return () => clearTimeout(t) }, [busca])
  const elige = (j) => { sfx.tap(); if (puedo(j)) return sel === j.id ? setSel(null) : abre(j.id); setSel(null); setFicha(null); setCarta(j) }
  function coge(j) { if (!activa || p) return; if (fase === 0 && puedo(j) && (sel == null || sel === j.id)) return elige(j); if (fase === 0 && (!q || !validas[S.pos[j.id]])) { sfx.tap(); return setCarta(j) } zona(S.pos[j.id]) }
  function zona(z) {
    if (p) return rep < pasos.length - 1 && setRep(rep + 1)
    if (!activa) return
    if (q) return va(z)
    if (fase === 1) { if (M.zonas[z].base == null) { sfx.tap(); setMas(mas.includes(z) && !plan.ap[z] ? mas.filter((k) => k !== z) : [...mas, z]) } return }
    setFicha(ficha?.z === z ? null : { z })
  }
  const apoya = (z, r) => { const x = plan.ap[z]?.[r], ap = { ...plan.ap }; delete ap[z]; if (!x) ap[z] = { [r]: 1 }; sfx.tap(); setPlan({ ...plan, ap }) }

  const F = ficha?.z != null ? M.zonas[ficha.z] : null, bs = revela?.batallas || [], b = revela && i >= 0 && bs[i], tipos = revela ? RECURSOS.filter((r) => revela.cobro[mio].rec[r]) : [], k = i - bs.length, conRec = manda && activa && fase === 1 && !p
  const datos = F && (F.base != null ? 'No se puede conquistar. Aquí vuelve quien pierde.' : `${F.v > 1 ? 'Zona VIP: 2 puntos' : '1 punto'} por turno y ${NOMBRE[F.t].toLowerCase()}. ${S.o[ficha.z] == null ? 'No es de nadie.' : `Es de ${LOS[S.o[ficha.z]]}${en(S, ficha.z, S.o[ficha.z]).length ? `, con ${en(S, ficha.z, S.o[ficha.z]).length} dentro` : C.dadosBarrio ? ' y solo está el barrio' : ', sin nadie dentro'}.`} ${T.distritos[F.di].n}: tenéis ${distrito(M, F.di).filter((z) => S.o[z] === mio).length} de 3.`)
  // Los muñecos de las batallas se van pintando mientras se ve el turno
  useEffect(() => { if (revela) prepara([...new Set(bs.flatMap((q) => [...q.A, ...q.D]).filter((t) => t.j != null).map((t) => t.j))].map((j) => [S.J[j], esPicaro(S, j)])) }, [revela])
  const enJuego = conRec ? [...new Set([...Object.keys(A).filter((z) => S.o[z] === otro(mio) && !libreZ(z)).map(Number), ...Object.keys(plan.ap).map(Number), ...mas])] : []
  const ordenes = !q ? [] : pica ? [['mover', 'Colarse', true], ['atacar', 'Atacar', atacables(S, M, q.id).length], ['apoyar', 'Apoyar', apoyables(S, M, q.id).length], ['exprimir', 'Exprimir', puedeExprimir(S, M, q.id)]] : [['mover', 'Mover', true], ['apoyar', 'Apoyar', apoyables(S, M, q.id).length], ['exprimir', `Exprimir ×${C.exprimir}`, puedeExprimir(S, M, q.id)]]
  const guia = !q ? '' : modo === 'apoyar' ? `Toca la zona a la que ${q.id === yo ? 'prestas tu' : 'presta su'} dado${pica ? '. Se te verá' : ''}.` : modo === 'atacar' ? 'Toca la zona que atacas. Se te verá.' : pica ? 'Toca a dónde te cuelas. No se enteran.' : `Toca la zona a la que ${q.id === yo ? 'vas, o la tuya para quedarte' : 'va, o la suya para que se quede'}.`
  const V = revela ? { ...revela.S, pic: { ...S.pic, visto: revela.S.pic.visto } } : S, pr = S.J[S.pic.quien[otro(mio)]], pv = S.pic.visto[otro(mio)], M0 = p ? p.S : revela && k >= tipos.length ? revela.fin : S
  const sigue = (de) => setI((x) => (x === de ? de + 1 : x))
  return (
    <div className={`zo ${ap.fase ? `entrando ${ap.fase}` : ''}`}>
      <header className="zo-marca">
        {[0, 1].map((e) => <div key={e} className={`e${e}`} onClick={onEquipos}><h2>{EQ[e]}</h2><b>{M0.pts[e]}</b><small>{plural(zonasDe(M0, M, e), 'zona', 'zonas')}</small>{activa && !p && <em className={e === mio || rival ? '' : 'no'}>{e === mio ? 'Tu equipo' : rival ? 'Plan cerrado' : 'Planeando'}</em>}</div>)}
        <button onClick={onEquipos} aria-label="Los equipos"><small>Turno</small><b>{p?.r ? p.r.S.turno : S.turno}</b>{reloj && activa && !p && <em>{reloj}</em>}</button>
      </header>

      <Tablero S={p ? p.S : revela && !b && i >= 0 ? revela.fin : V} M={M} T={T} mio={mio} yo={yo} busca={busca} planes={ap.fase ? [null, null] : p ? (p.tipo === 'mueve' ? p.r.planes : [null, null]) : revela ? (i < 0 ? revela.planes : [null, null]) : [0, 1].map((e) => (e === mio ? plan : null))} sel={sel} onZona={zona} onCara={coge} jefes={activa && !p ? [jefe.id] : []} letreros={ap.fase ? {} : letreros} validas={ap.fase ? null : validas} marca={ficha?.z} foco={foco} entra={ap.fase}>
        {pr && activa && !p && <button className={`zo-aviso ${pv ? 'visto' : ''}`} onClick={() => setHoja('picaro')} aria-label={`Pícaro rival: ${nom(pr)}`}><Antifaz /><span><b>{nom(pr)}</b>, {pv ? 'a la vista' : 'sin rastro'}</span></button>}
        {onSalir && <button className="zo-salir" onClick={onSalir} aria-label="Salir de la partida">×</button>}
        <button className="zo-normas" onClick={() => { sfx.tap(); setHoja('normas') }} aria-label="Las normas del juego"><svg viewBox="0 0 28 24" width="25" aria-hidden="true"><path d="M14 5Q8 1 2 3v16q6 -2 12 2q6 -4 12 -2V3q-6 -2 -12 2z" fill="#b02a54" stroke="#33210f" strokeWidth="2" strokeLinejoin="round" /><path d="M14 5v16M5.5 7q3 -.4 5.500 1M5.500 11q3 -.4 5.500 1M22.500 7q-3 -.4 -5.500 1M22.500 11q-3 -.4 -5.500 1" fill="none" stroke="#fff6dc" strokeWidth="1.600" strokeLinecap="round" /></svg><span>Normas</span></button>
      </Tablero>

      <div className="zo-panel">
        {p ? <Repaso S={S} M={M} T={T} mio={mio} etapa={etapa} para={cuento || !!ap.fase} pasos={pasos} i={rep} setI={setRep} onFin={() => setRep(null)} /> : <>
        <div className="zo-rec">{RECURSOS.map((r) => <span key={r} className={queda(r) ? '' : 'cero'} title={NOMBRE[r]}><Ico k={r} s={21} /><b aria-label={NOMBRE[r]}>{activa ? queda(r) : S.rec[mio][r]}</b></span>)}{activa && hist.length > 0 && <button onClick={() => { sfx.tap(); setSel(null); setFicha(null); setRep(0) }}>¿Cómo vamos?</button>}</div>

        {revela ? <div className="zo-tira"><p><b>Se descubren los planes.</b> {bs.length ? `Hay ${plural(bs.length, 'batalla', 'batallas')}` : 'No hay batallas'}{revela.libres.length ? ` y ${plural(revela.libres.length, 'zona se toma', 'zonas se toman')} sin tirar.` : '.'}</p></div>
          : q ? <div className={`zo-orden ${pica ? 'pic' : ''}`}>
            <p><button className="info" onClick={() => { sfx.tap(); setCarta(q) }} aria-label={`Carta de ${nom(q)}`}><Cara j={q} s={40} /><i><Don k={q.pod} s={13} /></i></button><span>{ficha?.txt ? ficha.txt : <><b>{q.id === yo ? (pica ? 'Eres el pícaro.' : 'Tu ficha.') : `${nom(q)}${pica ? ' es vuestro pícaro' : ''}${q.extra ? '' : ' no ha elegido'}.`}</b> {pica ? (quemado(S, q.id) ? 'Te han visto: este turno toca esconderse.' : 'Nadie te ve hasta que ataques o apoyes.') : `${q.id === yo ? mayus(TUYA[q.pod]) : PODER[q.pod]}.`}</>}</span></p>
            <div role="group" aria-label={`Orden para ${nom(q)}`}>{ordenes.map(([k, n, si]) => <button key={k} className={k === 'exprimir' ? (orden(plan, q.id).k === k ? 'on' : '') : modo === k ? 'on' : ''} disabled={!si} onClick={() => { setFicha(null); if (k === 'exprimir') ordena(q.id, orden(plan, q.id).k === k ? null : { k }); else { sfx.tap(); setModo(k) } }}><Icono k={k} />{n}</button>)}</div>
            <div className="pie"><small>{guia}</small><button onClick={() => { setSel(null); setFicha(null) }}>Dejarlo</button></div></div>
          : F ? <div className="zo-tira zona"><Vista z={F} w={58} /><p><b>{F.n}</b> {datos}</p><button className="zo-btn papel" onClick={() => setFicha(null)}>Vale</button></div>
          : <div className="zo-tira"><p>{fase === 1 ? <><b>Recursos.</b> Uno por batalla. Toca una zona del mapa para ponerlo donde quieras.</> : manda ? (faltan.length ? <><b>Eres el líder.</b> {faltan.length > 1 ? 'Faltan' : 'Falta'} {junta(faltan.map((j) => (j.id === yo ? 'tu ficha' : nom(j))))}. A quien no muevas se moverá solo.</> : <><b>Ya está todo el mundo.</b> Pon los recursos y cierra el plan.</>) : libre(S, plan, yo) ? caida ? <><b>Tu jugada ya no cabe.</b> Alguien de tu equipo eligió antes. Toca tu ficha y dale otra orden.</> : <><b>Te falta elegir.</b> Toca tu ficha y dale una orden.</> : <><b>Tu jugada:</b> {donde(S.J[yo])}. {nom(jefe)} lidera este turno: pone los recursos y mueve a quien falte.</>}</p></div>}

        {activa && fase === 0 && <ul className="zo-gente">{suyos(S, mio).map((j) => { const o = orden(plan, j.id), P = esPicaro(S, j.id), m = libre(S, plan, j.id) ? 'n' : o.k === 'mover' ? (P || S.o[o.z] === mio ? 'v' : 'a') : o.k === 'atacar' ? 'a' : o.k === 'vigilar' ? (S.pos[j.id] === M.base[mio] ? 'c' : 'q') : o.k === 'apoyar' ? 'p' : 'x'; return <li key={j.id}><button className={`${sel === j.id ? 'sel' : ''} ${P ? 'pic' : ''} ${puedo(j) ? '' : 'fija'}`} onClick={() => elige(j)} aria-label={`${j.name}: ${donde(j)}`}><Cara j={j} s={37} jefe={j.id === jefe.id} />{P && <Antifaz s={26} />}<i className={m}><Icono k={{ n: 'duda', v: 'mover', a: o.k === 'atacar' ? 'atacar' : 'mover', c: 'casa', q: 'apoyar', p: 'apoyar', x: 'exprimir' }[m]} s={12} /></i><small>{j.id === yo ? 'Tú' : nom(j)}</small></button></li> })}</ul>}

        {conRec && <div className="zo-ataques">
          {enJuego.map((z) => { const van = ataques(S, plan, mio)[z]?.length || tropa(S, mio).filter((j) => destino(S, plan, j.id) === z).length, ap = suyos(S, mio).filter((j) => plan.ord[j.id]?.k === 'apoyar' && plan.ord[j.id].z === z).length; return <section key={z}><h4><button onClick={() => setFoco({ z, zoom: 1.6 })}>{M.zonas[z].n}</button><small>{van ? `${S.o[z] === mio ? 'Defendéis' : S.o[z] == null ? 'Vais' : 'Atacáis'} con ${plural(van + ap + (S.rem === mio && S.o[z] === otro(mio) ? 1 : 0), 'dado', 'dados')}${S.o[z] === otro(mio) ? ` contra ${hay(z) + C.dadosBarrio}` : ''}` : 'No tenéis a nadie: iría de farol'}</small>{letreros[z] && !libreZ(z) && <b className={letreros[z].tono}>{letreros[z].txt}</b>}</h4><div>{APOYOS.map((r) => <button key={r} className={plan.ap[z]?.[r] ? 'on' : ''} disabled={!plan.ap[z]?.[r] && queda(r) <= 0} aria-pressed={!!plan.ap[z]?.[r]} onClick={() => apoya(z, r)}><Ico k={r} s={22} /><span>{NOMBRE[r]}<small>{HACE[r]}</small></span></button>)}</div></section> })}
          {!enJuego.length && <p>Aún no hay zonas con recursos. También podéis guardarlos: caben {C.tope} de cada uno.</p>}
        </div>}

        {!q && <div className="zo-pie">
          {revela ? <button className="zo-btn" onClick={() => { sfx.go(); setI(0) }}>{bs.length ? 'A las batallas' : 'Ver cómo queda'}</button>
            : !manda ? <button className="zo-btn" disabled={libre(S, plan, yo)} onClick={() => { sfx.start(); onCierra(plan) }}>Listo</button>
            : fase === 0 ? <button className="zo-btn" onClick={() => { sfx.go(); setSel(null); setFicha(null); setFase(1) }}>Elegir recursos</button>
            : <><button className="zo-btn papel" onClick={() => { setFicha(null); setFase(0) }}>Volver al plan</button><button className="zo-btn" disabled={!!pega(S, M, plan, mio)} onClick={() => { sfx.start(); onCierra(plan) }}>Cerrar el plan</button></>}
        </div>}
        </>}
      </div>

      {ap.fase && ap.fase !== 'espera' && <Choque S={S} T={T} fase={ap.fase} onSalta={ap.salta} />}
      {carta && <Carta j={carta} T={T} tu={carta.id === yo} jefe={activa && carta.id === lider(S, carta.eq).id} donde={ubica(carta)} onBusca={sabe(carta) ? () => localiza(carta) : null} onCierra={() => setCarta(null)} />}
      {cuento && <Malo frases={intro(T)} etapa={etapa} onFin={onContado} />}
      {hoja === 'normas' && <div className="zo-velo de-normas"><Aprende T={T} M={M} yo={yo} libro onLibro={() => { sfx.tap(); setHoja('libro') }} onFin={() => setHoja(null)} onSalir={() => setHoja(null)} /></div>}
      {hoja === 'libro' && <Libro T={T} S={S} onCierra={() => setHoja('normas')} />}
      {hoja === 'picaro' && <Hoja titulo="Los pícaros" onCierra={() => setHoja(null)}>
        <ul className="zo-picaros">{[mio, otro(mio)].map((e) => { const j = S.J[S.pic.quien[e]]; return <li key={e}><Cara j={j} s={56} /><p><b>{j.name}</b>, {e === mio ? 'el vuestro' : 'el suyo'}. {S.pic.visto[e] ? 'Se dejó ver el turno pasado, así que este le toca esconderse.' : e === mio ? 'El rival no sabe dónde está.' : 'No sabéis dónde está.'}</p></li> })}</ul>
        <p>Cada equipo tiene un pícaro, y su ficha desaparece del mapa del rival. Se cuela por cualquier zona sin pelear y nadie se entera.</p><p>Solo se descubre si ataca o apoya. Después tiene que pasar un turno escondido. Si exprime, da recursos pero no puntos, que le delatarían.</p><p>Cambia cada {C.turnosPicaro} turnos, por sorteo, y no se repite hasta que lo haya sido todo el equipo.</p>
      </Hoja>}
      {b && <Batalla key={`b${S.turno}-${i}`} S={S} M={M} b={b} mio={mio} n={i + 1} total={bs.length} onSigue={() => sigue(i)} onTodo={() => setI(bs.length + tipos.length)} />}
      {revela && k >= 0 && k < tipos.length && <Recoge key={`r${S.turno}-${k}`} S={S} M={M} r={revela} mio={mio} i={k} tipos={tipos} onSigue={(de) => sigue(bs.length + de)} onTodo={() => setI(bs.length + tipos.length)} />}
      {revela && k >= tipos.length && <Cierre S={S} M={M} T={T} r={revela} mio={mio} />}
    </div>
  )
}

function Cierre({ S, M, T, r, mio }) {
  const [copiado, setCopiado] = useState(null)
  const Z = M.zonas.map((_, z) => z), ganadas = Z.filter((z) => r.fin.o[z] === mio && S.o[z] !== mio), perdidas = Z.filter((z) => S.o[z] === mio && r.fin.o[z] !== mio), n = (l) => junta(l.map((z) => la(M.zonas[z])))
  const rec = Object.entries(r.cobro[mio].rec).map(([k, v]) => <span key={k}><Ico k={k} s={22} />+{v}</span>), texto = parte(S, M, T, r)
  return (
    <div className="zo-velo"><div className="zo-carta cierre" role="dialog" aria-label="Parte de guerra">
      <h3>Parte del turno {S.turno}</h3>
      <div className="tanteo">{[0, 1].map((e) => { const c = r.cobro[e]; return <div key={e} className={`e${e}`}><small>{EQ[e]}</small><b>{r.fin.pts[e]}</b><span>+{c.mantener} por {plural(c.zonas, 'zona', 'zonas')}</span>{c.exprimidas > 0 && <span>+{c.exprimidas} por exprimir</span>}{c.distritos.length > 0 && <span>+{c.distritos.length * C.puntoDistrito} por {c.distritos.length > 1 ? 'distritos' : 'distrito'}</span>}</div> })}</div>
      <p>{ganadas.length ? `Os quedáis con ${n(ganadas)}.` : 'Este turno no habéis ganado ninguna zona.'}{perdidas.length ? ` Perdéis ${n(perdidas)}.` : ' Y no perdéis ninguna.'}</p>
      {r.fin.rem != null && r.fin.rem !== S.rem && <p><b>¡Remontada!</b> {mayus(LOS[r.fin.rem])} van {C.remontada} puntos o más por detrás: atacan con un dado más.</p>}
      {r.fin.pic.quien[mio] !== S.pic.quien[mio] && <p>Nuevo pícaro vuestro: <b>{r.fin.J[r.fin.pic.quien[mio]].name}</b>. El suyo: <b>{r.fin.J[r.fin.pic.quien[otro(mio)]].name}</b>.</p>}
      {rec.length > 0 && <p className="gana">{rec}</p>}
      {copiado === false && <textarea id="zo-parte" readOnly value={texto} rows={5} onFocus={(e) => e.target.select()} aria-label="Resumen para copiar" />}
      <button className="zo-btn papel" onClick={async () => { try { await navigator.clipboard.writeText(texto); setCopiado(true); sfx.good() } catch { setCopiado(false) } }}>{copiado ? 'Copiado: pégalo en el grupo' : 'Copiar resumen para WhatsApp'}</button>
      <div className="zo-pie">{r.botones.map((x, k) => <button key={k} className={`zo-btn ${x.papel ? 'papel' : ''}`} onClick={x.fn}>{x.txt}</button>)}</div>
      {r.pie && <small>{r.pie}</small>}
    </div></div>
  )
}
