import { useEffect, useMemo, useState } from 'react'
import { fanfarria } from '../fanfarria'
import { sfx, synth } from '../games/sfx'
import { Hoja, Libro } from './Libro'
import Tablero, { Cara, Ico, Vista, nom, pc } from './Tablero'
import { ACERO, APOYOS, BARRIO, CABEN, CAPTURA, IDEAS, LIBRE, PODER, RECURSOS, acepta, agrupa, ataques, destino, destinos, en, enBus, gasto, lider, manda1, masVotado, opciones, otro, pega, planVacio, suyos } from './reglas'
import './zonas.css'

export const NOMBRE = { comida: 'Comida', alcohol: 'Alcohol', energia: 'Energía', transporte: 'Transporte', acero: 'Acero' }
const HACE = { comida: '+1 a cada dado', alcohol: 'un dado más, con riesgo', energia: 'repite el peor dado' }
const LOS = ['las niñas', 'los niños'], LOSM = ['Las niñas', 'Los niños'], EQ = ['Niñas', 'Niños']
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`
export const la = (z) => (z.a ? `${z.a} ${z.n}` : z.n) // «el Metro»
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
function Tirada({ S, t, eq, k, listo }) {
  const j = t.j != null ? S.J[t.j] : null, quien = j ? nom(j) : t.copa ? 'La copa' : 'El barrio'
  const nota = t.pedo ? 'va pedo, no cuenta' : t.energia != null && t.energia !== t.d ? `repite: era un ${t.energia}` : t.antes ? (j.pod === 'repite' ? 'repite: era un 1' : `sube a 3: era un ${t.antes}`) : quien
  return (
    <li>
      {j ? <Cara j={j} s={34} /> : <span className="zo-cara nadie" style={{ width: 34, height: 34 }}>{t.copa ? <Ico k="alcohol" s={24} /> : <svg viewBox="0 0 24 24" width="24"><path d="M3 11l9 -8l9 8v10h-18z" fill="#c98a4e" stroke="#3a2418" strokeWidth="1.300" strokeLinejoin="round" /><path d="M1.500 12l10.500 -9.500l10.500 9.500" fill="none" stroke="#8b2f2f" strokeWidth="2.600" strokeLinejoin="round" /><path d="M9.500 21v-6h5v6z" fill="#5a2f1c" /></svg>}</span>}
      <Dado n={t.d} eq={eq} k={k} listo={listo} nulo={t.pedo} />
      <b className={listo === 2 && t.mas ? '' : 'no'}>+{t.mas}</b>
      <small>{listo === 2 ? nota : quien}</small>
    </li>
  )
}
function Batalla({ S, M, b, mio, n, de, onSigue }) {
  const [listo, setListo] = useState(0) // 0 sin tirar, 1 rodando, 2 contado
  const z = M.zonas[b.z], nadie = b.dueno == null, d = otro(b.eq), gana = b.empate ? null : b.gana ? b.eq : d, bien = gana === mio
  useEffect(() => {
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches
    const a = setTimeout(() => { setListo((l) => Math.max(l, 1)); for (let i = 0; i < 6; i++) synth.noise(0.03, 0.1, 2600, 900, i * 0.1) }, quieto ? 0 : 500), c = setTimeout(() => { setListo(2); if (bien) fanfarria.tachan(false); else sfx.bad() }, quieto ? 30 : 2300)
    return () => { clearTimeout(a); clearTimeout(c) }
  }, [])
  const dice = b.empate ? `${z.n}: empate` : !nadie && !b.gana ? `${LOSM[d]} aguantan en ${la(z)}` : `¡${LOSM[gana]} conquistan ${la(z)}!`
  const luego = b.empate ? 'No se la queda nadie y todos vuelven a donde estaban.' : `${b.gana || nadie ? `${CAPTURA} puntos. ` : ''}${(b.gana ? b.D : b.A).some((t) => t.j != null) ? (b.salva ? 'Quien pierde se salva de volver a casa.' : 'Quien pierde vuelve a casa.') : ''}`
  const Lado = ({ e, l, titulo, ap, acero }) => (
    <section className={`e${e}`}><h4>{titulo}</h4><ul>{l.map((t, i) => <Tirada key={i} S={S} t={t} eq={t.barrio ? null : e} k={i} listo={listo} />)}</ul>
      <p>{APOYOS.filter((r) => ap?.[r]).map((r) => <span key={r} className="zo-chapa"><Ico k={r} s={16} />{NOMBRE[r]}</span>)}{acero > 0 && <span className="zo-chapa"><Ico k="acero" s={16} />Acero +{acero}</span>}</p></section>
  )
  return (
    <div className="zo-velo" onClick={() => (listo === 2 ? onSigue() : setListo(2))}>
      <div className="zo-carta" role="dialog" aria-label={`Batalla en ${z.n}`}>
        <header><Vista z={z} w={340} h={112} ve={150} /><h3>{z.n}</h3><small>{n} de {de}</small></header>
        <div className="lados">
          <Lado e={b.eq} l={b.A} ap={b.ap} titulo={`Atacan ${LOS[b.eq]}`} />
          <Lado e={d} l={b.D} ap={b.apD} acero={b.acero} titulo={nadie ? `Atacan ${LOS[d]}` : `Defienden ${LOS[d]}`} />
        </div>
        <div className={`totales ${listo === 2 ? 've' : ''}`}><b className={`e${b.eq} ${gana === b.eq ? 'gana' : ''}`}>{b.ta}</b><span>{b.ta === b.td ? 'empate' : 'contra'}</span><b className={`e${d} ${gana === d ? 'gana' : ''}`}>{b.td}</b></div>
        <div className={`fallo ${listo === 2 ? 've' : ''} ${b.empate ? 'mal' : `e${gana}`}`}><h3>{dice}</h3><p>{luego}</p></div>
        <button className="zo-btn" disabled={listo < 2} onClick={(e) => { e.stopPropagation(); onSigue() }}>{n < de ? 'Siguiente batalla' : 'Ver cómo queda'}</button>
      </div>
    </div>
  )
}

// ---------- sugerencias ----------
const hace = (S, z, e) => (S.o[z] === e ? 'Defender' : S.o[z] == null ? 'Ocupar' : 'Atacar'), frase = (g, S, M, e) => `${hace(S, g.z, e)} ${la(M.zonas[g.z])}`
function Sugerencias({ S, M, e, G, ideas, notas, plan, setPlan, onCierra, onVer }) {
  const [todas, setTodas] = useState(false), [porGente, setPorGente] = useState(false), sarg = Object.keys(ideas).map(Number)
  const dentro = (g) => suyos(S, e).filter((j) => destino(S, plan, j.id) === g.z && (g.k === 'ataca' || plan.fijo[j.id] || plan.ord[j.id] === g.z))
  const quita = (g) => { const ord = { ...plan.ord }, fijo = { ...plan.fijo }, ap = { ...plan.ap }; for (const j of dentro(g)) { delete ord[j.id]; delete fijo[j.id] } delete ap[g.z]; setPlan({ ...plan, ord, fijo, ap }) }
  const si = (g) => { sfx.good(); const p = acepta(S, M, plan, e, g); if (p === plan || (g.k === 'ataca' && !suyos(S, e).some((j) => destino(S, p, j.id) === g.z))) return onVer(g.z, `No queda nadie libre que llegue a pie hasta ${la(M.zonas[g.z])}.`); setPlan(p) }
  return (
    <Hoja titulo="Sugerencias" onCierra={onCierra} pie={<><button className="zo-btn papel" onClick={() => setPorGente(!porGente)}>{porGente ? 'Ver por zona' : 'Ver por persona'}</button><button className="zo-btn" onClick={() => { sfx.star(); setPlan(masVotado(S, M, e, ideas)); onCierra() }}>Hacer lo más votado</button></>}>
      <p>{plural(sarg.length, 'sargento ha opinado', 'sargentos han opinado')}. Al aceptar, van primero quienes lo proponen.</p>
      {porGente ? <ul className="zo-ideas">{sarg.map((j) => <li key={j}><Cara j={S.J[j]} s={44} /><div><b>{S.J[j].name}</b><span>{ideas[j].length ? junta(ideas[j].map((x, k) => (k ? frase(x, S, M, e).replace(/^./, (c) => c.toLowerCase()) : frase(x, S, M, e)))) : 'Lo deja en tus manos'}.</span>{notas[j] && <q>{notas[j]}</q>}</div></li>)}</ul>
        : <ul className="zo-ideas">{(todas ? G : G.slice(0, 5)).map((g) => {
          const van = dentro(g), hay = en(S, g.z, otro(e)).length
          return <li key={`${g.k}${g.z}`} className={van.length ? 'si' : ''}>
            <button className="ver" onClick={() => onVer(g.z)} aria-label={`Ver ${M.zonas[g.z].n} en el mapa`}><Vista z={M.zonas[g.z]} w={62} /></button>
            <div><b>{frase(g, S, M, e)}</b><span className="caras">{g.quien.map((j) => <Cara key={j} j={S.J[j]} s={27} />)}</span><span>{van.length ? `${g.k === 'ataca' ? (van.length > 1 ? 'Van' : 'Va') : van.length > 1 ? 'Defienden' : 'Defiende'} ${junta(van.map(nom))}` : g.k === 'defiende' ? `${en(S, g.z, e).length ? plural(en(S, g.z, e).length, 'defensor', 'defensores') : 'Sin nadie'} ahora` : S.o[g.z] == null ? 'No es de nadie' : hay ? plural(hay, 'rival dentro', 'rivales dentro') : 'Sin rivales dentro'}</span></div>
            {van.length ? <button className="zo-btn papel" onClick={() => quita(g)}>Quitar</button> : <button className="zo-btn" onClick={() => si(g)}>Aceptar</button>}
          </li>
        })}</ul>}
      {!porGente && G.length > 5 && <button className="zo-mas" onClick={() => setTodas(!todas)}>{todas ? 'Ver solo las más votadas' : `Ver ${G.length - 5} más con menos votos`}</button>}
    </Hoja>
  )
}

// ---------- pantalla ----------
// manda: la persona decide por el equipo este turno. ideas: lo que han sugerido los sargentos de tu equipo. revela: { S, planes, batallas, libres, cobro, fin } cuando ya han cerrado los dos
export default function Zonas({ S, M, T, yo, plan, setPlan, manda, ideas, notas = {}, mias, setMias, rival, revela, onCierra, onEnvia, onEquipos }) {
  const [fase, setFase] = useState(0), [sel, setSel] = useState(null), [ficha, setFicha] = useState(null), [i, setI] = useState(-1), [hoja, setHoja] = useState(null), [foco, setFoco] = useState(null), [nota, setNota] = useState('')
  const mio = S.J[yo].eq, jefe = lider(S, mio)
  useEffect(() => { setFoco(revela ? { todo: 1 } : S.turno > 1 ? { casa: 1 } : null) }, [S.turno, !revela])
  useEffect(() => { setFase(0); setSel(null); setFicha(null); setI(-1); setNota('') }, [S.turno, manda, !revela])
  const A = useMemo(() => ataques(S, plan, mio), [S, plan]), prob = useMemo(() => Object.fromEntries(Object.entries(A).map(([z, l]) => [z, opciones(S, M, +z, l, plan.ap[z] || {}, 500)])), [A])
  const G = useMemo(() => agrupa(ideas), [ideas]), g = gasto(S, M, plan), queda = (r) => S.rec[mio][r] - g[r]
  const activa = !revela, plan0 = manda && activa
  const letreros = plan0 ? Object.fromEntries(Object.entries(prob).map(([z, p]) => [z, S.o[z] == null ? { txt: 'Libre', tono: 'si' } : { txt: pc(p), tono: p >= 0.7 ? 'si' : p >= 0.45 ? 'ya' : 'mal' }])) : {}
  const globos = activa && fase === 0 ? Object.fromEntries((manda ? G.filter((x) => !suyos(S, mio).some((j) => plan.ord[j.id] === x.z)).slice(0, 5) : agrupa({ ...ideas, [yo]: mias })).map((x) => [x.z, { n: x.quien.length }])) : {}

  function va(z) {
    const D = destinos(S, M, sel), ord = { ...plan.ord }, fijo = { ...plan.fijo }; delete ord[sel]; delete fijo[sel]
    if (!D[z]) return setFicha({ txt: 'La casa del otro equipo no se toca.' })
    if (D[z] === 'bus' && S.rec[mio].transporte - enBus(S, M, ord) <= 0) return setFicha({ txt: `Está lejos. Para llegar hasta ${la(M.zonas[z])} hace falta transporte.` })
    if (z !== S.pos[sel]) ord[sel] = z; else fijo[sel] = 1
    const nuevo = { ...plan, ord, fijo }
    if (M.zonas[z].base == null && suyos(S, mio).filter((j) => destino(S, nuevo, j.id) === z).length > CABEN) return setFicha({ txt: `En ${la(M.zonas[z])} ya hay ${CABEN}, que es lo que cabe.` })
    pon(nuevo); sfx.flip(); setSel(null); setFicha(null)
  }
  const pon = (p) => { const at = ataques(S, p, mio); setPlan({ ...p, ap: Object.fromEntries(Object.entries(p.ap).filter(([k]) => at[k])) }) }
  function coge(j) {
    if (!activa) return
    if (plan0 && fase === 0 && j.eq === mio) { sfx.tap(); setFicha(null); return setSel(sel === j.id ? null : j.id) }
    zona(S.pos[j.id])
  }
  function zona(z) {
    if (!activa) return
    if (plan0 && fase === 0 && sel != null) return va(z)
    if (plan0 && fase === 1 && S.o[z] === mio && M.zonas[z].base == null) {
      const ya = plan.acero.includes(z)
      if (!ya && queda('acero') <= 0) return setFicha({ txt: 'No os queda acero. Vuestra casa da uno cada turno.' })
      sfx.tap(); setFicha(null); return setPlan({ ...plan, acero: ya ? plan.acero.filter((k) => k !== z) : [...plan.acero, z] })
    }
    setFicha(ficha?.z === z ? null : { z })
  }
  const suma = (z) => { const p = manda1(S, M, plan, mio, z, ideas ? G.find((x) => x.z === z)?.quien : []); if (!p) return setFicha({ z, txt: suyos(S, mio).filter((j) => destino(S, plan, j.id) === z).length >= CABEN ? `Caben ${CABEN} como mucho.` : 'No queda nadie libre que llegue a pie.' }); sfx.flip(); setFicha({ z }); pon(p) }
  const resta = (z) => { const j = suyos(S, mio).filter((j) => plan.ord[j.id] === z).at(-1); if (!j) return; const ord = { ...plan.ord }; delete ord[j.id]; sfx.tap(); setFicha({ z }); pon({ ...plan, ord }) }
  const apoya = (z, r) => { const on = plan.ap[z]?.[r], ap = { ...plan.ap }; if (on) delete ap[z]; else { if (queda(r) <= 0) return; ap[z] = { [r]: 1 } } sfx.tap(); setPlan({ ...plan, ap }) }
  const opina = (z, k) => { const ya = mias.some((x) => x.z === z && x.k === k); if (!ya && mias.length >= IDEAS) return setFicha({ z, txt: `Puedes mandar ${IDEAS} ideas por turno. Quita una.` }); sfx.tap(); setMias(ya ? mias.filter((x) => x.z !== z) : [...mias.filter((x) => x.z !== z), { z, k }]); setFicha(null) }

  const F = ficha?.z != null ? M.zonas[ficha.z] : null, q = sel != null ? S.J[sel] : null, b = revela && i >= 0 && revela.batallas[i], batallasZ = plan0 && fase === 1
  const datos = F && (F.base != null ? 'No se puede conquistar. Aquí vuelve quien pierde.' : `${plural(F.v, 'punto', 'puntos')} por turno y ${NOMBRE[F.t].toLowerCase()}. ${S.o[ficha.z] == null ? 'No es de nadie: si vais solos, es vuestra sin tirar.' : `Es de ${LOS[S.o[ficha.z]]} y defiende con ${BARRIO + en(S, ficha.z, S.o[ficha.z]).length} dados.`}`)
  return (
    <div className="zo">
      <header className="zo-marca">
        {[0, 1].map((e) => <div key={e} className={`e${e}`}><h2>{EQ[e]}</h2><b>{S.pts[e]}</b><small>{plural(zonasDe(S, M, e), 'zona', 'zonas')}</small>{activa && <em className={e === mio || rival ? '' : 'no'}>{e === mio ? 'Tu equipo' : rival ? 'Plan cerrado' : 'Planeando'}</em>}</div>)}
        <button onClick={onEquipos} aria-label="Equipos y opciones del ensayo"><small>Turno</small><b>{S.turno}</b></button>
      </header>

      <Tablero S={revela && !b && i >= 0 ? revela.fin : S} M={M} T={T} mio={mio} planes={revela ? (i < 0 ? revela.planes : [null, null]) : mio ? [null, plan0 ? plan : null] : [plan0 ? plan : null, null]} sel={sel} onZona={zona} onCara={coge} jefes={activa ? [jefe.id] : []} letreros={letreros} ideas={globos} marca={ficha?.z} foco={foco} puede={batallasZ && queda('acero') > 0 ? (z) => S.o[z] === mio && M.zonas[z].base == null : null} />

      <div className="zo-panel">
        <div className="zo-rec">{RECURSOS.map((r) => <span key={r} className={queda(r) ? '' : 'cero'} title={NOMBRE[r]}><Ico k={r} s={21} /><b aria-label={NOMBRE[r]}>{plan0 ? queda(r) : S.rec[mio][r]}</b></span>)}<button onClick={() => setHoja('libro')}>Libro</button></div>

        {revela ? <div className="zo-tira"><p><b>Se descubren los planes.</b> {revela.aviso ? `${revela.aviso} ` : ''}{revela.batallas.length ? `Hay ${plural(revela.batallas.length, 'batalla', 'batallas')}` : 'No hay batallas'}{revela.libres.length ? ` y ${plural(revela.libres.length, 'zona se toma', 'zonas se toman')} sin pelea.` : '.'}</p></div>
          : F ? <div className="zo-tira zona"><Vista z={F} w={58} /><p><b>{F.n}</b> {ficha.txt || datos}</p>
            {F.base == null && plan0 && fase === 0 ? <div className="pasos"><button onClick={() => resta(ficha.z)} disabled={!suyos(S, mio).some((j) => plan.ord[j.id] === ficha.z)} aria-label="Quitar a alguien">−</button><b>{suyos(S, mio).filter((j) => destino(S, plan, j.id) === ficha.z).length}</b><button onClick={() => suma(ficha.z)} aria-label="Mandar a alguien">+</button></div>
              : F.base == null && !manda ? <button className="zo-btn" onClick={() => opina(ficha.z, S.o[ficha.z] === mio ? 'defiende' : 'ataca')}>{mias.some((x) => x.z === ficha.z) ? 'Quitar' : hace(S, ficha.z, mio)}</button>
              : <button className="zo-btn papel" onClick={() => setFicha(null)}>Vale</button>}</div>
          : <div className="zo-tira"><p>{ficha?.txt ? ficha.txt : q ? <><b>{nom(q)}.</b> {PODER[q.pod]}. Toca la zona a la que va.</> : fase === 1 ? <>Un recurso por batalla. Para poner <b>acero</b> (+{ACERO} al defender), toca una zona vuestra en el mapa.</> : manda ? <><b>Eres el líder.</b> Mira las sugerencias, o toca a alguien y luego una zona. Quien no se mueve, defiende.</> : <><b>Manda {nom(jefe)} y tú eres sargento.</b> Toca zonas del mapa y dile qué harías.</>}</p></div>}

        {activa && manda && fase === 0 && <ul className="zo-gente">{suyos(S, mio).map((j) => { const z = destino(S, plan, j.id), m = z === S.pos[j.id] ? (z === M.base[mio] ? 'c' : 'q') : S.o[z] === mio ? 'v' : 'a'; return <li key={j.id}><button className={sel === j.id ? 'sel' : ''} onClick={() => coge(j)} aria-label={`${j.name}: ${m === 'c' ? 'en casa' : m === 'q' ? 'se queda' : `va a ${M.zonas[z].n}`}`}><Cara j={j} s={37} jefe={j.id === jefe.id} /><i className={m}><svg viewBox="0 0 16 16"><path d={{ c: 'M2 8l6 -5.500l6 5.500h-1.500v5.500h-9v-5.500z', q: 'M8 1.500l5.500 2v4.500q0 4.500 -5.500 6.500q-5.500 -2 -5.500 -6.500v-4.500z', v: 'M2 6.500h6v-3.500l6 5l-6 5v-3.500h-6z', a: 'M13.500 1.500l1 1l-7.500 8l1.500 1.500l-1.500 1.500l-2 -2l-2.500 2.500l-1 -1l2.500 -2.500l-2 -2l1.500 -1.500l1.500 1.500z' }[m]} /></svg></i><small>{nom(j)}</small></button></li> })}</ul>}

        {activa && !manda && <div className="zo-mias">{Array.from({ length: IDEAS }, (_, k) => mias[k] ? <button key={k} onClick={() => opina(mias[k].z, mias[k].k)} aria-label={`Quitar: ${frase(mias[k], S, M, mio)}`}><Vista z={M.zonas[mias[k].z]} w={38} /><span>{frase(mias[k], S, M, mio)}</span></button> : <span key={k} className="hueco">Idea {k + 1}</span>)}<input id="zo-nota" value={nota} maxLength={80} onChange={(e) => setNota(e.target.value)} placeholder="Un mensaje para el líder, si quieres" aria-label="Mensaje para el líder" /></div>}

        {batallasZ && <div className="zo-ataques">
          {Object.entries(A).filter(([z]) => S.o[z] != null).map(([z, l]) => <section key={z}><h4><button onClick={() => setFoco({ z: +z, zoom: 1.6 })}>{M.zonas[z].n}</button><small>{plural(l.length + (plan.ap[z]?.alcohol ? 1 : 0), 'dado', 'dados')} contra {BARRIO + en(S, +z, S.o[z]).length}</small><b className={letreros[z]?.tono}>{pc(prob[z])}</b></h4><div>{APOYOS.map((r) => <button key={r} className={plan.ap[z]?.[r] ? 'on' : ''} disabled={!plan.ap[z]?.[r] && queda(r) <= 0} aria-pressed={!!plan.ap[z]?.[r]} onClick={() => apoya(z, r)}><Ico k={r} s={22} /><span>{NOMBRE[r]}<small>{HACE[r]}</small></span></button>)}</div></section>)}
          {!Object.keys(A).some((z) => S.o[z] != null) && <p>Este turno no atacáis ninguna zona rival. Podéis guardar los recursos.</p>}
          {plan.acero.length > 0 && <p><b>Acero en</b> {junta(plan.acero.map((z) => la(M.zonas[z])))}.</p>}
        </div>}

        <div className="zo-pie">
          {revela ? <button className="zo-btn" onClick={() => { sfx.go(); setI(0) }}>{revela.batallas.length ? 'A las batallas' : 'Ver cómo queda'}</button>
            : !manda ? <button className="zo-btn" disabled={!mias.length} onClick={() => { sfx.go(); onEnvia(mias, nota.trim()) }}>Enviar al líder</button>
            : fase === 0 ? <><button className="zo-btn papel" onClick={() => { setSel(null); setFicha(null); setHoja('ideas') }}>Sugerencias <i>{G.length}</i></button><button className="zo-btn" onClick={() => { sfx.go(); setSel(null); setFicha(null); setFase(1) }}>Elegir recursos</button></>
            : <><button className="zo-btn papel" onClick={() => { setFicha(null); setFase(0) }}>Volver al plan</button><button className="zo-btn" disabled={!!pega(S, M, plan, mio)} onClick={() => { sfx.start(); onCierra(plan) }}>Cerrar el plan</button></>}
        </div>
      </div>

      {hoja === 'ideas' && <Sugerencias S={S} M={M} e={mio} G={G} ideas={ideas} notas={notas} plan={plan} setPlan={pon} onCierra={() => setHoja(null)} onVer={(z, txt) => { setHoja(null); setFicha({ z, txt }); setFoco({ z, zoom: 1.6 }) }} />}
      {hoja === 'libro' && <Libro T={T} onCierra={() => setHoja(null)} />}
      {b && <Batalla key={`${S.turno}-${i}`} S={S} M={M} b={b} mio={mio} n={i + 1} de={revela.batallas.length} onSigue={() => setI(i + 1)} />}
      {revela && i >= revela.batallas.length && <Cierre S={S} M={M} r={revela} mio={mio} />}
    </div>
  )
}

function Cierre({ S, M, r, mio }) {
  const ganadas = (e) => M.zonas.map((_, z) => z).filter((z) => r.fin.o[z] === e && S.o[z] !== e), perdidas = M.zonas.map((_, z) => z).filter((z) => S.o[z] === mio && r.fin.o[z] !== mio), n = (l) => junta(l.map((z) => la(M.zonas[z])))
  const rec = Object.entries(r.cobro[mio].rec).map(([k, v]) => <span key={k}><Ico k={k} s={22} />+{v}</span>)
  return (
    <div className="zo-velo"><div className="zo-carta cierre" role="dialog" aria-label="Fin del turno">
      <h3>Fin del turno {S.turno}</h3>
      <div className="tanteo">{[0, 1].map((e) => <div key={e} className={`e${e}`}><small>{EQ[e]}</small><b>{r.fin.pts[e]}</b><span>+{r.fin.pts[e] - S.pts[e] - r.cobro[e].pts} por capturas</span><span>+{r.cobro[e].pts} por mantener {plural(r.cobro[e].zonas, 'zona', 'zonas')}</span></div>)}</div>
      <p>{ganadas(mio).length ? `Os quedáis con ${n(ganadas(mio))}.` : 'Este turno no habéis ganado ninguna zona.'}{perdidas.length ? ` Perdéis ${n(perdidas)}.` : ' Y no perdéis ninguna.'}</p>
      {rec.length > 0 && <p className="gana">{rec}</p>}
      <div className="zo-pie">{r.botones.map((x, k) => <button key={k} className={`zo-btn ${k ? '' : ''}${x.papel ? 'papel' : ''}`} onClick={x.fn}>{x.txt}</button>)}</div>
      <small>{r.pie}</small>
    </div></div>
  )
}
