import { useEffect, useMemo, useState } from 'react'
import { fanfarria } from '../fanfarria'
import { sfx, synth } from '../games/sfx'
import { Hoja, Libro } from './Libro'
import { masVotado } from './bot'
import Tablero, { Cara, Ico, Vista, nom, pc } from './Tablero'
import { CIFRAS as C } from './config'
import { APOYOS, ASES, PODER, RECURSOS, acepta, agrupa, apoyables, ataques, destino, destinos, distrito, en, enBus, gasto, lider, manda1, opciones, orden, otro, pega, puedeExprimir, suyos, tieneAs } from './reglas'
import './zonas.css'

export const NOMBRE = { comida: 'Comida', alcohol: 'Alcohol', energia: 'Energía', transporte: 'Transporte' }
const HACE = { comida: '+1 a cada dado', alcohol: 'un dado más, con riesgo', energia: 'repite el peor dado' }
const LOS = ['las niñas', 'los niños'], LOSM = ['Las niñas', 'Los niños'], EQ = ['Niñas', 'Niños']
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`
const mayus = (t) => t.replace(/^./, (c) => c.toUpperCase())
export const la = (z) => (z.a ? `${z.a} ${z.n}` : z.n) // «el Metro»
const a = (z) => `a ${la(z)}`.replace(/^a el /, 'al ')
export const junta = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l.at(-1)}` : l[0] || '')
const zonasDe = (S, M, e) => S.o.filter((o, i) => o === e && M.zonas[i].base == null).length

// ---------- dados ----------
const GIRO = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] }
const PUNTOS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }
function Dado({ n, eq, k = 0, listo, nulo }) {
  const [x, y] = GIRO[n]
  return (
    <span className={`zo-dado e${eq ?? 'x'} ${nulo ? 'nulo' : ''}`} role="img" aria-label={listo === 2 ? `Dado: ${n}` : 'Dado rodando'}>
      <span className="cubo" style={{ transform: listo ? `rotateX(${x + 720}deg) rotateY(${y + 720}deg)` : `rotateX(${k * 70 + 25}deg) rotateY(${k * 110 + 40}deg)`, transitionDelay: `${k * 0.09}s` }}>
        {[1, 2, 3, 4, 5, 6].map((c) => <span key={c} className={`l l${c}`}>{Array.from({ length: 9 }, (_, i) => <i key={i} className={PUNTOS[c].includes(i) ? 'on' : ''} />)}</span>)}
      </span>
    </span>
  )
}
const Casita = () => <svg viewBox="0 0 24 24" width="24"><path d="M3 11l9 -8l9 8v10h-18z" fill="#c98a4e" stroke="#3a2418" strokeWidth="1.300" strokeLinejoin="round" /><path d="M1.500 12l10.500 -9.500l10.500 9.500" fill="none" stroke="#8b2f2f" strokeWidth="2.600" strokeLinejoin="round" /><path d="M9.500 21v-6h5v6z" fill="#5a2f1c" /></svg>
function Tirada({ S, t, eq, k, listo }) {
  const j = t.j != null ? S.J[t.j] : null, notas = []
  if (t.pedo) notas.push('va pedo, no cuenta'); else { if (t.doble) notas.push('cuenta doble'); if (t.energia != null) notas.push(`repite, era un ${t.energia}`); if (t.antes) notas.push(j.pod === 'repite' ? 'repite el 1' : `sube a 3, era un ${t.antes}`); if (t.exprime) notas.push('exprimiendo') }
  const quien = j ? `${nom(j)}${t.apoya ? ' apoya' : ''}` : t.copa ? 'La copa' : 'El barrio', mas = t.doble ? `×2${t.mas ? ` ${t.mas > 0 ? '+' : ''}${t.mas}` : ''}` : t.mas ? `${t.mas > 0 ? '+' : ''}${t.mas}`.replace('-', '−') : ''
  return (
    <li>
      {j ? <Cara j={j} s={34} /> : <span className="zo-cara nadie" style={{ width: 34, height: 34 }}>{t.copa ? <Ico k="alcohol" s={24} /> : <Casita />}</span>}
      <Dado n={t.d} eq={eq} k={k} listo={listo} nulo={t.pedo} />
      <b className={listo === 2 && mas ? '' : 'no'}>{mas || '0'}</b>
      <small>{quien}{listo === 2 && notas.length > 0 && `: ${notas.join(', ')}`}</small>
    </li>
  )
}
function Batalla({ S, M, b, mio, n, total, onSigue }) {
  const [listo, setListo] = useState(0) // 0 sin tirar, 1 rodando, 2 contado
  const z = M.zonas[b.z], d = otro(b.eq), gana = b.empate ? null : b.gana ? b.eq : d, bien = gana === mio
  useEffect(() => {
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches
    const x = setTimeout(() => { setListo((l) => Math.max(l, 1)); for (let i = 0; i < 6; i++) synth.noise(0.03, 0.1, 2600, 900, i * 0.1) }, quieto ? 0 : 500), y = setTimeout(() => { setListo(2); if (bien) fanfarria.tachan(false); else sfx.bad() }, quieto ? 30 : 2300)
    return () => { clearTimeout(x); clearTimeout(y) }
  }, [])
  const dice = b.empate ? `${z.n}: empate` : !b.choque && !b.gana ? `${LOSM[d]} aguantan en ${la(z)}` : b.dueno === gana ? `${LOSM[gana]} se quedan ${la(z)}` : `¡${LOSM[gana]} conquistan ${la(z)}!`
  const pierden = (b.gana ? b.D : b.A).some((t) => t.j != null && !t.apoya), luego = b.empate ? 'Es de nadie y cada uno vuelve a donde estaba.' : [b.dueno != null && gana !== b.dueno ? `Un punto extra por quitársela a ${LOS[otro(gana)]}.` : '', b.robo ? `Y roban 1 de ${NOMBRE[b.robo].toLowerCase()}.` : '', !pierden ? '' : b.humano ? 'Escudo humano: nadie vuelve a casa.' : 'Quien pierde vuelve a casa.'].filter(Boolean).join(' ')
  const Lado = ({ e, l, titulo, ap, bono }) => (
    <section className={`e${e}`}><h4>{titulo}</h4><ul>{l.map((t, i) => <Tirada key={i} S={S} t={t} eq={t.barrio ? null : e} k={i} listo={listo} />)}</ul>
      <p>{APOYOS.filter((r) => ap?.[r]).map((r) => <span key={r} className="zo-chapa"><Ico k={r} s={16} />{NOMBRE[r]}</span>)}{bono > 0 && <span className="zo-chapa">+{bono} por defender</span>}</p></section>
  )
  return (
    <div className="zo-velo" onClick={() => (listo === 2 ? onSigue() : setListo(2))}>
      <div className="zo-carta" role="dialog" aria-label={`Batalla en ${z.n}`}>
        <header><Vista z={z} w={340} h={112} ve={150} /><h3>{z.n}</h3><small>{n} de {total}</small></header>
        <div className="lados">
          <Lado e={b.eq} l={b.A} ap={b.ap} titulo={`Atacan ${LOS[b.eq]}`} />
          <Lado e={d} l={b.D} ap={b.apD} bono={b.bono} titulo={b.choque ? `Atacan ${LOS[d]}` : `Defienden ${LOS[d]}`} />
        </div>
        <div className={`totales ${listo === 2 ? 've' : ''}`}><b className={`e${b.eq} ${gana === b.eq ? 'gana' : ''}`}>{b.ta}</b><span>{b.ta === b.td ? 'empate' : 'contra'}</span><b className={`e${d} ${gana === d ? 'gana' : ''}`}>{b.td}</b></div>
        <div className={`fallo ${listo === 2 ? 've' : ''} ${b.empate ? 'mal' : `e${gana}`}`}><h3>{dice}</h3><p>{luego}</p></div>
        <button className="zo-btn" disabled={listo < 2} onClick={(e) => { e.stopPropagation(); onSigue() }}>{n < total ? 'Siguiente batalla' : 'Ver cómo queda'}</button>
      </div>
    </div>
  )
}

// ---------- sugerencias ----------
const hace = (S, z, e, k) => (k === 'exprime' ? 'Exprimir' : S.o[z] === e ? 'Defender' : S.o[z] == null ? 'Ocupar' : 'Atacar'), frase = (g, S, M, e) => `${hace(S, g.z, e, g.k)} ${la(M.zonas[g.z])}`
function Sugerencias({ S, M, e, G, ideas, notas, plan, setPlan, onCierra, onVer }) {
  const [todas, setTodas] = useState(false), [porGente, setPorGente] = useState(false), sarg = Object.keys(ideas).map(Number)
  const dentro = (g) => suyos(S, e).filter((j) => destino(S, plan, j.id) === g.z && (g.k === 'ataca' || (g.k === 'exprime' ? orden(plan, j.id).k === 'exprimir' : plan.fijo[j.id] || plan.ord[j.id]?.k === 'mover')))
  const quita = (g) => { const ord = { ...plan.ord }, fijo = { ...plan.fijo }, ap = { ...plan.ap }; for (const j of dentro(g)) { delete ord[j.id]; delete fijo[j.id] } delete ap[g.z]; setPlan({ ...plan, ord, fijo, ap }) }
  const si = (g) => { const p = acepta(S, M, plan, e, g); if (p === plan) return onVer(g.z, `No queda nadie libre que llegue a pie ${a(M.zonas[g.z])}.`); sfx.good(); setPlan(p) }
  return (
    <Hoja titulo="Sugerencias" onCierra={onCierra} pie={<><button className="zo-btn papel" onClick={() => setPorGente(!porGente)}>{porGente ? 'Ver por zona' : 'Ver por persona'}</button><button className="zo-btn" onClick={() => { sfx.star(); setPlan(masVotado(S, M, e, ideas)); onCierra() }}>Hacer lo más votado</button></>}>
      <p>{plural(sarg.length, 'sargento ha opinado', 'sargentos han opinado')}. Al aceptar, van primero quienes lo proponen.</p>
      {porGente ? <ul className="zo-ideas">{sarg.map((j) => <li key={j}><Cara j={S.J[j]} s={44} /><div><b>{S.J[j].name}</b><span>{ideas[j].length ? junta(ideas[j].map((x, k) => (k ? frase(x, S, M, e).replace(/^./, (c) => c.toLowerCase()) : frase(x, S, M, e)))) : 'Lo deja en tus manos'}.</span>{notas[j] && <q>{notas[j]}</q>}</div></li>)}</ul>
        : <ul className="zo-ideas">{(todas ? G : G.slice(0, 5)).map((g) => {
          const van = dentro(g), hay = en(S, g.z, otro(e)).length
          return <li key={`${g.k}${g.z}`} className={van.length ? 'si' : ''}>
            <button className="ver" onClick={() => onVer(g.z)} aria-label={`Ver ${M.zonas[g.z].n} en el mapa`}><Vista z={M.zonas[g.z]} w={62} /></button>
            <div><b>{frase(g, S, M, e)}</b><span className="caras">{g.quien.map((j) => <Cara key={j} j={S.J[j]} s={27} />)}</span><span>{van.length ? `${{ ataca: van.length > 1 ? 'Van' : 'Va', defiende: van.length > 1 ? 'Defienden' : 'Defiende', exprime: 'Exprime' }[g.k]} ${junta(van.map(nom))}` : g.k !== 'ataca' ? `${en(S, g.z, e).length ? plural(en(S, g.z, e).length, 'persona', 'personas') : 'Sin nadie'} ahora` : S.o[g.z] == null ? 'No es de nadie' : hay ? plural(hay, 'rival dentro', 'rivales dentro') : 'Sin rivales dentro'}</span></div>
            {van.length ? <button className="zo-btn papel" onClick={() => quita(g)}>Quitar</button> : <button className="zo-btn" onClick={() => si(g)}>Aceptar</button>}
          </li>
        })}</ul>}
      {!porGente && G.length > 5 && <button className="zo-mas" onClick={() => setTodas(!todas)}>{todas ? 'Ver solo las más votadas' : `Ver ${G.length - 5} más con menos votos`}</button>}
    </Hoja>
  )
}
function As({ S, j, as, setAs, onCierra }) {
  const hay = tieneAs(S, j)
  return (
    <Hoja titulo="Tu as bajo la manga" onCierra={onCierra}>
      <p>{hay ? `Es secreto y solo vale para tu ficha. Se gasta aunque no pelees, y tarda ${C.recargaAs} turnos en volver.` : `Ya lo has usado. Vuelve en el turno ${S.as[j]}.`}</p>
      <ul className="zo-ases">{Object.entries(ASES).map(([k, [n, t]]) => <li key={k}><button disabled={!hay} aria-pressed={as === k} className={as === k ? 'on' : ''} onClick={() => { sfx.star(); setAs(as === k ? null : k) }}><svg viewBox="0 0 48 62" width="50"><rect x="1.500" y="1.500" width="45" height="59" rx="6" fill="#fffdf5" stroke="#33210f" strokeWidth="2.200" /><path d={k === 'doble' ? 'M24 14q-13 12 -13 19a7 7 0 0 0 11 5q-1 6 -5 9h14q-4 -3 -5 -9a7 7 0 0 0 11 -5q0 -7 -13 -19z' : 'M24 13l14 5v12q0 12 -14 18q-14 -6 -14 -18v-12z'} fill={k === 'doble' ? '#2b1a0e' : '#b01f34'} /></svg><span><b>{n}</b>{t}.</span></button></li>)}</ul>
      <button className="zo-btn" onClick={onCierra}>{as ? 'Guardármelo en secreto' : 'Cerrar'}</button>
    </Hoja>
  )
}

const ICONO = { mover: 'M3 9.500h9v-5l9 7.500l-9 7.500v-5h-9z', apoyar: 'M12 2l8 3v7q0 7 -8 10q-8 -3 -8 -10v-7zM8.500 8.500v5h7v-5z', exprimir: 'M3 8q9 -8 18 0l-1.500 2q-3 -2.500 -6 -2.800v13.800h-3v-13.800q-3 .3 -6 2.800z', casa: 'M2 12l10 -9l10 9h-3v9h-14v-9z' }
const Icono = ({ k, s = 22 }) => <svg viewBox="0 0 24 24" width={s} height={s} aria-hidden="true"><path d={ICONO[k]} fill="currentColor" fillRule="evenodd" /></svg>

// ---------- pantalla ----------
// manda: la persona decide por el equipo este turno. ideas: lo que han sugerido los sargentos de tu equipo. revela: { planes, batallas, libres, cobro, fin … } cuando ya han cerrado los dos
export default function Zonas({ S, M, T, yo, plan, setPlan, manda, ideas, notas = {}, mias, setMias, as, setAs, rival, revela, onCierra, onEnvia, onEquipos }) {
  const [fase, setFase] = useState(0), [sel, setSel] = useState(null), [modo, setModo] = useState('mover'), [ficha, setFicha] = useState(null), [i, setI] = useState(-1), [hoja, setHoja] = useState(null), [foco, setFoco] = useState(null), [nota, setNota] = useState(''), [mas, setMas] = useState([])
  const mio = S.J[yo].eq, jefe = lider(S, mio)
  useEffect(() => { setFoco({ todo: 1 }) }, [S.turno, !revela])
  useEffect(() => { setFase(0); setSel(null); setFicha(null); setI(-1); setNota(''); setMas([]) }, [S.turno, manda, !revela])
  const A = useMemo(() => ataques(S, plan, mio), [S, plan]), prob = useMemo(() => Object.fromEntries(Object.keys(A).map((z) => [z, opciones(S, M, as ? { ...plan, as: { [yo]: as } } : plan, mio, +z, 500)])), [A, as])
  const G = useMemo(() => agrupa(ideas), [ideas]), g = gasto(S, M, plan), queda = (r) => S.rec[mio][r] - g[r]
  const activa = !revela, plan0 = manda && activa, q = sel != null ? S.J[sel] : null, hay = (z) => (S.o[z] === otro(mio) ? en(S, +z, otro(mio)).length : 0)
  const libreZ = (z) => S.o[z] == null || (!hay(z) && !C.dadosBarrio)
  const letreros = plan0 ? Object.fromEntries(Object.entries(prob).map(([z, p]) => [z, libreZ(z) ? { txt: 'Libre', tono: 'si' } : { txt: pc(p), tono: p >= 0.7 ? 'si' : p >= 0.45 ? 'ya' : 'mal' }])) : {}
  const globos = activa && fase === 0 && !q ? Object.fromEntries((manda ? G.filter((x) => !suyos(S, mio).some((j) => plan.ord[j.id]?.k === 'mover' && plan.ord[j.id].z === x.z)).slice(0, 5) : agrupa({ ...ideas, [yo]: mias })).map((x) => [x.z, { n: x.quien.length }])) : {}
  // Zonas que se pueden tocar con la persona y la orden elegidas
  const validas = useMemo(() => {
    if (!q || !plan0 || fase) return null
    const p = S.pos[q.id]
    if (modo === 'apoyar') return { [p]: 'pie', ...Object.fromEntries(apoyables(S, M, q.id).map((z) => [z, 'apoyo'])) }
    const D = destinos(S, M, q.id), sin = { ...plan, ord: { ...plan.ord } }; delete sin.ord[q.id]
    return Object.fromEntries([[p, 'pie'], ...Object.entries(D).filter(([, k]) => k === 'pie' || S.rec[mio].transporte - enBus(S, M, sin) > 0)])
  }, [sel, modo, plan, fase, manda, revela])

  const pon = (p) => setPlan(p)
  const ordena = (j, o) => { const ord = { ...plan.ord }, fijo = { ...plan.fijo }; delete ord[j]; delete fijo[j]; if (o) ord[j] = o; else fijo[j] = 1; pon({ ...plan, ord, fijo }) }
  function va(z) {
    const p = S.pos[sel]
    if (!validas[z]) return setFicha({ txt: z === M.base[otro(mio)] ? 'La casa del otro equipo no se toca.' : modo === 'apoyar' ? 'Solo se apoya a una zona de al lado.' : `${mayus(la(M.zonas[z]))} queda lejos. Haría falta transporte.` })
    if (modo === 'apoyar') ordena(sel, z === p ? null : { k: 'apoyar', z })
    else {
      if (z !== p && M.zonas[z].base == null && suyos(S, mio).filter((j) => j.id !== sel && destino(S, plan, j.id) === z).length >= C.aforo) return setFicha({ txt: `En ${la(M.zonas[z])} ya hay ${C.aforo}, que es lo que cabe.` })
      ordena(sel, z === p ? null : { k: 'mover', z })
    }
    sfx.flip(); setSel(null); setFicha(null)
  }
  function coge(j) {
    if (!activa) return
    if (plan0 && fase === 0 && j.eq === mio && (sel == null || sel === j.id)) { sfx.tap(); setFicha(null); setModo(orden(plan, j.id).k === 'apoyar' ? 'apoyar' : 'mover'); return setSel(sel === j.id ? null : j.id) }
    zona(S.pos[j.id])
  }
  const elige = (j) => { sfx.tap(); setFicha(null); setModo(orden(plan, j.id).k === 'apoyar' ? 'apoyar' : 'mover'); setSel(sel === j.id ? null : j.id) }
  function zona(z) {
    if (!activa) return
    if (plan0 && fase === 0 && q) return va(z)
    if (plan0 && fase === 1) { if (M.zonas[z].base == null) { sfx.tap(); setMas(mas.includes(z) && !plan.ap[z] ? mas.filter((k) => k !== z) : [...mas, z]) } return }
    setFicha(ficha?.z === z ? null : { z })
  }
  const suma = (z) => { const p = manda1(S, M, plan, mio, z, G.find((x) => x.z === z)?.quien); if (!p) return setFicha({ z, txt: suyos(S, mio).filter((j) => destino(S, plan, j.id) === z).length >= C.aforo ? `Caben ${C.aforo} como mucho.` : 'No queda nadie libre que llegue a pie.' }); sfx.flip(); setFicha({ z }); pon(p) }
  const mandados = (z) => suyos(S, mio).filter((j) => plan.ord[j.id]?.k === 'mover' && plan.ord[j.id].z === z)
  const resta = (z) => { const j = mandados(z).at(-1), ord = { ...plan.ord }; if (!j) return; delete ord[j.id]; sfx.tap(); setFicha({ z }); pon({ ...plan, ord }) }
  const apoya = (z, r) => { const x = { ...plan.ap[z] }, ap = { ...plan.ap }; if (x[r]) delete x[r]; else { if (queda(r) <= 0) return; x[r] = 1 } if (Object.keys(x).length) ap[z] = x; else delete ap[z]; sfx.tap(); setPlan({ ...plan, ap }) }
  const opina = (z, k) => { const ya = mias.some((x) => x.z === z && x.k === k); if (!ya && mias.filter((x) => x.z !== z).length >= C.ideas) return setFicha({ z, txt: `Puedes mandar ${C.ideas} ideas por turno. Quita una.` }); sfx.tap(); setMias(ya ? mias.filter((x) => x.z !== z) : [...mias.filter((x) => x.z !== z), { z, k }]); setFicha(null) }

  const F = ficha?.z != null ? M.zonas[ficha.z] : null, b = revela && i >= 0 && revela.batallas[i], conRec = plan0 && fase === 1, mia = F && S.o[ficha.z] === mio
  const datos = F && (F.base != null ? 'No se puede conquistar. Aquí vuelve quien pierde.' : `${F.v > 1 ? 'Zona VIP: 2 puntos' : '1 punto'} por turno y ${NOMBRE[F.t].toLowerCase()}. ${S.o[ficha.z] == null ? 'No es de nadie.' : `Es de ${LOS[S.o[ficha.z]]}${en(S, ficha.z, S.o[ficha.z]).length ? `, con ${en(S, ficha.z, S.o[ficha.z]).length} dentro` : C.dadosBarrio ? ' y solo está el barrio' : ', sin nadie dentro'}.`} ${T.distritos[F.di].n}: tenéis ${distrito(M, F.di).filter((z) => S.o[z] === mio).length} de 3.`)
  const enJuego = conRec ? [...new Set([...Object.keys(A).filter((z) => S.o[z] === otro(mio) && !libreZ(z)).map(Number), ...Object.keys(plan.ap).map(Number), ...mas])] : []
  const donde = (j) => { const o = orden(plan, j.id); return o.k === 'mover' ? `va ${a(M.zonas[o.z])}` : o.k === 'apoyar' ? `apoya ${a(M.zonas[o.z])}` : o.k === 'exprimir' ? `exprime ${la(M.zonas[S.pos[j.id]])}` : S.pos[j.id] === M.base[mio] ? 'en casa' : 'vigila' }
  const BotonAs = () => <button className={`zo-btn papel as ${as ? 'on' : ''}`} onClick={() => setHoja('as')}>{as ? ASES[as][0] : 'Tu as'}</button>
  return (
    <div className="zo">
      <header className="zo-marca">
        {[0, 1].map((e) => <div key={e} className={`e${e}`}><h2>{EQ[e]}</h2><b>{S.pts[e]}</b><small>{plural(zonasDe(S, M, e), 'zona', 'zonas')}</small>{activa && <em className={e === mio || rival ? '' : 'no'}>{e === mio ? 'Tu equipo' : rival ? 'Plan cerrado' : 'Planeando'}</em>}</div>)}
        <button onClick={onEquipos} aria-label="Equipos y opciones del ensayo"><small>Turno</small><b>{S.turno}</b></button>
      </header>

      <Tablero S={revela && !b && i >= 0 ? revela.fin : S} M={M} T={T} planes={revela ? (i < 0 ? revela.planes : [null, null]) : [0, 1].map((e) => (e === mio && plan0 ? plan : null))} sel={sel} onZona={zona} onCara={coge} jefes={activa ? [jefe.id] : []} letreros={letreros} ideas={globos} validas={validas} marca={ficha?.z} foco={foco} />

      <div className="zo-panel">
        <div className="zo-rec">{RECURSOS.map((r) => <span key={r} className={queda(r) ? '' : 'cero'} title={NOMBRE[r]}><Ico k={r} s={21} /><b aria-label={NOMBRE[r]}>{plan0 ? queda(r) : S.rec[mio][r]}</b></span>)}<button onClick={() => setHoja('libro')}>Libro</button></div>

        {revela ? <div className="zo-tira"><p><b>Se descubren los planes.</b> {revela.aviso ? `${revela.aviso} ` : ''}{revela.batallas.length ? `Hay ${plural(revela.batallas.length, 'batalla', 'batallas')}` : 'No hay batallas'}{revela.libres.length ? ` y ${plural(revela.libres.length, 'zona se toma', 'zonas se toman')} sin tirar.` : '.'}</p></div>
          : q && plan0 && fase === 0 ? <div className="zo-orden">
            <p><Cara j={q} s={40} /><span><b>{nom(q)}.</b> {ficha?.txt || `${PODER[q.pod]}.`}</span></p>
            <div role="group" aria-label={`Orden para ${nom(q)}`}>{[['mover', 'Mover'], ['apoyar', 'Apoyar'], ['exprimir', 'Exprimir']].map(([k, n]) => <button key={k} className={k === 'exprimir' ? (orden(plan, q.id).k === k ? 'on' : '') : modo === k ? 'on' : ''} disabled={k === 'exprimir' ? !puedeExprimir(S, M, q.id) : k === 'apoyar' && !apoyables(S, M, q.id).length} onClick={() => { setFicha(null); if (k === 'exprimir') { sfx.good(); ordena(q.id, orden(plan, q.id).k === k ? null : { k }); setSel(null) } else { sfx.tap(); setModo(k) } }}><Icono k={k} />{n}</button>)}{q.id === yo && <button className={as ? 'on' : ''} onClick={() => setHoja('as')}><b className="carta">A</b>As</button>}</div>
            <div className="pie"><small>{modo === 'apoyar' ? 'Toca la zona a la que presta su dado, o la suya para solo vigilar.' : 'Toca la zona a la que va, o la suya para quedarse.'}</small><button onClick={() => { setSel(null); setFicha(null) }}>Dejarlo</button></div></div>
          : F ? <div className="zo-tira zona"><Vista z={F} w={58} /><p><b>{F.n}</b> {ficha.txt || datos}</p>
            {F.base == null && plan0 && fase === 0 ? <div className="pasos"><button onClick={() => resta(ficha.z)} disabled={!mandados(ficha.z).length} aria-label="Quitar a alguien">−</button><b>{suyos(S, mio).filter((j) => destino(S, plan, j.id) === ficha.z).length}</b><button onClick={() => suma(ficha.z)} aria-label="Mandar a alguien">+</button></div>
              : F.base == null && !manda ? <div className="dos"><button className="zo-btn" onClick={() => opina(ficha.z, mia ? 'defiende' : 'ataca')}>{mias.some((x) => x.z === ficha.z) ? 'Quitar' : hace(S, ficha.z, mio)}</button>{mia && !mias.some((x) => x.z === ficha.z) && <button className="zo-btn papel" onClick={() => opina(ficha.z, 'exprime')}>Exprimir</button>}</div>
              : <button className="zo-btn papel" onClick={() => setFicha(null)}>Vale</button>}</div>
          : <div className="zo-tira"><p>{fase === 1 ? <><b>Recursos.</b> Toca zonas del mapa para ponerlos. Se gastan aunque allí no haya pelea.</> : manda ? <><b>Eres el líder.</b> Mira las sugerencias, o toca a alguien y dale una orden. Quien no tiene orden vigila su zona.</> : <><b>Manda {nom(jefe)} y tú eres sargento.</b> Toca zonas del mapa y dile qué harías.</>}</p></div>}

        {activa && manda && fase === 0 && <ul className="zo-gente">{suyos(S, mio).map((j) => { const o = orden(plan, j.id), m = o.k === 'mover' ? (S.o[o.z] === mio ? 'v' : 'a') : o.k === 'vigilar' ? (S.pos[j.id] === M.base[mio] ? 'c' : 'q') : o.k === 'apoyar' ? 'p' : 'x'; return <li key={j.id}><button className={sel === j.id ? 'sel' : ''} onClick={() => elige(j)} aria-label={`${j.name}: ${donde(j)}`}><Cara j={j} s={37} jefe={j.id === jefe.id} /><i className={m}><Icono k={{ v: 'mover', a: 'mover', c: 'casa', q: 'apoyar', p: 'apoyar', x: 'exprimir' }[m]} s={12} /></i><small>{nom(j)}</small></button></li> })}</ul>}

        {activa && !manda && <div className="zo-mias">{Array.from({ length: C.ideas }, (_, k) => mias[k] ? <button key={k} onClick={() => opina(mias[k].z, mias[k].k)} aria-label={`Quitar: ${frase(mias[k], S, M, mio)}`}><Vista z={M.zonas[mias[k].z]} w={38} /><span>{frase(mias[k], S, M, mio)}</span></button> : <span key={k} className="hueco">Idea {k + 1}</span>)}<input id="zo-nota" value={nota} maxLength={80} onChange={(e) => setNota(e.target.value)} placeholder="Un mensaje para el líder, si quieres" aria-label="Mensaje para el líder" /></div>}

        {conRec && <div className="zo-ataques">
          {enJuego.map((z) => { const van = suyos(S, mio).filter((j) => destino(S, plan, j.id) === z).length, ap = suyos(S, mio).filter((j) => plan.ord[j.id]?.k === 'apoyar' && plan.ord[j.id].z === z).length; return <section key={z}><h4><button onClick={() => setFoco({ z, zoom: 1.6 })}>{M.zonas[z].n}</button><small>{van ? `${S.o[z] === mio ? 'Defendéis' : S.o[z] == null ? 'Vais' : 'Atacáis'} con ${plural(van + ap, 'dado', 'dados')}${hay(z) ? ` contra ${en(S, z, otro(mio)).length}` : ''}` : 'No tenéis a nadie: iría de farol'}</small>{letreros[z] && !libreZ(z) && <b className={letreros[z].tono}>{letreros[z].txt}</b>}</h4><div>{APOYOS.map((r) => <button key={r} className={plan.ap[z]?.[r] ? 'on' : ''} disabled={!plan.ap[z]?.[r] && queda(r) <= 0} aria-pressed={!!plan.ap[z]?.[r]} onClick={() => apoya(z, r)}><Ico k={r} s={22} /><span>{NOMBRE[r]}<small>{HACE[r]}</small></span></button>)}</div></section> })}
          {!enJuego.length && <p>Aún no hay zonas con recursos. También podéis guardarlos: caben {C.tope} de cada uno.</p>}
        </div>}

        {!(q && plan0 && fase === 0) && <div className="zo-pie">
          {revela ? <button className="zo-btn" onClick={() => { sfx.go(); setI(0) }}>{revela.batallas.length ? 'A las batallas' : 'Ver cómo queda'}</button>
            : !manda ? <><BotonAs /><button className="zo-btn" disabled={!mias.length && !as} onClick={() => { sfx.go(); onEnvia(mias, nota.trim()) }}>{mias.length || !as ? 'Enviar al líder' : 'Usar solo el as'}</button></>
            : fase === 0 ? <><button className="zo-btn papel" onClick={() => { setSel(null); setFicha(null); setHoja('ideas') }}>Sugerencias <i>{G.length}</i></button><button className="zo-btn" onClick={() => { sfx.go(); setSel(null); setFicha(null); setFase(1) }}>Elegir recursos</button></>
            : <><button className="zo-btn papel" onClick={() => { setFicha(null); setFase(0) }}>Volver al plan</button><button className="zo-btn" disabled={!!pega(S, M, plan, mio)} onClick={() => { sfx.start(); onCierra(plan) }}>Cerrar el plan</button></>}
        </div>}
      </div>

      {hoja === 'ideas' && <Sugerencias S={S} M={M} e={mio} G={G} ideas={ideas} notas={notas} plan={plan} setPlan={pon} onCierra={() => setHoja(null)} onVer={(z, txt) => { setHoja(null); setFicha({ z, txt }) }} />}
      {hoja === 'libro' && <Libro T={T} S={S} onCierra={() => setHoja(null)} />}
      {hoja === 'as' && <As S={S} j={yo} as={as} setAs={setAs} onCierra={() => setHoja(null)} />}
      {b && <Batalla key={`${S.turno}-${i}`} S={S} M={M} b={b} mio={mio} n={i + 1} total={revela.batallas.length} onSigue={() => setI(i + 1)} />}
      {revela && i >= revela.batallas.length && <Cierre S={S} M={M} T={T} r={revela} mio={mio} />}
    </div>
  )
}

// ---------- parte de guerra ----------
export function parte(S, M, T, r) {
  const l = [`⚔️ *${T.titulo[0]}* · Parte de guerra del turno ${S.turno}`, '']
  for (const b of r.batallas) { const z = M.zonas[b.z], g = b.gana ? b.eq : otro(b.eq); l.push(b.empate ? `🤝 ${z.n}: empate a ${b.ta}, no es de nadie` : `${['🎀', '💙'][g]} ${z.n}: ${LOS[g]} ${!b.choque && !b.gana ? 'aguantan' : 'ganan'} ${Math.max(b.ta, b.td)} a ${Math.min(b.ta, b.td)}${b.robo ? ` y roban 1 de ${NOMBRE[b.robo].toLowerCase()}` : ''}`) }
  for (const e of [0, 1]) { const q = r.libres.filter((x) => x.eq === e).map((x) => la(M.zonas[x.z])); if (q.length) l.push(`🚩 ${LOSM[e]} toman sin tirar ${junta(q)}`) }
  for (const e of [0, 1]) if (r.cobro[e].distritos.length) l.push(`👑 Distrito completo para ${LOS[e]}: ${junta(r.cobro[e].distritos.map((d) => T.distritos[d].n))}`)
  l.push('', `📊 Niñas ${r.fin.pts[0]} (+${r.cobro[0].pts}) · Niños ${r.fin.pts[1]} (+${r.cobro[1].pts})`)
  return l.join('\n')
}
function Cierre({ S, M, T, r, mio }) {
  const [copiado, setCopiado] = useState(null)
  const Z = M.zonas.map((_, z) => z), ganadas = Z.filter((z) => r.fin.o[z] === mio && S.o[z] !== mio), perdidas = Z.filter((z) => S.o[z] === mio && r.fin.o[z] !== mio), n = (l) => junta(l.map((z) => la(M.zonas[z])))
  const rec = Object.entries(r.cobro[mio].rec).map(([k, v]) => <span key={k}><Ico k={k} s={22} />+{v}</span>), texto = parte(S, M, T, r)
  return (
    <div className="zo-velo"><div className="zo-carta cierre" role="dialog" aria-label="Parte de guerra">
      <h3>Parte del turno {S.turno}</h3>
      <div className="tanteo">{[0, 1].map((e) => { const c = r.cobro[e]; return <div key={e} className={`e${e}`}><small>{EQ[e]}</small><b>{r.fin.pts[e]}</b><span>+{c.mantener} por {plural(c.zonas, 'zona', 'zonas')}</span>{c.distritos.length > 0 && <span>+{c.distritos.length * C.puntoDistrito} por {c.distritos.length > 1 ? 'distritos' : 'distrito'}</span>}{c.robadas > 0 && <span>+{c.robadas * C.puntoRobo} por quitar zonas</span>}</div> })}</div>
      <p>{ganadas.length ? `Os quedáis con ${n(ganadas)}.` : 'Este turno no habéis ganado ninguna zona.'}{perdidas.length ? ` Perdéis ${n(perdidas)}.` : ' Y no perdéis ninguna.'}</p>
      {rec.length > 0 && <p className="gana">{rec}</p>}
      {copiado === false && <textarea id="zo-parte" readOnly value={texto} rows={5} onFocus={(e) => e.target.select()} aria-label="Resumen para copiar" />}
      <button className="zo-btn papel" onClick={async () => { try { await navigator.clipboard.writeText(texto); setCopiado(true); sfx.good() } catch { setCopiado(false) } }}>{copiado ? 'Copiado: pégalo en el grupo' : 'Copiar resumen para WhatsApp'}</button>
      <div className="zo-pie">{r.botones.map((x, k) => <button key={k} className={`zo-btn ${x.papel ? 'papel' : ''}`} onClick={x.fn}>{x.txt}</button>)}</div>
      {r.pie && <small>{r.pie}</small>}
    </div></div>
  )
}
