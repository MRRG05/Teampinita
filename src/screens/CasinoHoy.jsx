import { useCallback, useEffect, useState } from 'react'
import { acabadas, meToca, retosAj } from '../ajedrez'
import { BROMA, contestados, corto, marcar, meRetan, quien, vistos } from '../casino'
import { Avatar } from '../caras'
import { setLooks } from '../looks'
import { PINITA } from '../tiendaArt'
import { fmtEse, fmtLeft } from '../util'
import './casino.css'

export const Pin = ({ n, sign = false }) => <span className="pin-n"><img src={PINITA} alt="" draggable={false} />{sign && n > 0 ? '+' : ''}{n.toLocaleString('es-ES')}</span>

// Estado del casino para toda la app. Si no está encendido (o el servidor aún no lo conoce), se queda en null y no sale nada.
export function useCasino(A, key, dentro) {
  const [data, setData] = useState(null)
  const load = useCallback((edad) => (A ? Promise.all([A.casino(edad), A.quien(Math.max(edad || 0, 60000)).catch(() => null), A.ajedrez ? A.ajedrez(Math.max(edad || 0, 20000)).catch(() => null) : null]).then(([d, q, aj]) => {
    const on = d?.on ? { ...d, quien: q, ajedrez: aj?.on ? aj : null, offset: new Date(d.now) - Date.now() } : null
    setLooks(on?.looks); setData(on); return on
  }).catch(() => null) : Promise.resolve(null)), [A])
  useEffect(() => { setData(null); setLooks(null) }, [A])
  useEffect(() => {
    const go = () => document.visibilityState === 'visible' && load(dentro ? 20000 : 60000) // al ir de pestaña en pestaña no hace falta preguntar cada vez
    go()
    const i = setInterval(go, dentro ? 90000 : 180000) // fuera del casino solo hace falta para el puntito y los gorros
    document.addEventListener('visibilitychange', go)
    return () => { clearInterval(i); document.removeEventListener('visibilitychange', go) }
  }, [load, key, dentro])
  return [data, load]
}

// Mesas pagadas en las que he jugado y que aún no he mirado
export const sinCobrar = (d, me) => d.mesas.find((m) => m.done && m.bets.some((b) => b.who === me.id) && vistos(me.id).mesa !== m.day)
// «¿Quién es más probable que…?»: sin votar hoy, o con un resultado que aún no he visto
export const sinVotar = (d) => !!d.quien?.hoy && !d.quien.hoy.yo
export const quienNuevo = (d, me) => !!d.quien?.res?.top.length && vistos(me.id).quien !== d.quien.res.day
// Ajedrez: me retan, me toca mover o ha acabado una partida sin que yo la viera
export const pideAj = (d, me) => retosAj(d, me).length + meToca(d, me).length + acabadas(d, me).length > 0
export const casinoDot = (d, me) => !!d && (sinVotar(d) || quienNuevo(d, me) || meRetan(d, me).length > 0 || contestados(d, me).length > 0 || pideAj(d, me) || !!sinCobrar(d, me))

// Resumen en "Hoy"
export function CasinoHoy({ d, me, onOpen }) {
  const r = meRetan(d, me)[0], c = contestados(d, me).length, m = sinCobrar(d, me), n = d.mias.length, ra = retosAj(d, me)[0], ta = meToca(d, me)[0]
  const left = d.next && new Date(d.next.closes_at) - Date.now() - d.offset
  const vivas = d.mesas.filter((x) => !x.done).flatMap((x) => x.bets).filter((b) => b.who === me.id).length
  const say = r ? ['⚔️', `${corto(quien(d, r.a).name)} te reta`, `Se juega ${r.stake} piñitas contigo`]
    : ra ? ['♟️', `${corto(quien(d, ra.a).name)} te reta al ajedrez`, ra.stake ? `Se juega ${ra.stake} piñitas contigo` : 'Sin piñitas, por la honra']
    : ta ? ['♟️', `Te toca mover contra ${corto(quien(d, ta.a === me.id ? ta.b : ta.a).name)}`, `Te quedan ${fmtLeft(new Date(ta.hasta) - Date.now() - d.offset)}`]
    : c ? ['⚔️', c > 1 ? `Te han contestado a ${c} retos` : 'Te han contestado a un reto', 'Entra a ver quién gana']
      : m ? ['💰', 'Ya se han pagado las apuestas', 'Mira si te has forrado o arruinado']
        : d.traga && !vistos(me.id).traga ? ['🎰', '¡Ya está la tragaperras!', d.rasca > 0 ? 'Y tienes boletos de rasca y gana gratis' : 'Tres piñas pagan 50 veces lo apostado']
        : quienNuevo(d, me) ? ['🥁', 'Ya se sabe quién ha salido', `¿Quién es más probable que ${d.quien.res.q}?`]
        : sinVotar(d) ? ['🫵', '¿Quién es más probable que…?', 'Vota y te llevas 5 piñitas']
        : d.rasca > 0 && d.yo.saldo < 20 ? ['🎟️', '¿Sin blanca? Rasca gratis', d.rasca === 1 ? 'Te queda 1 boleto' : `Te quedan ${d.rasca} boletos`]
        : d.poker?.length ? ['🃏', d.poker.includes(me.id) ? 'Tienes sitio en la mesa de póker' : d.poker.length > 1 ? `Hay ${d.poker.length} jugando al póker` : `${corto(quien(d, d.poker[0]).name)} espera en la mesa de póker`, 'Entra y siéntate']
          : left > 0 ? ['🎰', n ? `Llevas ${n} ${n === 1 ? 'apuesta' : 'apuestas'} para el próximo día` : '¿Quién gana el próximo día? Apuesta', `La mesa cierra en ${fmtLeft(left)}`]
          : vivas ? ['🤞', `Tienes ${vivas} ${vivas === 1 ? 'apuesta en juego' : 'apuestas en juego'}`, `Se pagan el ${fmtEse(d.mesas.find((x) => !x.done).day)}`] : ['🎰', 'Casino Piñita', 'Ruleta, retos y tienda']
  return (
    <button className="panel cs-hoy" onClick={onOpen}>
      <i>{say[0]}</i><span><b>{say[1]}</b><small>{say[2]}</small>{d.bote && <em className="bo-hoy">🔥 Bote de la ruleta: {d.bote.hay.toLocaleString('es-ES')}{d.bote.hay < d.bote.minimo ? ` de ${d.bote.minimo.toLocaleString('es-ES')}` : ' y puede saltar'}</em>}</span><Pin n={d.yo.saldo} />
    </button>
  )
}

// Aviso de que te han gastado una broma: sale una vez, en la pestaña en la que estés
export function AvisoBroma({ d, me, onOpen }) {
  const [, force] = useState(0)
  const b = d?.looks?.[me.name]?.broma
  if (!b || vistos(me.id).broma === b.id) return null
  const seen = () => { marcar(me.id, 'broma', b.id); force((x) => x + 1) }
  return (
    <div className="cs-aviso">
      <Avatar name={me.name} emoji={me.emoji} size={54} />
      <span><b>¡{corto(b.de)} {BROMA[b.item]}!</b><small>Lo llevarás en la cara 24 horas, a la vista de todos.</small></span>
      <div><button className="btn small primary" onClick={() => { seen(); onOpen({ sala: 'tienda', victima: b.de }) }}>Vengarme</button><button className="btn small" onClick={seen}>Vale</button></div>
    </div>
  )
}
