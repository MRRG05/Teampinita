import { useEffect, useRef, useState } from 'react'
import { makeRng } from './rng'
import { Ready, HUD, Summary } from './common'
import { sfx, isMuted, rawCtx } from './sfx'
import { drawChar, drawPlaza, drawEnemy, drawBook, drawCoffee, drawSolid, drawBg, drawCastle, drawPole, drawProp, drawSnow, drawBecario, drawCage, drawWave, drawSello, drawSelloMark, drawTomo, drawShadow, drawPaper, drawStaple, drawHelmet, plazaIcon, rr } from './plazaArt'
import { makeFaces } from './caras'
import { COP, drawAprobados, drawAvalancha, drawBall, drawCopier, drawFocos, drawRays, drawRing, drawRoca, drawScan, drawTemario, drawToner, drawVeredicto } from './plazaEpica'
import { plazaBg } from './plazaFondos'
import { musica } from './musica'
import PlazaCarta, { logoPerro } from './plazaCarta'
import { pic } from './portadaArt'

// Persigue la plaza (día de Claudia y Michel, que están opositando). Plataformas a lo Mario en 5 niveles:
// 1) Claudia por Sevilla, 2) dentro de la Junta (sellos de DENEGADO y carritos de expedientes),
// 3) Michel en las ruinas, 4) el Archivo de Indias (tomos que caen y escaleras rodantes), 5) los dos juntos de noche.
// La plaza (un pergamino con alas) se escapa por delante y cada nivel acaba en su "castillo": bandera + puerta.
// Enemigos: opositores rivales vestidos de elfos mafiosos; el Padrino lanza chuletas. Pablo y Miguel (ya con plaza) ayudan.
// Nivel 5: jefe final, El becario (secuaz del malo misterioso, sin nombrarlo), con la plaza enjaulada. Tres fases. Se pelea
// en tándem: Michel le quita la carpeta-casco con un libro, Claudia le pisa la cabeza (mareado) y entonces los libros valen doble.
// Personalidad (la misma que en los vídeos): literal, servicial y nunca malvado; de usted al jefe y de tú a los demás.
// En los niveles 3 y 4 hay una persecución (bola de piedra y avalancha de tomos). Al caer el becario, se sube a la Fotocopiadora 3000:
// se le devuelven las bolas de papel a pisotones y, atascada, los libros valen doble. El último golpe lo da el grupo entero (tocar rápido).
// Al ganar, la plaza se parte en dos y todo el grupo lo celebra en el castillo.
const T = 32
const GRAV = 2100, JUMP = 700, CUT = 260
const LEVELS = [
  { who: 'claudia', ph: 0, time: 65, speed: 185, castle: 'JUNTA', name: 'Claudia y el temario de la Junta', desc: 'Pisa a los elfos mafiosos y llega a la Junta' },
  { who: 'claudia', ph: 3, time: 75, speed: 190, castle: 'EXAMEN', name: 'Dentro de la Junta', desc: 'Ojo con los sellos de DENEGADO' },
  { who: 'michel', ph: 1, time: 85, speed: 195, castle: 'ARCHIVO', name: 'Michel y las opos de Historia', desc: 'Cuidado con las fechas… y con lo que rueda', caza: 'roca' },
  { who: 'michel', ph: 4, time: 95, caza: 'avalancha', speed: 195, castle: 'TRIBUNAL', name: 'El Archivo de Indias', desc: 'Los tomos se caen de las estanterías' },
  { who: 'both', ph: 2, time: 300, speed: 205, castle: 'LA PLAZA', name: '¡Los dos a por la plaza!', desc: 'Al final os espera el becario…' },
]
const LAST = LEVELS.length - 1
// Frases del becario en el juego (no repiten las de los vídeos). Cortas, literales, serviciales; nunca insulta.
const BL = {
  stomp: ['¡Ay! Eso no venía en el convenio', 'Me has pisado el gorro. Es de empresa', 'Veo estrellitas… ¿son de LinkedIn?', 'Uy. Me mareo como en el psicotécnico', '¡Mi cabeza! Que la uso para fotocopiar'],
  book: ['¡Au! ¿Ese es el tema 14?', 'Ese libro lo tengo yo… sin abrir', 'Vale, eso dolía en dos idiomas', 'Ay. Ese venía subrayado', '¡Con la Constitución no!'],
  block: ['¡Parado! Con las fotocopias', 'Fotocopias a doble cara: blindadas', 'Hice un curso online de esto'],
  tandem: ['¿Dos contra uno? Eso es acoso laboral', 'Qué coordinación… ¿estudiáis juntos?', 'Trabajo en equipo. Lo apunto para el CV', '¡Eso es sinergia! Lo pongo en LinkedIn'],
  hurtP: ['¡Perdón! ¿Estás bien?', 'Uy, lo siento. Son órdenes', '¿Te he hecho daño? Es mi primera pelea', 'Perdona, perdona. Sin rencor, ¿eh?', 'Huy. ¿Quieres una tirita? Tengo'],
  charge: ['¡Apártate, porfa, que no sé frenar!', '¡Voy! Perdón de antemano', '¡Embestida! La vi en un tutorial'],
  throw: ['¡Chuletas! Las hice para el psicotécnico', 'Tomad, que a mí no me sirvieron', 'Están resumidas. Os ahorro tiempo'],
  rain: ['¡Fotocopias! Me sobraron doscientas', 'Las hice a doble cara, por si acaso', '¿Alguien quiere una copia? ¿No?'],
  staple: ['¡Grapadora! Mi arma reglamentaria', 'Clac, clac, clac. Grapo rapidísimo', 'Grapo, luego existo'],
  call: ['¡Compañeros en prácticas, ayuda!', '¡Refuerzos! Cobran en experiencia', '¡Becarios, a mí! Que luego hay pizza'],
  slip: ['¡Mis fotocopias! Resbalan muchísimo', 'Me he caído. En LinkedIn: «flexibilidad»', 'Estoy bien. Estoy bien. No estoy bien'],
  helmet: ['Me pongo la carpeta. Prevención de riesgos', 'Casco reglamentario. Bueno, es una carpeta'],
  helmetOff: ['¡Mi carpeta! Era de anillas', '¡Eh! Que esa carpeta estaba archivada', 'Sin carpeta me siento desnudo'],
  bonk: ['¡Clonk! Llevo carpeta, lo siento', 'Con la carpeta puesta no vale pisar', 'Prevención de riesgos, chavales'],
  idle: ['Yo también me presenté, ¿eh? Tres veces', 'Suspendí el psicotécnico. El del dominó', '¿Me dais un «me gusta» luego?', '¿Esto lo ficho como formación?', 'Si gano, igual me hacen fijo. Igual', 'El temario os lo sabéis, ¿no? Yo no'],
  maquina: ['¡Imprimiendo problemas!', 'Uy, le he dado a «500 copias»', 'No sé qué hace este botón. ¡Ay!', '¡Que alguien me traiga el manual!', 'Esto cuenta como manejo de maquinaria', 'Perdón. Va sola. Casi'],
  escaner: ['¡Escáner! No miréis la luz', 'Sonreíd, que os escaneo'],
  renace: ['Yo no he tocado nada. Lo juro', '¿Rodar? A mí me enseñaron a grapar', 'Esto no salía en el cursillo', 'Ahora imprime en negro. Todo en negro', '¿Dónde se pausa? ¿No se pausa?'],
  atasco: ['¡Se ha atascado! Siempre igual', 'Bandeja 2. ¡Siempre es la bandeja 2!', '¿Alguien sabe abrir esto?'],
  calor: ['Huele a quemado. ¿Eso es normal?', 'Pone «llame al técnico». El técnico soy yo'],
  wipe: ['Uy… a la cola otra vez. Lo siento', 'Siguiente número, por favor', 'Vuelve mañana. Bueno, vuelve ya'],
}
const DATES = ['1492', '1812', '711', '1898', '1588', '1212']
const LINES = {
  claudia: { ok: ['¡Jajaja!', '¡Esa me la sé!', 'Tema superado 😂', '¡Vamos Junta!'], bad: ['¡Ay, jajaja… duele!', 'Eso no entraba en el temario 😭', '¡Elfo tramposo!'] },
  michel: { ok: ['¡Como en 1492!', 'Veni, vidi, vici', '¡Por la Historia!'], bad: ['Eso no venía en el BOE', '¡Me ha despeinado el bigote!', '¡Mafioso!'] },
}
const TAUNT = ['¡Atrápame si puedes!', 'Nos vemos en la próxima convocatoria 😜', 'Tic, tac… 📅', '¡Más temas, más temas!']

function beep(f, d, type = 'square', v = 0.045, f2 = null) {
  if (isMuted()) return
  try {
    const AC = rawCtx(); if (!AC) return
    const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain()
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d)
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d)
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + 0.02)
  } catch {}
}
const snd = {
  jump: () => beep(330, 0.16, 'square', 0.04, 700),
  book: (n) => { const k = Math.pow(2, (n % 8) / 12); beep(988 * k, 0.06); setTimeout(() => beep(1318 * k, 0.12), 50) },
  stomp: () => { beep(500, 0.08, 'square', 0.06, 200); beep(260, 0.1, 'triangle', 0.08, 120) },
  bump: () => beep(160, 0.08, 'square', 0.06, 110),
  pole: () => beep(400, 0.6, 'square', 0.04, 1400),
}

const CAZA = { // persecuciones: lo que viene por detrás en los niveles 3 y 4
  roca: { name: '¡CORRE, MICHEL!', desc: 'El TEMA 1 os persigue… rodando', say: '¡Esto ya lo he visto en una película!', ok: '¡Por los pelos! +400', r: 72 },
  avalancha: { name: '¡AVALANCHA!', desc: 'Se cae el Archivo entero. ¡No pares!', say: '¡Cinco siglos de papeles encima!', ok: '¡Archivado! +400', r: 40 },
}
const PISTA = ['nicolas', 'jingle', 'aventura', 'wenceslas', 'aventura'] // música de cada nivel
const GRUPO = ['antonio', 'mario', 'paula', 'alvarito', 'carmen', 'miguel', 'esther', 'mabel', 'pablo', 'cristina', 'andrea', 'camille'] // quienes mandan fuerza en el golpe final
const NOMBRE = { cristina: 'Cristi' }

// ---------- generación del nivel ----------
function buildLevel(lvl, seed) {
  const r = makeRng(seed * 7 + lvl * 101)
  const S = [], I = [], E = [], C = [], D = [], H = []
  const Z = LEVELS[lvl].ph, who = LEVELS[lvl].who
  let x = 0, bc = 0
  const ground = (tx, n) => S.push({ x: x + tx * T, y: 0, w: n * T, h: 300, k: 'ground', ph: Z })
  const stack = (tx, h, w = 2) => S.push({ x: x + tx * T, y: -h * T, w: w * T, h: h * T, k: 'stack', ph: Z })
  const plat = (tx, ty, n) => S.push({ x: x + tx * T, y: -ty * T, w: n * T, h: 12, k: 'plat', ph: Z, oneway: true })
  // plataforma que se mueve (carrito de expedientes / escalera rodante): ax, ay = recorrido en casillas
  const mplat = (tx, ty, n, ax, ay, per) => S.push({ x: x + tx * T, y: -ty * T, w: n * T, h: 12, k: 'plat', ph: Z, oneway: true, mv: { x0: x + tx * T, y0: -ty * T, ax: ax * T, ay: -ay * T, per, off: r.next() * per } })
  const sello = (tx, k) => H.push({ k: 'sello', x: x + tx * T + 16, per: 2.6, off: k * 1.1 + r.next() * 0.3, y: -150 })
  const tomo = (tx, k) => H.push({ k: 'tomo', x: x + tx * T + 16, per: 3.2, off: k * 1.5 + r.next() * 0.4, y: -400, c: r.pick(['#7a1a1a', '#1f4a7a', '#2a6a3a', '#5a2a6a']) })
  const block = (tx, ty, k, give) => S.push({ x: x + tx * T, y: -ty * T, w: T, h: T, k, give, bump: 0, ph: Z })
  const book = (tx, ty) => I.push({ k: 'book', x: x + tx * T + T / 2, y: -ty * T, c: bc++ })
  const coffee = (tx, ty) => I.push({ k: 'coffee', x: x + tx * T + T / 2, y: -ty * T })
  const elf = (tx, onY = 0) => E.push({ k: 'elfo', x: x + tx * T + 6, y: onY - 34, w: 20, h: 34, vx: -42, vy: 0 })
  const padrino = (tx, onY = 0) => E.push({ k: 'padrino', x: x + tx * T + 4, y: onY - 42, w: 24, h: 42, vx: 0, vy: 0, cd: 1 + r.next(), hp: 1 })
  const flyer = (tx, ty) => {
    const lab = who === 'claudia' ? 'BOJA' : who === 'michel' ? r.pick(DATES) : r.pick(['BOJA', ...DATES])
    E.push({ k: 'fly', x: x + tx * T, y0: -ty * T, y: -ty * T, w: 24, h: 18, vx: -55, vy: 0, ph: r.next() * 6, label: lab, fly: true,
      c: lab === 'BOJA' ? '#1f6b3a' : '#3a2d5a', paper: lab === 'BOJA' ? '#e9f7ee' : '#f6ecd2', ink: lab === 'BOJA' ? '#1f6b3a' : '#7a1a1a' })
  }
  const giveQ = () => { const q = r.next(); return q < 0.45 ? 'coffee' : q < 0.7 ? 'star' : q < 0.85 ? 'shield' : 'books' }
  const T_ = {
    flat: () => { const w = 6 + r.int(0, 2); ground(0, w); for (let i = 1; i < w - 1; i++) if (r.next() < 0.6) book(i, 1); if (r.next() < 0.5) elf(w - 2); return w },
    pit: () => { const g = 2 + r.int(0, lvl ? 1 : 0); ground(0, 2); ground(2 + g, 3); for (let i = 0; i < g; i++) book(2 + i, 2.2 + Math.sin(((i + 0.5) / g) * Math.PI) * 1.2); return 5 + g },
    pipes: () => { ground(0, 11); stack(2, r.int(1, 2)); stack(8, r.int(2, lvl ? 3 : 2)); elf(5); if (lvl) elf(6.5); book(2.5, 3.6); book(8.5, 4.6); return 11 },
    qrow: () => {
      ground(0, 9); const ks = ['brick', 'q', 'brick', 'q', 'brick']
      ks.forEach((k, i) => block(2 + i, 4, k, k === 'q' ? giveQ() : 'book'))
      book(3, 1); book(5, 1); if (r.next() < 0.7) elf(7)
      return 9
    },
    platPit: () => {
      const g = 6; ground(0, 2); plat(3, 2.2, 2); ground(2 + g, 3)
      book(3.5, 3.4); book(4.5, 3.4); if (lvl) flyer(5, 3.6)
      return 5 + g
    },
    stairs: () => {
      ground(0, 4); for (let i = 1; i <= 3; i++) stack(i, i, 1)
      ground(6, 5); for (let i = 0; i < 3; i++) stack(6 + i, 3 - i, 1)
      book(4.5, 4.6); book(5.5, 4.6); coffee(5, 5.6)
      return 11
    },
    gang: () => { ground(0, 11); elf(4); elf(6); if (lvl) elf(8); plat(3, 3, 4); for (let i = 3; i < 7; i++) book(i, 4); return 11 },
    flyers: () => { ground(0, 9); flyer(5, 2.3); if (lvl) flyer(8, 3.2); for (let i = 2; i < 8; i++) book(i, 1); return 9 },
    padrino: () => { ground(0, 11); stack(6, 2); padrino(6.3, -2 * T); elf(3); book(2, 1); book(3, 1); return 11 },
    heaven: () => { ground(0, 10); plat(1, 2.6, 3); plat(5, 4.6, 3); for (let i = 1; i < 4; i++) book(i, 3.6); for (let i = 5; i < 8; i++) book(i, 5.6); block(8, 3, 'q', giveQ()); return 10 },
    // persecución
    carrera: () => { ground(0, 10); for (let i = 1; i < 9; i++) book(i, i % 4 < 2 ? 1 : 2); return 10 },
    vallas: () => { ground(0, 11); stack(2.5, 1, 1); stack(7, 1, 1); for (let i = 0; i < 3; i++) { book(1.7 + i * 0.8, 2.8); book(6.2 + i * 0.8, 2.8) } return 11 },
    arco: () => { ground(0, 3); plat(3.6, 1.6, 2); plat(6.8, 2.4, 2); ground(9.4, 4); book(4, 2.8); book(5, 2.8); book(7.2, 3.6); book(8.2, 3.6); return 13.4 },
    // dentro de la Junta
    sellos: () => { ground(0, 12); sello(3.5, 0); sello(8, 1); for (let i = 2; i < 11; i++) book(i, 1); if (r.next() < 0.5) elf(10.5); return 12 },
    cola: () => { ground(0, 2); mplat(2.2, 1.6, 2, 3.6, 0, 3.4); ground(9, 3); for (let i = 3; i < 8; i++) book(i, 3.2); return 12 },
    ventanilla: () => { ground(0, 12); elf(5); elf(6.3); elf(7.6); block(3, 4, 'q', giveQ()); block(4, 4, 'brick', 'book'); plat(8, 3, 3); book(9, 4); book(10, 4); return 12 },
    // Archivo de Indias
    escalera: () => { ground(0, 2); mplat(2.4, 0.8, 2, 0, 3.4, 3.8); plat(5.4, 4.2, 3); ground(9, 3); book(6, 5.2); book(7, 5.2); coffee(3.4, 6); return 12 },
    tomos: () => { ground(0, 12); tomo(3.5, 0); tomo(7.5, 1); for (let i = 2; i < 11; i++) book(i, 1); if (r.next() < 0.5) flyer(10, 3); return 12 },
    estantes: () => { ground(0, 11); plat(1.5, 2.2, 3); plat(4.5, 4.2, 3); plat(7.5, 2.2, 3); for (let i = 5; i < 8; i++) book(i, 5.2); elf(6); return 11 },
  }
  const W = [
    { flat: 3, pit: 3, pipes: 3, qrow: 3, platPit: 1, stairs: 2, gang: 2, flyers: 2, padrino: 0, heaven: 2 },
    { flat: 1, pit: 2, pipes: 2, qrow: 2, platPit: 1, stairs: 1, gang: 1, flyers: 2, padrino: 1, heaven: 1, sellos: 4, cola: 3, ventanilla: 3 },
    { flat: 2, pit: 3, pipes: 3, qrow: 3, platPit: 2, stairs: 2, gang: 2, flyers: 3, padrino: 2, heaven: 2 },
    { flat: 1, pit: 2, pipes: 2, qrow: 2, platPit: 1, stairs: 2, gang: 1, flyers: 2, padrino: 2, heaven: 1, escalera: 3, tomos: 4, estantes: 3 },
    { flat: 1, pit: 3, pipes: 3, qrow: 3, platPit: 2, stairs: 2, gang: 3, flyers: 2, padrino: 3, heaven: 2 },
  ][lvl]
  const pick = () => { const tot = Object.values(W).reduce((a, b) => a + b, 0); let q = r.next() * tot; for (const [k, w] of Object.entries(W)) { q -= w; if (q < 0) return k } return 'flat' }
  // zona de salida
  ground(0, 10); for (let i = 5; i < 9; i++) book(i, 1); x += 10 * T
  let last = ''
  const N = lvl === LAST ? 10 : 14
  for (let n = 0; n < N; n++) {
    if (n === 3 || n === 9) { // cameo: Miguel o Pablo, que ya tienen plaza
      ground(0, 9); C.push({ who: n === 3 ? 'miguel' : 'pablo', x: x + 5 * T + 16, used: false }); book(2, 1); book(3, 1); x += 9 * T; continue
    }
    let k = pick(); if (k === last) k = pick(); last = k
    x += T_[k]() * T
  }
  let chase = null
  if (LEVELS[lvl].caza) { // tramo de persecución: solo piezas en las que no hay que esperar a nada
    ground(0, 9); for (let i = 3; i < 9; i++) book(i, 1); x += 9 * T
    const c0 = x; let prev = ''
    for (let n = 0; n < 10; n++) { let k = r.pick(['flat', 'pit', 'carrera', 'vallas', 'pit', 'arco']); if (k === prev) k = 'carrera'; prev = k; x += T_[k]() * T }
    ground(0, 8); x += 8 * T; chase = { x0: c0 - 4 * T, x1: x - 3 * T, k: LEVELS[lvl].caza }
  }
  // escalera final, mástil y castillo; en el nivel 3, la sala del jefe antes del castillo
  let poleX, castleX, boss = null
  if (lvl === LAST) { // sala del jefe: 26 casillas con tres plataformas para esquivar las ondas
    ground(0, 64); for (let i = 1; i < 5; i++) book(i, 1)
    boss = { x0: x + 6 * T, x1: x + 32 * T }
    plat(9, 2.6, 3); plat(17.5, 3.8, 3); plat(26, 2.6, 3)
    castleX = boss.x1 + 5 * T; poleX = Infinity
  } else {
    ground(0, 40); for (let i = 0; i < 5; i++) stack(1 + i, i + 1, 1); stack(6, 5, 1)
    poleX = x + 10 * T + 16; castleX = x + 14 * T
  }
  // adornos sobre el suelo (sin pisar escaleras ni pilas)
  const KINDS = [['farola', 'maceta', 'farola', 'cartel'], ['antorcha', 'anfora', 'busto', 'pergamino'], ['arbolito', 'muneco', 'regalos', 'arbolito'], ['archivador', 'fuente', 'turno', 'archivador'], ['globo', 'atril', 'legajos', 'lampara']][Z]
  const SIGNS = [['OPOSICIONES →', 'JUNTA 2 km', 'TEMA 47 →', '¡ÁNIMO!'], ['TEMA 1', 'AÑO 711', 'ITÁLICA', 'TEMA 63']][Z] || []
  const free = (px) => S.some((s) => s.k === 'ground' && px > s.x + 20 && px < s.x + s.w - 20) && !S.some((s) => s.k === 'stack' && px > s.x - 24 && px < s.x + s.w + 24) && !(boss && px > boss.x0 - 2 * T && px < boss.x1 + 2 * T)
  for (let px = 5 * T; px < Math.min(poleX, castleX) - 6 * T; px += T * (3 + r.int(0, 3))) if (free(px)) D.push({ k: r.pick(KINDS), x: px, txt: r.pick(SIGNS) })
  x += (lvl === LAST ? 64 : 40) * T
  return { S, I, E, C, D, H, chase, poleX, castleX, boss, goalX: lvl === LAST ? castleX + 70 : poleX, endX: x }
}

const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y

const PORTADA = {
  bg: (g, w, h) => { const sc = h / 520, gy = h * 0.66; const b = plazaBg(g, w, h, gy, sc, 0, 40); b.sky(); b.land(); g.fillStyle = '#c98a4e'; g.fillRect(0, gy, w, h) },
  heroes: [
    { get src() { return pic('p-claudia', 60, 66, 7, (g) => drawChar(g, 'claudia', 30, 63, 0.06, { run: true, mood: 'laugh' })) }, h: 76, x: -30, z: 2 },
    { get src() { return pic('p-michel', 60, 66, 7, (g) => drawChar(g, 'michel', 30, 63, 0.2, { run: true })) }, h: 72, x: 0, z: 1 },
    { get src() { return pic('p-plaza', 90, 90, 6, (g) => drawPlaza(g, 45, 40, 0.3, 1.7)) }, h: 46, x: 31, y: 50, z: 2 },
  ],
  tint: ['#ffe066', '#b8482a'], by: 'El juego de Claudia y Michel', time: '6 min', props: ['📚', '☕', '🛡️'],
}

export default function Plaza({ seed, theme, onFinish, onParte }) {
  const canvasRef = useRef(null)
  const keys = useRef({ l: 0, r: 0, j: 0 })
  const [started, setStarted] = useState(!!theme.directo) // directo y desde: solo en los ensayos, para entrar en una parte concreta
  const [leida, setLeida] = useState(!!theme.directo) // la carta de PDR SNCHZ, antes del primer nivel
  const [hud, setHud] = useState({ score: 0, books: 0, lvl: 0 })
  const [left, setLeft] = useState(LEVELS[0].time)
  const [banner, setBanner] = useState(null)
  const [end, setEnd] = useState(null)
  const [fight, setFight] = useState(false)
  const [cine, setCine] = useState(false) // escena sin mando: se esconden los botones
  const nameA = theme.p1 || 'Claudia', nameB = theme.p2 || 'Michel'

  useEffect(() => {
    if (!started || !leida) return
    const cv = canvasRef.current, ctx = cv.getContext('2d', { alpha: false })
    let W, H, dpr, sc, gy, viewW, zm = 1, zmTo = 1
    const fit = () => {
      const d = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight
      if (!w || !h || (W === w && H === h && dpr === d)) return // cambiar el tamaño borra el lienzo: solo si de verdad ha cambiado
      dpr = d; W = w; H = h; cv.width = W * dpr; cv.height = H * dpr
      gy = H - Math.min(104, H * 0.2)
      sc = Math.min(W / 320, gy / 330)
      viewW = W / (sc * zm)
    }
    fit(); plazaBg(ctx, W, H, gy, sc) // los tres niveles quedan pintados antes de empezar
    const rs = makeRng(seed + 3), ra = makeRng(seed + 17)
    const stars = Array.from({ length: 70 }, () => ({ x: rs.next(), y: rs.next() * 0.8, s: rs.next() < 0.2 ? 2 : 1, a: 0.3 + rs.next() * 0.6 }))
    const G = { score: 0, books: 0, stomps: 0, hits: 0, falls: 0, flags: 0, timeBonus: 0, caught: false, done: false, t: 0, lvl: -1 }
    let L, P, cam, tl, phase, seq, plaza, parts, floats, say, trail, dust, wasAir, fallLog, inv, star, boost, shield, combo, ctrlLock, lastSafe, pops
    let B, waves, shots, plaza2, shotCd, shake, script, papers, staples, bq, bcam = null
    let CH, M, SP, balls, scans, camK, freeze = 0, slow = 0, rings, stamp, toner, ds
    const CROWD = ['antonio', 'mario', 'paula', 'alvarito', 'carmen', 'esther', 'mabel', 'cristina', 'andrea', 'camille']
    const faces = makeFaces(Math.min(2, (window.devicePixelRatio || 1)) * 1.6); faces.preload(GRUPO, ['happy'])
    G.tandem = 0; G.bossDown = false
    const enSala = () => ['intro', 'fight', 'mintro', 'mecha', 'renace', 'super'].includes(G.boss)
    const push = () => setHud({ score: G.score, books: G.books, lvl: G.lvl })
    const float = (x, y, txt, c = '#ffe066') => floats.push({ x, y, txt, c, t: G.t })
    const burst = (x, y, cols, n = 10) => { for (let k = 0; k < n; k++) parts.push({ x, y, vx: (Math.random() - 0.5) * 260, vy: -Math.random() * 280 - 60, t: G.t, c: cols[k % cols.length] }) }
    const talk = (text, who = 'p', d = 1.6) => { say = { text, who, until: G.t + d } }
    const lead = () => (LEVELS[G.lvl].who === 'michel' ? 'michel' : 'claudia')
    const zone = () => LEVELS[G.lvl].ph
    const line = (kind) => { const a = LINES[lead()][kind]; return a[Math.floor(Math.random() * a.length)] }

    function startLevel(i) {
      G.lvl = i
      L = buildLevel(i, seed)
      P = { x: 3 * T, y: -44, w: 20, h: 44, vx: 0, vy: 0, onG: false, coyote: 0, buf: 0, face: 1, jumping: false }
      cam = 0; tl = LEVELS[i].time; phase = 'play'; seq = 0
      plaza = { x: 9 * T, y: -150, inCastle: false }
      parts = []; floats = []; trail = []; pops = []; dust = []; wasAir = false; fallLog = []; say = null
      B = null; waves = []; shots = []; papers = []; staples = []; bq = []; plaza2 = null; shotCd = 0; shake = 0; script = null; G.boss = null; G.hearts = 0; setFight(false); setCine(false)
      CH = L.chase ? { ...L.chase, x: 0, st: 0, hits: 0, rot: 0 } : null; M = null; SP = null; balls = []; scans = []; rings = []; stamp = null; toner = []; ds = null; camK = 0.4; freeze = 0; slow = 0; zm = zmTo = 1; viewW = W / sc
      musica.play(PISTA[i], 1.1); onParte?.(i)
      inv = 0; star = 0; boost = 0; shield = false; combo = 0; ctrlLock = 0; lastSafe = { x: 3 * T, y: -44 }
      setLeft(tl); push()
      setBanner({ i, name: LEVELS[i].name, desc: LEVELS[i].desc }); setTimeout(() => setBanner(null), 2300)
      if (i) sfx.level()
      setTimeout(() => talk(TAUNT[i % TAUNT.length], 'plaza', 2), 900)
    }
    const desde = theme.directo ? theme.desde || 0 : 0 // ensayo por partes: 5 = el becario, 6 = la fotocopiadora, 7 = cuando renace
    startLevel(Math.min(desde, LAST))
    if (desde > LAST) { P.x = L.boss.x0 - 20; lastSafe.x = P.x; cam = P.x - 100; plaza.x = P.x + 180 }

    // ---------- física ----------
    const solidsNear = (x0, x1) => L.S.filter((s) => s.x < x1 && s.x + s.w > x0)
    function moveBody(b, dt, isPlayer) {
      const near = solidsNear(b.x - 40, b.x + b.w + 40)
      b.x += b.vx * dt
      let hitWall = false
      for (const s of near) {
        if (s.oneway || !overlap(b, s)) continue
        if (b.vx > 0) b.x = s.x - b.w; else if (b.vx < 0) b.x = s.x + s.w
        hitWall = true; if (isPlayer) b.vx = 0
      }
      const prevBottom = b.y + b.h
      b.vy = Math.min(b.vy + GRAV * dt, 950); b.y += b.vy * dt
      b.onG = false
      for (const s of near) {
        if (!overlap(b, s)) continue
        if (s.oneway) { if (b.vy >= 0 && prevBottom <= s.y + 2) { b.y = s.y - b.h; b.vy = 0; b.onG = s } continue }
        if (b.vy > 0) { b.y = s.y - b.h; b.vy = 0; b.onG = s }
        else if (b.vy < 0) { b.y = s.y + s.h; b.vy = 0; if (isPlayer) headBump(s) }
      }
      return hitWall
    }
    function headBump(s) {
      if (s.k !== 'q' && s.k !== 'brick') return
      s.bump = 0.18; snd.bump()
      for (const e of L.E) if (!e.dead && !e.fly && e.x + e.w > s.x && e.x < s.x + s.w && Math.abs(e.y + e.h - s.y) < 4) kill(e, 100)
      if (s.used || !s.give) return
      if (s.k === 'brick') { s.give = null; addBook(s.x + 16, s.y - 10); pops.push({ k: 'book', x: s.x + 16, y: s.y, t: G.t }); return }
      s.used = true
      const g = s.give
      pops.push({ k: g, x: s.x + 16, y: s.y, t: G.t })
      if (g === 'coffee') { boost = 5; G.score += 50; float(s.x + 16, s.y - 30, '☕ ¡Cafelito! Turbo'); sfx.star() }
      else if (g === 'star') { star = 7; G.score += 100; float(s.x + 16, s.y - 30, '📚 ¡Temario completo!'); sfx.star() }
      else if (g === 'shield') { shield = true; G.score += 50; float(s.x + 16, s.y - 30, '🛡️ Escudo anti-nervios'); sfx.star() }
      else { for (let k = 0; k < 5; k++) setTimeout(() => addBook(s.x + 16, s.y - 20), k * 90) }
      push()
    }
    function addBook(x, y) { G.books++; G.score += 10; snd.book(G.books); float(x, y - 8, '+10', '#fff'); push() }
    function kill(e, pts) {
      e.dead = G.t; G.stomps++; G.score += pts; float(e.x + e.w / 2, e.y - 10, `+${pts}`); push()
      burst(e.x + e.w / 2, e.y + e.h / 2, e.k === 'chuleta' ? ['#fff', '#cfe'] : ['#2fa84f', '#111', '#ffd23f'], 8)
    }
    function hurt() {
      if (inv > 0 || star > 0 || phase !== 'play') return
      if (shield) { shield = false; inv = 1.2; float(P.x + 10, P.y - 10, '🛡️ ¡Escudo!', '#7fd3ff'); sfx.tap(); return }
      G.hits++; G.score = Math.max(0, G.score - 100); inv = 1.8; ctrlLock = 0.35
      P.vx = -170 * P.face; P.vy = -330
      float(P.x + 10, P.y - 10, '−100', '#ff6b6b'); talk(line('bad')); sfx.bad(); push()
    }
    function press() {
      if (phase !== 'play') return
      if (G.boss === 'super') { superTap(); return }
      keys.current.j = 1
      if (P.onG || P.coyote > 0) doJump(); else P.buf = 0.13
    }
    function puff(n = 4) { for (let k = 0; k < n; k++) dust.push({ x: P.x + P.w / 2 + (k - (n - 1) / 2) * 7, y: P.y + P.h - 2, d: (k - (n - 1) / 2), t: G.t }) }
    function doJump() { puff(3); P.vy = -JUMP; P.onG = false; P.coyote = 0; P.buf = 0; P.jumping = true; snd.jump() }

    // ---------- jefe: el becario ----------
    const bossCx = () => B.x + B.w / 2
    const cageX = () => (L.boss.x0 + L.boss.x1) / 2
    const mate = () => { const q = trail[Math.max(0, trail.length - 14)]; return q ? { x: q.x + P.w / 2 - 30, y: q.y + P.h } : { x: P.x - 20, y: P.y + P.h } }
    const bag = {}
    const bl = (k) => { if (!bag[k]?.length) { const a = [...BL[k]]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } bag[k] = a } return bag[k].pop() }
    let lastB = -9
    const bsay = (k, p = 1, force = false) => { if (Math.random() > p) return false; if (!force && G.t - lastB < 1.6) return false; lastB = G.t; talk(bl(k), 'b', 2); return true }
    const STUN = [0, 3.2, 2.6, 2.2], SPD = [0, 0.75, 1.05, 1.25] // la fase 1 enseña a pelear: todo más lento
    function startBoss() {
      G.boss = 'intro'; setCine(true); musica.play('montana', 1.5); onParte?.(5); seq = 0; ctrlLock = 99; P.vx = 0; keys.current.r = 0; keys.current.l = 0
      B = { x: Math.min(L.boss.x1 - 3 * T, P.x + 210), y: -520, w: 40, h: 76, vx: 0, vy: 0, hp: 16, max: 16, st: 'drop', tt: 0, face: -1, inv: 0, calls: 0, onG: false, phase: 1, helmet: false }
      G.hearts = G.maxH = 5
      script = [[0.8, 'b', '¡Alto! Traigo carta de PDR SNCHZ', 1.7], [2.6, 'p', '¿De quién?', 1.1], [3.8, 'b', 'Del jefe de mi jefe. Firmada y con huellita', 1.8],
        [5.7, 'm', '¿Y qué dice la carta?', 1.1], [6.9, 'b', 'Que no aprobéis. Bajo ningún concepto', 1.8], [8.8, 'b', 'Así que os paro yo. Con educación', 1.9],
        [10.8, 'm', '¡A por él, en equipo!', 1.2]].map(([at, who, text, d]) => ({ at, who, text, d }))
      setBanner({ i: 'boss', boss: true, name: '¡El becario!', desc: 'Písale la cabeza y tírale libros' }); setTimeout(() => setBanner(null), 2300)
      sfx.boom(); talk('¡Socorro! 😱', 'plaza', 1.4)
    }
    function throwBook() {
      if (G.boss === 'super') { superTap(); return }
      if ((G.boss !== 'fight' && G.boss !== 'mecha') || shotCd > 0 || phase !== 'play') return
      const tx = M ? M.x : bossCx(), m = mate(), dir = tx > m.x ? 1 : -1, d = Math.abs(tx - m.x)
      shots.push({ x: m.x, y: m.y - 34, vx: Math.max(330, Math.min(520, d * 1.3)) * dir, vy: -190, r: 0 }); shotCd = 0.7
      beep(520, 0.09, 'triangle', 0.05, 900)
      if (Math.random() < 0.2) talk(['¡Toma, 1492!', '¡Lección de Historia!', '¡Por Itálica!', 'Tema 1: ¡fuera becarios!', '¡Esto entra en el examen!'][Math.floor(Math.random() * 5)], 'm', 1.2)
    }
    function hitBoss(n, kind) {
      if (!B || B.st === 'defeat' || B.st === 'rage') return
      B.hp = Math.max(0, B.hp - n); B.inv = 0.25
      const pts = kind === 'stomp' ? 300 : kind === 'tandem' ? 500 : 100
      G.score += pts; if (kind === 'tandem') G.tandem++
      float(bossCx(), B.y - 40, kind === 'tandem' ? `¡TÁNDEM! +${pts}` : `+${pts}`, kind === 'tandem' ? '#7dffb0' : '#ffe066')
      burst(bossCx(), B.y + 20, kind === 'tandem' ? ['#7dffb0', '#ffe066', '#fff'] : ['#4f8a68', '#b3263a', '#fff'], kind === 'tandem' ? 16 : 9)
      kind === 'book' ? beep(240, 0.12, 'square', 0.06, 120) : sfx.good()
      shake = kind === 'book' ? 0.08 : 0.22; push()
      if (kind !== 'book') { freeze = kind === 'tandem' ? 0.07 : 0.05; rings.push({ x: bossCx(), y: B.y + 30, t: G.t, r: 90, c: kind === 'tandem' ? '125,255,176' : '255,224,102' }) }
      if (B.hp <= 0) { startMecha(); return }
      const ph = B.hp > 11 ? 1 : B.hp > 5 ? 2 : 3
      if (ph > B.phase) { // cambio de fase: se para, se queja y vuelve más fuerte
        B.phase = ph; B.st = 'rage'; B.tt = 2.6; B.vx = 0; B.helmet = false; shake = 0.35; sfx.level(); lastB = G.t
        if (ph === 2) { talk('Jefe… ¿esto cuenta como horas extra?', 'b', 1.6); bq.push({ at: G.t + 1.6, text: '¿No? Pues me pongo la carpeta' }); setBanner({ i: 'f2', boss: true, tag: 'FASE 2', name: 'Horas extra', desc: 'Un libro le quita la carpeta; luego, pisotón' }) }
        else { talk('Vale. Ahora me lo tomo en serio', 'b', 1.6); bq.push({ at: G.t + 1.6, text: 'Esto en LinkedIn es «resiliencia»' }); setBanner({ i: 'f3', boss: true, tag: 'FASE 3', name: 'A la desesperada', desc: 'Grapadora, fotocopias y doble embestida' }) }
        setTimeout(() => setBanner(null), 2300)
        return
      }
      if (kind === 'tandem') bsay('tandem', 0.6); else if (kind === 'book') bsay('book', 0.4)
    }
    function bossDown() {
      B.st = 'defeat'; B.tt = 0; B.vx = 0; G.boss = 'won'; G.bossDown = true; setFight(false); B.helmet = false
      setCine(false); ctrlLock = 0; zmTo = 1; musica.play('alegria', 1.5)
      G.score += 1500; float(bossCx(), B.y - 70, '¡BECARIO DERROTADO! +1500', '#7dffb0'); sfx.end(); shake = 0.4
      for (const e of L.E) if (!e.dead && e.x > L.boss.x0 - 40 && e.x < L.boss.x1 + 40) kill(e, 50)
      papers = []; staples = []; waves = []
      talk('Vale… habéis ganado. Sois buenísimos', 'b', 2)
      plaza2 = { x: plaza.x, y: plaza.y }; push()
    }
    function bossHurtsPlayer() { // 5 corazones; si se acaban, a la cola (solo la máquina renacida recupera un poco de vida)
      if (inv > 0 || star > 0 || phase !== 'play') return
      const hadShield = shield
      hurt(); inv = Math.max(inv, 2.4)
      if (hadShield || (G.boss !== 'fight' && G.boss !== 'mecha')) return
      G.hearts--; bsay('hurtP', 0.7)
      if (G.hearts <= 0) {
        G.hearts = G.maxH; G.score = Math.max(0, G.score - 300); if (M) { if (M.re) M.hp = Math.min(M.max, M.hp + 1); if (M.re) ds = { txt: 'HAS SUSPENDIDO', c: '190,30,40', t: G.t, d: 1.9 } } push()
        P.x = M && M.x < cageX() ? L.boss.x1 - 3 * T : L.boss.x0 + 2 * T; P.y = -P.h - 4; P.vx = 0; P.vy = 0; inv = 2.4
        float(P.x + 10, -120, M?.re ? '¡A la cola! La máquina recarga tóner' : '¡A la cola! Pero su daño se queda', '#ff6b6b'); bsay('wipe', 1, true); sfx.bad()
      }
    }
    function pickAttack() {
      const q = ra.next(), ph = B.phase
      const table = ph === 1 ? [['throw', 0.45], ['windup', 0.35], ['jump', 0.2]]
        : ph === 2 ? [['throw', 0.2], ['windup', 0.28], ['jump', 0.24], ['rain', 0.28]]
          : [['windup', 0.24], ['jump', 0.2], ['rain', 0.2], ['staple', 0.24], ['throw', 0.12]]
      let acc = 0; for (const [k, w] of table) { acc += w; if (q < acc) return k } return table[0][0]
    }
    function stepBoss(dt, prevBottom) {
      const { x0, x1 } = L.boss, k = keys.current
      B.inv -= dt; B.binv = (B.binv || 0) - dt; if (B.st !== 'defeat') B.tt -= dt
      const hpK = SPD[B.phase]
      for (const q of bq) if (!q.done && G.t >= q.at) { q.done = true; talk(q.text, 'b', 1.8); lastB = G.t }
      // física sencilla: suelo plano en la sala
      const wasG = B.onG
      B.vy = Math.min(B.vy + GRAV * dt, 1100); B.y += B.vy * dt; B.x += B.vx * dt
      if (B.y + B.h >= 0) {
        if (!wasG && B.vy > 300) { // aterriza: polvo, temblor y, si venía de un salto, ondas de choque
          shake = 0.25; burst(bossCx(), -4, ['#fff', '#cfe0ff'], 8)
          if (B.st === 'jump') {
            waves.push({ x: bossCx() - 20, d: -1 }, { x: bossCx() + 20, d: 1 }); sfx.boom()
            if (B.phase === 3 && !B.again) { B.again = true; B.vy = -780; B.vx = Math.max(-320, Math.min(320, (P.x - B.x) / 0.75)); B.onG = false } // salto doble
            else { B.st = 'walk'; B.tt = 1.1 / hpK; B.again = false }
          }
          if (B.st === 'drop') { B.st = 'pose'; sfx.boom() }
          if (B.st === 'blown') { B.y = -B.h; B.vx = 0; B.vy = 0; bossDown(); return }
        }
        if (B.y + B.h >= 0) { B.y = -B.h; B.vy = 0; B.onG = true }
      } else B.onG = false
      if (B.st !== 'defeat') {
        const wall = B.x < x0 + 4 ? (B.x = x0 + 4, 1) : B.x + B.w > x1 - 4 ? (B.x = x1 - 4 - B.w, 1) : 0
        if (wall && B.st === 'charge') {
          shake = 0.2; sfx.boom(); B.vx = 0
          if (B.phase >= 2 && ra.next() < 0.35) { B.st = 'stun'; B.tt = 1.9; B.helmet = false; B.slip = true; bsay('slip', 1, true); burst(bossCx(), -10, ['#fff', '#dde'], 12) }
          else if (B.phase === 3 && !B.again) { B.again = true; B.st = 'windup'; B.tt = 0.4 }
          else { B.st = 'walk'; B.tt = 0.9 / hpK; B.again = false }
        }
      }
      const toP = P.x + P.w / 2 > bossCx() ? 1 : -1
      if (G.boss === 'fight') {
        if (B.st === 'walk') {
          B.face = toP; B.vx = 65 * hpK * B.face
          if (G.t - lastB > 7) bsay('idle', 1)
          if (B.tt <= 0) {
            if ((B.hp <= 10 && B.calls === 0) || (B.hp <= 4 && B.calls === 1)) { B.st = 'call'; B.tt = 1.2; B.vx = 0; B.calls++ }
            else {
              B.st = pickAttack(); B.thrown = 0; B.vx = 0
              B.tt = { windup: 0.75 / hpK, throw: 1.3, rain: 1.5, staple: 1.5, jump: 0 }[B.st]
              if (B.st === 'jump') { B.vy = -840; B.vx = Math.max(-300, Math.min(300, (P.x - B.x) / 0.8)); B.onG = false; beep(200, 0.3, 'square', 0.05, 600) }
              if (B.st === 'windup') bsay('charge', 0.5)
              if (B.st === 'throw') bsay('throw', 0.5)
              if (B.st === 'rain') { bsay('rain', 0.8); spawnRain() }
              if (B.st === 'staple') bsay('staple', 0.7)
            }
          }
        } else if (B.st === 'windup') { B.vx = 0; B.face = toP; if (B.tt <= 0) { B.st = 'charge'; B.vx = 340 * hpK * B.face; beep(150, 0.4, 'sawtooth', 0.05, 90) } }
        else if (B.st === 'throw') {
          B.vx = 0; B.face = toP
          const due = Math.floor((1.3 - B.tt) / 0.38)
          if (due > B.thrown && B.thrown < B.phase + 1 && B.thrown < 3) {
            B.thrown++
            const vx = Math.max(-340, Math.min(340, (P.x - B.x) / 0.95 + (ra.next() - 0.5) * 90))
            L.E.push({ k: 'chuleta', x: bossCx() + B.face * 16, y: B.y + 18, w: 16, h: 10, vx, vy: -430 })
            beep(700, 0.1, 'triangle', 0.05, 300)
          }
          if (B.tt <= 0) { B.st = 'walk'; B.tt = 1.2 / hpK }
        } else if (B.st === 'rain') { B.vx = 0; if (B.tt <= 0) { B.st = 'walk'; B.tt = 1 / hpK } }
        else if (B.st === 'staple') {
          B.vx = 0; B.face = toP
          const due = Math.floor((1.5 - B.tt) / 0.4)
          if (due > B.thrown && B.thrown < 3) { B.thrown++; staples.push({ x: bossCx() + B.face * 20, y: B.thrown === 2 && P.y + P.h < -50 ? -70 : -14, vx: 330 * B.face }); beep(1200, 0.05, 'square', 0.05, 600) }
          if (B.tt <= 0) { B.st = 'walk'; B.tt = 1 / hpK }
        } else if (B.st === 'call') {
          B.vx = 0
          if (B.tt < 1.15 && !B.called) { B.called = true; bsay('call', 1, true); const xs = B.phase === 3 ? [x0 + 12, (x0 + x1) / 2, x1 - 34] : [x0 + 12, x1 - 34]; for (const ex of xs) L.E.push({ k: 'elfo', x: ex, y: -260, w: 20, h: 34, vx: ex < P.x ? 50 : -50, vy: 0 }) }
          if (B.tt <= 0) { B.st = 'walk'; B.tt = 1; B.called = false }
        } else if (B.st === 'stun') {
          B.vx = 0
          if (B.tt <= 0) { B.st = 'walk'; B.tt = 0.7; B.slip = false; if (B.phase >= 2) { B.helmet = true; bsay('helmet', 0.5) } }
        } else if (B.st === 'rage') {
          B.vx = 0; if (B.tt <= 0) { B.st = 'walk'; B.tt = 0.6; if (B.phase >= 2) B.helmet = true }
        } else if (B.st === 'pose') B.vx = 0
      }
      if (B.st === 'defeat') {
        B.tt += dt
        if (B.tt < 7.4) { const d = P.x + P.w / 2 - bossCx(); B.face = Math.sign(d) || 1; B.vx = Math.abs(d) > 110 ? 70 * B.face : 0 } // se acerca, cabizbajo, a pedir los apuntes
        if (B.tt > 2.3 && !B.said) { B.said = true; talk('Oye… ¿me pasáis los apuntes?', 'b', 1.9) }
        if (B.tt > 4.3 && !B.said2) { B.said2 = true; talk('¡Claro! Toma 😂', 'p', 1.3); shots.push({ x: P.x + P.w / 2, y: P.y + 4, vx: (bossCx() - P.x) / 0.6, vy: -360, r: 0, gift: true }) }
        if (B.tt > 5.6 && !B.said3) { B.said3 = true; B.apuntes = true; talk('Jefe… le dejo, que tengo que estudiar', 'b', 2) }
        if (B.tt > 7.4) { B.face = 1; B.vx = 260; if (B.onG) B.vy = -420 }
        if (B.x > L.castleX + 600) B.gone = true
      }
      // choque con el becario
      if (G.boss === 'fight' && B.st !== 'defeat') {
        const hb = { x: B.x + 4, y: B.y + 8, w: B.w - 8, h: B.h - 8 }
        if (overlap(P, hb)) {
          if (P.vy > 0 && prevBottom <= B.y + (B.phase === 1 ? 40 : 28)) { // con margen: es más alto que casi todo el salto
            if (B.helmet) { // con la carpeta puesta, el pisotón rebota
              float(bossCx(), B.y - 30, '¡CLONK!', '#9fd0ff'); beep(900, 0.08, 'square', 0.05, 500); bsay('bonk', 0.7)
              if (Math.random() < 0.5) talk('¡Michel, quítale la carpeta!', 'p', 1.3)
            } else if (B.st !== 'stun' && B.st !== 'rage' && B.inv <= 0) {
              hitBoss(2, 'stomp')
              if (B.hp > 0 && B.st !== 'rage') { B.st = 'stun'; B.tt = STUN[B.phase]; B.vx = 0; if (!bsay('stomp', 0.5)) talk(['¡Ahora, Michel!', '¡Dale con un libro!', '¡Está mareado!'][Math.floor(Math.random() * 3)], 'p', 1.3) }
            }
            P.vy = k.j ? -700 : -540; P.jumping = true; snd.stomp()
          } else if (B.st === 'charge' || B.st === 'jump' || (B.phase === 3 && B.st !== 'stun' && B.st !== 'rage')) bossHurtsPlayer()
          else if (B.st !== 'stun' && B.st !== 'rage') P.x += (P.x + P.w / 2 < bossCx() ? -1 : 1) * 170 * dt // rozarle mientras anda solo empuja
        }
      }
      hazards(dt, hpK)
      // libros de Michel
      for (const b of shots) {
        b.vy += 650 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += dt * 14
        if (b.y > 0 || b.x < x0 - 40 || b.x > x1 + 200) { b.dead = true; continue }
        if (b.gift) { if (B.st === 'defeat' && overlap({ x: b.x - 7, y: b.y - 7, w: 14, h: 14 }, B)) b.dead = true; continue }
        if (B.st === 'defeat' || B.st === 'rage' || B.inv > 0 || !overlap({ x: b.x - 7, y: b.y - 7, w: 14, h: 14 }, { x: B.x, y: B.y - (B.helmet ? 30 : 0), w: B.w, h: B.h + (B.helmet ? 30 : 0) })) continue
        b.dead = true
        if (B.helmet) { // el libro le tumba la carpeta: ahora Claudia puede pisarle
          B.helmet = false; B.inv = 0.2; G.score += 50; float(bossCx(), B.y - 40, '¡Carpeta fuera! +50', '#9fd0ff'); push()
          parts.push({ x: bossCx(), y: B.y - 28, vx: 120 * -B.face, vy: -260, t: G.t, c: '#1f6bb5' }); beep(600, 0.1, 'square', 0.05, 300)
          bsay('helmetOff', 0.8, true); if (Math.random() < 0.6) setTimeout(() => talk('¡Ahora, pisotón!', 'p', 1.1), 900)
        } else if (B.st === 'stun') hitBoss(2, 'tandem')
        else if (B.st === 'charge' || B.st === 'jump' || B.binv > 0) { float(bossCx(), B.y - 30, '¡Parado!', '#ddd'); beep(300, 0.06, 'square', 0.04, 200); bsay('block', 0.35) }
        else { hitBoss(1, 'book'); B.binv = 1.1 }
      }
      shots = shots.filter((b) => !b.dead)
    }
    function hazards(dt, hpK) {
      const { x0, x1 } = L.boss
      // ondas de choque (se esquivan saltando o subiendo a una plataforma)
      for (const w of waves) { w.x += w.d * 270 * hpK * dt; if (w.x < x0 || w.x > x1) w.dead = true; if (!w.dead && overlap(P, { x: w.x - 12, y: -18, w: 24, h: 18 })) bossHurtsPlayer() }
      waves = waves.filter((w) => !w.dead)
      // lluvia de fotocopias: primero la sombra, luego caen
      for (const q of papers) { if (G.t < q.t0) continue; q.y += 330 * dt; if (q.y > -6) { q.dead = true; burst(q.x, -6, ['#fff', '#dde'], 3) } else if (overlap(P, { x: q.x - 9, y: q.y - 11, w: 18, h: 22 })) { q.dead = true; bossHurtsPlayer() } }
      papers = papers.filter((q) => !q.dead)
      // grapas
      for (const q of staples) { q.x += q.vx * dt; if (q.x < x0 - 20 || q.x > x1 + 20) q.dead = true; else if (overlap(P, { x: q.x - 8, y: q.y - 5, w: 16, h: 10 })) { q.dead = true; bossHurtsPlayer() } }
      staples = staples.filter((q) => !q.dead)
    }
    // ---------- persecución: algo enorme viene por detrás ----------
    function stepChase(dt) {
      const K = CAZA[CH.k]
      if (CH.st === 0 && P.x > CH.x0) {
        CH.st = 1; CH.x = cam - 90; zmTo = 0.8; shake = 0.5; sfx.boom(); musica.play('cancan', 1.5); talk(K.say, 'p', 2)
        setBanner({ i: 'caza', boss: true, tag: 'PERSECUCIÓN', name: K.name, desc: K.desc }); setTimeout(() => setBanner(null), 2300)
      }
      if (CH.st !== 1) return
      // aprieta si te alejas y afloja si te tiene encima: siempre se la ve venir
      const gap = P.x - CH.x, v = Math.max(110, Math.min(350, 185 + (gap - 145) * 1.6))
      CH.x += v * dt; CH.rot += v * dt / K.r
      if ((CH.dust = (CH.dust || 0) + dt) > 0.07) { CH.dust = 0; parts.push({ x: CH.x - 20 + Math.random() * 60, y: -4, vx: -60 + Math.random() * 90, vy: -120 - Math.random() * 120, t: G.t, c: CH.k === 'roca' ? '#c9ad8a' : '#fff3d6' }) }
      if ((CH.snd = (CH.snd || 0) + dt) > 0.28) { CH.snd = 0; beep(62, 0.2, 'triangle', 0.12, 40) }
      for (const e of L.E) if (!e.dead && e.x < CH.x + K.r - 10 && e.x > CH.x - 120) { e.dead = G.t; burst(e.x + 10, e.y + 10, ['#2fa84f', '#111', '#ffd23f'], 6) }
      if (P.x < CH.x + K.r - 8) { // te pilla: empujón hacia delante y se queda atrás
        const libre = inv > 0 || star > 0
        CH.x = P.x - 270; if (!libre) { CH.hits++; hurt() }
        P.vx = 300; P.vy = -420; P.face = 1; ctrlLock = 0.2; shake = 0.35; sfx.boom()
      }
      if (P.x > CH.x1) CH.x += 260 * dt // ya has llegado: que se estrelle
      if (CH.x > CH.x1 - 40) {
        CH.st = 2; zmTo = 1; shake = 0.5; sfx.boom(); burst(CH.x1, -50, CH.k === 'roca' ? ['#9a8068', '#6f5a4c', '#d8c4a4'] : ['#7a1a1a', '#1f4a7a', '#fff8e6', '#c9952e'], 34); rings.push({ x: CH.x1, y: -40, t: G.t, r: 160, c: '255,230,180' })
        musica.play(PISTA[G.lvl], 1.1)
        if (!CH.hits) { G.score += 400; float(P.x + 10, P.y - 30, K.ok, '#7dffb0'); sfx.star(); push() }
      }
    }

    // ---------- la Fotocopiadora 3000 ----------
    const later = (at, fn) => M.ev.push({ at, fn })
    function startMecha() { // el becario, derrotado, tiene un plan B
      const cx = cageX()
      G.boss = 'mintro'; seq = 0; ctrlLock = 99; P.vx = 0; keys.current.l = keys.current.r = 0; setFight(false); setCine(true); musica.stop(0.4)
      B.st = 'rage'; B.tt = 99; B.vx = 0; B.helmet = false; B.phase = 1; waves = []; papers = []; staples = []; shots = []; inv = 0
      for (const e of L.E) if (!e.dead && e.x > L.boss.x0 - 40 && e.x < L.boss.x1 + 40) kill(e, 50)
      onParte?.(6)
      const side = P.x < cx ? 1 : -1
      M = { x: Math.max(cx - 180, Math.min(cx + 180, P.x + side * 240)), y: -900, vy: 0, face: -side, hp: 12, max: 12, st: 'off', tt: 0, open: 0, scan: 0, print: 0, arm: 0, squash: 0, swell: 0, hot: false, inv: 0, ev: [], n: 0, txt: 'HOLA' }
      later(0.2, () => talk('Vale, vale… ¿me dejáis un segundo?', 'b', 1.6))
      later(1.9, () => talk('Jefe… cojo la grande. Luego relleno el parte', 'b', 1.9))
      later(2.2, () => { zmTo = 0.76 })
      later(3.0, () => { M.sombra = true; beep(900, 1, 'sine', 0.06, 120) })
      later(3.9, () => talk('¿Qué grande?', 'p', 0.8))
      later(4.0, () => { M.st = 'fall'; M.y = -760; M.vy = 200 })
      later(5.4, () => { B.st = 'drop2'; B.mount = true; burst(bossCx(), B.y + 20, ['#fff', '#cfe0ff'], 12); beep(300, 0.3, 'square', 0.05, 900) })
      later(5.6, () => { M.txt = 'CALENTANDO'; talk('Me han dado un cursillo. De una hora', 'b', 1.5) })
      later(7.0, () => { setBanner({ i: 'cop', boss: true, tag: 'JEFE FINAL (AHORA SÍ)', name: 'LA FOTOCOPIADORA 3000', desc: 'Pisa sus bolas de papel para devolvérselas' }); setTimeout(() => setBanner(null), 2300); musica.play('destino', 1.7) })
      later(8.6, () => { G.boss = 'mecha'; G.hearts = G.maxH = 5; seq = 0; ctrlLock = 0; M.st = 'idle'; M.tt = 0.8; M.txt = 'LISTA'; setCine(false); setFight(true); talk('¡Tú tira libros, que yo salto!', 'p', 1.5); push() })
      if (desde > 6) { L.boss.x0 = cx - 270; L.boss.x1 = cx + 270; M.y = 0; M.x = cx + side * 60; B.mount = true; zmTo = 0.76; startRenace() }
    }
    // parece destruida… y renace peor, como los jefes de los juegos difíciles
    function startRenace() {
      G.boss = 'renace'; seq = 0; ctrlLock = 99; P.vx = 0; keys.current.l = keys.current.r = 0; setFight(false); setCine(true); musica.stop(0.3); onParte?.(7)
      balls = []; scans = []; waves = []; papers = []; shots = []; inv = 0
      for (const e of L.E) if (!e.dead && e.x > L.boss.x0 - 40 && e.x < L.boss.x1 + 40) kill(e, 50)
      M.ev = []; M.y = 0; M.st = 'rota'; M.tt = 99; M.txt = 'ERROR'; M.swell = 1; slow = 0.7; shake = 0.8; sfx.boom(); setTimeout(sfx.boom, 260)
      rings.push({ x: M.x, y: -90, t: G.t, r: 220, c: '255,224,102' }); burst(M.x, -90, ['#fff', '#ffe066', '#cfd8e4', '#ff5a6e'], 40)
      later(0.6, () => { M.swell = 0; M.txt = ' '; ds = { txt: 'MÁQUINA DESTRUIDA', c: '232,193,90', t: G.t, d: 2.6 }; beep(196, 1.8, 'sine', 0.09, 98); beep(294, 1.8, 'triangle', 0.05, 147) })
      later(1.5, () => talk('¡La tenemos! ¡Se acabó!', 'p', 1.5))
      later(3.3, () => talk('Buf, menos mal. ¿Quién firma el parte?', 'b', 1.7))
      later(5.1, () => { M.noche = 1; M.txt = 'REINICIO'; beep(55, 1.6, 'sawtooth', 0.09, 110); talk('Oye… ¿eso se está moviendo?', 'm', 1.4) })
      later(6.6, () => {
        M.re = M.hot = true; M.st = 'off'; M.txt = 'x666'; M.hp = 0; M.max = 18; M.squash = 1; freeze = 0.12; shake = 1; sfx.boom(); setTimeout(sfx.boom, 180); beep(70, 1.2, 'sawtooth', 0.11, 40); musica.play('diesirae', 1.8)
        for (const [d, c] of [[180, '255,70,50'], [300, '150,60,200']]) rings.push({ x: M.x, y: -80, t: G.t, r: d, c }); burst(M.x, -80, ['#1a0f1e', '#ff4a30', '#7a3ab0', '#ff9a3a'], 44); try { navigator.vibrate?.([60, 40, 120]) } catch {}
      })
      later(7.2, () => talk('Esto parece un boss del Dark Souls', 'b', 2.1))
      later(9.4, () => { talk('¿Y la hoguera para guardar?', 'p', 1.5); setBanner({ i: 're', boss: true, tag: 'FASE 2 · RENACE', name: 'LA SEÑORA DEL TÓNER', desc: '¡Sal de los charcos negros antes de que revienten!' }); setTimeout(() => setBanner(null), 2300) })
      later(11.3, () => { G.boss = 'mecha'; G.hearts = G.maxH = 5; seq = 0; ctrlLock = 0; M.hp = M.max; M.st = 'idle'; M.tt = 1; M.n = 0; M.last = null; setCine(false); setFight(true); lastB = G.t; push() })
    }
    const M_AT = [['balls', 0.4], ['scan', 0.2], ['print', 0.12], ['hop', 0.28]], M_HOT = [['balls', 0.26], ['toner', 0.3], ['scan', 0.16], ['rain', 0.12], ['hop', 0.16]]
    function hitMecha(n, kind) {
      if (G.boss !== 'mecha') return
      M.hp = Math.max(0, M.hp - n); M.inv = 0.15
      const pts = kind === 'ball' ? 400 : kind === 'tandem' ? 200 : 25, top = -150
      G.score += pts; float(M.x, top - 30, kind === 'ball' ? `¡DEVUELTA! +${pts}` : kind === 'tandem' ? `¡TÁNDEM! +${pts}` : `+${pts}`, kind === 'libro' ? '#fff' : '#7dffb0'); push()
      if (kind === 'ball') {
        G.balls = (G.balls || 0) + 1; M.st = 'jam'; M.tt = 3.4; M.txt = 'ATASCO'; scans = []; freeze = 0.12; shake = 0.4; sfx.boom(); rings.push({ x: M.x, y: -90, t: G.t, r: 150, c: '125,255,176' })
        burst(M.x, -90, ['#fff', '#7dffb0', '#ffe066'], 24); if (!bsay('atasco', 0.7)) talk('¡Ahora, Michel, a libros!', 'p', 1.3)
      } else if (kind === 'tandem') { G.tandem++; freeze = 0.04; shake = 0.18; sfx.good(); burst(M.x, -110, ['#7dffb0', '#ffe066', '#fff'], 10) } else beep(300, 0.06, 'square', 0.05, 180)
      if (M.hp <= 0) M.re ? startSuper() : startRenace()
    }
    function stepMecha(dt, prevBottom) {
      const { x0, x1 } = L.boss, K = M.re ? 1.15 : 1, k = keys.current
      if (G.boss === 'renace') { seq += dt; if (M.re) M.hp = Math.min(M.max, Math.max(0, (seq - 7.6) / 2.6) * M.max); M.osc = Math.min(1, (M.osc || 0) + (M.noche ? dt : 0)) }
      if (G.boss === 'mintro') { // la sala se estrecha para que quepan todos en pantalla
        seq += dt; const cx = cageX(), k2 = Math.min(1, dt * 1.6), h = L.boss.x1 - cx, nh = h + (270 - h) * k2; L.boss.x0 = cx - nh; L.boss.x1 = cx + nh
      }
      for (const q of M.ev) if (!q.done && (G.boss === 'mintro' || G.boss === 'renace') && seq >= q.at) { q.done = true; q.fn() }
      M.inv -= dt; M.tt -= dt; M.squash = Math.max(0, M.squash - dt * 3)
      const ease = (a, b, v) => a + (b - a) * Math.min(1, dt * v)
      M.open = ease(M.open, M.st === 'jam' || M.st === 'rota' ? 1 : 0, 9); M.arm = ease(M.arm, M.st === 'balls' || M.st === 'print' ? 1 : 0, 8)
      // caída y saltos
      if (M.st === 'fall' || M.st === 'air') {
        M.vy += 2100 * dt; M.y += M.vy * dt; if (M.st === 'air') M.x += M.vx * dt
        if (M.y >= 0) {
          M.y = 0; M.squash = 1; shake = 0.6; sfx.boom(); burst(M.x, -8, ['#fff', '#cfe0ff', '#aab'], 26); rings.push({ x: M.x, y: -6, t: G.t, r: 190, c: '200,220,255' })
          if (M.st === 'fall') M.st = 'off'
          else { waves.push({ x: M.x - 60, d: -1 }, { x: M.x + 60, d: 1 }); M.face = M.x > cageX() ? -1 : 1; if (M.re && !M.again && ra.next() < 0.5) { M.again = true; M.st = 'hop'; M.tt = 0.55 } else { M.again = false; M.st = 'idle'; M.tt = 1.3 / K } if (Math.abs(P.x + P.w / 2 - M.x) < 66 && P.y + P.h > -60) bossHurtsPlayer() }
        }
      }
      if (B.mount) { B.x = M.x + 18 * -M.face - B.w / 2; B.y = M.y - 138 - B.h - 30; B.face = M.face }
      if (G.boss === 'super') { stepSuper(dt); return }
      if (G.boss !== 'mecha') return
      if (G.t - lastB > 6) bsay(M.re ? 'renace' : 'maquina', 1)
      if (M.st === 'idle' && M.tt <= 0) {
        const tb = M.hot ? M_HOT : M_AT; let q = ra.next(), pick = 'balls'
        if (M.n++ % 3) for (const [a, w] of tb) { q -= w; if (q < 0) { pick = a; break } } // una de cada tres, fijo, son bolas: es lo que la vence
        if (pick === M.last && pick !== 'balls') pick = 'balls'; M.last = pick
        M.st = pick; M.done = 0
        if (pick === 'balls') { M.tt = M.hot ? 2 : 1.9; M.txt = 'IMPRIME'; if (!bsay(M.re ? 'renace' : 'maquina', 0.35)) beep(200, 0.5, 'sawtooth', 0.04, 420) }
        if (pick === 'scan') { M.tt = 1.15 / K + 0.4; M.txt = 'ESCANEA'; bsay('escaner', 0.7); scans.push({ t0: G.t + 1.15 / K, t1: G.t + 1.15 / K + 0.32 }); if (M.hot) scans.push({ t0: G.t + 1.15 / K + 0.95, t1: G.t + 1.15 / K + 1.25 }); if (M.hot) M.tt += 0.95; beep(400, 1.1 / K, 'sine', 0.05, 1500) }
        if (pick === 'print') { M.tt = 1.5; M.txt = 'x2 COPIAS'; bsay('call', 0.8) }
        if (pick === 'rain') { M.tt = 1.7; M.txt = 'A3 COLOR'; bsay('rain', 0.8); spawnRain() }
        if (pick === 'toner') { M.tt = 2.3; M.txt = 'TÓNER'; beep(90, 0.8, 'sawtooth', 0.06, 60) }
        if (pick === 'hop') { M.tt = 0.75; M.txt = '¡APARTA!'; beep(120, 0.6, 'sawtooth', 0.05, 300) }
      }
      if (M.st === 'balls') {
        const due = Math.floor((1.9 - M.tt) / (M.hot ? 0.55 : 0.8)), max = M.hot ? 3 : 2; M.print = Math.max(0, Math.min(1, 1 - (M.tt % 0.8)))
        if (due > M.done && M.done < max) { M.done++; balls.push({ x: M.x + M.face * 72, y: -70, vx: (150 + ra.next() * 60) * M.face * (M.hot ? 1.15 : 1), vy: -170, rot: 0 }); beep(500, 0.12, 'triangle', 0.07, 200); M.squash = 0.4 }
        if (M.tt <= 0) { M.st = 'idle'; M.tt = 1.1 / K; M.print = 0; M.txt = 'LISTA' }
      } else if (M.st === 'scan') { M.scan = 1; if (M.tt <= 0) { M.scan = 0; M.st = 'idle'; M.tt = 0.8 / K; M.txt = 'LISTA' } }
      else if (M.st === 'print') {
        if (M.tt < 1 && !M.done) { M.done = 1; for (const d of [0, 1]) L.E.push({ k: 'elfo', x: M.x + M.face * (74 + d * 26), y: -60, w: 20, h: 34, vx: 55 * M.face, vy: -200 - d * 60 }) }
        if (M.tt <= 0) { M.st = 'idle'; M.tt = 1 / K; M.txt = 'LISTA' }
      } else if (M.st === 'toner') { // tres charcos seguidos, cada uno donde estés: hay que moverse
        M.arm = 1; if (M.done < 3 && 2.3 - M.tt > 0.15 + M.done * 0.6) { M.done++; toner.push({ x: Math.max(x0 + 24, Math.min(x1 - 24, P.x + P.w / 2)), t0: G.t + 0.95 }); beep(160, 0.5, 'sine', 0.06, 70) }
        if (M.tt <= 0) { M.st = 'idle'; M.tt = 0.9; M.txt = 'LISTA' }
      } else if (M.st === 'rain') { if (M.tt <= 0) { M.st = 'idle'; M.tt = 0.9; M.txt = 'LISTA' } }
      else if (M.st === 'hop') { M.squash = 0.8; if (M.tt <= 0) { const to = M.x > cageX() ? x0 + 90 : x1 - 90; M.st = 'air'; M.y = -1; M.vy = -1000; M.vx = (to - M.x) / (2000 / 2100); M.to = to } }
      else if (M.st === 'jam' && M.tt <= 0) { M.st = 'idle'; M.tt = 0.5; M.txt = M.hot ? 'ERROR 3000' : 'LISTA' }
      if (M.st !== 'scan') M.scan = 0
      // chocar con el cuerpo de la máquina
      if (M.st !== 'air' && overlap(P, { x: M.x - 62, y: -COP.h + 26, w: 124, h: COP.h - 26 })) {
        const d = P.x + P.w / 2 < M.x ? -1 : 1, encima = prevBottom <= -COP.h + 40
        if (encima) { P.vy = -560; P.vx = d * 230; snd.stomp(); if (M.st === 'jam') hitMecha(1.5, 'tandem') } else { if (M.st !== 'jam') bossHurtsPlayer(); P.x = d < 0 ? M.x - 62 - P.w - 1 : M.x + 63; P.vx = d * 220 }
      }
      // bolas de papel: de un pisotón vuelven a la bandeja
      for (const b of balls) {
        b.rot += b.vx * dt / 15
        if (b.back) { const dx = M.x - b.x, dy = -90 - b.y, d = Math.hypot(dx, dy) || 1; b.v = Math.min(900, b.v + 1500 * dt); b.x += dx / d * b.v * dt; b.y += dy / d * b.v * dt; parts.push({ x: b.x, y: b.y, vx: 0, vy: 0, t: G.t, c: '#7dffb0', g: 0.05 }); if (d < 46) { b.dead = true; hitMecha(3, 'ball') } continue }
        b.vy += 1200 * dt; b.x += b.vx * dt; b.y += b.vy * dt
        if (b.y > -15) { b.y = -15; b.vy = -270; puffAt(b.x) }
        if (b.x < x0 - 30 || b.x > x1 + 30) { b.dead = true; continue }
        if (overlap(P, { x: b.x - 15, y: b.y - 15, w: 30, h: 30 })) {
          if (P.vy > 0 && prevBottom <= b.y + 6) { b.back = true; b.v = 260; P.vy = k.j ? -640 : -470; P.jumping = true; snd.stomp(); sfx.star(); freeze = 0.05; float(b.x, b.y - 30, '¡DEVUÉLVESELA!', '#7dffb0') }
          else { b.dead = true; burst(b.x, b.y, ['#fff', '#dde'], 8); bossHurtsPlayer() }
        }
      }
      balls = balls.filter((b) => !b.dead)
      // escáner: hay que estar en el aire (o en una plataforma) cuando pasa
      for (const q of scans) { if (G.t > q.t0 && !q.z) { q.z = true; beep(1500, 0.3, 'sawtooth', 0.05, 700); shake = Math.max(shake, 0.1) } if (G.t > q.t0 && G.t < q.t1 && P.y + P.h > -24) bossHurtsPlayer() }
      scans = scans.filter((q) => G.t < q.t1)
      for (const q of toner) { if (G.t > q.t0 && !q.z) { q.z = true; sfx.boom(); shake = Math.max(shake, 0.15) } if (G.t > q.t0 && G.t < q.t0 + 0.35 && overlap(P, { x: q.x - 22, y: -125, w: 44, h: 125 })) bossHurtsPlayer() }
      toner = toner.filter((q) => G.t < q.t0 + 0.6)
      hazards(dt, K)
      for (const b of shots) { // libros de Michel
        b.vy += 650 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += dt * 14
        if (b.y > 0 || b.x < x0 - 40 || b.x > x1 + 40) { b.dead = true; continue }
        if (M.st !== 'air' && Math.abs(b.x - M.x) < 66 && b.y > -COP.h) { b.dead = true; hitMecha(M.st === 'jam' ? 1.5 : 0.35, M.st === 'jam' ? 'tandem' : 'libro'); burst(b.x, b.y, ['#fff', '#b06bff'], 4) }
      }
      shots = shots.filter((b) => !b.dead)
    }
    const puffAt = (x) => { for (let q = -1; q < 2; q++) dust.push({ x: x + q * 6, y: -3, d: q, t: G.t }) }

    // ---------- golpe final: el grupo entero manda fuerza ----------
    function startSuper() {
      G.boss = 'super'; seq = 0; ctrlLock = 99; P.vx = 0; keys.current.l = keys.current.r = 0; setFight(false); setCine(true); balls = []; scans = []; waves = []; papers = []; shots = []; toner = []; inv = 0
      for (const e of L.E) if (!e.dead && e.x > L.boss.x0 - 40 && e.x < L.boss.x1 + 40) kill(e, 50)
      M.y = 0; M.st = 'jam'; M.tt = 99; M.txt = 'ERROR'; M.hot = true; slow = 0.8; shake = 0.6; sfx.boom(); musica.hurry(false); musica.play('misterio', 0.9)
      const side = P.x < M.x ? -1 : 1
      SP = { n: 0, got: [], st: 'antes', side, px: Math.max(L.boss.x0 + 60, Math.min(L.boss.x1 - 80, M.x + side * 215)), auto: 0, s: 0.2, t: 0, x: 0, y: 0 }
      zmTo = 0.69; talk('¡Uy! Esto no venía en el cursillo', 'b', 1.7)
    }
    function superTap() {
      if (!SP || SP.st !== 'carga' || SP.n >= GRUPO.length) return
      if (G.t - (SP.last || 0) < 0.07) return
      SP.last = G.t; const k = GRUPO[SP.n], a = Math.PI * (1.08 + 0.84 * (SP.n / (GRUPO.length - 1)))
      SP.got.push({ k, t: G.t, a, sx: Math.cos(a) * 420, sy: Math.sin(a) * 330 }); SP.n++; SP.pop = G.t
      beep(330 * 2 ** ([0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19][SP.n - 1] / 12), 0.2, 'triangle', 0.09); beep(660 * 2 ** (SP.n / 12), 0.12, 'square', 0.03); try { navigator.vibrate?.(18) } catch {}
      shake = Math.max(shake, 0.08)
      if (SP.n >= GRUPO.length) { SP.st = 'llena'; SP.t = 0; const pts = Math.max(0, Math.round((7 - SP.dur) * 100)); G.score += 1500 + pts; SP.pts = 1500 + pts; push(); sfx.star(); rings.push({ x: SP.x, y: SP.y, t: G.t, r: 230, c: '255,224,102' }) }
    }
    function stepSuper(dt) {
      if (stamp && !B.mount) return // ya ha reventado: el becario va por el aire
      seq += dt; SP.t += dt; M.swell = Math.min(1, seq / 1.5); M.squash = 0
      if (Math.abs(P.x - SP.px) > 3) { P.x += Math.sign(SP.px - P.x) * Math.min(Math.abs(SP.px - P.x), 330 * dt); P.face = Math.sign(SP.px - P.x) || P.face } else P.face = -SP.side
      SP.x = SP.px + 6; if (SP.st !== 'vuela') SP.y = -196 + Math.sin(G.t * 3) * 4
      SP.s += ((SP.st === 'antes' ? 0.25 : 0.45 + SP.n * 0.105) + (SP.pop && G.t - SP.pop < 0.12 ? 0.18 : 0) - SP.s) * Math.min(1, dt * 12)
      if (SP.st === 'antes') {
        if (seq > 1 && !SP.a) { SP.a = 1; talk('¡Michel… el temario ENTERO!', 'p', 1.5) }
        if (seq > 2.4 && !SP.b) { SP.b = 1; talk('Pesa mucho. ¡Necesitamos a todos!', 'm', 1.6); musica.play('alegria', 1.8) }
        if (seq > 3.6) { SP.st = 'carga'; SP.t = 0; SP.dur = 0; SP.auto = 0 }
      } else if (SP.st === 'carga') { SP.dur += dt; SP.auto += dt; if (SP.auto > 0.9) { SP.auto = 0; superTap() } } // quien no toque también llega, más despacio
      else if (SP.st === 'llena' && SP.t > 1.1) { SP.st = 'vuela'; SP.t = 0; SP.y0 = SP.y; talk('¡¡TOMA TEMARIO!!', 'p', 1.4); beep(120, 0.7, 'sawtooth', 0.09, 900); slow = 0.5 }
      else if (SP.st === 'vuela') {
        const u = Math.min(1, SP.t / 0.62), e = u < 0.3 ? -0.12 * Math.sin(u / 0.3 * Math.PI / 2) : -0.12 + 1.12 * ((u - 0.3) / 0.7) ** 2
        SP.x = SP.px + 6 + (M.x - SP.px - 6) * e; SP.y = SP.y0 + (-90 - SP.y0) * Math.max(0, e); SP.rot = e * 6 * -SP.side
        for (let q = 0; q < 2; q++) parts.push({ x: SP.x + (Math.random() - 0.5) * 60, y: SP.y + (Math.random() - 0.5) * 60, vx: 0, vy: -20, t: G.t, c: q ? '#ffe066' : '#fff', g: 0.1 })
        if (u >= 1) superPum()
      }
    }
    function superPum() {
      const x = M.x
      freeze = 0.22; slow = 1.1; shake = 1.1; sfx.boom(); setTimeout(sfx.boom, 160); setTimeout(sfx.boom, 380); setTimeout(() => sfx.end(), 620)
      for (const [r, c] of [[150, '255,255,255'], [260, '255,224,102'], [380, '255,140,90']]) rings.push({ x, y: -90, t: G.t, r, c })
      for (let q = 0; q < 110; q++) { const a = Math.random() * 6.283, v = 120 + Math.random() * 520; parts.push({ x, y: -90, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 160, t: G.t + Math.random() * 0.5, c: ['#fff', '#cfd8e4', '#ffe066', '#ff5a6e', '#8f9db4', '#7dffb0'][q % 6], g: 0.5 }) }
      M = null; stamp = G.t; SP.st = 'fin'; SP.fin = G.t; float(x, -230, `¡TODO EL GRUPO! +${SP.pts}`, '#ffe066')
      B.mount = false; B.st = 'blown'; B.x = x - B.w / 2; B.y = -200; B.vy = -760; B.vx = (cageX() - B.x) / 1.05; B.onG = false; talk('¡Dimitooooo!', 'b', 1.4)
    }

    // dibujo de la máquina y del golpe final
    function dibujaMaquina(t) {
      if (M.osc) { ctx.fillStyle = `rgba(16,4,14,${0.62 * M.osc})`; ctx.fillRect(cam - 60, -1400, viewW + 400, 1400) } // se hace de noche cuando renace
      for (const q of toner) drawToner(ctx, q.x, t - q.t0, t)
      if (M.sombra && M.y < -20) drawShadow(ctx, M.x, 20 + 60 * (1 - Math.min(1, -M.y / 900)), 0.4)
      if (M.st === 'air' && M.to) drawShadow(ctx, M.to, 70, 0.35)
      for (const q of scans) { const on = t >= q.t0; if (!on && q.t0 - t > 1.2) continue; drawScan(ctx, L.boss.x0, L.boss.x1, on, 1 - Math.max(0, q.t0 - t), t) }
      if (M.st !== 'off' || M.y > -700) drawCopier(ctx, M.x, M.y, t, { face: M.face, open: M.open, scan: M.scan, hot: M.hot, re: M.re, swell: M.swell, arm: M.arm, print: M.print, txt: M.txt, squash: M.squash, bmood: M.st === 'jam' ? 'dizzy' : M.hot ? 'angry' : 'smug', solo: !B.mount })
      for (const b of balls) { drawShadow(ctx, b.x, 13, 0.25); drawBall(ctx, b.x, b.y, b.rot, b.back) }
    }
    function dibujaSuper(t) {
      if (SP.st === 'fin' && t - SP.fin > 0.4) return
      const s = SP.s, col = SP.st === 'llena' || SP.st === 'vuela' ? 0.34 : 0.2
      if (SP.st !== 'fin') { drawRays(ctx, SP.x, SP.y, 110 + SP.n * 14, t * 2, '255,224,102', col, 12); drawTemario(ctx, SP.x, SP.y, s, t, SP.rot || 0) }
      const cx = SP.px + 6, cy = -170
      if (SP.st === 'fin') return
      for (const q of SP.got) {
        const u = Math.min(1, (t - q.t) / 0.32), e = 1 - (1 - u) ** 3, tx = cx + Math.cos(q.a) * 158, ty = cy + Math.sin(q.a) * 176, x = cx + q.sx + (tx - cx - q.sx) * e, y = cy + q.sy + (ty - cy - q.sy) * e
        if (u >= 1) { ctx.strokeStyle = 'rgba(255,236,150,.55)'; ctx.lineWidth = 3 + Math.sin(t * 5 + q.a * 9) * 1.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(SP.x, SP.y); ctx.stroke() }
        faces.face(ctx, q.k, x, y + Math.sin(t * 5 + q.a * 7) * 3, 19, { ring: '#ffe066' })
        if (t - q.t < 0.9) { ctx.font = '900 13px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.7)'; const nm = `¡${NOMBRE[q.k] || q.k[0].toUpperCase() + q.k.slice(1)}!`; ctx.strokeText(nm, x, y - 29); ctx.fillStyle = '#fff'; ctx.fillText(nm, x, y - 29) }
      }
    }
    function superPantalla(t) { // aviso de tocar y barra de fuerza
      if (SP.st !== 'carga' && SP.st !== 'llena') return
      const y = Math.min(H - 92, gy + 26), k = 1 + Math.sin(t * 7) * 0.05, llena = SP.st === 'llena', w = Math.min(300, W - 50)
      ctx.fillStyle = 'rgba(0,0,0,.6)'; rr(ctx, W / 2 - w / 2 - 4, y + 24, w + 8, 22, 11); ctx.fill()
      ctx.fillStyle = llena ? '#7dffb0' : '#ffe066'; rr(ctx, W / 2 - w / 2, y + 28, Math.max(14, w * SP.n / GRUPO.length), 14, 7); ctx.fill()
      ctx.save(); ctx.translate(W / 2, y); ctx.scale(k, k); ctx.font = `900 ${Math.min(30, W / 13)}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = 8; ctx.strokeStyle = '#3a0d1a'
      const tx = llena ? '¡TEMARIO COMPLETO!' : '¡TOCA SIN PARAR! 👆'; ctx.strokeText(tx, 0, 0); ctx.fillStyle = llena ? '#7dffb0' : '#ffe066'; ctx.fillText(tx, 0, 0); ctx.restore()
    }
    function barraMaquina(t) {
      const bx = 12, bw = W - 24, by = 84, nom = M.re ? 'Fotocopiadora 3000, Señora del Tóner' : 'LA FOTOCOPIADORA 3000'
      ctx.font = M.re ? 'italic 700 13px Georgia, serif' : '900 12px system-ui'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.strokeText(nom, bx, 74); ctx.fillStyle = M.re ? '#f0dcb4' : '#cfe0ff'; ctx.fillText(nom, bx, 74)
      ctx.textAlign = 'right'; ctx.font = '14px system-ui'; ctx.fillText('❤️'.repeat(G.hearts) + '🖤'.repeat(G.maxH - G.hearts), W - 12, 74)
      ctx.fillStyle = 'rgba(0,0,0,.5)'; rr(ctx, bx, by, bw, 13, 6); ctx.fill(); ctx.fillStyle = M.st === 'jam' ? '#7dffb0' : M.re ? '#a3172a' : '#ff3b5c'; rr(ctx, bx, by, Math.max(8, bw * M.hp / M.max), 13, 6); ctx.fill()
      if (G.boss === 'renace') return
      const tag = M.st === 'toner' || toner.length ? '¡Sal del charco negro!' : M.st === 'jam' ? '¡ATASCADA! 📚 Los libros valen por seis' : M.st === 'scan' ? '¡SALTA cuando pase la luz!' : balls.some((b) => !b.back) ? '¡Pisa la bola de papel!' : M.st === 'air' || M.st === 'hop' ? '¡Cuidado, que salta!' : ''
      if (tag) { ctx.textAlign = 'center'; ctx.font = '900 14px system-ui'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.65)'; ctx.strokeText(tag, W / 2, 114); ctx.fillStyle = M.st === 'jam' ? '#7dffb0' : '#ffe066'; ctx.fillText(tag, W / 2, 114) }
      const sx = (M.x - cam) * sc * zm
      if (sx < -30 || sx > W + 30) { const d = sx < 0 ? -1 : 1, ax = d < 0 ? 16 : W - 16, ay = gy - 90; ctx.fillStyle = '#ff3b5c'; ctx.beginPath(); ctx.moveTo(ax + d * 10, ay); ctx.lineTo(ax - d * 6, ay - 10); ctx.lineTo(ax - d * 6, ay + 10); ctx.fill() }
    }
    function spawnRain() {
      const { x0, x1 } = L.boss, n = M ? (M.hot ? 8 : 6) : B.phase === 3 ? 7 : 5, xs = [Math.max(x0 + 20, Math.min(x1 - 20, P.x + P.w / 2))]
      for (let tries = 0; xs.length < n && tries < 60; tries++) { const x = x0 + 20 + ra.next() * (x1 - x0 - 40); if (xs.every((u) => Math.abs(u - x) > 56)) xs.push(x) }
      xs.forEach((x, i) => papers.push({ x, y: -360, t0: G.t + 0.9 + i * 0.12 }))
    }

    function step(dt) {
      G.t += dt
      const lv = LEVELS[G.lvl], k = keys.current
      if (inv > 0) inv -= dt
      if (star > 0) star -= dt
      if (boost > 0) boost -= dt
      if (ctrlLock > 0) ctrlLock -= dt
      if (shotCd > 0) shotCd -= dt
      if (shake > 0) shake = Math.min(0.5, shake) - dt
      for (const s of L.S) {
        if (s.bump > 0) s.bump -= dt
        if (s.mv) { const m = s.mv, a = 0.5 - 0.5 * Math.cos((G.t + m.off) / m.per * 6.2832), nx = m.x0 + m.ax * a, ny = m.y0 + m.ay * a; s.dx = nx - s.x; s.dy = ny - s.y; s.x = nx; s.y = ny }
      }
      if (phase === 'play' && P.onG && P.onG.mv) { P.x += P.onG.dx; P.y += P.onG.dy } // el carrito te lleva

      if (phase === 'play') {
        if (!G.boss || G.boss === 'fight' || G.boss === 'mecha') tl -= dt // en las escenas no corre
        // movimiento horizontal (acelera hasta la velocidad máxima)
        const max = lv.speed * (boost > 0 ? 1.4 : 1) * (star > 0 ? 1.15 : 1)
        const dir = ctrlLock > 0 ? 0 : (k.r ? 1 : 0) - (k.l ? 1 : 0)
        if (ctrlLock <= 0) {
          if (dir) { P.face = dir; const a = P.onG ? 1100 : 750, v0 = Math.abs(P.vx); P.vx += dir * a * dt; if (Math.abs(P.vx) > max) P.vx = Math.sign(P.vx) * Math.max(max, Math.min(v0, Math.abs(P.vx)) - 900 * dt) } // sin pasar nunca de la máxima corriendo
          else { const f = (P.onG ? 1400 : 300) * dt; P.vx = Math.abs(P.vx) <= f ? 0 : P.vx - Math.sign(P.vx) * f }
        }
        if (P.jumping && !k.j && P.vy < -CUT) P.vy = -CUT
        const prevBottom = P.y + P.h
        moveBody(P, dt, true)
        if (P.x < 4) { P.x = 4; if (P.vx < 0) P.vx = 0 }
        if (L.boss && !G.boss && P.x > L.boss.x0 + 50) startBoss()
        if (enSala()) {
          if (P.x < L.boss.x0 + 2) { P.x = L.boss.x0 + 2; if (P.vx < 0) P.vx = 0 }
          if (P.x + P.w > L.boss.x1 - 2) { P.x = L.boss.x1 - 2 - P.w; if (P.vx > 0) P.vx = 0 }
        }
        if (G.boss === 'intro') {
          seq += dt
          for (const sc of script) if (!sc.done && seq >= sc.at) { sc.done = true; talk(sc.text, sc.who, sc.d) }
          if (seq > 11.8) { G.boss = 'fight'; setCine(false); ctrlLock = 0; B.st = 'walk'; B.tt = 1.2; lastB = G.t; setFight(true); sfx.level(); if (desde > 5) startMecha() }
        }
        if (G.boss === 'intro' && desde > 5) { seq = 99 }
        if (B && !B.gone && !B.mount) stepBoss(dt, prevBottom)
        if (M) stepMecha(dt, prevBottom)
        if (CH) stepChase(dt)
        if (G.boss === 'won' && P.x + P.w >= L.castleX + 40) { phase = 'walk'; seq = 0; G.flags++ }
        if (P.onG && wasAir) puff(4)
        wasAir = !P.onG
        if (P.onG) {
          P.coyote = 0.09; P.jumping = false; combo = 0
          if (P.onG.k === 'ground' || P.onG.k === 'stack') { const s = P.onG; lastSafe = { x: Math.max(s.x + 4, Math.min(P.x, s.x + s.w - 70)), y: s.y - P.h } }
          if (P.buf > 0) doJump()
        } else { P.coyote -= dt; if (P.buf > 0) P.buf -= dt }

        // libros y cafés
        for (const it of L.I) {
          if (it.got || Math.abs(it.x - P.x) > 40) continue
          if (Math.abs(it.x - (P.x + P.w / 2)) < 18 && it.y > P.y - 12 && it.y < P.y + P.h + 8) {
            it.got = true
            if (it.k === 'book') addBook(it.x, it.y)
            else { boost = 5; G.score += 50; float(it.x, it.y - 20, '☕ ¡Turbo!'); sfx.star(); push() }
          }
        }
        // cameos
        for (const c of L.C) {
          if (c.used || Math.abs(c.x - (P.x + P.w / 2)) > 22 || P.y + P.h < -60) continue
          c.used = G.t
          if (c.who === 'miguel') { boost = 6; G.score += 300; float(c.x, -90, '📚 Apuntes del profe Miguel +300'); talk('¡Toma mis apuntes! 😎', 'miguel', 2) }
          else { shield = true; star = Math.max(star, 3); G.score += 300; float(c.x, -90, '🧘 Respira hondo +300 · escudo'); talk('Respira… fffuuu 🚬', 'pablo', 2) }
          sfx.star(); burst(c.x, -40, ['#ffd23f', '#7dffb0', '#fff'], 14); push()
        }
        // enemigos
        for (const e of L.E) {
          if (e.dead) continue
          if (e.x > cam + viewW + 80) continue // aún no despiertan
          if (e.x + e.w < cam - 200) { e.dead = -1; continue }
          if (e.fly) { e.x += e.vx * dt; e.y = e.y0 + Math.sin(G.t * 2.6 + e.ph) * 22 }
          else if (e.k === 'chuleta') { e.vy += 500 * dt; e.x += e.vx * dt; e.y += e.vy * dt; if (e.y > 40) e.dead = -1 }
          else if (e.k === 'padrino') {
            e.vy = Math.min(e.vy + GRAV * dt, 900); e.y += e.vy * dt
            for (const s of solidsNear(e.x, e.x + e.w)) if (overlap(e, s) && e.vy > 0) { e.y = s.y - e.h; e.vy = 0 }
            e.cd -= dt
            if (e.cd <= 0 && e.x - P.x < 420 && e.x > P.x) {
              e.cd = 2 + ra.next() * 0.8; e.vy = -260
              L.E.push({ k: 'chuleta', x: e.x, y: e.y + 8, w: 16, h: 10, vx: -150 - ra.next() * 40, vy: -320 })
              beep(700, 0.1, 'triangle', 0.05, 300)
            }
          } else {
            const wall = moveBody(e, dt, false)
            if (wall) e.vx = -e.vx
            if (e.y > 400) e.dead = -1
          }
          if (e.dead) continue
          const hb = { x: e.x + 2, y: e.y + 4, w: e.w - 4, h: e.h - 4 }
          if (!overlap(P, hb)) continue
          if (star > 0) { kill(e, 100); sfx.good(); continue }
          if (P.vy > 0 && prevBottom <= e.y + 12) {
            combo++; const pts = 100 * Math.pow(2, Math.min(combo - 1, 3))
            kill(e, pts); snd.stomp(); P.vy = k.j ? -620 : -400; P.jumping = true
            if (Math.random() < 0.4) talk(line('ok'))
          } else hurt()
        }
        // sellos de la Junta y tomos del Archivo
        for (const h of L.H) {
          if (Math.abs(h.x - P.x) > 520) continue
          const u = ((G.t + h.off) % h.per) / h.per
          if (h.k === 'sello') { // arriba, aviso, golpe, abajo un rato y sube
            h.y = u < 0.72 ? -150 : u < 0.78 ? -150 + 150 * (u - 0.72) / 0.06 : u < 0.92 ? 0 : -150 * (u - 0.92) / 0.08
            h.warn = u > 0.52 && u < 0.72
            if (u >= 0.76 && u < 0.92 && !h.hit) { h.hit = true; h.mark = G.t; if (Math.abs(h.x - P.x) < 260) { shake = Math.max(shake, 0.1); beep(110, 0.14, 'square', 0.07, 55) } }
            if (u < 0.7) h.hit = false
            if (u >= 0.72 && u < 0.92 && overlap(P, { x: h.x - 26, y: h.y - 40, w: 52, h: 40 })) { hurt(); if (P.y + P.h > h.y - 40) P.vx = (P.x + P.w / 2 < h.x ? -1 : 1) * 220 }
          } else { // tomo: tiembla arriba con su sombra en el suelo, cae y se queda un momento
            h.warn = u > 0.5 && u < 0.82
            h.y = u < 0.82 ? -330 : u < 0.92 ? -330 + 330 * Math.pow((u - 0.82) / 0.1, 2) : 0
            if (u >= 0.92 && !h.hit) { h.hit = true; burst(h.x, -6, ['#d9c08a', '#fff'], 8); if (Math.abs(h.x - P.x) < 260) { shake = Math.max(shake, 0.12); beep(90, 0.16, 'square', 0.07, 50) } }
            if (u < 0.8) h.hit = false
            if (u >= 0.82 && u < 0.95 && overlap(P, { x: h.x - 20, y: h.y - 26, w: 40, h: 26 })) hurt()
          }
        }
        // caída a un hueco
        if (P.y > 320) {
          G.falls++; G.score = Math.max(0, G.score - 100)
          // si te caes 3 veces seguidas en el mismo hueco, Pablo te deja al otro lado
          fallLog = fallLog.filter((f) => G.t - f.t < 15 && Math.abs(f.x - lastSafe.x) < 40); fallLog.push({ t: G.t, x: lastSafe.x })
          if (fallLog.length >= 3) {
            const gs = L.S.filter((q) => q.k === 'ground').sort((a, b) => a.x - b.x)
            const cur = gs.filter((q) => q.x <= lastSafe.x + 1).pop(), nx = cur && gs.find((q) => q.x >= cur.x + cur.w)
            if (nx) { lastSafe = { x: nx.x + 10, y: -300 }; fallLog = []; talk('Pablo: respira, que te ayudo 🧘', 'p', 2.2) }
          }
          P.x = lastSafe.x; P.y = lastSafe.y - 20; P.vx = 0; P.vy = 0; ctrlLock = 0.25
          for (const e of L.E) if (!e.dead && Math.abs(e.x - P.x) < 90) e.dead = -1 // que no te espere un elfo al reaparecer
          inv = 2; float(P.x + 10, P.y - 10, '−100', '#ff6b6b'); talk(line('bad')); sfx.bad(); push()
        }
        // bandera
        if (P.x + P.w >= L.poleX - 3) {
          phase = 'pole'; seq = 0
          const hgt = Math.max(0, Math.min(1, -(P.y + P.h) / 290))
          const pts = Math.round(100 + hgt * 900) - (Math.round(100 + hgt * 900) % 50)
          G.score += pts; G.flags++; P.x = L.poleX - P.w + 2; P.vx = 0; P.vy = 0
          float(L.poleX, P.y - 20, `+${pts}`); snd.pole(); push()
          L.flagY = -284
        }
        if (tl <= 0) { tl = 0; phase = 'timeout'; seq = 0; talk('¡Se acabó el tiempo! 😱', 'p', 2) }
      } else if (phase === 'pole') {
        seq += dt
        P.y = Math.min(-P.h, P.y + 280 * dt); L.flagY = Math.min(-36, L.flagY + 300 * dt)
        if (seq > 1.1) { phase = 'walk'; seq = 0; P.x += 10 }
      } else if (phase === 'walk') {
        seq += dt; P.face = 1; P.vx = 140
        if (P.x < L.castleX + 70) { moveBody(P, dt, true) } else if (!P.inside) {
          P.inside = true; const bonus = Math.round(Math.max(0, tl)) * 10; G.timeBonus += bonus; G.score += bonus; push()
          float(L.castleX + 150, -150, `⏱️ +${bonus}`)
          if (G.lvl === LAST) { G.caught = true; G.score += 2000; float(L.castleX + 80, -235, '¡DOS PLAZAS! +2000', '#7dffb0'); sfx.end(); push() }
          else sfx.level()
        }
        if (G.lvl === LAST && P.inside) { phase = 'party'; seq = 0; setCine(true) }
        else if (seq > 2.4) nextLevel()
      } else if (phase === 'party') {
        seq += dt
        if (Math.random() < dt * 3) { const fx = L.castleX + 80 + (Math.random() - 0.5) * 300, fy = -200 - Math.random() * 120, cols = [['#ffe066', '#fff6c8'], ['#ff5a6e', '#ffb3c7'], ['#7dffb0', '#c8ffe0'], ['#7fd3ff', '#d4f0ff']][Math.floor(Math.random() * 4)]; for (let q = 0; q < 22; q++) { const a = q / 22 * 6.283; parts.push({ x: fx, y: fy, vx: Math.cos(a) * 170, vy: Math.sin(a) * 170, t: G.t, c: cols[q % 2], g: 0.25 }) } if (Math.random() < 0.5) sfx.boom() }
        if (seq > 8.5) finish()
      } else if (phase === 'timeout') {
        seq += dt
        if (seq > 1.8) nextLevel()
      }

      // la plaza vuela por delante, burlona, y al final se mete en el castillo
      let target = phase === 'play' ? Math.min(P.x + 220, L.castleX + 80, cam + viewW - 34) : L.castleX + 80
      let ty = phase === 'play' ? -150 + Math.sin(G.t * 2.2) * 26 : G.caught ? -82 : -60
      if (enSala()) { target = cageX(); ty = -190 + Math.sin(G.t * 3) * 3 }
      if (G.boss === 'won' || phase === 'party') { // dos plazas: una para cada uno
        const home = phase === 'party'
        target = home ? L.castleX + 80 - 38 : L.castleX + 50; ty = home ? -150 + Math.sin(G.t * 4) * 4 : -130 + Math.sin(G.t * 2.2) * 14
        const t2 = home ? L.castleX + 80 + 38 : L.castleX + 110, ty2 = home ? -150 + Math.sin(G.t * 4 + 1) * 4 : -150 + Math.sin(G.t * 2.4) * 14
        plaza2.x += Math.max(-300 * dt, Math.min(320 * dt, t2 - plaza2.x)); plaza2.y += (ty2 - plaza2.y) * Math.min(1, dt * 3)
      }
      plaza.x += Math.max(-300 * dt, Math.min(320 * dt, target - plaza.x)); plaza.y += (ty - plaza.y) * Math.min(1, dt * 3)
      if (Math.random() < dt * 14) parts.push({ x: plaza.x + (Math.random() - 0.5) * 30, y: plaza.y + 8, vx: -40 - Math.random() * 40, vy: -20, t: G.t, c: Math.random() < 0.5 ? '#ffe066' : '#fff6c8', g: 0.15 })
      if (phase === 'play' && !G.boss && Math.random() < dt / 9) talk(TAUNT[Math.floor(Math.random() * TAUNT.length)], 'plaza', 1.8)

      // la cámara sigue al personaje hacia delante y también hacia atrás (se puede retroceder)
      zm = Math.abs(zmTo - zm) < 0.004 ? zmTo : zm + (zmTo - zm) * Math.min(1, dt * 2.2); viewW = W / (sc * zm)
      camK += ((CH?.st === 1 ? 0.58 : 0.4) - camK) * Math.min(1, dt * 1.6)
      if (P.x - cam > viewW * camK) cam = P.x - viewW * camK
      else if (P.x - cam < viewW * 0.25) cam = P.x - viewW * 0.25
      if (enSala() || (G.boss === 'won' && phase === 'play' && B.tt < 7.4)) { // en la sala, la cámara encuadra a los dos si caben
        const { x0, x1 } = L.boss
        let want = (P.x + P.w / 2 + (M ? M.x : bossCx())) / 2 - viewW / 2
        want = Math.max(P.x + P.w + 70 - viewW, Math.min(P.x - 50, want))
        want = Math.max(x0, Math.min(want, x1 - viewW))
        if (SP && SP.st !== 'fin') want = SP.side < 0 ? SP.px - 185 : SP.px + 195 - viewW // golpe final: que quepan el grupo y la máquina
        bcam = bcam == null ? cam : bcam + (want - bcam) * Math.min(1, dt * (G.boss === 'intro' ? 2.5 : 5)); cam = bcam
      } else bcam = null
      if (phase === 'party' || (phase === 'walk' && G.lvl === LAST)) cam += (L.castleX + 80 - viewW / 2 - cam) * Math.min(1, dt * 4)
      cam = Math.max(0, Math.min(cam, L.endX - viewW))
      trail.push({ x: P.x, y: P.y, air: !P.onG, run: Math.abs(P.vx) > 10 }); if (trail.length > 40) trail.shift()
      rings = rings.filter((q) => G.t - q.t < 0.7)
      for (const q of parts) { q.vy += 900 * (q.g ?? 1) * dt; q.x += q.vx * dt; q.y += q.vy * dt }
      if (parts.length > 200) parts.splice(0, parts.length - 200)
      if (dust.length > 30) dust.splice(0, dust.length - 30)
    }
    function nextLevel() {
      if (G.lvl < LAST) { startLevel(G.lvl + 1); return }
      finish()
    }
    function finish() {
      if (G.done) return
      G.done = true
      setEnd({ total: G.score, rows: [
        ['📚 Temas estudiados', G.books], ['🥸 Elfos mafiosos pisados', G.stomps], ['🏰 Niveles superados', `${G.flags}/${LEVELS.length}`],
        ['🖨️ Bolas de papel devueltas', G.balls || 0], ['🤓 El becario', G.bossDown ? `Derrotado${G.tandem ? ` · ${G.tandem} en tándem` : ''}` : 'Se salió con la suya'],
        ['⏱️ Bonus de tiempo', G.timeBonus], ['📜 Las plazas', G.caught ? '¡LAS DOS! 🎉' : 'Se escaparon…'],
      ], caught: G.caught })
    }

    // ---------- dibujo ----------
    function draw() {
      const lv = G.lvl, t = G.t, Z = zone()
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      drawBg(ctx, W, H, Z, cam * sc, t, gy, sc, stars)
      // temblor: un vaivén suave que se apaga (al azar en cada fotograma se veía como un parpadeo) y siempre a píxel entero
      const sk = Math.min(1, Math.max(0, shake) / 0.35) ** 2, sx = Math.sin(t * 34) * 4 * sk, sy = Math.sin(t * 27 + 1) * 3 * sk
      const wz = sc * zm; ctx.setTransform(dpr * wz, 0, 0, dpr * wz, Math.round((-cam * wz + sx) * dpr), Math.round((gy + sy) * dpr))
      const x0 = cam - 60, x1 = cam + viewW + 60
      if (L.boss && G.boss && G.boss !== 'won') drawFocos(ctx, L.boss.x0 + 10, L.boss.x1 - 10, t, M?.hot ? '255,110,90' : M ? '150,200,255' : '255,214,120')
      if (L.castleX < x1 + 200) drawCastle(ctx, L.castleX, Z, t, P.inside, LEVELS[lv].castle)
      if (L.poleX > x0 && L.poleX < x1 + 60) drawPole(ctx, L.poleX, L.flagY ?? -284, t)
      for (const d of L.D) if (d.x > x0 - 40 && d.x < x1 + 40) drawProp(ctx, d, t)
      for (const s of L.S) if (s.x < x1 && s.x + s.w > x0) drawSolid(ctx, s, t, Z)
      for (const p of pops) { const a = (t - p.t) / 0.7; if (a > 1) continue; ctx.globalAlpha = 1 - a * 0.6; const y = p.y - 14 - a * 36; if (p.k === 'coffee') drawCoffee(ctx, p.x, y, t); else if (p.k === 'star' || p.k === 'books' || p.k === 'book') drawBook(ctx, p.x, y, t, 2); else { ctx.font = '18px system-ui'; ctx.textAlign = 'center'; ctx.fillText('🛡️', p.x, y) } ctx.globalAlpha = 1 }
      for (const it of L.I) if (!it.got && it.x > x0 && it.x < x1) it.k === 'book' ? drawBook(ctx, it.x, it.y, t, it.c) : drawCoffee(ctx, it.x, it.y, t)
      for (const h of L.H) {
        if (h.x < x0 - 40 || h.x > x1 + 40) continue
        if (h.k === 'sello') { if (h.mark && t - h.mark < 1.4) drawSelloMark(ctx, h.x, 1 - (t - h.mark) / 1.4); drawSello(ctx, h.x, h.y, t, h.warn) }
        else { if (h.warn || h.y > -330) drawShadow(ctx, h.x, 10 + 12 * Math.max(0, Math.min(1, (h.y + 330) / 330 + (h.warn ? 0.4 : 0))), 0.3); if (h.y > -330 || h.warn) drawTomo(ctx, h.x, h.y + (h.warn ? Math.sin(t * 22) * 1.8 : 0), t, h.c) }
      }
      for (const c of L.C) {
        if (c.x < x0 || c.x > x1) continue
        drawChar(ctx, c.who, c.x, 0, t, { mood: c.who === 'miguel' ? 'cool' : 'ok', run: false })
        if (!c.used) {
          const txt = c.who === 'miguel' ? '¡Yo ya tengo plaza! 😎 ¡Choca!' : 'Yo también la tengo 🧘 ¡Choca!'
          bubble(c.x, -70, txt, '#fff')
        }
      }
      for (const e of L.E) {
        if (e.dead === -1 || e.x < x0 || e.x > x1) continue
        if (e.dead) { if (t - e.dead > 0.5) continue; ctx.globalAlpha = 1 - (t - e.dead) * 2 }
        drawEnemy(ctx, e, t); ctx.globalAlpha = 1
      }
      // plaza
      if (L.boss && B) {
        const open = G.boss === 'won' || phase === 'party' ? 1 : 0
        drawCage(ctx, cageX(), -190, t, open)
      }
      if (!(P.inside && G.lvl < LAST)) drawPlaza(ctx, plaza.x, plaza.y, t, phase === 'party' ? 0.95 : 1.25, G.caught || G.boss === 'won')
      if (plaza2) drawPlaza(ctx, plaza2.x, plaza2.y, t + 0.4, phase === 'party' ? 0.95 : 1.25, true)
      if (M) dibujaMaquina(t)
      if (B && !B.gone && !B.mount && B.x < x1 + 60) {
        if (B.phase === 3 && B.st !== 'defeat') { ctx.fillStyle = `rgba(255,60,80,${0.16 + Math.sin(t * 8) * 0.06})`; ctx.beginPath(); ctx.ellipse(bossCx(), B.y + B.h / 2 - 10, 42, 62, 0, 0, 6.28); ctx.fill() }
        {
          if (B.inv > 0) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(bossCx(), B.y + B.h / 2 - 12, 34, 54, 0, 0, 6.28); ctx.fill() }
          drawBecario(ctx, bossCx(), B.y + B.h, t, { face: B.face, windup: B.st === 'windup', run: Math.abs(B.vx) > 20, throwing: (B.st === 'throw' && B.thrown < 3) || B.st === 'rain' || B.st === 'staple',
            mood: B.st === 'stun' ? 'dizzy' : B.st === 'defeat' ? 'cry' : B.phase === 3 || B.st === 'rage' ? 'angry' : 'smug' })
          if (B.helmet) drawHelmet(ctx, bossCx(), B.y + B.h - 104, t, false)
          if (B.apuntes) { ctx.save(); ctx.translate(bossCx() + 14 * B.face, B.y + B.h - 40); for (let i = 0; i < 4; i++) { ctx.fillStyle = ['#ff5a6e', '#7fd3ff', '#ffe066', '#7dffb0'][i]; ctx.fillRect(-9, -i * 5, 18, 4.5) } ctx.restore() }
        }
        if (B.onG && B.st !== 'defeat') { ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(bossCx(), 0, 24, 5, 0, 0, 6.28); ctx.fill() }
      }
      for (const w of waves) drawWave(ctx, w.x, t)
      for (const q of papers) { if (t < q.t0) drawShadow(ctx, q.x, 6 + 8 * Math.max(0, 1 - (q.t0 - t) / 0.9), 0.32); else { drawShadow(ctx, q.x, 14, 0.32); drawPaper(ctx, q.x, q.y, t) } }
      for (const q of staples) drawStaple(ctx, q.x, q.y, Math.sign(q.vx))
      for (const b of shots) { ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.r); drawBook(ctx, 0, 0, 0, 4); ctx.restore() }
      // compañero en el nivel 3 (va un pelín por detrás)
      if (LEVELS[lv].who === 'both' && !P.inside && trail.length > 14) {
        const q = trail[trail.length - 14]
        drawChar(ctx, 'michel', q.x + P.w / 2 - 30, q.y + P.h, t - 0.12, { run: q.run, air: q.air, hurt: inv > 1.2 })
      }
      for (const d of dust) { const a = (t - d.t) / 0.4; if (a > 1) continue; ctx.fillStyle = `rgba(255,255,255,${0.55 * (1 - a)})`; ctx.beginPath(); ctx.arc(d.x + d.d * a * 14, d.y - a * 6, 3 + a * 5, 0, 6.28); ctx.fill() }
      if (P.onG && !P.inside) { ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(P.x + P.w / 2, P.y + P.h, 13, 3.5, 0, 0, 6.28); ctx.fill() }
      // jugador
      if (!P.inside) { // recién golpeado: transparente, sin parpadear
        if (star > 0) { ctx.fillStyle = `hsla(${(t * 70) % 360},95%,65%,.45)`; ctx.beginPath(); ctx.ellipse(P.x + P.w / 2, P.y + P.h / 2 - 6, 25, 35, 0, 0, 6.28); ctx.fill() }
        ctx.globalAlpha = inv > 0 && phase === 'play' ? 0.6 : 1
        ctx.save(); ctx.translate(P.x + P.w / 2, P.y + P.h); if (P.face < 0) ctx.scale(-1, 1)
        drawChar(ctx, lead(), 0, 0, t, { run: Math.abs(P.vx) > 10, air: !P.onG && phase === 'play', hurt: ctrlLock > 0 && ctrlLock < 1, mood: combo > 0 || G.caught ? 'laugh' : 'ok' })
        ctx.restore(); ctx.globalAlpha = 1
        if (shield) { ctx.strokeStyle = 'rgba(127,211,255,.8)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(P.x + P.w / 2, P.y + P.h / 2 - 4, 22, 32, 0, 0, 6.28); ctx.stroke() }
        if (boost > 0 && Math.abs(P.vx) > 60) for (let i = 0; i < 3; i++) { ctx.fillStyle = `rgba(255,255,255,${0.5 - i * 0.15})`; ctx.fillRect(P.x - 10 - i * 10 * P.face, P.y + 12 + i * 9, 8, 2.5) }
      }
      if (CH && CH.st === 1) { if (CH.k === 'roca') drawRoca(ctx, CH.x, -70 - Math.abs(Math.sin(t * 9)) * 5, 72, CH.rot); else drawAvalancha(ctx, CH.x + 30, t) }
      for (const q of rings) { const a = (t - q.t) / 0.7; drawRing(ctx, q.x, q.y, 14 + q.r * (1 - (1 - a) ** 3), 0.8 * (1 - a), q.c, 9 * (1 - a) + 1) }
      if (SP) dibujaSuper(t)
      if (P.inside && G.lvl === LAST) { // final: todo el grupo celebra las dos plazas en la puerta del castillo
        const cx = L.castleX + 80
        drawRays(ctx, cx, -150, 300, t, '255,224,102', 0.16, 12)
        CROWD.forEach((k2, i) => { // el resto del grupo, dando saltos detrás
          const n = CROWD.length, u = i / (n - 1), x = cx - 150 + u * 300, row = i % 2
          const jy = Math.abs(Math.sin(t * 5 + i * 0.9)) * 10
          faces.face(ctx, k2, x, -58 - row * 22 - jy, 15, { ring: ['#ffe066', '#ff5a6e', '#7dffb0', '#7fd3ff'][i % 4] })
        })
        const hop = (o) => -Math.abs(Math.sin(t * 6 + o)) * 8
        drawChar(ctx, 'miguel', cx - 78, hop(1), t, { mood: 'cool' }); drawChar(ctx, 'pablo', cx + 78, hop(2), t, { mood: 'laugh' })
        drawChar(ctx, 'claudia', cx - 24, hop(0), t, { mood: 'laugh', air: true }); drawChar(ctx, 'michel', cx + 24, hop(0.5), t, { mood: 'laugh', air: true })
        if (Math.random() < 0.35) burst(cx + (Math.random() - 0.5) * 220, -140 - Math.random() * 60, ['#ffe066', '#ff5a6e', '#7dffb0', '#7fd3ff'], 3)
        if (seq > 1.2) bubble(cx - 50, -186, '¡APROBADA! 😂', '#fffbe0')
        if (seq > 2.2) bubble(cx + 50, -212, '¡Por la Historia! 🥸', '#fffbe0')
      }
      for (const q of parts) { const a = (t - q.t) / 0.8; if (a > 1) continue; ctx.globalAlpha = Math.min(1, 1 - a); ctx.fillStyle = q.c; const z = q.g ? 3 : 5; ctx.fillRect(q.x - z / 2, q.y - z / 2, z, z) }
      ctx.globalAlpha = 1
      ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      for (const f of floats) { const a = (t - f.t) / 1; if (a > 1) continue; ctx.globalAlpha = 1 - a; ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.fillStyle = f.c; ctx.strokeText(f.txt, f.x, f.y - a * 34); ctx.fillText(f.txt, f.x, f.y - a * 34) }
      ctx.globalAlpha = 1
      if (floats.length > 40) floats.splice(0, floats.length - 40)
      if (say && t < say.until) {
        if (say.who === 'plaza') bubble(plaza.x, plaza.y - 28, say.text, '#fff6c8')
        else if (say.who === 'p' && !P.inside) bubble(P.x + P.w / 2, P.y - 14, say.text, '#fff')
        else if (say.who === 'b' && B && !B.gone) bubble(bossCx(), B.y - 40, say.text, '#e2ffe9')
        else if (say.who === 'm' && !P.inside) { const m = mate(); bubble(m.x, m.y - 58, say.text, '#fff') }
        else if (say.who === 'miguel' || say.who === 'pablo') { const c = L.C.find((q) => q.who === say.who && q.used); if (c) bubble(c.x, -76, say.text, '#e8fff0') }
      }
      // barra de progreso hasta el castillo
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (Z === 2) drawSnow(ctx, W, H, t, sc)
      if (phase === 'party') for (let i = 0; i < 46; i++) { const u = (t * (0.16 + (i % 7) * 0.02) + i * 0.137) % 1; ctx.save(); ctx.translate((i * 97 % W) + Math.sin(t * 2 + i) * 16, u * H); ctx.rotate(t * 3 + i); ctx.fillStyle = ['#ffe066', '#ff5a6e', '#7dffb0', '#7fd3ff', '#fff'][i % 5]; ctx.fillRect(-4, -2.5, 8, 5); ctx.restore() }
      if (['intro', 'mintro', 'renace', 'super'].includes(G.boss) && phase === 'play') { const k = Math.min(1, seq / 0.4) * 34; ctx.fillStyle = '#05060f'; ctx.fillRect(0, 0, W, k + 6); ctx.fillRect(0, H - k * 1.6, W, k * 1.6) } // bandas de cine
      if (SP) superPantalla(t)
      if (ds && t - ds.t < ds.d) drawVeredicto(ctx, W, gy * 0.5, ds.txt, ds.c, t - ds.t, ds.d)
      if (stamp) { const a = t - stamp; if (a < 2.6) drawAprobados(ctx, W / 2, gy * 0.42, Math.min(1.1, W / 330) * (a < 0.2 ? 3 - 10 * a : 1), a > 2 ? (2.6 - a) / 0.6 : Math.min(1, a * 8)) }
      if (phase === 'party') { // cartel final
        const a = Math.min(1, seq / 0.6), z = 0.6 + 0.4 * a + Math.sin(seq * 4) * 0.02
        ctx.save(); ctx.translate(W / 2, Math.min(150, gy * 0.3)); ctx.scale(z, z); ctx.globalAlpha = a
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'
        ctx.font = '900 34px system-ui'; ctx.lineWidth = 8; ctx.strokeStyle = '#7a1a1a'; ctx.strokeText('¡ENHORABUENA!', 0, 0); ctx.fillStyle = '#ffe066'; ctx.fillText('¡ENHORABUENA!', 0, 0)
        ctx.font = '800 14px system-ui'; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,.6)'
        for (const [i, tx] of [`${nameA}: plaza en la Junta ✔`, `${nameB}: plaza de Historia ✔`].entries()) { ctx.strokeText(tx, 0, 34 + i * 22); ctx.fillStyle = '#fff'; ctx.fillText(tx, 0, 34 + i * 22) }
        ctx.restore(); ctx.globalAlpha = 1
        if (seq > 4) { // telegrama del jefe supremo, que no se lo toma bien
          const w = Math.min(330, W - 28), y = H - 96 + 120 * Math.max(0, 1 - (seq - 4) / 0.35); ctx.fillStyle = '#fbf3dc'; rr(ctx, W / 2 - w / 2, y, w, 62, 8); ctx.fill(); ctx.strokeStyle = '#6d1220'; ctx.lineWidth = 2; ctx.stroke()
          logoPerro(ctx, W / 2 - w / 2 + 34, y + 31, 23); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#6d1220'; ctx.font = '900 13px system-ui'; ctx.fillText('PDR SNCHZ', W / 2 - w / 2 + 68, y + 20); ctx.fillStyle = '#2a1a10'; ctx.font = '700 14px system-ui'; ctx.fillText('¿Dos plazas? ¡¿DOS?! Esto no queda así.', W / 2 - w / 2 + 68, y + 41, w - 78)
        }
      }
      if (M && (G.boss === 'mecha' || (G.boss === 'renace' && M.re && seq > 7.4))) { barraMaquina(t); return }
      if (G.boss === 'mintro' || G.boss === 'renace' || G.boss === 'super') return
      if (B && (G.boss === 'intro' || G.boss === 'fight')) { // vida del becario
        const bx = 92, bw = W - 106, by = 72
        ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.strokeText('EL BECARIO', 12, 76); ctx.fillStyle = '#ffb3bd'; ctx.fillText('EL BECARIO', 12, 76)
        ctx.fillStyle = 'rgba(0,0,0,.45)'; rr(ctx, bx, by - 2, bw, 12, 6); ctx.fill()
        ctx.fillStyle = B.inv > 0 ? '#fff' : '#ff3b5c'; rr(ctx, bx, by - 2, Math.max(6, bw * B.hp / B.max), 12, 6); ctx.fill()
        ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1; for (let i = 1; i < B.max; i++) { ctx.beginPath(); ctx.moveTo(bx + bw * i / B.max, by - 2); ctx.lineTo(bx + bw * i / B.max, by + 10); ctx.stroke() }
        for (const q of [11, 5]) { ctx.fillStyle = '#ffe066'; ctx.fillRect(bx + bw * q / B.max - 1, by - 5, 2, 18) } // marcas de fase
        if (G.boss === 'fight') {
          ctx.font = '14px system-ui'; ctx.textAlign = 'left'; ctx.fillText('❤️'.repeat(G.hearts) + '🖤'.repeat(G.maxH - G.hearts), 12, 98)
          ctx.font = 'bold 11px system-ui'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.5)'; const tag = `FASE ${B.phase}` + (B.helmet ? ' · 📚 quítale la carpeta' : B.st === 'stun' ? ' · ¡📚 ahora valen doble!' : B.phase === 1 ? ' · písale la cabeza o tírale 📚' : '')
          ctx.strokeText(tag, 122, 98); ctx.fillStyle = B.st === 'stun' ? '#7dffb0' : '#fff'; ctx.fillText(tag, 122, 98)
          const sx = (bossCx() - cam) * sc * zm // flecha si el becario está fuera de la pantalla
          if (sx < 0 || sx > W) { const ax = sx < 0 ? 16 : W - 16, ay = gy - 60 * sc, d = sx < 0 ? -1 : 1; ctx.fillStyle = '#ff3b5c'; ctx.beginPath(); ctx.moveTo(ax + d * 10, ay); ctx.lineTo(ax - d * 6, ay - 10); ctx.lineTo(ax - d * 6, ay + 10); ctx.fill(); ctx.font = '16px system-ui'; ctx.textAlign = 'center'; ctx.fillText('🤓', ax - d * 14, ay - 18) }
        }
        return
      }
      if (phase === 'party') return
      ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.strokeText(`NIVEL ${lv + 1}/${LEVELS.length}`, 12, 76); ctx.fillStyle = '#fff'; ctx.fillText(`NIVEL ${lv + 1}/${LEVELS.length}`, 12, 76)
      const bx = 78, bw = W - 92, by = 72, prog = Math.max(0, Math.min(1, (P.x - 3 * T) / (L.goalX - 3 * T)))
      ctx.fillStyle = 'rgba(0,0,0,.35)'; rr(ctx, bx, by, bw, 8, 4); ctx.fill()
      ctx.fillStyle = ['#ffb36b', '#e07a6a', '#7fd3ff', '#7dffb0', '#e0b070'][Z]; rr(ctx, bx, by, Math.max(8, bw * prog), 8, 4); ctx.fill()
      ctx.font = '15px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🏰', bx + bw - 2, by + 3)
      ctx.beginPath(); ctx.fillStyle = '#fff'; ctx.arc(bx + bw * prog, by + 4, 6, 0, 6.28); ctx.fill()
      ctx.fillStyle = '#333'; ctx.font = 'bold 8px system-ui'; ctx.fillText(lead() === 'claudia' ? 'C' : 'M', bx + bw * prog, by + 4.5)
    }
    function bubble(x, y, text, bg) {
      ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      const w = ctx.measureText(text).width + 14
      const bx = Math.max(cam + 4 + w / 2, Math.min(cam + viewW - 4 - w / 2, x))
      ctx.fillStyle = bg; rr(ctx, bx - w / 2, y - 22, w, 20, 8); ctx.fill()
      ctx.beginPath(); ctx.moveTo(x - 4, y - 3); ctx.lineTo(x + 4, y - 3); ctx.lineTo(x, y + 4); ctx.fill()
      ctx.fillStyle = '#222'; ctx.fillText(text, bx, y - 11.5)
    }

    // ---------- bucle ----------
    let raf, last = performance.now(), acc = 0, lastSec = -1
    const loop = (now) => {
      acc += Math.min(0.1, (now - last) / 1000); last = now
      while (acc >= 1 / 120) { // freeze: golpe congelado un instante · slow: cámara lenta
        acc -= 1 / 120; if (G.done) continue
        if (freeze > 0) { freeze -= 1 / 120; continue }
        if (slow > 0) { slow -= 1 / 120; step(1 / 340) } else step(1 / 120)
      }
      if (G.done) return
      if (Math.ceil(tl) !== lastSec) { lastSec = Math.ceil(tl); setLeft(tl) }
      draw()
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    if (/[?&]bot=1/.test(location.search)) window.__pz = { G, keys: keys.current, press, throwBook, get P() { return P }, get L() { return L }, get B() { return B }, get M() { return M }, get SP() { return SP }, get CH() { return CH }, get balls() { return balls }, get scans() { return scans }, get tl() { return tl }, get phase() { return phase }, get waves() { return waves }, get toner() { return toner } }

    // ---------- controles ----------
    const KEYS = { ArrowLeft: 'l', a: 'l', A: 'l', ArrowRight: 'r', d: 'r', D: 'r' }
    const kd = (e) => {
      if (KEYS[e.key]) { keys.current[KEYS[e.key]] = 1; e.preventDefault() }
      else if ([' ', 'ArrowUp', 'w', 'W', 'z', 'Z'].includes(e.key)) { if (!e.repeat) press(); e.preventDefault() }
      else if (['x', 'X', 'Enter'].includes(e.key)) { if (!e.repeat) throwBook(); e.preventDefault() }
    }
    const ku = (e) => {
      if (KEYS[e.key]) keys.current[KEYS[e.key]] = 0
      else if ([' ', 'ArrowUp', 'w', 'W', 'z', 'Z'].includes(e.key)) keys.current.j = 0
    }
    const cvDown = (e) => { e.preventDefault(); press() }
    const cvUp = () => { keys.current.j = 0 }
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku)
    cv.addEventListener('pointerdown', cvDown); window.addEventListener('pointerup', cvUp)
    window.addEventListener('resize', fit)
    jumpRef.current = press; throwRef.current = throwBook
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku)
      cv.removeEventListener('pointerdown', cvDown); window.removeEventListener('pointerup', cvUp)
      window.removeEventListener('resize', fit)
    }
  }, [started, leida])

  const jumpRef = useRef(() => {}), throwRef = useRef(() => {})
  const btn = (k) => ({
    onPointerDown: (e) => { e.preventDefault(); e.currentTarget.setPointerCapture?.(e.pointerId); if (k === 'j') jumpRef.current(); else if (k === 'b') throwRef.current(); else keys.current[k] = 1 },
    onPointerUp: () => { keys.current[k] = 0 },
    onPointerCancel: () => { keys.current[k] = 0 },
    onContextMenu: (e) => e.preventDefault(),
  })

  if (!started) return (
    <Ready title={theme.gameName || 'Persigue la plaza'} icon={<img src={plazaIcon()} alt="" width="104" height="104" draggable={false} />} variant="night" music="nicolas" cover={PORTADA} onGo={() => setStarted(true)}>
      <p>{nameA} y {nameB} están opositando, <b>la plaza se les escapa</b> y hay quien ha dado orden de que no la cojan. Corre, salta y llega al castillo de cada nivel.</p>
      <p>◀ ▶ para moverte y <b>⤒ para saltar</b> (mantén = más alto). Pisa a los <b>opositores rivales</b>, que van de elfos mafiosos 🥸, y golpea los bloques ❓.</p>
      <p>📚 Temas +10 · ☕ turbo · 🛡️ escudo. Pablo y Miguel, que ya tienen plaza, te echan un cable.</p>
      <p>Por Sevilla, la Junta, las ruinas y el Archivo de Indias. Y cuando algo ruede detrás de ti… <b>¡corre!</b> 🪨</p>
      <p><b>Jefe final: el becario</b> 🤓… y lo que trae escondido. Pelead en tándem: {nameB} le <b>tira libros</b> con 📚 para quitarle la carpeta, {nameA} le <b>pisa la cabeza</b> y, mareado, los libros valen el doble. Tenéis 3 ❤️.</p>
      <p><b>5 niveles · unos 6 min.</b> Cuanto más alto cojas la bandera y más tiempo te sobre, más puntos.</p>
    </Ready>
  )
  if (!leida) return <PlazaCarta onEnd={() => setLeida(true)} />
  return (
    <div className="pz-wrap">
      <div className={`pz-hud${cine ? ' cine' : ''}`}><HUD left={left} total={LEVELS[hud.lvl].time} score={hud.score} extra={<span className="pill">📚 {hud.books}</span>} /></div>
      <canvas ref={canvasRef} className="pz-canvas" />
      {!end && !cine && <div className="pz-pad">
        <div className="pz-dir"><button {...btn('l')} aria-label="izquierda">◀</button><button {...btn('r')} aria-label="derecha">▶</button></div>
        <div className="pz-act">{fight && <button className="pz-throw" {...btn('b')} aria-label="Michel lanza un libro">📚</button>}<button className="pz-jump" {...btn('j')} aria-label="saltar">⤒</button></div>
      </div>}
      {banner && !end && <div className={`phase-banner${banner.boss ? ' pz-boss' : ''}`} key={banner.i}><small>{banner.boss ? (banner.tag || 'JEFE FINAL') : `NIVEL ${banner.i + 1}/${LEVELS.length}`}</small>{banner.name}<span>{banner.desc}</span></div>}
      {end && <Summary rows={end.rows} total={end.total} title={end.caught ? '¡Plazas conseguidas!' : '¡Fin!'} onDone={() => onFinish(end.total)} />}
    </div>
  )
}
