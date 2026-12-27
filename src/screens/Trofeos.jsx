import { useEffect, useState } from 'react'
import { Avatar, Muneco, faceSrc } from '../caras'
import { Titulo, MuteBtn } from '../games/portada'
import Confeti from '../confeti'
import { fanfarria } from '../fanfarria'
import { ask, notify, useOcupado } from '../ui'
import { CATS, STARS, closest, fresh, howTo, tierName, trophies } from '../trofeos'
import { medals } from './Medallas'
import Compartir from './Compartir'
import { vitrinaImage } from './vitrinaImagen'
import { CAJA, TAPA, trofeoSrc } from './trofeoArt'
import './trofeos.css'

const first = (name) => name.split(' ')[0]

export function Trofeo({ t, size = 84, label = false }) {
  return (
    <span className={`tr ${t.tier ? `t${t.tier}` : 'off'}`} style={{ width: size, height: size * 1.18 }} role={label ? 'img' : undefined} aria-label={label ? t.name : undefined} title={label ? t.name : undefined} aria-hidden={label ? undefined : true}>
      <img src={trofeoSrc(t.tier, t.cat)} alt="" draggable={false} />
      <i style={{ fontSize: size * 0.34 }}>{t.secret && !t.tier ? '?' : t.icon}</i>
    </span>
  )
}

// Trofeos de todo el grupo. Se recalculan al abrir, al cambiar de pestaña y al acabar una partida.
// Si el servidor no los da (sin conexión…), devuelve null y la app sigue igual, sin trofeos.
export function useTrofeos(A, key) {
  const [all, setAll] = useState(null)
  useEffect(() => { setAll(null) }, [A])
  useEffect(() => {
    if (!A) return
    let alive = true
    const load = () => {
      if (document.visibilityState !== 'visible') return
      Promise.all([A.board(60000), A.trophyStats(60000)]).then(([b, st]) => { if (alive && st?.players) setAll(trophies(b, st)) }).catch(() => {})
    }
    load()
    const i = setInterval(load, 5 * 60000)
    document.addEventListener('visibilitychange', load)
    return () => { alive = false; clearInterval(i); document.removeEventListener('visibilitychange', load) }
  }, [A, key])
  return [all, setAll]
}

const Level = ({ d }) => (
  <div className="tr-level">
    <div className="tr-level-top"><b>Nivel {d.level.n} · {d.level.name}</b><span>⭐ {d.stars}</span></div>
    <div className="tr-bar"><i style={{ width: `${Math.max(4, d.level.pct * 100)}%` }} /></div>
    <small>{d.level.next ? `${d.level.next - d.stars} ⭐ para «${d.level.nextName}»` : 'No se puede subir más. Eres leyenda.'}</small>
  </div>
)

// Vitrina de una persona. me = la mía: puedo presumir y elegir cuál lucir
export function Vitrina({ A, name, emoji, d, me = false, onWear }) {
  const [sel, setSel] = useState(null)
  const [share, setShare] = useState(false)
  const [night, setNight] = useState([]) // medallas graciosas que tiene hoy
  useEffect(() => { let on = true; Promise.all([A.board(), A.medalStats()]).then(([b, s]) => on && setNight(b.days.length ? medals(b, Array.isArray(s) ? s : []).filter((m) => m.who.includes(name)) : [])).catch(() => {}); return () => { on = false } }, [name, A])
  const near = me && closest(d)
  const shown = sel && d.list.find((t) => t.id === sel)
  return (
    <div className="tr-vit">
      <div className="panel center tr-head">
        <div className="tr-id">
          {faceSrc(name) ? <Muneco premio className="tr-face" name={name} /> : <div className="emoji-xl">{emoji}</div>}
          <div><h2>{name} {faceSrc(name) && emoji}</h2><p className="hint">🏅 {d.count} de {d.list.length} trofeos</p></div>
        </div>
        <Level d={d} />
        {near && <p className="tr-near">🔥 Casi lo tienes: <b>{near.name}</b>. {howTo(near)} ({near.v}/{near.next})</p>}
        {night.length > 0 && <div className="tr-night"><small>{me ? 'Tus medallas de esta noche' : 'Medallas de esta noche'}</small>{night.map((m) => <span key={m.title} title={m.why}>{m.icon} {m.title}</span>)}</div>}
        {me && d.count > 0 && <button className="btn primary small" onClick={() => setShare(true)}>📲 Presumir por WhatsApp</button>}
      </div>
      <div className="tr-cab">
        <div className="tr-sign">{me ? 'Mi vitrina' : `La vitrina de ${first(name)}`}</div>
        {CATS.map(([cat, title]) => (
          <section key={cat}>
            <h3>{title}</h3>
            <div className="tr-grid">
              {d.list.filter((t) => t.cat === cat).map((t) => (
                <button key={t.id} className="tr-cell" onClick={() => setSel(t.id)}>
                  <Trofeo t={t} />
                  <span className="tr-shelf" />
                  <b>{t.secret && !t.tier ? '???' : t.name}</b>
                  <small>{t.secret ? (t.tier ? 'Secreto' : 'Hay una pista') : t.own || t.goals.length === 1 ? (t.tier ? tierName(t).replace('Trofeo de ', '').replace(/^./, (c) => c.toUpperCase()) : 'Pendiente') : t.next ? `${t.v}/${t.next}` : '¡Completo!'}</small>
                </button>
              ))}
              {Array.from({ length: (3 - (d.list.filter((t) => t.cat === cat).length % 3)) % 3 }, (_, i) => <div key={i} className="tr-cell" aria-hidden="true"><span className="tr-hueco" /><span className="tr-shelf" /></div>)}
            </div>
          </section>
        ))}
      </div>
      {shown && <Detalle A={A} t={shown} d={d} me={me} name={name} onWear={onWear} onClose={() => setSel(null)} />}
      {share && <Compartir make={() => vitrinaImage(name, emoji, d)} alt={`La vitrina de ${name}`} file={`trofeos-${first(name).toLowerCase()}.png`} onClose={() => setShare(false)} />}
    </div>
  )
}

const brag = (t) => (t.secret ? `🤫 ¡He descubierto un trofeo secreto: «${t.name}» ${t.icon}! ¿Alguien más lo tiene?` : `🏅 ¡Tengo «${t.name}» ${t.icon}${t.goals.length > 1 ? ` de ${['', 'bronce', 'plata', 'oro'][t.tier]}` : ''}!${t.now ? ` ${t.now(t.v)}.` : ''} ¿Quién lo mejora?`)
async function postBrag(A, t) {
  const text = brag(t)
  if (!(await ask(`¿Lo publicamos en el muro? «${text}»`, { ok: 'Publicar' }))) return false
  try { await A.post(text); notify('Ya está en el muro. Que rabien. 😎'); return true } catch (e) { notify(e.message); return false }
}

function Detalle({ A, t, d, me, name, onWear, onClose }) {
  const [busy, setBusy] = useState(false)
  const worn = d.wear?.id === t.id, hidden = t.secret && !t.tier
  async function wear() {
    setBusy(true)
    try { await A.wearTrophy(worn ? null : t.id); onWear?.(worn ? null : t.id) } catch (e) { notify(e.message) } finally { setBusy(false) }
  }
  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal center tr-det" onClick={(e) => e.stopPropagation()}>
        <Trofeo t={t} size={132} />
        <small>{hidden ? 'Trofeo secreto' : tierName(t)}</small>
        <h2>{hidden ? '???' : t.name}</h2>
        {hidden ? <p>Pista: «{t.hint}»</p>
          : t.secret ? <p>{me ? t.what() : 'Es un trofeo secreto: que te cuente cómo lo ganó.'}</p>
            : t.goals.length === 1 ? <p>{t.what()}</p>
              : <ul className="tr-goals">{t.goals.map((g, i) => <li key={g} className={t.v >= g ? 'ok' : ''}><b>{t.v >= g ? '✔' : ''}</b><span>{t.what(g)}</span><em>+{STARS[i + 1] - STARS[i]} ⭐</em></li>)}</ul>}
        {t.now && <p className="hint">{me ? 'Llevas' : `${first(name)} lleva`} {t.now(t.v)}.</p>}
        <div className="row center tr-acts">
          <button className="btn" onClick={onClose}>Cerrar</button>
          {me && t.tier > 0 && <button className="btn" disabled={busy} onClick={wear}>{worn ? 'Dejar de lucirlo' : '✨ Lucirlo'}</button>}
          {me && t.tier > 0 && <button className="btn primary" onClick={() => postBrag(A, t)}>💬 Presumir</button>}
        </div>
        {me && t.tier > 0 && <p className="hint">Si lo luces, sale junto a tu nombre en el ranking y el muro.</p>}
      </div>
    </div>
  )
}

// Clasificación por trofeos, dentro de Ranking
export function TrofeosRanking({ A, all, people, me }) {
  const [open, setOpen] = useState(null)
  if (!all) return <div className="panel center"><div className="emoji-xl">🏅</div><p>No se han podido cargar los trofeos. Inténtalo en un rato.</p></div>
  const rows = people.filter((p) => all[p.name]).map((p) => ({ p, d: all[p.name] })).sort((x, y) => y.d.stars - x.d.stars || y.d.count - x.d.count || x.p.name.localeCompare(y.p.name, 'es'))
  const sel = open && rows.find((r) => r.p.name === open)
  return (
    <>
      <div className="panel">
        <h3>🏅 Quién tiene más trofeos</h3>
        <p className="hint" style={{ marginTop: 0 }}>Las estrellas no dan puntos de la liga. Toca a alguien para ver su vitrina.</p>
        <div className="tr-rows">
          {rows.map(({ p, d }) => (
            <button key={p.id} className={p.name === me.name ? 'me' : ''} onClick={() => setOpen(p.name)}>
              <b className="pos">{d.stars ? 1 + rows.filter((r) => r.d.stars > d.stars).length : '—'}</b>
              <Avatar name={p.name} emoji={p.emoji} size={40} mood={d.stars ? 'happy' : 'idle'} />
              <span><b>{p.name}</b><small>{d.level.name} · {d.count} {d.count === 1 ? 'trofeo' : 'trofeos'}</small></span>
              <span className="tr-best">{d.list.filter((t) => t.tier).sort((x, y) => y.tier - x.tier).slice(0, 3).map((t) => <Trofeo key={t.id} t={t} size={26} />)}</span>
              <em>⭐ {d.stars}</em>
            </button>
          ))}
        </div>
      </div>
      {sel && <div className="tr-full" role="dialog" aria-modal="true"><div className="tr-full-in">
        <button className="btn small tr-back" onClick={() => setOpen(null)}>⬅️ Volver</button>
        <Vitrina A={A} name={sel.p.name} emoji={sel.p.emoji} d={sel.d} />
      </div></div>}
    </>
  )
}

// Resumen en "Hoy": nivel y el trofeo que está más a tiro
export function TrofeosHoy({ d, onOpen }) {
  const t = closest(d) || d.list.find((x) => !x.tier && !x.secret)
  return (
    <button className="panel tr-hoy" onClick={onOpen}>
      {t && <Trofeo t={t} size={46} />}
      <span><b>{d.level.name} · ⭐ {d.stars}</b><small>{t ? `${t.name}: ${howTo(t)[0].toLowerCase()}${howTo(t).slice(1)}${t.now && t.v ? ` (${t.v}/${t.next})` : ''}` : 'Mira tu vitrina'}</small></span>
      <em>Ver</em>
    </button>
  )
}

export function AvisoTrofeos({ list, onOpen }) {
  if (!list.length) return null
  return <button className="tr-new" onClick={onOpen}><img src={TAPA} alt="" /><span><b>{list.length === 1 ? '¡Tienes un trofeo nuevo!' : `¡Tienes ${list.length} trofeos nuevos!`}</b><small>{list.length === 1 ? 'Toca para abrirlo' : 'Toca para abrirlos'}</small></span></button>
}
export const nuevos = (me, all) => (all?.[me.name] ? fresh(me.id, all[me.name]) : [])

// Entrega: cada trofeo nuevo sale de su paquete. A partir del cuarto, el resto sale junto.
export function Entrega({ A, list, onClose }) {
  useOcupado(true)
  const [items] = useState(list)
  const solo = items.length > 4 ? items.slice(0, 3) : items, rest = items.slice(solo.length)
  const [i, setI] = useState(0)
  const [open, setOpen] = useState(false)
  const t = solo[i], bulk = !t, last = i + 1 >= solo.length + (rest.length ? 1 : 0)
  const unwrap = () => { if (!open && !bulk) { setOpen(true); fanfarria.tachan(t.tier === 3) } }
  const next = () => { if (last) return onClose(); setOpen(false); setI(i + 1); if (i + 1 >= solo.length) fanfarria.tachan(true) }
  return (
    <div className="tr-ent" role="dialog" aria-modal="true" onClick={unwrap}>
      <div className="gl-top"><span className="gl-x">{items.length > 1 ? `${Math.min(i + 1, solo.length + 1)} de ${solo.length + (rest.length ? 1 : 0)}` : 'Trofeo nuevo'}</span><MuteBtn className="cv-mute" /></div>
      <div className="tr-stage" key={i}>
        {(open || bulk) && <div className="cv-rays" />}
        {bulk ? <><Titulo text={`Y ${rest.length} más`} /><div className="tr-bulk">{rest.map((x) => <span key={x.id}><Trofeo t={x} size={72} />{x.name}</span>)}</div></>
          : <>
            <div className={`tr-box ${open ? 'open' : ''}`}>
              <img className="caja" src={CAJA} alt="" draggable={false} /><img className="tapa" src={TAPA} alt="" draggable={false} />
              {open && <span className="sale"><Trofeo t={t} size={190} /></span>}
            </div>
            {open ? <div className="tr-txt"><small>{tierName(t)}</small><Titulo text={t.name} /><p>{t.secret || t.goals.length === 1 ? t.what() : t.what(t.goals[t.tier - 1])}</p></div>
              : <button className="tr-tap" onClick={unwrap}>Toca para abrirlo</button>}
          </>}
      </div>
      {(open || bulk) && <div className="tr-foot">
        <button className="r2-play cv-play" onClick={(e) => { e.stopPropagation(); next() }}><span className="r2-shine" />{last ? 'A la vitrina' : 'Siguiente'}</button>
        {!bulk && <button className="tr-brag" onClick={(e) => { e.stopPropagation(); postBrag(A, t) }}>💬 Presumir en el muro</button>}
      </div>}
      {(open || bulk) && <Confeti key={`c${i}`} power={bulk || t.tier === 3 ? 170 : 90} y={0.4} />}
    </div>
  )
}
