import { azar } from './carrerasPista'
import { eqDe, rolDe } from './futbol'

// El partido entero, jugada a jugada, a partir de los goles que ha decidido el servidor. Nada de lo que pasa aquí cambia el resultado: primero se
// escribe un guion de ataques que acaba metiendo justo esos goles, y luego se mueve a los diez para que estén donde toca en cada momento.
// Solo sumas, productos y raíces (nada de senos ni exponenciales): así sale exactamente igual en un iPhone y en un Android.
// El campo mide 600 x 200: x, a lo largo; y, del fondo (0) a la cámara (200); z, la altura. El equipo 1 ataca hacia la derecha los dos tiempos.
export const LARGO = 600, ANCHO = 200, POSTES = [73, 127], LARGUERO = 42
export const PARTE = 50, PAUSA = 5, DURA = PARTE * 2 + PAUSA, COLA = 36 // segundos de cada tiempo, del descanso, del total y de lo que se guarda después del pitido final
const PASO = 0.05
const BASE = [[0.035, 100], [0.25, 100], [0.45, 48], [0.45, 152], [0.66, 100]] // dónde juega cada uno: cuánto campo por delante (0 a 1) y a qué altura
const dorsal = (e, rol) => (e - 1) * 5 + rol + 1, rival = (e) => 3 - e
const largo = (a, b) => Math.sqrt(a * a + b * b), entre = (x, a, b) => Math.max(a, Math.min(b, x))
const X = (e, u) => (e === 1 ? u : 1 - u) * LARGO, DIR = (e) => (e === 1 ? 1 : -1)

const FRASES = {
  saca: ['¡Rueda el balón!', '¡Empieza el partido!', '¡Ya se juega!'], saca2: ['¡Arranca la segunda parte!', '¡Otra vez en juego!'],
  pase: ['{a} la toca para {b}', '{a} busca a {b}', 'Qué pase de {a} para {b}', '{b} la pide y {a} se la da', '{a} abre el juego con {b}'],
  lleva: ['{a} levanta la cabeza…', 'Conduce {a}', '{a} se va de uno, se va de dos…', '{a} pisa el área', 'Cuidado con {a}', '{a} baila con el balón'],
  robo: ['¡{b} le roba la cartera a {a}!', '¡{b} le limpia el balón a {a}!', '{a} se despista y {b} se la lleva', '¡Qué robo de {b}!'],
  corta: ['¡{b} lee el pase y la corta!', 'Pase de {a}… ¡a {b}, que es del otro equipo!', '¡Se la regala a {b}! Es Navidad'],
  parada: ['¡PARADÓN DE {b}!', '¡{b} vuela y la saca!', '¡Qué mano de {b}!', '¡{b} ha parado hasta el tiempo!'], atrapa: ['{b} la atrapa sin despeinarse', '¡{b} la caza al vuelo!', '{b} se la queda como un polvorón'],
  fuera: ['¡Uy, uy, uy! Fuera por poco', '{a} la manda a la grada', '{a} apunta al gol y le da a un vendedor de castañas', '¡{a} ha fallado lo que mete mi abuela!', 'El tiro de {a} acaba en Dos Hermanas'],
  palo: ['¡AL PALO! ¡Lo ha tenido {a}!', '¡El poste le dice que no a {a}!'], larguero: ['¡AL LARGUERO! ¡Todavía tiembla!', '¡{a} revienta el larguero!'],
  falta: ['¡Falta de {b} sobre {a}!', '¡{b} se lleva por delante a {a}!', '¡{a} por los suelos! Ha sido {b}'], penalti: ['¡PENALTI! ¡{b} derriba a {a}!', '¡Al punto de penalti! Vaya entrada de {b}'],
  amarilla: ['🟨 Amarilla para {b}. Que no ha sido nada, dice', '🟨 Amarilla para {b}, que pide explicaciones'], roja: ['🟥 ¡ROJA A {b}! ¡A la ducha!', '🟥 ¡{b}, expulsión! Se va comiendo turrón'],
  gol: ['¡GOOOOL DE {a}!', '¡GOLAZO DE {a}!', '¡{a} LA MANDA A GUARDAR!', '¡LA HA CLAVADO {a}!'], cabeza: ['¡GOL DE {a} DE CABEZA!', '¡QUÉ TESTARAZO DE {a}!'], lejos: ['¡GOLAZO DE {a} DESDE SU CASA!', '¡ZAMBOMBAZO DE {a}!'],
  penal: ['¡{a} NO PERDONA! ¡GOL!', '¡GOL DE {a} DE PENALTI!'], libre: ['¡GOL DE {a} DE FALTA!', '¡{a} LA PONE EN LA ESCUADRA!'], porteria: ['¡¡GOL DE {a} DE PORTERÍA A PORTERÍA!!'],
  var: ['📺 Un momento… lo está mirando el VAR', '📺 El VAR llama. ¡Que nadie celebre!'], vale: ['¡EL GOL DE {a} VALE!'],
  nulo: ['❌ Gol anulado: {a} estaba en fuera de juego por el gorro', '❌ Anulado: {a} había metido la mano. En los langostinos', '❌ Anulado: el balón era un polvorón', '❌ Anulado: {a} jugaba en zapatillas de casa'],
  reno: ['🦌 ¡Un reno en el campo! Y nadie se atreve a echarlo', '🦌 ¡Ha saltado un reno al césped!'], descanso: ['Descanso. A por el rebujito'], fin: ['¡FINAL DEL PARTIDO!'],
  tanda: ['¡EMPATE! ¡NOS VAMOS A LOS PENALTIS!'], dentro: ['¡Dentro! {a} no perdona', '{a} engaña a {b}', '¡Golazo de {a}!', '{a} la cruza y a celebrarlo', 'Tranquilidad de {a} ante {b}', '¡{a}, a la red!', '{a} cierra los ojos y… ¡gol!', '¡{a} la clava!'],
  para: ['¡LA PARA {b}!', '¡{b} le adivina el tiro a {a}!', '¡Qué manos las de {b}!', '¡{b} vuela y la saca!'], yerra: ['¡FALLA {a}!', '¡{a} la manda a por castañas!', '{a} no quiere ni mirar', '¡Ay, {a}, qué has hecho!'], pasan: ['¡SE ACABARON LOS PENALTIS! ¡QUÉ NERVIOS!'],
}

// Los penaltis de la copa, cuando empatan: hasta cinco por equipo, y se para en cuanto uno no puede alcanzar al otro. Se sortean tandas hasta que sale una
// en la que gana quien ha dicho el servidor.
export const ESPERA = 2.6, PENAL = 2.3 // segundos entre el final del partido y el primero, y lo que dura cada uno
const TIRAN = [5, 4, 3, 2, 1]
function penaltis(semilla, pasa) {
  const r = azar(semilla + 77), n = [0, 0, 0]; let tiros
  for (let i = 0; i < 4000; i++) {
    tiros = []; n[1] = n[2] = 0; const abre = r() < 0.5 ? 1 : 2, van = [0, 0, 0]
    while (tiros.length < 10) {
      const e = tiros.length % 2 ? rival(abre) : abre, ok = r() < 0.72; van[e]++; if (ok) n[e]++
      tiros.push({ e, n: (e - 1) * 5 + TIRAN[van[e] - 1], por: dorsal(rival(e), 0), ok }); if (n[1] > n[2] + 5 - van[2] || n[2] > n[1] + 5 - van[1]) break
    }
    if (n[pasa] > n[rival(pasa)]) break
  }
  tiros.forEach((s, i) => { // por dónde va y qué hace el portero
    const lado = r() < 0.5 ? -1 : 1, x = r(); s.t = DURA + ESPERA + i * PENAL; s.res = s.ok ? 'gol' : x < 0.62 ? 'parada' : x < 0.82 ? 'fuera' : 'palo'; s.z = s.res === 'fuera' ? 50 + r() * 14 : s.res === 'palo' ? 14 + r() * 16 : 6 + r() * 26
    s.y = s.res === 'palo' ? (lado < 0 ? POSTES[0] : POSTES[1]) : 100 + lado * (s.res === 'fuera' ? 6 + r() * 16 : 9 + r() * 13); s.vuela = s.res === 'parada' ? lado : r() < 0.68 ? -lado : lado
  })
  return { tiros, fin: DURA + ESPERA + tiros.length * PENAL + 0.6 }
}

export function jugar({ a, b, semilla, nombre, pasa }) {
  const r = azar(semilla), de = (l) => l[Math.floor(r() * l.length)], baraja = (l) => l.map((x) => [r(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1])
  // Los goles, en qué orden y en qué tiempo cae cada uno (cuatro como mucho en cada uno)
  const goles = baraja([...a.map((n) => ({ n, e: 1 })), ...b.map((n) => ({ n, e: 2 }))]), corte = entre(goles.filter(() => r() < 0.46).length, Math.max(0, goles.length - 4), 4), tiempos = [goles.slice(0, corte), goles.slice(corte)]
  // Una expulsión de vez en cuando, en la segunda parte, y nunca a quien le queda un gol por meter
  const marcan = new Set(tiempos[1].map((g) => g.n)), sirven = [2, 3, 4, 7, 8, 9].filter((n) => !marcan.has(n)), roja = r() < 0.14 && sirven.length ? de(sirven) : null

  // ---------- el guion de un tiempo ----------
  function guion(pendientes, saca, conRoja) {
    const S = [], cola = [...pendientes]; let e = saca, ini = { k: 'centro' }, hechas = 0, expulsa = conRoja ? roja : null, fuera = null, vares = 0
    const pon = (s) => (S.push(s), s), meta = cola.length + 1 + Math.floor(r() * 5)
    const tira = (e, menos = []) => { const l = [1, 2, 2, 3, 3, 4, 4, 4].map((x) => dorsal(e, x)).filter((n) => n !== fuera && !menos.includes(n)); return de(l) }
    // Un ataque entero del equipo e. fin: cómo acaba. Devuelve quién sigue con la pelota y desde dónde
    function ataque(fin, autor) {
      const R = rival(e), portero = dorsal(R, 0); let p, u, v
      if (ini.k === 'centro') { p = dorsal(e, 4); if (p === fuera) p = dorsal(e, 2); u = 0.5; v = 100; pon({ k: 'quieto', e, p, u, v, d: 1.1, centro: true }) } else if (ini.k === 'puerta') { p = dorsal(e, 0); u = 0.07; v = ini.v ?? 100; pon({ k: 'quieto', e, p, u, v, d: ini.mano ? 0.5 : 1.9, mano: ini.mano, puerta: !ini.mano }) } else ({ p, u, v } = ini)
      const tiro = ['gol', 'nulo', 'parada', 'fuera', 'palo'].includes(fin), T = autor || (tiro ? tira(e) : tira(e, [p])), x = r()
      const manda = expulsa && eqDe(expulsa) === R && tiro && rolDe(T) ? expulsa : null
      const tipo = !tiro ? fin : rolDe(T) === 0 ? 'porteria' : manda ? (x < 0.4 ? 'penalti' : 'libre') : x < 0.17 ? 'cabeza' : x < 0.3 ? 'lejos' : x < (fin === 'gol' ? 0.39 : 0.33) ? 'penalti' : x < 0.46 ? 'libre' : 'normal'
      const parado = tipo === 'penalti' || tipo === 'libre', cae = parado ? tira(e, u > 0.6 ? [] : [p]) : null, ult = cae || T
      const uT = { porteria: 0.1, normal: 0.79 + r() * 0.08, lejos: 0.6 + r() * 0.1, cabeza: 0.925 + r() * 0.015, penalti: 0.87, libre: 0.66 + r() * 0.08, robo: 0.42 + r() * 0.3, corta: 0.45 + r() * 0.3 }[tipo]
      const falta = uT - u; let n = falta < 0.1 ? 0 : falta < 0.32 ? 1 : falta < 0.58 ? 1 + Math.floor(r() * 2) : 2 + Math.floor(r() * 2)
      if ((p !== ult || tipo === 'cabeza' || tipo === 'corta') && n < 1) n = 1
      if (n === 1 && p === ult) n = 2
      const cadena = []; for (let i = 0; i < n; i++) { const antes = i ? cadena[i - 1] : p; cadena.push(i === n - 1 ? ult : tira(e, [antes, i === n - 2 ? ult : 0])) }
      if (cadena.some((q, i) => !q || q === (i ? cadena[i - 1] : p))) return null
      const lleva = (u2, v2, ritmo = 64) => { u2 = entre(u2, 0.05, 0.94); v2 = entre(v2, 14, 186); const d = Math.max(0.3, largo((u2 - u) * LARGO, v2 - v) / ritmo); pon({ k: 'lleva', e, p, u, v, u2, v2, d, flex: true }); u = u2; v = v2 }
      cadena.forEach((q, i) => {
        const fin1 = i === n - 1, banda = tipo === 'cabeza' && i === n - 2
        if (rolDe(p) || S.at(-1)?.k !== 'quieto') lleva(u + entre(falta * 0.16, -0.05, 0.1) * (0.6 + r()), v + (fin1 && tipo === 'cabeza' ? (v < 100 ? -1 : 1) * 14 : (r() - 0.5) * 46))
        let uq = fin1 ? (tipo === 'cabeza' || tipo === 'corta' ? uT : uT - 0.045 - r() * 0.05) : u + ((uT - u) / (n - i)) * (0.85 + r() * 0.3), vq = fin1 ? (tipo === 'cabeza' ? 88 + r() * 24 : tiro ? 62 + r() * 76 : 40 + r() * 120) : BASE[rolDe(q)][1] + (r() - 0.5) * 60
        if (banda) { uq = 0.84; vq = r() < 0.5 ? 24 : 176 }
        if (tipo === 'porteria') { uq = 0.075; vq = 96 + r() * 8 }
        uq = entre(uq, 0.05, 0.94); vq = entre(vq, 16, 184)
        const D = largo((uq - u) * LARGO, vq - v), alto = fin1 && tipo === 'cabeza', corta = fin1 && tipo === 'corta', quien = corta ? tira(R) : q
        pon({ k: 'pase', e, p, q: quien, u, v, u2: uq, v2: vq, d: D / (alto ? 165 : D > 190 ? 215 : 235) + 0.06, alto: alto ? 40 : D > 190 ? 30 : D > 120 ? 9 : 2, z2: alto ? 35 : 0, corta, iba: q })
        p = quien; u = uq; v = vq
      })
      if (tipo === 'corta') return { e: R, ini: { p, u: 1 - u, v } }
      if (tipo !== 'cabeza') lleva(uT, tiro && !parado ? v + (100 - v) * 0.35 : v + (r() - 0.5) * 30, 68)
      if (tipo === 'robo') { const q = tira(R); pon({ k: 'robo', e, p, q, u, v, d: 0.4 }); return { e: R, ini: { p: q, u: 1 - u, v } } }
      if (parado) {
        const q = manda || de([1, 1, 2, 3].map((y) => dorsal(R, y)).filter((y) => y !== fuera)), carta = manda ? 'roja' : r() < 0.55 ? 'amarilla' : null
        pon({ k: 'falta', e, p, q, u, v, d: 0.7, penalti: tipo === 'penalti' }); if (tipo === 'penalti') v = 100
        pon({ k: 'quieto', e, p: T, u, v, d: carta ? 3 : 2.4, carta, q, parado: true, penalti: tipo === 'penalti' }); p = T
        if (manda) { fuera = expulsa; expulsa = null }
      }
      // el tiro
      const bien = fin === 'gol' || fin === 'nulo', lar = fin === 'palo' && r() < 0.45, arriba = fin === 'fuera' && r() < 0.4
      const y1 = fin === 'palo' ? (lar ? 84 + r() * 32 : de(POSTES)) : fin === 'fuera' ? (arriba ? 80 + r() * 40 : r() < 0.5 ? 52 + r() * 12 : 136 + r() * 12) : (r() < 0.5 ? 79 + r() * 11 : 110 + r() * 11), z1 = lar ? LARGUERO : arriba ? 52 + r() * 14 : fin === 'palo' ? 8 + r() * 22 : 5 + r() * 27
      const D = largo((1 - u) * LARGO, y1 - v)
      pon({ k: 'tiro', e, p: T, q: portero, u, v, u2: fin === 'parada' ? 0.978 : 1, v2: y1, z: tipo === 'cabeza' ? 35 : 0, z2: z1, d: tipo === 'porteria' ? 1.9 : Math.max(0.34, D / (tipo === 'lejos' || tipo === 'libre' ? 300 : 270)), alto: tipo === 'porteria' ? 105 : tipo === 'libre' ? 20 : tipo === 'lejos' ? 6 : 0, comba: tipo === 'libre' ? (y1 < 100 ? 22 : -22) : 0, res: fin, tipo, lar })
      const otra = { e: R, ini: { k: 'centro' } }
      if (fin === 'gol') {
        if (vares < 1 && r() < 0.13) { vares++; pon({ k: 'gol', e, p: T, d: 1.9 }); pon({ k: 'var', e, p: T, d: 3.2, vale: true }); pon({ k: 'vale', e, p: T, d: 1.7 }) } else { pon({ k: 'gol', e, p: T, d: 2.9 }); pon({ k: 'repe', e, p: T, d: 3.3 }) }
        return otra
      }
      if (bien) { vares++; pon({ k: 'gol', e, p: T, d: 1.9, nulo: true }); pon({ k: 'var', e, p: T, d: 3.2 }); return { e: R, ini: { k: 'puerta' } } }
      if (fin === 'fuera') { pon({ k: 'sale', e, p: T, d: 0.7 }); return { e: R, ini: { k: 'puerta' } } }
      if (fin === 'parada' && r() < 0.5) { pon({ k: 'atrapa', e, p: T, q: portero, d: 1.1 }); return { e: R, ini: { k: 'puerta', mano: true, v: 100 } } }
      const q = tira(R), uq = 0.72 + r() * 0.14, vq = r() < 0.5 ? 30 + r() * 40 : 130 + r() * 40
      pon({ k: 'rebote', e, p: T, q, u: fin === 'parada' ? 0.978 : 1, v: y1, z: z1, u2: uq, v2: vq, d: 0.95, alto: 20 }); return { e: R, ini: { p: q, u: 1 - uq, v: vq } }
    }
    while (cola.length || hechas < meta) {
      if (hechas > 13) return null
      const toca = cola.length && cola[0].e === e && (r() < 0.6 || hechas >= meta - cola.length), x = r()
      const fin = toca ? 'gol' : vares < 1 && x < 0.02 ? 'nulo' : x < 0.36 ? 'parada' : x < 0.52 ? 'fuera' : x < 0.63 ? 'palo' : x < 0.84 ? 'robo' : 'corta'
      const sig = ataque(fin, toca ? cola.shift().n : null); if (!sig) return null
      e = sig.e; ini = sig.ini; hechas++
    }
    // hasta que pite: quien la tenga se da un paseo
    if (ini.k) pon({ k: 'quieto', e, p: dorsal(e, ini.k === 'centro' ? (dorsal(e, 4) === fuera ? 2 : 4) : 0), u: ini.k === 'centro' ? 0.5 : 0.07, v: 100, d: 0.8, centro: ini.k === 'centro', mano: ini.mano }); else pon({ k: 'lleva', e, p: ini.p, u: ini.u, v: ini.v, u2: entre(ini.u + 0.12, 0.05, 0.6), v2: entre(ini.v + (r() - 0.5) * 50, 20, 180), d: 1.3, flex: true })
    const flex = S.reduce((s, x) => s + (x.flex ? x.d : 0), 0), fijo = S.reduce((s, x) => s + (x.flex ? 0 : x.d), 0), k = (PARTE - fijo) / flex
    return { S, k, fuera }
  }
  // De unos cuantos guiones se queda con el que mejor cabe en el tiempo, para no tener que ir ni a cámara lenta ni corriendo como locos
  function mejor(pend, saca, conRoja) {
    let m = null, nota = 1e9
    for (let i = 0; i < 260 && (i < 90 || nota > 0.6); i++) { const g = guion(pend, saca, conRoja); if (!g || g.k <= 0.3) continue; let q = g.k > 1.1 ? (g.k - 1.1) * 1.6 : g.k < 0.95 ? (0.95 - g.k) * 3 : 0; if (conRoja && roja && !g.fuera) q += 0.5; if (g.S.filter((s) => s.k === 'tiro').length < 3) q += 0.4; if (q < nota) { nota = q; m = g } }
    return m
  }
  const saca = r() < 0.5 ? 1 : 2, segs = []
  tiempos.forEach((pend, i) => {
    const g = mejor(pend, i ? rival(saca) : saca, i === 1); let t = i * (PARTE + PAUSA)
    g.S.forEach((s) => { s.t = t; if (s.flex) s.d *= g.k; t += s.d; s.f = t; segs.push(s) })
    segs.push(i ? { k: 'fin', e: 1, t: DURA, d: COLA, f: DURA + COLA } : { k: 'descanso', e: 1, t: PARTE, d: PAUSA, f: PARTE + PAUSA })
  })

  // ---------- del guion a lo que hace cada uno ----------
  // citas: dónde tiene que estar cada dorsal y cuándo. rutas: con la pelota, el camino exacto. gestos: chutar, volar, caerse… saltos: cambios de sitio
  // que no se ven, porque en ese momento hay una repetición, el VAR o el descanso.
  const citas = Array.from({ length: 11 }, () => []), rutas = Array.from({ length: 11 }, () => []), gestos = Array.from({ length: 11 }, () => []), saltos = [{ t: 0, saca }], voz = [], tantos = [], tarjetas = [], cuenta = { tiros: [0, 0, 0], paradas: [0, 0, 0], paradasDe: {} }
  const usadas = {}, frase = (k) => { const l = usadas[k]?.length ? usadas[k] : (usadas[k] = baraja(FRASES[k])); return l.pop() } // no se repite ninguna hasta gastarlas todas
  const di = (t, k, s, tono = '') => { // si la frase va a gritos, los nombres también
    const f = frase(k), g = f.replace(/\{.\}/g, ''), nom = (n) => (!n ? '' : g === g.toUpperCase() && /[A-Z]{2}/.test(g) ? nombre(n).toUpperCase() : nombre(n))
    voz.push({ t, k: tono, que: k, txt: f.replaceAll('{a}', nom(s?.p)).replaceAll('{b}', nom(s?.q)) })
  }
  const cita = (n, t, x, y) => citas[n].push({ t, x, y }), hace = (n, k, t, d, s = 1) => gestos[n].push({ k, t, f: t + d, s })
  let seVa = null
  segs.forEach((s, i) => {
    const D = DIR(s.e)
    if (s.u != null) { s.x = X(s.e, s.u); s.y = s.v; s.bx = s.x + (s.k === 'rebote' || (s.k === 'tiro' && s.tipo === 'cabeza') ? 0 : 8 * D) }
    if (s.u2 != null) { s.x2 = X(s.e, s.u2); s.y2 = s.v2; s.bx2 = s.x2 + (s.k === 'tiro' ? 0 : 8 * (s.q ? DIR(eqDe(s.q)) : D) * (s.z2 ? 0 : 1)) }
    const sig = segs[i + 1]
    if (s.k === 'lleva') { rutas[s.p].push(s); cita(s.p, s.t, s.x, s.y); if (s.d > 1.1 && r() < 0.3) di(s.t + 0.15, 'lleva', s) }
    if (s.k === 'quieto') {
      if (s.centro) { cita(s.p, s.t + s.d * 0.7, s.x - 4 * D, 100); cita(s.p, s.f, s.x - 2 * D, 100) } else cita(s.p, s.f - 0.15, s.x - (s.parado ? 5 : 2) * D, s.y)
      if (s.carta) { tarjetas.push({ t: s.t + 0.7, n: s.q, k: s.carta }); di(s.t + 0.7, s.carta, s, s.carta === 'roja' ? 'lio' : ''); if (s.carta === 'roja') { hace(s.q, 'lamenta', s.t + 0.6, 1.6); seVa = { n: s.q, t: s.t + 1.5 } } }
    }
    if (s.k === 'pase') {
      hace(s.p, 'tira', s.t - 0.08, 0.34, D); cita(s.p, s.t, s.x, s.y); cita(s.q, s.f, s.x2, s.y2)
      if (s.corta) di(s.f, 'corta', s); else if (r() < 0.4) di(s.t, 'pase', s)
    }
    if (s.k === 'robo') { cita(s.q, s.t + 0.12, s.x + 12 * D, s.y + 3); cita(s.q, s.f, s.x, s.y); hace(s.q, 'entrada', s.t - 0.2, 0.45, -D); hace(s.p, 'tropieza', s.t + 0.1, 0.7, D); di(s.t + 0.15, 'robo', s) }
    if (s.k === 'falta') { cita(s.q, s.t + 0.1, s.x + 13 * D, s.y + 4); hace(s.q, 'entrada', s.t - 0.25, 0.75, -D); hace(s.p, 'cae', s.t + 0.1, 1.5, D); di(s.t + 0.15, s.penalti ? 'penalti' : 'falta', s, 'lio') }
    if (s.k === 'tiro') {
      cuenta.tiros[s.e]++; cita(s.p, s.t, s.x, s.y); hace(s.p, s.tipo === 'cabeza' ? 'cabeza' : 'tira', s.t - (s.tipo === 'cabeza' ? 0.28 : 0.1), 0.5, D)
      const lado = s.res === 'gol' || s.res === 'nulo' ? 100 - (s.y2 - 100) * (r() < 0.5 ? 0.7 : -0.35) : entre(s.y2, 76, 124), vuela = s.res === 'parada' ? Math.abs(s.y2 - 100) > 8 || s.z2 > 22 : r() < 0.8
      s.golpe = s.t + s.d; if (vuela) hace(s.q, 'vuela', Math.max(s.t + 0.04, s.f - 0.4), 0.95, lado < 100 ? -1 : 1)
      cita(s.q, Math.max(s.t, s.f - 0.5), X(s.e, 0.975), 100 + (s.y - 100) * 0.12); cita(s.q, s.f, X(s.e, 0.978), lado)
      if (s.res === 'parada') { cuenta.paradas[eqDe(s.q)]++; cuenta.paradasDe[s.q] = (cuenta.paradasDe[s.q] || 0) + 1; di(s.f, sig.k === 'atrapa' ? 'atrapa' : 'parada', s, 'bien') }
      if (s.res === 'fuera') { di(s.f + 0.1, 'fuera', s); hace(s.p, 'lamenta', s.f + 0.2, 1.4) }
      if (s.res === 'palo') { di(s.f, s.lar ? 'larguero' : 'palo', s, 'lio'); hace(s.p, 'lamenta', s.f + 0.1, 1) }
    }
    if (s.k === 'rebote') cita(s.q, s.f, s.x2, s.y2)
    if (s.k === 'atrapa') cita(s.q, s.f, X(s.e, 0.965), 100)
    if (s.k === 'gol') {
      const tiro = segs[i - 1], esq = [X(s.e, 0.93), 168]; s.tiro = tiro; tiro.gol = s
      cita(s.p, s.t + 1.6, esq[0], esq[1]); hace(s.p, 'fiesta', s.t + 0.15, s.d); hace(tiro.q, 'lamenta', s.t + 0.6, s.d)
      for (let n = 1; n <= 10; n++) if (n !== s.p && n !== tiro.q) { if (eqDe(n) === s.e && rolDe(n)) { cita(n, s.t + 1.9 + (n % 5) * 0.12, esq[0] - D * (14 + (n % 5) * 9), esq[1] - 16 + (n % 3) * 12); hace(n, 'fiesta', s.t + 0.4, s.d) } else if (eqDe(n) !== s.e) hace(n, 'lamenta', s.t + 0.3 + (n % 3) * 0.2, s.d) }
      const conVar = sig.k === 'var', of = conVar ? sig.f : s.t
      if (!s.nulo) tantos.push({ t: of, tv: s.t, n: s.p, e: s.e, conVar, tipo: tiro.tipo })
      di(s.t, { cabeza: 'cabeza', lejos: 'lejos', penalti: 'penal', libre: 'libre', porteria: 'porteria' }[tiro.tipo] || 'gol', s, 'gana')
      if (conVar) { di(sig.t, 'var', s, 'gordo'); di(sig.f, sig.vale ? 'vale' : 'nulo', s, sig.vale ? 'gana' : 'lio') }
    }
    if (s.k === 'vale') for (let n = 1; n <= 10; n++) if (eqDe(n) === s.e) hace(n, 'fiesta', s.t, s.d)
    if (s.k === 'repe' || s.k === 'var') { s.tiro = segs[i - 2]; saltos.push({ t: s.t + 0.35, saca: s.k === 'var' && !s.vale ? 0 : rival(s.e) }) }
    if (s.k === 'descanso') { di(s.t, 'descanso', null, 'gordo'); saltos.push({ t: s.t + PAUSA - 1.2, saca: rival(saca) }) }
  })
  di(0, 'saca', null, 'gordo'); di(PARTE + PAUSA, 'saca2', null, 'gordo'); di(DURA, 'fin', null, 'gana')
  const gana = a.length > b.length ? 1 : a.length < b.length ? 2 : 0
  if (gana || !pasa) for (let n = 1; n <= 10; n++) hace(n, !gana || eqDe(n) === gana ? 'fiesta' : 'lamenta', DURA + 0.4 + (n % 4) * 0.15, COLA)
  // un reno que se cuela cuando la pelota anda por el medio
  const calma = r() < 0.4 ? segs.filter((s) => (s.k === 'lleva' || s.k === 'pase') && s.t > 8 && s.t < 88 && !segs.some((x) => ['tiro', 'gol', 'descanso'].includes(x.k) && x.f > s.t && x.t < s.t + 6.5)) : [], reno = calma.length ? { t: de(calma).t, d: 6.5, y: 30 + r() * 26, dir: r() < 0.5 ? 1 : -1, id: Math.floor(r() * 12) } : null
  if (reno) di(reno.t + 0.8, 'reno', null, 'lio')
  const tanda = pasa && !gana ? penaltis(semilla, pasa) : null
  if (tanda) { di(DURA + 1.4, 'tanda', null, 'gordo'); tanda.tiros.forEach((s, i) => di(s.t + 1.25, i === tanda.tiros.length - 1 ? 'pasan' : s.ok ? 'dentro' : s.res === 'parada' ? 'para' : 'yerra', { p: s.n, q: s.por }, s.ok ? 'bien' : 'lio')) }
  voz.sort((x, y) => x.t - y.t); citas.forEach((l) => l.sort((x, y) => x.t - y.t))
  // que no se pisen: lo importante manda sobre lo de relleno
  const dichas = []; for (const x of voz) { const y = dichas.at(-1); if (y && x.t - y.t < 1.5) { const flojo = (q) => ['pase', 'lleva'].includes(q.que); if (flojo(x)) continue; if (flojo(y)) dichas.pop() } dichas.push(x) }

  // ---------- todos en movimiento ----------
  const N = Math.round((DURA + COLA) / PASO) + 2, px = [], py = [], paso = []
  for (let n = 0; n <= 10; n++) { px.push(new Float32Array(N)); py.push(new Float32Array(N)); paso.push(new Float32Array(N)) }
  const P = Array.from({ length: 11 }, () => ({ x: 0, y: 0, vx: 0, vy: 0, a: 0, ic: 0, ir: 0 }))
  const saque = (n, quien) => { const e = eqDe(n), k = rolDe(n); return e === quien && k === 4 ? [X(e, 0.493), 100] : [X(e, quien ? [0.035, 0.2, 0.36, 0.36, e === quien ? 0.49 : 0.4][k] : [0.035, 0.27, 0.44, 0.44, 0.6][k]), quien && e === quien && k === 2 ? 72 : BASE[k][1]] }
  let is = 0, ij = 0
  for (let i = 0; i < N; i++) {
    const t = i * PASO
    while (ij < saltos.length && saltos[ij].t <= t + 1e-9) { for (let n = 1; n <= 10; n++) { const [x, y] = saque(n, saltos[ij].saca); Object.assign(P[n], { x, y, vx: 0, vy: 0 }) } ij++ }
    while (is < segs.length - 1 && segs[is].f <= t) is++
    const s = segs[is], k = entre((t - s.t) / s.d, 0, 1), bx = s.x == null ? LARGO / 2 : s.x + ((s.x2 ?? s.x) - s.x) * k, by = s.y == null ? 100 : s.y + ((s.y2 ?? s.y) - s.y) * k, manda = s.k === 'rebote' || s.k === 'atrapa' ? rival(s.e) : s.e
    const dentro = s.centro && t > 0 ? saltos[ij - 1]?.saca : null
    for (let n = 1; n <= 10; n++) {
      const q = P[n], e = eqDe(n), rol = rolDe(n), D = DIR(e), ox = q.x, oy = q.y
      while (q.ir < rutas[n].length && rutas[n][q.ir].f < t) q.ir++
      while (q.ic < citas[n].length && citas[n][q.ic].t < t - 1e-9) q.ic++
      const ruta = rutas[n][q.ir], c = citas[n][q.ic], falta = c ? c.t - t : 99
      if (seVa && seVa.n === n && t > seVa.t) { const dy = 226 - q.y; q.y += entre(dy, -1.9, 1.9); q.x += entre(300 - q.x, -1.6, 1.6) * (q.y > 190 ? 1 : 0.3) } else if (ruta && t >= ruta.t) { const w = (t - ruta.t) / ruta.d; q.vx = (ruta.x2 - ruta.x) / ruta.d; q.vy = (ruta.y2 - ruta.y) / ruta.d; q.x = ruta.x + (ruta.x2 - ruta.x) * w; q.y = ruta.y + (ruta.y2 - ruta.y) * w } else {
        const lejos = c ? largo(c.x - q.x, c.y - q.y) : 0
        if (c && falta < 3.2 && (falta < lejos / 62 + 0.12 || falta < 0.3) && !saltos.some((j) => j.t > t && j.t < c.t)) { // toca ir a la cita: a la velocidad justa para llegar a tiempo
          const w = Math.min(1, PASO / Math.max(PASO, falta)); q.vx = ((c.x - q.x) * w) / PASO; q.vy = ((c.y - q.y) * w) / PASO; q.x += (c.x - q.x) * w; q.y += (c.y - q.y) * w
        } else {
          // el sitio de cada uno: se mueve con la pelota, y quien defiende se pone entre su par y la portería
          let tx, ty; const ub = e === 1 ? bx / LARGO : 1 - bx / LARGO, tiene = manda === e
          if (s.k === 'fin') { const gn = !gana || e === gana; tx = gn ? 300 + ((n % 5) - 2) * 26 * D + (gana ? 0 : D * -60) : X(e, 0.3) + (n % 5) * 14; ty = gn ? 112 + (n % 2) * 26 : 70 + (n % 3) * 30 } else if (s.k === 'descanso') { tx = 300 - D * (40 + rol * 16); ty = 60 + rol * 28 } else if (dentro != null) [tx, ty] = saque(n, dentro)
          else if (rol === 0) { tx = X(e, entre(0.02 + (ub - 0.2) * 0.07, 0.02, 0.085)); ty = 100 + (by - 100) * 0.24 } else {
            const cerca = !tiene && s.p && (rol === 1 ? ub < 0.42 : rol === 4 ? ub > 0.72 : ub >= 0.42 && ub <= 0.72 && (by < 100) === (rol === 2))
            let u = BASE[rol][0] + (ub - 0.5) * (tiene ? 0.62 : 0.55) + (tiene ? 0.07 : -0.09); ty = BASE[rol][1] + (by - 100) * (rol === 1 || rol === 4 ? 0.55 : 0.2) + (((n * 37 + Math.floor(t / 2.3) * 53) % 41) - 20) * 0.8
            tx = X(e, entre(u, 0.09, 0.92)); if (cerca) { tx = bx - D * 24; ty = by + (by < 100 ? 7 : -7) }
          }
          // a balón parado: en el penalti, todos fuera del área; en la falta, la barrera
          if ((s.parado || (s.k === 'tiro' && (s.tipo === 'penalti' || s.tipo === 'libre'))) && rol && n !== s.p) {
            const Q = DIR(s.e), pen = s.penalti || s.tipo === 'penalti'
            if (pen) { tx = X(s.e, e === s.e ? 0.77 : 0.69); ty = (e === s.e ? 44 : 20) + (rol - 1) * 46 } else if (e !== s.e && rol < 4) { tx = s.x + Q * 52; ty = s.y + (100 - s.y) * 0.32 + (rol - 2) * 13 }
          }
          ty = entre(ty, 12, 188); let dx = tx - q.x, dy = ty - q.y; const d = largo(dx, dy), v = Math.min(74, d * 1.7), g = d > 0.01 ? v / d : 0
          q.vx += (dx * g - q.vx) * 0.13; q.vy += (dy * g - q.vy) * 0.13
          for (let m = 1; m <= 10; m++) if (m !== n) { const ax = q.x - P[m].x, ay = q.y - P[m].y, l = largo(ax, ay); if (l < 19 && l > 0.01) { q.vx += (ax / l) * (19 - l) * 0.9; q.vy += (ay / l) * (19 - l) * 0.9 } }
          q.x += q.vx * PASO; q.y += q.vy * PASO
        }
      }
      const an = largo(q.x - ox, q.y - oy); q.a += an > 14 ? 0 : an; px[n][i] = q.x; py[n][i] = q.y; paso[n][i] = q.a
    }
  }

  // ---------- lo que se pregunta al pintar ----------
  const segDe = (t) => { let i = 0, j = segs.length - 1; while (i < j) { const m = (i + j + 1) >> 1; if (segs[m].t <= t) i = m; else j = m - 1 } return segs[i] }
  const donde = (n, t) => { const i = entre(t / PASO, 0, N - 1.001), k = Math.floor(i), w = i - k, x0 = px[n][k], x1 = px[n][k + 1], salto = Math.abs(x1 - x0) > 14 || Math.abs(py[n][k + 1] - py[n][k]) > 14; return { x: salto ? x1 : x0 + (x1 - x0) * w, y: salto ? py[n][k + 1] : py[n][k] + (py[n][k + 1] - py[n][k]) * w, paso: paso[n][k] + (paso[n][k + 1] - paso[n][k]) * w, vx: salto ? 0 : (x1 - x0) / PASO, vy: salto ? 0 : (py[n][k + 1] - py[n][k]) / PASO } }
  const bote = (x) => { // cae desde 1 y da un par de botes
    if (x < 0.4) return 1 - (x / 0.4) ** 2
    if (x < 0.75) { const w = (x - 0.4) / 0.35; return 0.35 * 4 * w * (1 - w) } if (x < 1) { const w = (x - 0.75) / 0.25; return 0.1 * 4 * w * (1 - w) } return 0
  }
  function pelota(t) {
    const s = segDe(t), k = entre((t - s.t) / s.d, 0, 1), D = DIR(s.e), arco = (s.alto || 0) * 4 * k * (1 - k)
    if (s.k === 'quieto') { if (!s.mano) return { x: s.centro ? LARGO / 2 : s.x + 5 * D, y: s.y, z: 0 }; const q = donde(s.p, t); return { x: q.x + 7 * D, y: q.y + 1, z: 24 * (1 - k * k * k), mano: s.p } }
    if (s.k === 'lleva') { const q = donde(s.p, t), l = q.paso / 26, w = l - Math.floor(l); return { x: q.x + D * (7 + 7 * w), y: q.y + 1.5, z: 3 * w * (1 - w) } }
    if (s.k === 'pase' || s.k === 'rebote') return { x: s.bx + (s.bx2 - s.bx) * k, y: s.y + (s.y2 - s.y) * k, z: (s.z || 0) + ((s.z2 || 0) - (s.z || 0)) * k + arco, corre: 1 }
    if (s.k === 'tiro') return { x: s.bx + (s.x2 - s.bx) * k, y: s.y + (s.y2 - s.y) * k + (s.comba || 0) * 4 * k * (1 - k), z: (s.z || 0) + (s.z2 - (s.z || 0)) * k + arco, corre: 2 }
    if (s.k === 'robo' || s.k === 'falta') return { x: s.x + D * (8 - (s.k === 'robo' ? 16 * k : -14 * k)), y: s.y + 1.5, z: 5 * k * (1 - k) }
    const i = segs.indexOf(s), a = segs[i - 1]
    if (s.k === 'gol') return { x: a.x2 + D * Math.min(17, (t - s.t) * 170), y: a.y2 + (100 - a.y2) * 0.2 * Math.min(1, t - s.t), z: a.z2 * bote(Math.min(1, (t - s.t) / 1.1)), red: 1 }
    if (s.k === 'sale') return { x: a.x2 + D * (t - s.t) * 150, y: a.y2 + (a.y2 - a.y) * 0.4 * (t - s.t), z: Math.max(0, a.z2 + 16 * (t - s.t) - 50 * (t - s.t) ** 2), corre: 1 }
    if (s.k === 'atrapa') { const q = donde(s.q, t); return { x: q.x - 7 * D, y: q.y + 1, z: a.z2 + (24 - a.z2) * Math.min(1, k * 3), mano: s.q } }
    return { x: LARGO / 2, y: 100, z: 0 }
  }
  const marcador = (t) => ({ a: tantos.filter((g) => g.e === 1 && t >= g.t).map((g) => g.n), b: tantos.filter((g) => g.e === 2 && t >= g.t).map((g) => g.n) })
  const minuto = (t) => (t < PARTE ? Math.min(45, 1 + Math.floor((t / PARTE) * 45)) : t < PARTE + PAUSA ? 45 : Math.min(90, 46 + Math.floor(((t - PARTE - PAUSA) / PARTE) * 45)))
  return { tanda, pasa: pasa || 0, fin: tanda ? tanda.fin : DURA, segs, segDe, donde, pelota, gestos, gesto: (n, t) => { let g = null; for (const x of gestos[n]) if (t >= x.t && t < x.f) g = x; return g }, marcador, minuto, tantos, tarjetas, cuenta, voz: dichas, reno, seVa, gana, a, b, semilla }
}
