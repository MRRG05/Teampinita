import { useEffect, useMemo, useRef, useState } from 'react'
import { MODOS, MOTIVO, RITMOS, acabadas, botin, casilla, eloDe, enJuego, esBlanca, meToca, miElo, modo, nombre, num, piezas, reloj, retosAj, ritmo, signo, verAj } from '../ajedrez'
import { piezaSrc } from '../ajedrezArt'
import { BOTS, bot, piensa } from '../ajedrezBots'
import { Avatar } from '../caras'
import { TIENDA, corto, marcar, quien, vistos } from '../casino'
import Confeti from '../confeti'
import { fanfarria } from '../fanfarria'
import { MuteBtn, Titulo } from '../games/portada'
import { sfx, synth } from '../games/sfx'
import { useLook } from '../looks'
import { ask, notify, useAtras, useOcupado, useWakeLock } from '../ui'
import { fmtLeft } from '../util'
import { Guia, Regla } from './AjedrezModos'
import { Pin } from './CasinoHoy'
import { Caras, Fichas } from './Casino'
import { Pieza, Vitrina } from './Piezas'

const madera = (come) => { synth.tone(come ? 190 : 260, 0.07, 'triangle', 0.2, 120); synth.noise(0.05, come ? 0.4 : 0.22, 2600, 500) }
const rival = (g, me) => (g.a === me.id ? g.b : g.a)
const enTablero = (g) => [...g.tablero]

const CaraBot = ({ b, size = 52, h }) => <span className="aj-bot-cara" style={{ width: size, height: size }} aria-hidden="true"><img src={b.cara(h)} alt="" /></span>

const SECCIONES = [['jugar', '⚔️', 'Jugar'], ['maquina', '🤖', 'Máquina'], ['ranking', '🏆', 'Ranking'], ['aspecto', '🎨', 'Aspecto']]

// Sala de ajedrez del casino: retos entre dos (con piñitas o solo por el Elo) y partidas contra la máquina. No da puntos de la liga.
export default function Ajedrez({ A, me, d, reload }) {
  const [aj, setAj] = useState(d.ajedrez)
  const [ver, setVer] = useState(null) // la partida abierta
  const [prep, setPrep] = useState(null) // lo que trae puesto el formulario al pedir la revancha
  const [sec, setSec] = useState('jugar')
  const [guia, setGuia] = useState(() => !vistos(me.id).ajModos) // la primera vez se explican los modos
  const abiertas = useRef(new Set()), off = useRef(d.offset)
  const pon = (x) => { if (!x?.on) return; off.current = new Date(x.now) - Date.now(); setAj(x) }
  useEffect(() => { if (d.ajedrez?.on) setAj(d.ajedrez) }, [d.ajedrez])
  const mirar = () => A.ajedrez().then(pon).catch(() => {})
  // Aquí dentro se mira más a menudo que en el resto de la app, por si aceptan un reto
  useEffect(() => { if (ver) return; const i = setInterval(() => document.visibilityState === 'visible' && mirar(), 8000); return () => clearInterval(i) }, [A, !!ver])
  const ahora = () => Date.now() + off.current
  const mias = aj.vivas.filter((g) => g.a === me.id || g.b === me.id)
  // Una con reloj recién aceptada se abre sola: el tiempo no espera
  useEffect(() => { const g = mias.find((x) => x.ritmo !== 'calma' && x.n < 2 && !abiertas.current.has(x.id)); if (g && !ver) { sfx.star(); abrir(g) } }, [aj])
  const abrir = (g) => { abiertas.current.add(g.id); setVer(g) }
  const hacer = async (f) => { try { const x = await f(); await Promise.all([mirar(), reload()]); return x } catch (e) { notify(e.message); mirar() } }
  const contra = async (k, rit, mod, color) => { const x = await hacer(() => A.ajedrezMaquina(k, rit, mod, color)); if (x) { sfx.star(); abrir(x) } }
  const P = { A, me, d, aj, reload, hacer, abrir, ahora }, avisa = retosAj({ ajedrez: aj }, me).length + meToca({ ajedrez: aj }, me).length
  function otra(g) {
    setVer(null)
    if (g.maquina) return contra(g.maquina, g.ritmo, g.modo, g.blancas === me.id ? 'b' : 'w')
    mirar(); reload(); setSec('jugar'); setPrep({ k: Date.now(), to: rival(g, me), stake: g.stake, ritmo: g.ritmo, modo: g.modo })
    setTimeout(() => document.querySelector('.aj-lanzar')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 200)
  }
  return (
    <>
      <div className="aj-secs" role="group" aria-label="Secciones del ajedrez">{SECCIONES.map(([k, i, n]) => <button key={k} className={sec === k ? 'on' : ''} aria-pressed={sec === k} onClick={() => { sfx.tap(); setSec(k) }}><i>{i}</i>{n}{((k === 'jugar' && avisa > 0) || (k === 'maquina' && aj.maq.viva)) && <u aria-label="Tienes algo pendiente" />}</button>)}</div>
      {sec === 'jugar' ? <Jugar {...P} mias={mias} prep={prep} /> : sec === 'maquina' ? <Maquina {...P} contra={contra} /> : sec === 'ranking' ? <Ranking {...P} /> : <Aspecto {...P} />}
      {guia && !ver && <Guia onClose={() => { marcar(me.id, 'ajModos', 1); setGuia(false) }} />}
      {ver && <Partida key={ver.id} A={A} me={me} d={d} aj={aj} ini={ver} onClose={() => { setVer(null); mirar(); reload() }} onOtra={otra} onSube={(g, k) => { setVer(null); contra(k, g.ritmo, g.modo, null) }} />}
    </>
  )
}

function Jugar({ A, me, d, aj, mias, prep, hacer, abrir, ahora }) {
  const otras = aj.vivas.filter((g) => !mias.includes(g)), para = aj.retos.filter((g) => g.a !== me.id), espero = aj.retos.filter((g) => g.a === me.id)
  const aceptar = async (g) => { const x = await hacer(() => A.ajedrezAceptar(g.id)); if (x) { sfx.star(); abrir(x) } }
  const quitar = async (g, t) => { if (await ask(t, { ok: 'Sí' })) hacer(() => A.ajedrezQuitar(g.id)) }
  const n = (id) => corto(quien(d, id).name), fuera = acabadas({ ajedrez: aj }, me)[0] // acabó sin que yo la viera
  const que = (g) => `${ritmo(g.ritmo).icon} ${ritmo(g.ritmo).name}${g.modo === 'clasico' ? '' : ` · ${modo(g.modo).icon} ${modo(g.modo).name}`}`
  return (
    <>
      {fuera && <button className="tr-new" onClick={() => abrir(fuera)}><i className="rt-ico">{!fuera.ganador ? '🤝' : fuera.ganador === me.id ? '👑' : '🏳️'}</i><span><b>{!fuera.ganador ? `Tablas con ${n(rival(fuera, me))}` : fuera.ganador === me.id ? `¡Le has ganado a ${n(rival(fuera, me))}!` : `${n(fuera.ganador)} te ha ganado`}</b><small>Toca para ver cómo ha acabado</small></span></button>}
      {para.map((g) => (
        <div key={g.id} className="panel rt-in">
          <Avatar name={quien(d, g.a).name} emoji={quien(d, g.a).emoji} size={52} mood="happy" />
          <span><b>{n(g.a)} {g.b ? 'te reta' : 'reta a quien se atreva'}</b><small>{que(g)}</small>{g.modo !== 'clasico' && <small className="aj-que-es">{modo(g.modo).how}</small>}<small>Tiene {eloDe(aj.elo, g.a)} de Elo · quedan {fmtLeft(new Date(g.hasta) - ahora())}</small></span>
          {g.stake > 0 ? <Pin n={g.stake} /> : <span className="aj-honor">Sin piñitas</span>}
          <div className="row">{g.b && <button className="btn small" onClick={() => quitar(g, `¿Pasas del reto de ${n(g.a)}?`)}>Paso</button>}<button className="btn small primary" disabled={g.stake > d.yo.saldo} onClick={() => aceptar(g)}>{g.stake > d.yo.saldo ? 'No te llega' : 'Acepto'}</button></div>
        </div>
      ))}
      {mias.length > 0 && <div className="panel"><h3>Tus partidas</h3>{mias.map((g) => <Ficha key={g.id} g={g} d={d} me={me} ahora={ahora()} onClick={() => abrir(g)} />)}</div>}
      <Lanzar key={prep?.k} A={A} me={me} d={d} aj={aj} prep={prep} llenos={espero.length >= 3} hacer={hacer} />
      {espero.length > 0 && <div className="panel"><h3>Esperando respuesta</h3>{espero.map((g) => (
        <div key={g.id} className="cs-line"><i className="rt-ico">{modo(g.modo).icon}</i><span><b>{g.b ? `A ${n(g.b)}` : 'A quien se atreva'}</b><small>{ritmo(g.ritmo).name}, {enJuego(g)} · quedan {fmtLeft(new Date(g.hasta) - ahora())}</small></span><button className="btn small" onClick={() => quitar(g, '¿Retiras el reto?')}>Retirar</button></div>
      ))}</div>}
      {otras.length > 0 && <div className="panel"><h3>Jugando ahora</h3>{otras.map((g) => <Ficha key={g.id} g={g} d={d} me={me} ahora={ahora()} onClick={() => abrir(g)} />)}</div>}
      {aj.ultimas.length > 0 && <div className="panel"><h3>Últimas partidas</h3>{aj.ultimas.map((g) => (
        <button key={g.id} className="cs-line rt-old" onClick={() => abrir(g)}><i className="rt-ico">{g.ganador ? '👑' : '🤝'}</i><span>{g.ganador ? <em><b>{n(g.ganador)}</b> le gana{g.stake ? ` ${g.stake}` : ''} a <b>{n(g.ganador === g.a ? g.b : g.a)}</b></em> : <em>Tablas entre <b>{n(g.a)}</b> y <b>{n(g.b)}</b></em>}</span><small>Ver</small></button>
      ))}</div>}
      <div className="panel rules"><h3>¿Cómo va?</h3>
        <p>Si os jugáis piñitas, cada uno pone las suyas al aceptar y quien gana se lo lleva todo. En tablas, cada uno recupera lo suyo.</p>
        <p>Toca una pieza y verás dónde puede ir. Si se te acaba el tiempo, pierdes. Si alguien no llega a hacer su primera jugada, la partida se anula y no se pierde nada.</p>
        <p>La primera vez los colores van a suertes; después, os turnáis las blancas.</p>
      </div>
    </>
  )
}

// Elegir ritmo o modo, con la explicación de lo elegido
const Elige = ({ L, k, onPick, cls }) => <><div className={`cs-kinds ${cls}`}>{L.map((x) => <button key={x.k} className={k === x.k ? 'on' : ''} aria-pressed={k === x.k} onClick={() => { sfx.tap(); onPick(x.k) }}><i>{x.icon}</i>{x.name}</button>)}</div><p className="cs-ask">{L.find((x) => x.k === k).how}</p></>

// Los modos llevan además el botón que los explica todos
function EligeModo({ k, onPick }) {
  const [guia, setGuia] = useState(false)
  return <><Elige L={MODOS} k={k} onPick={onPick} cls="aj-modos" /><button className="aj-duda" onClick={() => { sfx.tap(); setGuia(true) }}>¿Qué es cada modo?</button>{guia && <Guia k={k} onPick={onPick} onClose={() => setGuia(false)} />}</>
}

// Contra la máquina: seis rivales, del que se deja al que no perdona. No da piñitas, solo Elo en su propia tabla
function Maquina({ me, d, aj, contra, abrir, ahora }) {
  const yo = aj.maq.elo.find((x) => x.id === me.id), elo = yo?.elo ?? 1000, v = aj.maq.viva
  const [k, setK] = useState(() => [...BOTS].sort((a, b) => Math.abs(a.elo - (yo ? elo : 700)) - Math.abs(b.elo - (yo ? elo : 700)))[0].k) // el que más se le parece; al estrenarse, uno suave
  const [rit, setRit] = useState('calma'), [mod, setMod] = useState('clasico'), [color, setColor] = useState(null), [busy, setBusy] = useState(false)
  const b = bot(k)
  const ritmos = RITMOS.map((x) => (x.k === 'calma' ? { ...x, how: 'Sin reloj: piensa lo que quieras y déjala a medias si te apetece. Se guarda tres días.' } : { ...x, how: x.how.replace('cada uno ', '').replace(' Para jugarla los dos a la vez.', '') }))
  return (
    <>
      {v && <div className="panel"><h3>La tienes a medias</h3><Ficha g={v} d={d} me={me} ahora={ahora()} onClick={() => abrir(v)} /></div>}
      <div className="cs-felt aj-maq">
        <div className="cs-close"><b>¿Con quién te atreves?</b><span>Tu Elo: {elo}</span></div>
        <div className="aj-bots">{BOTS.map((x) => { const [g] = aj.maq.yo[x.k] || [0]; return <button key={x.k} className={k === x.k ? 'on' : ''} aria-pressed={k === x.k} onClick={() => { sfx.tap(); setK(x.k) }}><CaraBot b={x} size={58} />{g > 0 && <u aria-label={`Le has ganado ${g} veces`}>👑{g > 1 && g}</u>}<b>{x.elo}</b></button> })}</div>
        <div className="aj-pres"><b>{b.name}</b><p>{b.de}</p></div>
        <Elige L={ritmos} k={rit} onPick={setRit} cls="aj-ritmos" />
        <EligeModo k={mod} onPick={setMod} />
        <div className="aj-color">{[['w', 'Blancas'], [null, 'A suertes'], ['b', 'Negras']].map(([c, t]) => <button key={t} className={color === c ? 'on' : ''} aria-pressed={color === c} onClick={() => { sfx.tap(); setColor(c) }}>{c ? <img src={piezaSrc(c === 'w' ? 'K' : 'k')} alt="" /> : <i>🎲</i>}{t}</button>)}</div>
        <button className="cs-go" disabled={busy || !!v} onClick={async () => { setBusy(true); await contra(k, rit, mod, color); setBusy(false) }}>{v ? 'Acaba antes la que tienes' : <>Jugar contra {b.corto}<small>{mod === 'clasico' ? `Si ganas, ${signo(gana(elo, b.elo, yo?.n || 0, 1))} de Elo. Si pierdes, ${signo(gana(elo, b.elo, yo?.n || 0, 0))}.` : 'En este modo no se mueve el Elo.'}</small></>}</button>
      </div>
      {aj.maq.ultimas.length > 0 && <div className="panel"><h3>Tus últimas</h3>{aj.maq.ultimas.map((g) => { const gano = g.ganador === me.id, x = miElo(g, me); return <button key={g.id} className="cs-line rt-old" onClick={() => abrir(g)}><CaraBot b={bot(g.maquina)} size={36} h={gano ? 'pierde' : 'gana'} /><span><em>{EMPATA.includes(g.motivo) ? 'Tablas con ' : gano ? 'Le ganaste a ' : 'Perdiste con '}<b>{bot(g.maquina).corto}</b></em></span>{x != null && <b className={`aj-mas ${x > 0 ? 'si' : x < 0 ? 'no' : ''}`}>{signo(x)}</b>}<small>Ver</small></button> })}</div>}
      <div className="panel rules"><h3>¿Cómo va?</h3>
        <p>La máquina piensa en tu móvil y juega igual de bien en todos. Ganarle no da piñitas: solo Elo, en su propia tabla.</p>
        <p>El número de cada rival es su fuerza, medida contra otros programas. Es orientativo: 1000 es alguien que sabe jugar y 1900, alguien de club.</p>
      </div>
    </>
  )
}
const EMPATA = ['ahogado', 'pacto', 'repite', 'cincuenta', 'material']
// La misma cuenta que aj_sube en la base de datos
const gana = (yo, otro, n, res) => Math.round((n < 10 ? 60 : 24) * (res - 1 / (1 + 10 ** ((otro - yo) / 400))))

function Ranking({ me, d, aj }) {
  const [q, setQ] = useState(aj.elo.length || !aj.maq.elo.length ? 'gente' : 'maq'), L = q === 'gente' ? aj.elo : aj.maq.elo
  const cuenta = (x) => `${x.n} ${x.n === 1 ? 'partida' : 'partidas'}, ${x.g} ${x.g === 1 ? 'ganada' : 'ganadas'}`
  return (
    <div className="panel aj-rank">
      <div className="aj-secs dos"><button className={q === 'gente' ? 'on' : ''} aria-pressed={q === 'gente'} onClick={() => { sfx.tap(); setQ('gente') }}>Entre nosotros</button><button className={q === 'maq' ? 'on' : ''} aria-pressed={q === 'maq'} onClick={() => { sfx.tap(); setQ('maq') }}>Contra la máquina</button></div>
      {!L.length && <p className="hint">{q === 'gente' ? 'Aún no ha acabado ninguna partida clásica. La primera estrena la tabla.' : 'Nadie se ha medido todavía con la máquina.'}</p>}
      {L.map((x) => { const p = quien(d, x.id), pos = 1 + L.filter((y) => y.elo > x.elo).length; return (
        <div key={x.id} className={`cs-line ${x.id === me.id ? 'yo' : ''}`}>
          <b className="pos">{pos <= 3 ? ['🥇', '🥈', '🥉'][pos - 1] : pos}</b><Avatar name={p.name} emoji={p.emoji} size={42} mood={pos === 1 ? 'happy' : 'idle'} />
          <span><b>{corto(p.name)}</b><small>{cuenta(x)}</small>{q === 'maq' && x.top && <small>Ha tumbado a {bot(x.top).corto}</small>}</span>
          <span className="aj-elo"><b>{x.elo}</b>{x.hoy !== 0 && <small className={x.hoy > 0 ? 'si' : 'no'}>{x.hoy > 0 ? '▲' : '▼'} {Math.abs(x.hoy)}</small>}</span>
        </div>
      ) })}
      <p className="hint">Todos empezáis con 1000. Ganar a alguien con más Elo que tú suma mucho; ganar a alguien con menos, poco. Las diez primeras partidas mueven más. Solo cuenta el modo clásico, y no da puntos en la liga.</p>
    </div>
  )
}

// Con qué piezas y qué tablero juega cada cual. Las piezas las ve todo el mundo; el tablero, solo quien lo tiene puesto
function Aspecto({ A, me, d, reload }) {
  const mine = useLook(me.name) || {}, [busy, setBusy] = useState(false)
  async function elige(kind, k) {
    const puesto = mine[kind] || null, n = TIENDA[kind].items[k], mia = !k || d.tengo.includes(k)
    if (k === puesto) return
    if (!mia && d.items[k] > d.yo.saldo) return notify(`Te faltan ${d.items[k] - d.yo.saldo} piñitas para «${n}».`)
    if (!mia && !(await ask(`¿Compras «${n}» por ${d.items[k]} piñitas?`, { ok: 'Comprar' }))) return
    setBusy(true)
    try { await (mia ? A.wear(kind, k) : A.buy(k)); await reload(); mia ? sfx.tap() : sfx.star() } catch (e) { notify(e.message) }
    setBusy(false)
  }
  const lista = (kind, serie, pinta) => [[null, serie], ...Object.entries(TIENDA[kind].items).filter(([k]) => d.items[k] != null).sort((a, b) => d.items[a[0]] - d.items[b[0]])].map(([k, n]) => { const on = k === (mine[kind] || null); return (
    <button key={n} className={on ? 'on' : ''} aria-pressed={on} disabled={busy} onClick={() => elige(kind, k)}>{pinta(k)}<b>{n}</b>{on ? <em className="on">En uso</em> : !k || d.tengo.includes(k) ? <em>{k ? 'Tuyo' : 'Gratis'}</em> : <Pin n={d.items[k]} />}</button>
  ) })
  return (
    <div className="panel aj-aspecto">
      <h3>Tus piezas</h3><p className="hint">Tu rival también las verá así.</p>
      <div>{lista('piezas', 'Las de la casa', (k) => <Vitrina juego={k} tabla={mine.tablero} name={me.name} L={[...'knpKNP']} cols={3} />)}</div>
      <h3>Tu tablero</h3><p className="hint">Este solo lo ves tú.</p>
      <div>{lista('tablero', 'De madera', (k) => <Vitrina juego={mine.piezas} tabla={k} name={me.name} L={[...'kqpKQP']} cols={3} />)}</div>
    </div>
  )
}

const Mini = ({ g, vuelta }) => { const T = enTablero(g); if (vuelta) T.reverse(); return <i className="aj-mini" aria-hidden="true">{T.map((p, i) => <i key={i} className={(i + Math.floor(i / 8)) % 2 ? 'o' : ''}>{p !== '.' && <img src={piezaSrc(p)} alt="" />}</i>)}</i> }

function Ficha({ g, d, me, ahora, onClick }) {
  const mia = g.a === me.id || g.b === me.id, toca = g.toca === me.id, n = (id) => (id ? corto(quien(d, id).name) : bot(g.maquina).name)
  return (
    <button className={`cs-line aj-ficha ${toca ? 'toca' : ''}`} onClick={onClick}>
      <Mini g={g} vuelta={mia && g.blancas !== me.id} />
      <span><b>{mia ? `Contra ${g.maquina ? bot(g.maquina).corto : n(rival(g, me))}` : `${n(g.a)} y ${n(g.b)}`}</b><em>{toca ? '¡Te toca!' : `Mueve ${n(g.toca)}`}</em><small>{g.modo === 'clasico' ? '' : `${modo(g.modo).icon} `}{ritmo(g.ritmo).icon} Quedan {fmtLeft(new Date(g.hasta) - ahora)}{g.stake > 0 && ` · ${g.stake} piñitas`}</small></span>
      <small className="ir">{toca ? 'Jugar' : 'Ver'}</small>
    </button>
  )
}

function Lanzar({ A, me, d, aj, prep, llenos, hacer }) {
  const [k, setK] = useState(prep?.ritmo || 'calma'), [mod, setMod] = useState(prep?.modo || 'clasico'), [to, setTo] = useState(prep?.to ?? null), [stake, setStake] = useState(prep?.stake ?? 10), [busy, setBusy] = useState(false)
  useOcupado(to != null || busy)
  const bet = d.yo.saldo < 5 ? 0 : Math.min(stake, d.yo.saldo)
  async function send() {
    setBusy(true)
    const ok = await hacer(async () => { await A.ajedrezRetar(to || null, bet, k, mod); return true })
    setBusy(false)
    if (ok) { sfx.star(); setTo(null); notify(to ? `Reto enviado. En cuanto ${corto(quien(d, to).name)} acepte, empieza la partida.` : 'Reto lanzado. El primero que pique, juega.') }
  }
  return (
    <div className="cs-felt aj-lanzar">
      <div className="cs-close"><b>{prep ? 'La revancha' : 'Retar al ajedrez'}</b><span>{llenos ? 'Ya tienes 3 esperando' : 'Uno contra uno'}</span></div>
      <Elige L={RITMOS} k={k} onPick={setK} cls="aj-ritmos" />
      <EligeModo k={mod} onPick={setMod} />
      <button className={`rt-any ${to === 0 ? 'on' : ''}`} aria-pressed={to === 0} onClick={() => { sfx.tap(); setTo(0) }}>📣 Contra quien se atreva</button>
      <Caras d={d} off={[me.id]} sel={to ? [to] : []} onPick={setTo} foot={(p) => aj.elo.find((x) => x.id === p.id)?.elo} />
      <div className="cs-bet">
        <button className={`rt-any ${bet === 0 ? 'on' : ''}`} aria-pressed={bet === 0} onClick={() => { sfx.tap(); setStake(0) }}>Sin piñitas, por la honra</button>
        <Fichas value={bet} onChange={setStake} max={d.yo.saldo} />
        <button className="cs-go" disabled={to == null || busy || llenos} onClick={send}>{llenos ? 'Espera a que te contesten' : to == null ? 'Elige rival' : <>{to ? `Retar a ${corto(quien(d, to).name)}` : 'Lanzar el reto'}<small>{bet ? `${bet} piñitas cada uno. El que gana se lo lleva todo.` : mod === 'clasico' ? 'Solo os jugáis el Elo.' : 'No os jugáis nada.'}</small></>}</button>
      </div>
    </div>
  )
}

const pausa = (ms) => new Promise((f) => setTimeout(f, ms))
// La partida, a pantalla completa: contra alguien o contra la máquina. Sirve también para mirar las de otros y para repasar las acabadas
function Partida({ A, me, d, aj, ini, onClose, onOtra, onSube }) {
  const [g, setG] = useState(null)
  const [sel, setSel] = useState(null) // casilla elegida
  const [drag, setDrag] = useState(null) // { s, x, y } mientras se arrastra
  const [corona, setCorona] = useState(null) // { f, t } esperando a elegir pieza
  const [ply, setPly] = useState(null) // jugada que se repasa; null = la actual
  const [visto, setVisto] = useState(false) // el cartel del final, ya cerrado
  const [sabido] = useState(() => (vistos(me.id).aj || []).includes(ini.id)) // y si ya se vio otro día
  const [now, setNow] = useState(Date.now())
  const [regla, setRegla] = useState(() => (ini.a === me.id || ini.b === me.id) && ini.status !== 'fin' && ini.modo !== 'clasico' && !(vistos(me.id).ajReglas || []).includes(ini.modo)) // la primera partida de cada modo empieza con su regla
  const rapida = ini.ritmo !== 'calma'
  const ref = useRef(null), off = useRef(d.offset), G = useRef(null), antes = useRef(null), enviando = useRef(false), vivo = useRef(true)
  const mia = ini.a === me.id || ini.b === me.id, B = ini.maquina && bot(ini.maquina)
  const lookA = useLook(quien(d, ini.a).name), lookB = useLook(ini.b ? quien(d, ini.b).name : ''), tabla = useLook(me.name)?.tablero
  const pon = (x) => { if (!vivo.current || !x?.jugadas || (G.current && x.v < G.current.v)) return; off.current = new Date(x.now) - Date.now(); G.current = x; setG(x) }
  useEffect(() => { vivo.current = true; return () => { vivo.current = false } }, [])
  // Un respiro antes del cartel: se ve la última jugada y el toque que la hizo no lo cierra sin querer
  const [listo, setListo] = useState(false)
  useEffect(() => { if (g?.status !== 'fin') return; if (mia) verAj(me, g.id); const t = setTimeout(() => setListo(true), 1100); return () => clearTimeout(t) }, [g?.status])
  // Se pregunta más a menudo cuando mueve el otro y hay reloj; con la app en segundo plano, nada. Contra la máquina solo hace falta por si se acaba el tiempo
  useEffect(() => {
    let t = 0, alto = false
    const ciclo = async () => {
      if (document.visibilityState === 'visible' && !enviando.current) { try { const x = await A.ajedrezVer(ini.id, G.current?.v ?? null); if (!alto && !enviando.current) pon(x) } catch (e) { if (!G.current && e.code === 'P0001') { notify(e.message); return onClose() } } }
      const c = G.current
      if (alto || c?.status === 'fin' || (c && B && !rapida)) return
      t = setTimeout(ciclo, !c ? 2000 : B ? 5000 : (rapida ? 1500 : 5000) * (c.toca === me.id || !mia ? 2.5 : 1))
    }
    ciclo()
    const ya = () => { if (document.visibilityState === 'visible') { clearTimeout(t); ciclo() } }
    document.addEventListener('visibilitychange', ya)
    return () => { alto = true; clearTimeout(t); document.removeEventListener('visibilitychange', ya) }
  }, [A, ini.id])
  const fin = g?.status === 'fin'
  useEffect(() => { if (fin) return; const i = setInterval(() => setNow(Date.now()), rapida ? 250 : 5000); return () => clearInterval(i) }, [fin])
  useWakeLock(mia && rapida && !!g && !fin)
  useOcupado(true)
  useAtras(true, onClose)

  const J = g?.jugadas || [], k = ply ?? J.length
  // Le toca a la máquina: piensa en este móvil y manda su jugada. Si no llega, insiste
  useEffect(() => {
    if (!B || !g || g.espera || fin || g.toca === me.id) return
    let alto = false; const t0 = Date.now()
    ;(async () => {
      const m = await piensa(g)
      await pausa(800 - Date.now() + t0)
      for (let i = 0; !alto && i < 30; i++) {
        try { const x = await A.ajedrezMover(g.id, J.length, m); if (!alto) pon(x); return } catch (e) { if (e.code === 'P0001') return notify(e.message) }
        await pausa(2000)
      }
    })().catch(() => !alto && notify('La máquina se ha quedado en blanco. Sal y vuelve a entrar.'))
    return () => { alto = true }
  }, [g?.v, g?.espera])
  const { T, vivas, comidas, ult } = useMemo(() => piezas(J, k, g?.inicio), [g?.v, J.length, k])
  const vence = fin && !EMPATA.includes(g.motivo) && g.motivo !== 'anulada' // alguien ha ganado (la máquina, si ganador es null)
  // Sonidos: al llegar una jugada nueva, sea de quien sea
  useEffect(() => {
    if (!g) return
    const p = antes.current; antes.current = { n: J.length, fin }
    if (!p) return
    if (J.length > p.n) { madera(piezas(J, J.length, g.inicio).ult?.come); if (g.jaque && !fin) setTimeout(() => synth.tone(880, 0.25, 'triangle', 0.12, 620), 120); setPly(null) }
    if (fin && !p.fin) { setSel(null); setDrag(null); setCorona(null); setTimeout(() => (g.ganador === me.id ? fanfarria.tachan(true) : vence && mia ? sfx.bad() : sfx.star()), 1100) }
  }, [g])

  if (!g) return <div className="aj-show" role="dialog" aria-modal="true" aria-label="Partida de ajedrez"><div className="loading">Colocando las piezas…</div><button className="btn" onClick={onClose}>Volver</button></div>

  const blancas = !mia || g.blancas === me.id // el lado que se ve abajo
  const abajo = mia ? me.id : g.blancas, arriba = abajo === g.a ? g.b : g.a
  const toca = !fin && g.toca === me.id && ply == null && g.legales.length > 0
  const due = (w) => (w ? g.blancas : g.blancas === g.a ? g.b : g.a), juego = (w) => { const id = due(w); return id == null ? B?.piezas : (id === g.a ? lookA : lookB)?.piezas }, suyo = (w) => { const id = due(w); return id && quien(d, id).name }
  const sola = (p) => { const j = juego(esBlanca(p)); return piezaSrc(p, j === 'piezas-careto' ? null : j) }
  const van = sel != null && toca ? [...new Set(g.legales.filter((m) => num(m) === sel).map((m) => num(m.slice(2))))] : []
  const xy = (s) => (blancas ? [s % 8, Math.floor(s / 8)] : [7 - (s % 8), 7 - Math.floor(s / 8)])
  const rey = g.jaque && k === J.length && vivas.find((x) => x.p === (g.turno === 'w' ? 'K' : 'k'))?.s
  const n = (id) => (id ? corto(quien(d, id).name) : B.corto)
  const ms = (w) => (B && (!rapida || due(w) == null) ? null : !fin && g.turno === (w ? 'w' : 'b') && (J.length > 1 || !rapida) ? new Date(g.hasta) - now - off.current : rapida ? (w ? g.ms_w : g.ms_b) : null)

  async function mover(f, t, pr) {
    const cand = g.legales.filter((m) => num(m) === f && num(m.slice(2)) === t)
    if (!cand.length) return
    if (cand.length > 1 && !pr) return setCorona({ f, t })
    const m = casilla(f) + casilla(t) + (pr || '')
    setSel(null); setCorona(null)
    const era = g
    enviando.current = true
    setG({ ...g, espera: true, jugadas: [...J, m], legales: [], jaque: false, turno: g.turno === 'w' ? 'b' : 'w', toca: arriba, tablas: g.tablas === me.id ? me.id : null, hasta: new Date(now + off.current + (rapida ? (blancas ? g.ms_b : g.ms_w) : 864e5)).toISOString() }) // se ve ya; el servidor confirma enseguida
    try { pon(await A.ajedrezMover(g.id, J.length, m)) } catch (e) { setG(era); antes.current = { n: J.length, fin: false }; notify(e.code === 'P0001' ? e.message : 'No ha llegado la jugada. Prueba otra vez.') }
    enviando.current = false
  }
  const casa = (e) => { const r = ref.current.getBoundingClientRect(), x = Math.floor(((e.clientX - r.left) / r.width) * 8), y = Math.floor(((e.clientY - r.top) / r.height) * 8); return x < 0 || y < 0 || x > 7 || y > 7 ? null : blancas ? y * 8 + x : (7 - y) * 8 + 7 - x }
  const pos = (e) => { const r = ref.current.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * 800 - 50, y: ((e.clientY - r.top) / r.height) * 800 - 50 } }
  function baja(e) {
    if (!toca || corona) return
    const s = casa(e); if (s == null) return
    if (van.includes(s)) return mover(sel, s)
    if (T[s] && esBlanca(T[s].p) === blancas) { sfx.tap(); setDrag({ s, ...pos(e), era: sel === s, ini: [e.clientX, e.clientY], lejos: false }); setSel(s); try { ref.current.setPointerCapture(e.pointerId) } catch {} } else setSel(null)
  }
  const arrastra = (e) => { if (drag) setDrag({ ...drag, ...pos(e), lejos: drag.lejos || Math.hypot(e.clientX - drag.ini[0], e.clientY - drag.ini[1]) > 8 }) }
  function suelta(e) {
    if (!drag) return
    const s = casa(e); setDrag(null)
    if (s != null && s !== drag.s && van.includes(s)) mover(drag.s, s)
    else if (!drag.lejos && drag.era) setSel(null)
  }
  const accion = async (f) => { enviando.current = true; try { pon(await f()) } catch (e) { notify(e.message) } enviando.current = false }
  const rendirse = async () => { if (await ask(J.length < 2 ? '¿Anulas la partida? Nadie pierde nada.' : `¿Te rindes?${g.stake ? ` ${n(arriba)} se lleva tus ${g.stake} piñitas.` : g.modo === 'clasico' ? ' Perderás Elo.' : ''}`, { ok: J.length < 2 ? 'Anularla' : 'Me rindo' })) accion(() => A.ajedrezRendirse(g.id)) }
  const tablas = async () => { if (await ask(`¿Le ofreces tablas a ${n(arriba)}? ${g.stake ? 'Si acepta, cada uno recupera lo suyo.' : 'Si acepta, se acaba en empate.'}`, { ok: 'Ofrecerlas' })) accion(() => A.ajedrezTablas(g.id, true)) }

  const lado = (id, w) => {
    const b = botin(comidas, vivas, w), t = ms(w), corre = !fin && g.turno === (w ? 'w' : 'b'), gana = vence && (g.ganador ?? null) === (id ?? null)
    return (
      <div className={`aj-lado ${corre ? 'corre' : ''}`}>
        {id ? <Avatar name={quien(d, id).name} emoji={quien(d, id).emoji} size={40} mood={gana ? 'happy' : 'idle'} /> : <CaraBot b={B} size={40} h={vence ? (gana ? 'gana' : 'pierde') : ''} />}
        <span><b>{id ? n(id) : B.name} <small>{id ? eloDe(B ? aj.maq.elo : aj.elo, id) : B.elo}</small></b>{!id && J.length < 2 && !fin ? <em>{B.sale}</em> : b.mias.length > 0 && <i className="aj-botin">{b.mias.map((p, i) => <img key={i} className={b.mias[i - 1] === p ? 'junto' : ''} src={sola(p)} alt="" />)}{b.mas > 0 && <small>+{b.mas}</small>}</i>}</span>
        {g.modo === 'jaques' && <span className="aj-jaques" aria-label={`${g.jaques[w ? 0 : 1]} de 3 jaques`}>{[0, 1, 2].map((i) => <i key={i} className={i < g.jaques[w ? 0 : 1] ? 'on' : ''} />)}</span>}
        {t != null && <time className={corre && t < (rapida ? 30000 : 36e5) ? 'poco' : ''}>{rapida ? reloj(t) : fmtLeft(t)}</time>}
      </div>
    )
  }
  const dice = ply != null ? (k === 0 ? 'La salida' : `Jugada ${Math.ceil(k / 2)}: ${nombre(ult.p)} a ${casilla(ult.t)}`)
    : fin ? (vence ? `Gana ${n(g.ganador)}. ${g.motivo === 'rinde' ? `${n(g.ganador === g.a ? g.b : g.a)} se ha rendido` : MOTIVO[g.motivo]}` : g.motivo === 'anulada' ? 'Partida anulada' : `Tablas. ${MOTIVO[g.motivo]}`)
      : J.length < 2 && g.toca === me.id ? (B ? 'Mueves tú' : `Mueves tú. Haz tu primera jugada antes de ${rapida ? '10 minutos' : '24 horas'}`)
        : toca ? (g.jaque ? '¡Jaque! Protege a tu rey' : 'Te toca') : `${g.jaque ? '¡Jaque! ' : ''}Piensa ${n(g.toca)}…`
  const mas = fin ? miElo(g, me) : null, sube = B && g.ganador === me.id && BOTS[BOTS.indexOf(B) + 1]
  const Que = g.modo === 'clasico' ? 'span' : 'button' // en los modos raros, el título enseña la regla
  const cartel = fin && listo && mia && !visto && !sabido && ply == null
  return (
    <div className="aj-show" role="dialog" aria-modal="true" aria-label="Partida de ajedrez">
      <div className="pk-top"><button onClick={onClose}>Salir</button><Que {...(g.modo === 'clasico' ? {} : { className: 'aj-que', 'aria-label': `${modo(g.modo).name}: cómo se gana`, onClick: () => { sfx.tap(); setRegla(true) } })}><b>{g.stake ? `${g.stake * 2} piñitas` : modo(g.modo).name}{g.modo !== 'clasico' && <i>?</i>}</b><small>{ritmo(g.ritmo).icon} {ritmo(g.ritmo).name}{g.stake > 0 && g.modo !== 'clasico' && ` · ${modo(g.modo).icon} ${modo(g.modo).name}`}</small></Que><MuteBtn className="aj-son" /></div>
      <div className="aj-mesa">
        {lado(arriba, !blancas)}
        <div className={`aj-tab ${tabla || ''} ${g.modo === 'colina' ? 'colina' : ''} ${toca ? 'toca' : ''}`} ref={ref} onPointerDown={baja} onPointerMove={arrastra} onPointerUp={suelta} onPointerCancel={() => setDrag(null)}>
          {Array.from({ length: 64 }, (_, i) => { const s = blancas ? i : 63 - i, o = (i + Math.floor(i / 8)) % 2; return <i key={i} className={`${o ? 'o' : ''} ${[27, 28, 35, 36].includes(s) ? 'cima' : ''} ${ult && (s === ult.f || s === ult.t) ? 'ult' : ''} ${s === sel && toca ? 'sel' : ''} ${s === rey ? 'jaque' : ''} ${van.includes(s) ? (T[s] ? 'come' : 'va') : ''}`}>{i % 8 === 0 && <u>{casilla(s)[1]}</u>}{i > 55 && <u className="l">{casilla(s)[0]}</u>}</i> })}
          {vivas.map((x) => { const [c, f] = xy(x.s), lleva = drag?.lejos && drag.s === x.s; const w = esBlanca(x.p); return <span key={x.id} className={`aj-p ${lleva ? 'lleva' : ''}`} style={{ transform: lleva ? `translate(${drag.x}%, ${drag.y - 45}%) scale(1.35)` : `translate(${c * 100}%, ${f * 100}%)` }}><Pieza p={x.p} juego={juego(w)} name={suyo(w)} /></span> })}
          {corona && <div className="aj-corona" onPointerDown={(e) => e.stopPropagation()}><p>¿En qué se convierte?</p>{['q', 'r', 'b', 'n'].map((p) => <button key={p} aria-label={nombre(p)} onClick={() => mover(corona.f, corona.t, p)}><img src={sola(blancas ? p.toUpperCase() : p)} alt="" /></button>)}</div>}
        </div>
        {lado(abajo, blancas)}
      </div>
      <div className="aj-pie">
        {!fin && mia && !B && g.tablas === arriba ? <div className="aj-oferta"><b>{n(arriba)} te ofrece tablas</b><button className="btn small" onClick={() => accion(() => A.ajedrezTablas(g.id, false))}>No</button><button className="btn small primary" onClick={() => accion(() => A.ajedrezTablas(g.id, true))}>Acepto</button></div> : <p className={toca ? 'toca' : ''} role="status">{dice}</p>}
        <div className="aj-bot">
          <button aria-label="Jugada anterior" disabled={k === 0} onClick={() => { setSel(null); setPly(k - 1) }}>◀</button>
          <button aria-label="Jugada siguiente" disabled={ply == null} onClick={() => setPly(k + 1 >= J.length ? null : k + 1)}>▶</button>
          {mia && !fin && <>{!B && <button disabled={J.length < 2 || !!g.tablas} onClick={tablas}>{g.tablas === me.id ? 'Ofrecidas' : '🤝 Tablas'}</button>}<button onClick={rendirse}>{J.length < 2 ? 'Anular' : '🏳️ Rendirse'}</button></>}
          {mia && fin && <button className="otra" onClick={() => onOtra(g)}>{B ? 'Otra partida' : 'Revancha'}</button>}
        </div>
      </div>
      {regla && <Regla k={g.modo} onClose={() => { const v = vistos(me.id).ajReglas || []; if (!v.includes(g.modo)) marcar(me.id, 'ajReglas', [...v, g.modo]); setRegla(false) }} />}
      {cartel && <div className="modal-bg aj-fin" onClick={() => setVisto(true)}><div className="modal center cs-felt" onClick={(e) => e.stopPropagation()}>
        {B && <CaraBot b={B} size={84} h={g.ganador === me.id ? 'pierde' : vence ? 'gana' : ''} />}
        <Titulo text={g.motivo === 'anulada' ? 'Anulada' : !vence ? '¡Tablas!' : g.ganador === me.id ? '¡Ganas tú!' : B ? '¡Has perdido!' : `¡Gana ${n(g.ganador)}!`} />
        {B && vence && <p className="aj-dice">«{g.ganador === me.id ? B.pierde : B.gana}»</p>}
        <p><b>{g.motivo === 'rinde' ? `${g.ganador === me.id ? `${n(arriba)} se ha rendido` : 'Te has rendido'}` : MOTIVO[g.motivo]}.</b>{g.stake > 0 && <><br />{!vence ? `Recuperas tus ${g.stake} piñitas.` : g.ganador === me.id ? `Te llevas ${g.stake} piñitas de ${n(arriba)}.` : `Pierdes ${g.stake} piñitas.`}</>}</p>
        {mas != null && <p className={`aj-sube ${mas > 0 ? 'si' : mas < 0 ? 'no' : ''}`}><b>{signo(mas)}</b> de Elo</p>}
        {sube && <button className="cs-go" onClick={() => onSube(g, sube.k)}>A por {sube.corto}<small>{sube.elo} de Elo</small></button>}
        <button className={sube ? 'rl-otra' : 'cs-go'} onClick={() => onOtra(g)}>{B ? 'Otra contra ' + B.corto : 'Pedir la revancha'}</button>
        <button className="rl-otra" onClick={() => setVisto(true)}>Ver el tablero</button>
      </div></div>}
      {cartel && g.ganador === me.id && <Confeti power={160} y={0.4} />}
    </div>
  )
}
