import { useEffect, useRef, useState } from 'react'
import { makeRng } from './rng'
import { HUD, Summary, Burst, Ready, useCountdown } from './common'
import { sfx } from './sfx'
import { Michel, Camille, Backdrop, Deco, Desk, Seal } from './amorArt'
import { amorFondo } from './amorFondos'
import { bustSrc } from './paulaArt'

// Palabras de amor (día de Michel y Camille). 3 capítulos de 55 s.
//  Michel está escribiendo la carta de amor más bonita de la historia para Camille, pero se le han
//  revuelto las palabras. Cada palabra tiene una pista; ordena las letras y la palabra pasa a la carta.
//  I · El manuscrito de Michel: pistas de historia (lo que entra en su opo).
//  II · Leçon de français: Camille te dice algo en español y lo escribes en francés.
//  III · Sevilla tiene un color especial: pistas sevillanas (la ciudad a la que Camille se mudó por amor).
//  Puntos: (60 + 20 por letra + rapidez hasta 80) × racha (hasta ×2). Cada pista 💡 quita un 30 %.
//  Fallar o saltar rompe la racha. Lo que vuela (pluma, cruasán, azahar) da +100 si lo tocas.
const TIME = 55

const HISTORIA = [
  ['FARAON', 'Rey del antiguo Egipto'], ['PIRAMIDE', 'La tumba gigante de Keops'], ['CRUZADAS', 'Guerras medievales por Jerusalén'],
  ['NAPOLEON', 'Emperador francés (bajito y con ganas de invadir España)'], ['ROMANOS', 'Hicieron el acueducto de Segovia'],
  ['VIKINGOS', 'Navegantes nórdicos con fama de saqueadores'], ['COLON', 'Llegó a América en 1492'], ['CASTILLO', 'Fortaleza medieval con foso'],
  ['FENICIOS', 'Fundaron Gadir, la actual Cádiz'], ['TARTESOS', 'Reino mítico del sur de la península'], ['TRAJANO', 'Primer emperador romano nacido en Hispania'],
  ['ALANDALUS', 'La península bajo los musulmanes (todo junto)'], ['GUILLOTINA', 'La estrella de la Revolución francesa'],
  ['BASTILLA', 'Prisión asaltada el 14 de julio de 1789'], ['MURALLA', 'La de China es larguísima'], ['PERGAMINO', 'Antes del papel se escribía en…'],
  ['OPOSICION', 'Lo que Michel estudia día y noche'], ['TEMARIO', 'Los temas que Michel se sabe de memoria'], ['HISTORIA', 'La asignatura que dará Michel'],
  ['CLEOPATRA', 'Reina de Egipto que enamoró a César y a Marco Antonio'], ['PLUMA', 'Con lo que escribían los cronistas'],
  ['IMPERIO', 'Lo de Carlos V, donde nunca se ponía el sol'], ['ITALICA', 'Ciudad romana junto a Sevilla'], ['MOMIA', 'Faraón vendado para la eternidad'],
  ['ESPARTA', 'Ciudad griega de los 300'], ['CRONICA', 'Lo que escribe un historiador de su tiempo'],
]
const FRANCES = [
  ['AMOUR', '❤️', 'amor'], ['BISOU', '😘', 'besito'], ['BONJOUR', '☀️', 'buenos días'], ['MERCI', '🙏', 'gracias'], ['FROMAGE', '🧀', 'queso'],
  ['BAGUETTE', '🥖', 'barra de pan'], ['CROISSANT', '🥐', 'cruasán'], ['CHERI', '💕', 'cariño'], ['NOEL', '🎄', 'Navidad'], ['SAPIN', '🌲', 'abeto'],
  ['CADEAU', '🎁', 'regalo'], ['NEIGE', '❄️', 'nieve'], ['ETOILE', '⭐', 'estrella'], ['CHAMPAGNE', '🍾', 'champán'], ['BONHEUR', '😊', 'felicidad'],
  ['COEUR', '❤️', 'corazón'], ['MOUSTACHE', '🥸', 'bigote (el de Michel)'], ['LUNE', '🌙', 'luna'], ['ESCARGOT', '🐌', 'caracol'], ['TOUJOURS', '♾️', 'siempre'],
  ['CHOCOLAT', '🍫', 'chocolate'], ['PAPILLON', '🦋', 'mariposa'], ['JETAIME', '💌', 'te quiero (todo junto)'], ['BISOUS', '😚', 'besos'],
  ['CHATEAU', '🏰', 'castillo'], ['FRANCE', '🇫🇷', 'Francia'],
]
const SEVILLA = [
  ['GIRALDA', 'La torre más famosa de Sevilla'], ['TRIANA', 'El barrio al otro lado del río'], ['AZAHAR', 'Flor que huele a Sevilla en primavera'],
  ['SERRANITO', 'El bocadillo sevillano por excelencia'], ['PESCAITO', 'Frito, el lunes de la Feria'], ['REBUJITO', 'Manzanilla con refresco en la caseta'],
  ['FERIA', 'En abril: farolillos, casetas y volantes'], ['FAROLILLO', 'Cuelgan a miles en el real'], ['SEVILLANAS', 'Se bailan por parejas en la caseta'],
  ['NAZARENO', 'Va con capirote en Semana Santa'], ['SAETA', 'Se le canta a un paso desde un balcón'], ['ALCAZAR', 'Palacio con jardines (y rodaje de Juego de Tronos)'],
  ['CALOR', 'Lo que Camille no se esperaba en agosto'], ['TAPEO', 'Ir de bar en bar picoteando'], ['ESPINACAS', '…con garbanzos, tapa clásica'],
  ['NARANJO', 'Árbol de las calles (sus frutos no se comen)'], ['MIARMA', '«Mi alma», en sevillano'], ['QUILLO', '«Chiquillo», versión Sevilla'],
  ['AMOR', 'La razón por la que Camille se mudó a Sevilla'], ['ABANICO', 'Imprescindible en verano y en la Feria'], ['CARRUAJE', 'Pasea por el real tirado por caballos'],
  ['MANZANILLA', 'Vino de Sanlúcar que se bebe en la Feria'],
]

const norm = (s) => s.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Z]/g, '')
const MULT = [1, 1.2, 1.4, 1.6, 1.8, 2]
const CH = [
  { key: 'hist', roman: 'I', name: 'El manuscrito de Michel', desc: 'Pistas de historia: ¡esto entra en la opo!', bonus: '🪶', bonusName: '¡Pluma de oro!', color: '#c0392b' },
  { key: 'fr', roman: 'II', name: 'Leçon de français', desc: 'Camille lo dice en español: escríbelo en francés', bonus: '🥐', bonusName: 'Croissant !', color: '#2a4fa8' },
  { key: 'sev', roman: 'III', name: 'Sevilla tiene un color especial', desc: 'Pistas sevillanas, miarma', bonus: '🌼', bonusName: '¡Azahar!', color: '#2f7a3a' },
]
const SAY_OK = [
  ['¡Esto entra en el examen! 📚', '¡Histórico!', 'Ni Heródoto lo habría escrito mejor', 'Apuntado en el temario ✍️', '¡Matrícula de honor!'],
  ['Magnifique ! ✨', 'Très bien, mon amour !', 'Oh là là ! 😍', 'Parfait !', 'Bravo, bravo !'],
  ['¡Olé! 💃', '¡Qué arte tienes!', '¡Miarma, qué bien!', 'Esto es Sevilla, quillo', '¡Pa’ la Feria que vas!'],
]
const SAY_BAD = [
  ['Eso es un anacronismo… 😬', '¡Suspenso en la opo!', 'Eso no sale en ningún libro'],
  ['Mais non ! 🙅‍♀️', 'Oh là là… non.', 'Ça ne va pas…'],
  ['¡Quillo, que no!', 'Eso no es de aquí, miarma', '¡Ay, por Dios!'],
]

function buildPlan(seed) {
  const r = makeRng(seed)
  const pack = (rows, mk) => {
    // barajar, pero empezando por palabras cortas y subiendo poco a poco
    const list = r.shuffle(rows.map(mk)).filter(w => w.word.length >= 4 && w.word.length <= 10)
    return list.map(w => ({ w, k: w.word.length + r.next() * 3.5 })).sort((a, b) => a.k - b.k).map(x => x.w)
  }
  const lists = [
    pack(HISTORIA, ([w, c]) => ({ word: norm(w), clue: c })),
    pack(FRANCES, ([w, e, es]) => ({ word: norm(w), emoji: e, es })),
    pack(SEVILLA, ([w, c]) => ({ word: norm(w), clue: c })),
  ]
  const bonus = [0, 1, 2].map(() => {
    const out = []
    let t = 5000 + r.next() * 4000
    while (t < TIME * 1000 - 5000) { out.push({ at: t, y: 11 + r.next() * 8, dir: r.next() < 0.5 ? 1 : -1 }); t += 9000 + r.next() * 5000 }
    return out
  })
  return { r, lists, bonus }
}

// Letra de la carta y de los títulos (como hacen los juegos de los alumnos, desde Google Fonts)
function useFonts() {
  useEffect(() => {
    if (document.getElementById('amor-fonts')) return
    const l = document.createElement('link')
    l.id = 'amor-fonts'; l.rel = 'stylesheet'
    l.href = 'https://fonts.googleapis.com/css2?family=Dancing+Script:wght@600;700&family=Playfair+Display:ital,wght@0,800;1,700&display=swap'
    document.head.appendChild(l)
  }, [])
}

export default function Amor({ seed, theme, onFinish }) {
  useFonts()
  const him = theme.him || 'Michel'
  const her = theme.her || 'Camille'
  const P = useRef(null)
  if (!P.current) P.current = buildPlan(seed)
  const scramble = (w) => { let s, n = 0; do { s = P.current.r.shuffle(w.split('')); n++ } while (s.join('') === w && n < 10); return s }

  const [started, setStarted] = useState(false)
  const [ch, setCh] = useState(0)
  const [intro, setIntro] = useState(true)
  const [idx, setIdx] = useState(0)
  const [mixed, setMixed] = useState(() => scramble(P.current.lists[0][0].word))
  const [picked, setPicked] = useState([])
  const [locked, setLocked] = useState(0)
  const [hints, setHints] = useState(0)
  const [flash, setFlash] = useState('')
  const [say, setSay] = useState(null)
  const [burst, setBurst] = useState(null)
  const [streak, setStreak] = useState(0)
  const [score, setScore] = useState(0)
  const [letter, setLetter] = useState([])
  const [flying, setFlying] = useState([])
  const [end, setEnd] = useState(null)
  const S = useRef({ score: 0, per: [0, 0, 0], n: [0, 0, 0], skipped: 0, bonus: 0, bonusN: 0, best: 0, wordAt: 0, id: 1 })

  const list = P.current.lists[ch]
  const cur = list[idx % list.length]
  const word = cur.word
  const guess = picked.map(i => mixed[i]).join('')
  const C = CH[ch]

  // capítulo nuevo: cartel de presentación y primera palabra
  useEffect(() => {
    if (!started) return
    S.current.ch = ch
    setIntro(true); setIdx(0); setPicked([]); setLocked(0); setHints(0); setSay(null); setFlying([])
    setMixed(scramble(P.current.lists[ch][0].word))
    if (ch > 0) sfx.level()
    const t = setTimeout(() => { setIntro(false); S.current.wordAt = performance.now() }, 2600)
    return () => clearTimeout(t)
  }, [started, ch])

  const playing = started && !intro && !end
  const left = useCountdown(TIME, playing, () => {
    if (ch < 2) { setCh(ch + 1); return }
    finish()
  })

  // cosas que cruzan volando (bonus)
  useEffect(() => {
    if (!playing) return
    const ts = P.current.bonus[ch].map(b => setTimeout(() => {
      setFlying(f => [...f, { ...b, id: S.current.id++ }])
    }, b.at))
    return () => ts.forEach(clearTimeout)
  }, [playing, ch])

  function finish() {
    const s = S.current
    setEnd({
      stage: 'letter', total: s.score,
      rows: [
        ...CH.map((c, i) => [`${c.roman}. ${c.name}`, `${s.n[i]} pal. · ${s.per[i]}`]),
        [`${CH.map(c => c.bonus).join('')} Bonus`, `${s.bonusN} · ${s.bonus}`],
        ['🔥 Mejor racha', s.best],
        ['Saltadas', s.skipped],
      ],
    })
    setTimeout(() => setEnd(e => ({ ...e, stage: 'sum' })), 2800)
  }

  const react = (ok) => {
    const pool = (ok ? SAY_OK : SAY_BAD)[ch]
    setSay({ ok, text: pool[Math.floor(Math.random() * pool.length)], id: Date.now() })
  }
  useEffect(() => { if (!say) return; const t = setTimeout(() => setSay(null), 1400); return () => clearTimeout(t) }, [say])

  function nextWord() {
    const n = idx + 1
    setIdx(n); setPicked([]); setLocked(0); setHints(0)
    setMixed(scramble(list[n % list.length].word))
    S.current.wordAt = performance.now()
  }

  // comprobar al completar la palabra
  useEffect(() => {
    if (!guess.length || guess.length !== word.length) return
    const s = S.current
    if (guess === word) {
      const secs = (performance.now() - s.wordAt) / 1000
      const speed = Math.max(0, Math.round(80 - secs * 8))
      const mult = MULT[Math.min(streak, MULT.length - 1)]
      const pts = Math.round((60 + 20 * word.length + speed) * mult * Math.max(0.25, 1 - 0.3 * hints))
      s.score += pts; s.per[ch] += pts; s.n[ch]++
      const ns = hints ? streak : streak + 1
      s.best = Math.max(s.best, ns)
      setStreak(ns); setScore(s.score)
      setLetter(l => [...l, { w: cur.word.toLowerCase(), ch, id: s.id++ }])
      setFlash('ok'); setBurst({ id: s.id++, text: `+${pts}` }); react(true)
      if (ns >= 3 && !hints) sfx.star(); else sfx.good()
      setTimeout(() => { setFlash(''); if (S.current.ch === ch) nextWord() }, 550)
    } else {
      setFlash('bad'); setStreak(0); react(false); sfx.bad()
      setTimeout(() => { setFlash(''); setPicked(p => p.slice(0, locked)) }, 450)
    }
  }, [guess])

  function tapTile(i) {
    if (flash || picked.includes(i)) return
    sfx.tap(); setPicked(p => [...p, i])
  }
  function tapSlot(j) {
    if (flash || j >= picked.length || j < locked) return
    setPicked(p => p.filter((_, k) => k !== j))
  }
  function hint() {
    if (flash) return
    let k = locked
    while (k < picked.length && mixed[picked[k]] === word[k]) k++
    if (k >= word.length) return
    const keep = picked.slice(0, k)
    const free = mixed.findIndex((l, i) => l === word[k] && !keep.includes(i))
    if (free < 0) return
    sfx.flip(); setHints(h => h + 1); setLocked(k + 1); setPicked([...keep, free])
  }
  function skip() {
    if (flash) return
    S.current.skipped++; setStreak(0); sfx.bad(); nextWord()
  }
  function catchBonus(b, e) {
    e.stopPropagation()
    setFlying(f => f.filter(x => x.id !== b.id))
    const s = S.current
    s.bonus += 100; s.bonusN++; s.score += 100; setScore(s.score)
    sfx.star(); setBurst({ id: s.id++, text: `+100 ${C.bonusName}`, top: true })
  }

  if (!started) return (
    <Ready title={theme.gameName || 'Palabras de amor'} variant="night" music="angeles" cover={{ bg: amorFondo(1), heroes: [{ src: bustSrc('michel', 'happy'), h: 88, x: -20, z: 2 }, { src: bustSrc('camille', 'happy'), h: 86, x: 20, z: 1 }], tint: ['#ffd0dc', '#b3204a'], by: `El juego de ${him} y ${her}`, time: '3 min', props: ['💌', '❤️', '🥐'] }} onGo={() => setStarted(true)}
      icon={<div className="amor-badge"><Michel size={60} /><Camille size={60} /><span className="amor-heart">❤️</span></div>}>
      <p>{him} le está escribiendo a {her} la carta de amor más bonita de la historia… pero <b>se le han revuelto las palabras</b>.</p>
      <p><b>3 capítulos de {TIME} s</b>: 📜 historia, 🇫🇷 francés y 💃 Sevilla. Lee la pista y toca las letras en orden.</p>
      <p>Encadena aciertos para la <b>racha 🔥 (hasta ×2)</b>. 💡 pone una letra pero resta. ¡Toca lo que cruza volando!</p>
    </Ready>
  )

  const slotW = Math.min(34, Math.floor((330 - 5 * (word.length - 1)) / word.length))
  const host = ch === 0
    ? <Michel size={62} mood={say && !say.ok ? 'bad' : 'ok'} />
    : ch === 1 ? <Camille size={62} mood={say && !say.ok ? 'bad' : 'ok'} />
      : <div className="amor-duo"><Camille size={54} sevilla mood={say && !say.ok ? 'bad' : 'ok'} /><Michel size={46} quill={false} mood={say && !say.ok ? 'bad' : 'ok'} /></div>

  return (
    <div className={`scene amor amor-c${ch}`}>
      <Backdrop ch={ch} />
      <Deco ch={ch} />
      <div className="sc-content">
        <HUD left={intro ? TIME : left} total={TIME} score={score}
          extra={<span className={`pill ${streak >= 3 ? 'fire' : ''}`}>Cap. {C.roman} · 🔥×{MULT[Math.min(streak, MULT.length - 1)]}</span>} />
        {intro && !end ? (
          <div className="amor-intro">
            <div className="amor-intro-art">{host}</div>
            <small>CAPÍTULO {C.roman}</small>
            <div className="amor-flour">❦ ✦ ❦</div>
            <div className="amor-intro-name">{C.name}</div>
            <div className="amor-flour b">♥ ─── ♥ ─── ♥</div>
            <span>{C.desc}</span>
          </div>
        ) : (
          <div className="amor-main">
            <div className="amor-host">
              {host}
              <div key={'clue' + ch + '-' + idx} className="amor-bubble">
                {ch === 1
                  ? <><small>¿Cómo se dice en francés…?</small><b className="amor-es">{cur.emoji} {cur.es}</b></>
                  : <><small>{ch === 0 ? `Pista de ${him}` : 'Pista sevillana'}</small><b>{cur.clue}</b></>}
              </div>
            </div>
            <div className={`word-slot2 amor-slots ${flash}`}>
              {word.split('').map((_, i) => (
                <span key={i} onClick={() => tapSlot(i)} style={{ width: slotW }} className={`slot2 ${guess[i] ? 'full' : ''} ${i < locked ? 'lock' : ''}`}>{guess[i] || ''}</span>
              ))}
              {burst && !burst.top && <Burst key={burst.id} x={50} y={50} text={burst.text} color="#ffd1dc" />}
              {burst && !burst.top && <div key={'h' + burst.id} className="amor-hearts">{[-40, -22, -6, 10, 26, 42].map((x, i) => <i key={i} style={{ '--x': `${x}px`, '--d': `${i * 0.05}s` }}>{i % 2 ? '💕' : '❤️'}</i>)}</div>}
              {say && <div key={say.id} className={`amor-say ${say.ok ? 'ok' : 'bad'}`}>{say.text}</div>}
            </div>
            <div className="letters2 amor-tiles">
              {mixed.map((l, i) => (
                <button key={ch + '-' + idx + '-' + i} className="tile" disabled={picked.includes(i)} onClick={() => tapTile(i)}>{l}</button>
              ))}
            </div>
            <div className="row center pal-actions amor-actions">
              <button className="btn ghost" onClick={() => setPicked(p => p.length > locked ? p.slice(0, -1) : p)}>⌫</button>
              <button className="btn ghost" onClick={hint}>💡 Pista</button>
              <button className="btn ghost" onClick={skip}>Saltar ⏭️</button>
            </div>
            <Desk ch={ch} />
            <Carta letter={letter} her={her} />
          </div>
        )}
        {flying.map(b => (
          <button key={b.id} className={`amor-fly ${b.dir > 0 ? 'r' : 'l'}`} style={{ top: `${b.y}%` }}
            onPointerDown={(e) => catchBonus(b, e)} onAnimationEnd={() => setFlying(f => f.filter(x => x.id !== b.id))}>{C.bonus}</button>
        ))}
        {burst && burst.top && <Burst key={burst.id} x={50} y={22} text={burst.text} />}
      </div>
      {end && end.stage === 'letter' && (
        <div className="amor-final">
          <div className="amor-final-hearts">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ '--x': `${(i * 29) % 100}%`, '--d': `${(i * 0.23) % 2}s` }}>{['❤️', '💕', '💌', '🌹'][i % 4]}</i>)}</div>
          <Carta letter={letter} her={her} him={him} big />
        </div>
      )}
      {end && end.stage === 'sum' && <Summary title="💌 ¡Carta enviada!" rows={end.rows} total={end.total} onDone={() => onFinish(end.total)} />}
    </div>
  )
}

// La carta que se va escribiendo con las palabras acertadas
function Carta({ letter: all, her, him, big }) {
  // en juego solo caben las últimas palabras; al final, la carta entera
  const letter = big ? all : all.slice(-10)
  return (
    <div className={`amor-carta ${big ? 'big' : ''}`}>
      <div className="amor-carta-in">
        <div className="amor-carta-head">Querida {her}:</div>
        <p>{!big && all.length > letter.length && '… '}{letter.length === 0 ? <i className="amor-empty">(aquí irá la carta…)</i>
          : letter.map((l, i) => <span key={l.id}><span className={`amor-w c${l.ch}`}>{l.w}{i < letter.length - 1 ? ',' : '…'}</span> </span>)}</p>
        {big && <div className="amor-sign">Je t’aime. — {him} 🥸</div>}
        <Seal size={big ? 54 : 34} />
      </div>
    </div>
  )
}
