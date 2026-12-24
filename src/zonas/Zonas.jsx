import { useEffect, useMemo, useState } from 'react'
import { faceSrc } from '../caras'
import { corto } from '../casino'
import { fanfarria } from '../fanfarria'
import { sfx, synth } from '../games/sfx'
import { REFUERZO, dibujo, icono } from './arte'
import { H, W } from './mapa'
import { APOYOS, CABEN, CAPTURA, MURO, PODER, RECURSOS, ataques, destino, destinos, en, enBus, gasto, lider, opciones, pega, planVacio, suyos } from './reglas'
import './zonas.css'

export const NOMBRE = { comida: 'Comida', alcohol: 'Alcohol', energia: 'Energía', material: 'Material', transporte: 'Transporte' }
const HACE = { comida: '+1 a cada dado', alcohol: 'un dado más, con riesgo', energia: 'repite el peor dado' }
const pc = (x) => `${Math.max(1, Math.min(99, Math.round(x * 100)))} %`
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`
export const la = (z) => (z.a ? `${z.a} ${z.n}` : z.n) // «el Metro»
const LOS = ['las niñas', 'los niños'], Los = ['Las niñas', 'Los niños']
export const Ico = ({ k, s = 20 }) => <svg className="zo-ico" width={s} height={s} viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: icono(k) }} />
const src = (j, mood = 'idle') => (j.extra ? REFUERZO[j.extra] : faceSrc(j.name, mood))
const nom = (j) => (j.extra === 'muneco' ? 'Muñeco' : corto(j.name))
export const Cara = ({ j, s = 38, mood, jefe }) => <span className={`zo-cara e${j.eq}`} style={{ width: s, height: s }}><i><img src={src(j, mood)} alt="" draggable={false} /></i>{jefe && <Corona />}</span>
const Corona = () => <svg className="zo-corona" viewBox="0 0 24 16" aria-hidden="true"><path d="M2 14L1 3l6 4l5 -6l5 6l6 -4l-1 11z" fill="#ffd21f" stroke="#7a4b05" strokeWidth="1.600" strokeLinejoin="round" /></svg>

// ---------- mapa ----------
function Ficha({ j, x, y, r, jefe, sel, onClick }) {
  return (
    <g transform={`translate(${x} ${y})`} className={`zo-ficha ${sel ? 'sel' : ''}`} onClick={onClick}>
      <circle r={r + 1.8} className="aro" /><circle r={r} className="fondo" />
      <image href={src(j)} x={-r * 1.12} y={-r * 1.06} width={r * 2.24} height={r * 2.24} clipPath="url(#zo-r)" style={{ '--r': r }} />
      {jefe && <path transform={`translate(-7 ${-r - 9}) scale(.6)`} d="M2 14L1 3l6 4l5 -6l5 6l6 -4l-1 11z" fill="#ffd21f" stroke="#7a4b05" strokeWidth="1.800" strokeLinejoin="round" />}
    </g>
  )
}

function Mapa({ S, M, plan, sel, mia, onZona, onCara, fase, prob, jefe, muros }) {
  const D = sel != null ? destinos(S, M, sel) : null, bus = sel != null && (S.rec[S.eq].transporte - enBus(S, M, { ...plan.ord, [sel]: S.pos[sel] })) > 0
  const flechas = {}
  if (mia) for (const j of suyos(S, S.eq)) { const a = S.pos[j.id], b = destino(S, plan, j.id); if (a !== b) (flechas[`${a}-${b}`] ||= { a, b, n: 0, bus: 0 }).n++, flechas[`${a}-${b}`].bus |= destinos(S, M, j.id)[b] === 'bus' }
  const R = 10.5
  return (
    <svg className="zo-mapa" viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Mapa de zonas">
      <defs><clipPath id="zo-r"><circle r={R} /></clipPath></defs>
      <g transform="translate(0 5)">{M.d.map((d, i) => <path key={i} d={d} className="canto" />)}</g>
      {M.d.map((d, i) => {
        const z = M.zonas[i], puede = D ? D[i] && (D[i] === 'pie' || bus) : muros ? S.o[i] === S.eq && !S.muro[i] && z.base == null : true
        return <path key={i} d={d} className={`zona e${S.o[i] ?? 'x'} ${z.base != null ? 'casa' : ''} ${puede ? (D || muros ? 'puede' : '') : 'no'}`} onClick={() => onZona(i)} role="button" aria-label={z.n} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && onZona(i)} />
      })}
      {Object.values(flechas).map((f) => {
        const A = M.zonas[f.a], B = M.zonas[f.b], x1 = A.x, y1 = A.y + 4, x2 = B.x, y2 = B.y - 6, dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1, cx = (x1 + x2) / 2 - (dy / l) * l * 0.16, cy = (y1 + y2) / 2 + (dx / l) * l * 0.16
        const ex = x2 - ((x2 - cx) / Math.hypot(x2 - cx, y2 - cy)) * 40, ey = y2 - ((y2 - cy) / Math.hypot(x2 - cx, y2 - cy)) * 34, ang = (Math.atan2(y2 - cy, x2 - cx) * 180) / Math.PI, d = `M${x1} ${y1}Q${cx} ${cy} ${ex} ${ey}`
        return <g key={`${f.a}-${f.b}`} className={`flecha ${S.o[f.b] === S.eq ? 'va' : 'ataca'} ${f.bus ? 'bus' : ''}`}><path d={d} className="b" style={{ strokeWidth: 6 + f.n * 1.5 }} /><path d={d} className="f" style={{ strokeWidth: 2.500 + f.n * 1.5 }} /><path transform={`translate(${ex} ${ey}) rotate(${ang})`} d="M-4 -9L12 0L-4 9z" className="p" /></g>
      })}
      {M.zonas.map((z, i) => {
        const g = en(S, i), n = g.length, paso = n > 1 ? Math.min(23, 106 / (n - 1)) : 0, no = D && !(D[i] && (D[i] === 'pie' || bus)), muro = S.muro[i] || plan.muros.includes(i)
        return (
          <g key={i} transform={`translate(${z.x} ${z.y})`} className={no ? 'apaga' : ''}>
            <g className="paso" onClick={() => onZona(i)}>
              <g transform="translate(-28 -45) scale(.94)" dangerouslySetInnerHTML={{ __html: dibujo(z.d) }} />
              {muro && <g transform="translate(-30 -8)">{[0, 1, 2, 3, 4, 5].map((k) => <rect key={k} x={k * 10} y="0" width="9.500" height="6" rx="1" className="ladrillo" />)}{[0, 1, 2].map((k) => <rect key={k} x={2.500 + k * 20} y="-5.500" width="14" height="5.500" rx="1" className="ladrillo" />)}</g>}
              {z.t && <g transform="translate(-48 -40)"><rect width="18" height="18" rx="5" className="chapa" /><svg x="2" y="2" width="14" height="14" viewBox="0 0 24 24" dangerouslySetInnerHTML={{ __html: icono(z.t) }} /></g>}
              {z.v && <g transform="translate(40 -31)"><circle r="9" className={z.v > 1 ? 'coin gorda' : 'coin'} /><text y="4" className="val">{z.v}</text></g>}
              <text y="9" className="nombre">{z.n}</text>
            </g>
            {g.map((j, k) => <Ficha key={j.id} j={j} x={(k - (n - 1) / 2) * paso} y={25} r={R} jefe={jefe === j.id} sel={sel === j.id} onClick={() => onCara(j)} />)}
          </g>
        )
      })}
      {Object.entries(prob).map(([z, p]) => <g key={z} transform={`translate(${M.zonas[z].x} ${M.zonas[z].y - 44})`} className="pill" onClick={() => onZona(+z)}><rect x="-25" y="-10" width="50" height="19" rx="9.500" className={p >= 0.7 ? 'si' : p >= 0.45 ? 'ya' : 'mal'} /><text y="4.500">{pc(p)}</text></g>)}
    </svg>
  )
}

// ---------- dados ----------
const GIRO = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] }
const PUNTOS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }
function Dado({ n, eq, k = 0, listo, nulo }) {
  const [x, y] = GIRO[n]
  return (
    <span className={`zo-dado e${eq ?? 'x'} ${nulo ? 'nulo' : ''}`} role="img" aria-label={`Dado: ${n}`}>
      <span className="cubo" style={{ transform: listo ? `rotateX(${x + 720}deg) rotateY(${y + 720}deg)` : `rotateX(${k * 70}deg) rotateY(${k * 110 + 40}deg)`, transitionDelay: `${k * 0.09}s` }}>
        {[1, 2, 3, 4, 5, 6].map((c) => <span key={c} className={`l l${c}`}>{Array.from({ length: 9 }, (_, i) => <i key={i} className={PUNTOS[c].includes(i) ? 'on' : ''} />)}</span>)}
      </span>
    </span>
  )
}
function Tirada({ S, t, eq, k, listo }) {
  const j = t.j != null ? S.J[t.j] : null
  const nota = t.pedo ? 'va pedo, no cuenta' : t.energia != null && t.energia !== t.d ? `repite: era un ${t.energia}` : t.antes ? (j.pod === 'repite' ? 'repite: era un 1' : `sube a 3: era un ${t.antes}`) : j ? nom(j) : t.copa ? 'La copa' : 'El barrio'
  return (
    <li>
      {j ? <Cara j={j} s={34} /> : <span className="zo-cara nadie" style={{ width: 34, height: 34 }}>{t.copa ? <Ico k="alcohol" s={24} /> : <svg viewBox="0 0 60 46" width="28" dangerouslySetInnerHTML={{ __html: dibujo('base') }} />}</span>}
      <Dado n={t.d} eq={eq} k={k} listo={listo} nulo={t.pedo} />
      <b className={listo === 2 && t.mas ? 'mas' : 'mas no'}>{t.mas ? `+${t.mas}` : ''}</b>
      <small>{listo === 2 ? nota : j ? nom(j) : t.copa ? 'La copa' : 'El barrio'}</small>
    </li>
  )
}
function Batalla({ S, M, T, b, yo, n, de, onSigue }) {
  const [listo, setListo] = useState(0) // 0 sin tirar, 1 rodando, 2 contado
  const mio = S.J[yo].eq, z = M.zonas[b.z], bien = b.gana === (b.eq === mio)
  useEffect(() => {
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches
    const a = setTimeout(() => { setListo(1); for (let i = 0; i < 6; i++) synth.noise(0.03, 0.1, 2600, 900, i * 0.1) }, quieto ? 0 : 500), c = setTimeout(() => { setListo(2); if (bien) fanfarria.tachan(false); else sfx.bad() }, quieto ? 30 : 2300)
    return () => { clearTimeout(a); clearTimeout(c) }
  }, [])
  const dice = b.gana ? `¡${Los[b.eq]} conquistan ${la(z)}!` : b.dueno == null ? `El barrio aguanta en ${la(z)}` : `${Los[b.dueno]} aguantan en ${la(z)}`
  return (
    <div className="zo-velo" onClick={() => (listo === 2 ? onSigue() : setListo(2))}>
      <div className="zo-batalla" role="dialog" aria-label={`Batalla en ${z.n}`}>
        <header><svg viewBox="0 0 60 46" dangerouslySetInnerHTML={{ __html: dibujo(z.d) }} /><div><h3>{z.n}</h3><small>Batalla {n} de {de}</small></div></header>
        <div className="lados">
          <section className={`e${b.eq}`}><h4>Atacan {LOS[b.eq]}</h4><ul>{b.A.map((t, i) => <Tirada key={i} S={S} t={t} eq={b.eq} k={i} listo={listo} />)}</ul>
            <p>{APOYOS.filter((r) => b.ap[r]).map((r) => <span key={r} className="zo-chapa"><Ico k={r} s={16} />{NOMBRE[r]}</span>)}</p></section>
          <section className={`e${b.dueno ?? 'x'}`}><h4>{b.dueno == null ? 'Defiende el barrio' : `Defienden ${LOS[b.dueno]}`}</h4><ul>{b.D.map((t, i) => <Tirada key={i} S={S} t={t} eq={b.dueno} k={i} listo={listo} />)}</ul>
            <p>{b.muro > 0 && <span className="zo-chapa"><Ico k="material" s={16} />Muralla +{b.muro}</span>}</p></section>
        </div>
        <div className={`totales ${listo === 2 ? 've' : ''}`}><b className={`e${b.eq} ${b.gana ? 'gana' : ''}`}>{b.ta}</b><span>{b.ta === b.td ? 'empate' : 'contra'}</span><b className={`e${b.dueno ?? 'x'} ${b.gana ? '' : 'gana'}`}>{b.td}</b></div>
        <div className={`fallo ${listo === 2 ? 've' : ''} ${bien ? 'bien' : 'mal'}`}>
          <h3>{dice}</h3>
          <p>{b.gana ? `${CAPTURA} puntos por la captura.${b.dueno != null && b.D.length > 1 ? b.refugio != null ? ` Quien defendía se refugia en ${la(M.zonas[b.refugio])}.` : ' Quien defendía vuelve a casa.' : ''}` : b.vuelven ? 'Quien atacaba vuelve a donde estaba.' : 'Quien atacaba se vuelve a casa.'}</p>
        </div>
        <button className="zo-btn" disabled={listo < 2} onClick={(e) => { e.stopPropagation(); onSigue() }}>{n < de ? 'Siguiente batalla' : 'Ver cómo queda'}</button>
      </div>
    </div>
  )
}

// ---------- pantalla ----------
// pasa: { batallas, S, titulo, lineas, boton, visto } cuando hay algo que contar; manda: si puede decidir por todos
export default function Zonas({ S, M, T, yo, plan, setPlan, manda, pasa, onLanza, onMenu, onAyuda }) {
  const [fase, setFase] = useState(0), [sel, setSel] = useState(null), [ficha, setFicha] = useState(null), [i, setI] = useState(0)
  const mio = S.J[yo].eq, toca = S.eq === mio, jefe = lider(S, mio).id
  useEffect(() => { setI(0); setFase(0); setSel(null); setFicha(null) }, [S.turno])
  useEffect(() => { setI(0) }, [pasa])
  const A = useMemo(() => (toca ? ataques(S, plan) : {}), [S, plan, toca])
  const prob = useMemo(() => Object.fromEntries(Object.entries(A).map(([z, l]) => [z, opciones(S, +z, l, plan.ap[z] || {}, 600)])), [A])
  const g = toca ? gasto(S, M, plan) : null, queda = (r) => S.rec[mio][r] - (g?.[r] || 0)
  const zonas = [0, 1].map((e) => S.o.filter((o, k) => o === e && M.zonas[k].base == null).length)

  function coge(j) { if (!toca || fase || j.eq !== mio) return toca && fase === 0 && sel != null ? va(S.pos[j.id]) : setFicha({ z: S.pos[j.id] }); if (!manda && j.id !== yo) return setFicha({ j: j.id, no: 1 }); sfx.tap(); setFicha(null); setSel(sel === j.id ? null : j.id) }
  function va(z) {
    const D = destinos(S, M, sel), ord = { ...plan.ord }; delete ord[sel]
    if (!D[z]) return setFicha({ txt: 'La casa del otro equipo no se toca.' })
    if (D[z] === 'bus' && S.rec[mio].transporte - enBus(S, M, ord) <= 0) return setFicha({ txt: `Está lejos. Para llegar hasta ${la(M.zonas[z])} hace falta transporte.` })
    if (z !== S.pos[sel]) ord[sel] = z
    const nuevo = { ...plan, ord }
    if (M.zonas[z].base == null && suyos(S, mio).filter((j) => destino(S, nuevo, j.id) === z).length > CABEN) return setFicha({ txt: `En ${la(M.zonas[z])} ya hay ${CABEN}, que es lo que cabe.` })
    const at = ataques(S, nuevo); nuevo.ap = Object.fromEntries(Object.entries(plan.ap).filter(([k]) => at[k]))
    sfx.flip(); setPlan(nuevo); setSel(null); setFicha(null)
  }
  function zona(z) {
    if (toca && fase === 0 && sel != null) return va(z)
    if (toca && fase === 1 && manda && S.o[z] === mio && M.zonas[z].base == null && !S.muro[z]) {
      const ya = plan.muros.includes(z)
      if (!ya && queda('material') <= 0) return setFicha({ txt: 'No os queda material para otra muralla.' })
      sfx.tap(); setFicha(null); return setPlan({ ...plan, muros: ya ? plan.muros.filter((k) => k !== z) : [...plan.muros, z] })
    }
    setFicha(ficha?.z === z ? null : { z })
  }
  const apoya = (z, r) => { const x = { ...plan.ap[z] }; if (x[r]) delete x[r]; else { if (queda(r) <= 0) return; x[r] = 1 } sfx.tap(); const ap = { ...plan.ap, [z]: x }; if (!Object.keys(x).length) delete ap[z]; setPlan({ ...plan, ap }) }

  const b = pasa?.batallas[i], F = ficha?.z != null && M.zonas[ficha.z], quien = sel != null ? S.J[sel] : ficha?.j != null ? S.J[ficha.j] : null
  return (
    <div className="zo">
      <header className="zo-marca">
        <div className="e0"><small>{T.equipos[0]}<em>{plural(zonas[0], 'zona', 'zonas')}</em></small><b>{S.pts[0]}</b></div>
        <button onClick={onMenu} aria-label="Equipos y ensayo"><small>Turno</small><b>{Math.ceil(S.turno / 2)}</b></button>
        <div className="e1"><b>{S.pts[1]}</b><small>{T.equipos[1]}<em>{plural(zonas[1], 'zona', 'zonas')}</em></small></div>
      </header>

      <div className="zo-mesa"><Mapa S={S} M={M} plan={toca ? plan : planVacio()} mia={toca} sel={sel} onZona={zona} onCara={coge} fase={fase} prob={pasa ? {} : prob} jefe={jefe} muros={toca && fase === 1 && manda && queda('material') > 0} /></div>

      <div className="zo-panel">
        <div className="zo-rec" aria-label="Recursos de tu equipo">{RECURSOS.map((r) => <span key={r} className={queda(r) ? '' : 'cero'} title={NOMBRE[r]}><Ico k={r} s={19} /><b>{queda(r)}</b></span>)}<button onClick={onAyuda}>Cómo se juega</button></div>
        {ficha && !quien ? (
          <div className="zo-info">{F ? <><b>{F.n}</b> {F.base != null ? 'No se puede conquistar. Aquí vuelve quien pierde.' : <>{plural(F.v, 'punto', 'puntos')} por turno y {NOMBRE[F.t].toLowerCase()}. {S.o[ficha.z] == null ? 'No es de nadie.' : `Es de ${LOS[S.o[ficha.z]]}.`} Defiende con {plural(1 + (S.o[ficha.z] == null ? 0 : en(S, ficha.z, S.o[ficha.z]).length), 'dado', 'dados')}{S.muro[ficha.z] ? ` y muralla (+${MURO})` : ''}.</>}</> : ficha.txt}<button onClick={() => setFicha(null)} aria-label="Cerrar">Vale</button></div>
        ) : fase === 0 ? (
          <div className="zo-info">{quien ? <><b>{nom(quien)}</b> {ficha?.no ? 'Solo quien manda mueve a los demás. ' : ''}{PODER[quien.pod]}.</> : manda ? Object.keys(plan.ord).length ? 'Las flechas son lo que propone tu equipo. Para cambiarlo, toca a alguien y luego una zona. Quien no se mueve, defiende.' : 'Toca a alguien y luego la zona a la que va. Quien no se mueve, defiende.' : <><b>Manda {nom(S.J[jefe])}.</b> Toca tu cara y propón a dónde ir.</>}</div>
        ) : null}

        {fase === 0 && <ul className="zo-gente">{suyos(S, mio).map((j) => { const z = destino(S, plan, j.id), m = z === S.pos[j.id] ? 'q' : S.o[z] === mio ? 'v' : 'a'; return <li key={j.id}><button className={`${sel === j.id ? 'sel' : ''} ${!manda && j.id !== yo ? 'otro' : ''}`} onClick={() => coge(j)} aria-label={`${j.name}: ${m === 'q' ? 'se queda' : `va a ${M.zonas[z].n}`}`}><Cara j={j} s={36} jefe={j.id === jefe} /><i className={m}><svg viewBox="0 0 16 16"><path d={{ q: 'M8 1.500l5.500 2v4.500q0 4.500 -5.500 6.500q-5.500 -2 -5.500 -6.500v-4.500z', v: 'M2 6.500h6v-3.500l6 5l-6 5v-3.500h-6z', a: 'M13.500 1.500l1 1l-7.500 8l1.500 1.500l-1.500 1.500l-2 -2l-2.500 2.500l-1 -1l2.500 -2.500l-2 -2l1.500 -1.500l1.500 1.500z' }[m]} /></svg></i><small>{nom(j)}</small></button></li> })}</ul>}

        {fase === 1 && <div className="zo-ataques">
          {Object.entries(A).map(([z, l]) => <section key={z}><h4>{M.zonas[z].n}<small>{plural(l.length + (plan.ap[z]?.alcohol ? 1 : 0), 'dado', 'dados')} contra {1 + (S.o[z] == null ? 0 : en(S, +z, S.o[z]).length)}</small><b>{pc(prob[z])}</b></h4><div>{APOYOS.map((r) => <button key={r} className={plan.ap[z]?.[r] ? 'on' : ''} disabled={!plan.ap[z]?.[r] && queda(r) <= 0} aria-pressed={!!plan.ap[z]?.[r]} onClick={() => apoya(z, r)}><Ico k={r} s={20} /><span>{NOMBRE[r]}<small>{HACE[r]}</small></span></button>)}</div></section>)}
          {!Object.keys(A).length && <p>Este turno no atacáis a nadie. Podéis guardar los recursos.</p>}
          <p><Ico k="material" s={18} /> {plan.muros.length ? `Muralla en ${plan.muros.map((z) => la(M.zonas[z])).join(' y ')}.` : queda('material') > 0 ? `Toca una zona vuestra del mapa para ponerle una muralla (+${MURO} al defender).` : 'Sin material para murallas.'}</p>
        </div>}

        <div className="zo-pie">
          {fase === 1 ? <button className="zo-btn flojo" onClick={() => setFase(0)}>Volver al plan</button> : manda && Object.keys(plan.ord).length > 0 && <button className="zo-btn flojo" onClick={() => { sfx.tap(); setSel(null); setPlan(planVacio()) }}>Nadie se mueve</button>}
          {!manda ? <button className="zo-btn" disabled={!toca} onClick={() => onLanza(plan)}>Proponer</button> : fase === 0 ? <button className="zo-btn" disabled={!toca} onClick={() => { sfx.go(); setSel(null); setFicha(null); setFase(1) }}>Elegir recursos</button> : <button className="zo-btn" disabled={!!pega(S, M, plan)} onClick={() => onLanza(plan)}>{Object.keys(A).length ? '¡A la batalla!' : 'Cerrar el turno'}</button>}
        </div>
      </div>

      {b && <Batalla key={`${S.turno}-${i}-${pasa.id}`} S={pasa.S} M={M} T={T} b={b} yo={yo} n={i + 1} de={pasa.batallas.length} onSigue={() => setI(i + 1)} />}
      {pasa && !b && <div className="zo-velo"><div className="zo-batalla cierre" role="dialog" aria-label={pasa.titulo}><h3>{pasa.titulo}</h3>{pasa.lineas.map((l, k) => <p key={k}>{l}</p>)}<div className="tanteo"><b className="e0"><small>{T.equipos[0]}</small>{pasa.pts[0]}</b><b className="e1"><small>{T.equipos[1]}</small>{pasa.pts[1]}</b></div><button className="zo-btn" onClick={pasa.visto}>{pasa.boton}</button>{pasa.nota && <small>{pasa.nota}</small>}</div></div>}
    </div>
  )
}
