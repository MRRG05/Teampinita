// Pruebas del motor de QuintoWar: npm run test:zonas
import assert from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'node:test'
import { CIFRAS as C } from './config.js'
import { piensa } from './bot.js'
import demo from './contenidoDemo.js'
import { creaMapa } from './mapa.js'
import * as servidor from './servidor.js'
import { RECURSOS, apoyables, atacables, destinos, en, esPicaro, junta, lider, loQueVe, nueva, opciones, pega, planVacio, resuelve } from './reglas.js'

const M = creaMapa(demo.zonas), original = { ...C }
// Casi todas las pruebas miran una regla suelta, sin el barrio, el pícaro ni la remontada de por medio. Las del final usan las cifras vigentes
beforeEach(() => Object.assign(C, { dadosBarrio: 0, bonoDefensa: 1, porBatalla: 3, puntoRobo: 1, remontada: 0, picaro: false }))
afterEach(() => Object.assign(C, original))
const vigentes = () => Object.assign(C, original)
// Por su sitio en el mapa: base de ellas, tres filas de cuatro y base de ellos. Columnas: comida, transporte, energía y alcohol
const [B0, PI, CE, GI, KA, BT, ME, ES, LA, CC, MC, SK, PA, B1] = M.zonas.keys()
const sinPic = () => ({ pic: { quien: [null, null], visto: [false, false], bolsa: [[], []] } })
// Personas por nombre corto
const llena = (S) => { for (const r of S.rec) for (const k in r) r[k] = 1; return S } // uno de cada, para mirar qué hace cada recurso
const S1 = Object.assign(llena(nueva(M, demo.gente)), sinPic()), J = Object.fromEntries(S1.J.map((j) => [j.name.split(' ')[0], j.id])), { Paula, Andrea, Camille, Carmen, Esther, Claudia, Mabel, Cristi, Mario, Antonio, Michel, Alvarito, Pablo, Miguel, Reno } = J, Muneco = J['Muñeco']
// Coloca la partida, sin pícaros si no se dice otra cosa: pos { persona: zona }, o { zona: equipo }
const pon = (pos = {}, o = {}, mas = {}) => { const S = llena(nueva(M, demo.gente)); for (const j in pos) S.pos[j] = pos[j]; for (const z in o) S.o[z] = o[z]; return Object.assign(S, sinPic(), mas) }
const plan = (x = {}) => ({ ...planVacio(), ...x })
const a = (z) => ({ k: 'mover', z }), apoya = (z) => ({ k: 'apoyar', z }), exprime = { k: 'exprimir' }
// Dados preparados: salen en el orden en que se tiran (primero quien ataca). Si faltan o sobran, falla
const dados = (...l) => { const q = [...l]; const f = () => { assert.ok(q.length, 'se tiran más dados de los previstos'); return (q.shift() - 0.5) / 6 }; f.quedan = q; return f }
const juega = (S, p0, p1, ...l) => { const rnd = dados(...l), r = resuelve(S, M, [plan(p0), plan(p1)], rnd); assert.equal(rnd.quedan.length, 0, 'sobran dados'); return r }

test('el mapa cumple la especificación y es igual al darle la vuelta', () => {
  assert.equal(M.zonas.filter((z) => z.base == null).length, 12)
  for (const di of [0, 1, 2, 3]) assert.equal(M.zonas.filter((z) => z.di === di).length, 3)
  assert.equal(M.zonas.filter((z) => z.v === 2).length, 2)
  for (const b of M.base) assert.ok(M.vec[b].length >= 3)
  M.vec.forEach((v, i) => { for (const k of v) { assert.ok(M.vec[k].includes(i)); assert.ok(M.vec[13 - i].includes(13 - k)) } })
  M.zonas.forEach((z, i) => assert.equal(z.v, M.zonas[13 - i].v))
  for (const b of M.base) assert.equal(new Set(M.vec[b].map((z) => M.zonas[z].t)).size, 4, 'cada base tiene al lado los cuatro recursos')
  for (const r of RECURSOS) assert.equal(M.zonas.filter((z) => z.t === r).length, 3)
  const lejos = (b) => { const d = { [b]: 0 }, c = [b]; while (c.length) { const x = c.shift(); for (const y of M.vec[x]) if (d[y] == null) { d[y] = d[x] + 1; c.push(y) } } return d }
  for (const z of [ME, ES]) assert.equal(lejos(B0)[z], lejos(B1)[z])
})
test('se empieza sin ningún recurso', () => { vigentes(); for (const r of nueva(M, demo.gente).rec) assert.deepEqual(RECURSOS.map((k) => r[k]), [0, 0, 0, 0]) })
test('8 contra 8, con las parejas de la especificación', () => {
  assert.equal(S1.J.length, 16)
  for (const [x, y] of [[Paula, Mario], [Andrea, Antonio], [Camille, Michel], [Carmen, Alvarito], [Esther, Pablo], [Claudia, Miguel], [Mabel, Reno], [Cristi, Muneco]]) assert.equal(S1.J[x].pod, S1.J[y].pod)
})
test('los refuerzos nunca son líderes', () => { const S = nueva(M, demo.gente); for (let k = 0; k < 20; k++) { S.manda = [k, k]; assert.ok(!lider(S, 1).extra) } })

test('una zona de nadie se toma sin dados y no da punto de captura', () => {
  const r = juega(pon(), { ord: { [Paula]: a(PI) } }, {})
  assert.equal(r.S.o[PI], 0); assert.equal(r.batallas.length, 0); assert.equal(r.S.pts[0], 1); assert.equal(r.cobro[0].robadas, 0)
})
test('una zona vacía del rival se toma sin dados y da 1 punto más', () => {
  const r = juega(pon({ [Paula]: PI }, { [PI]: 0, [BT]: 1 }), { ord: { [Paula]: a(BT) } }, {})
  assert.equal(r.S.o[BT], 0); assert.equal(r.S.o[PI], 0, 'la bandera se queda'); assert.equal(r.S.pts[0], 1 + 1 + 1); assert.equal(r.S.pts[1], 0)
})
test('la zona VIP da 2 y el distrito completo 2 más', () => {
  const r = juega(pon({}, { [PI]: 0, [BT]: 0, [CC]: 0, [ME]: 0 }), {}, {})
  assert.deepEqual(r.cobro[0].distritos, [0]); assert.equal(r.S.pts[0], 3 + 2 + 2)
})
test('quien defiende suma 1 y gana los empates', () => {
  const r = juega(pon({ [Camille]: PI, [Michel]: BT }, { [PI]: 0, [BT]: 1 }), { ord: { [Camille]: a(BT) } }, {}, 5, 4)
  assert.equal(r.batallas[0].td, 5); assert.equal(r.S.o[BT], 1); assert.equal(r.S.pos[Camille], B0)
  assert.equal(juega(pon({ [Camille]: PI, [Michel]: BT }, { [PI]: 0, [BT]: 1 }), { ord: { [Camille]: a(BT) } }, {}, 6, 4).S.o[BT], 0)
})
test('quien pierde la zona vuelve a su base y la bandera cambia', () => {
  const r = juega(pon({ [Paula]: PI, [Michel]: BT }, { [PI]: 0, [BT]: 1 }), { ord: { [Paula]: a(BT) } }, {}, 5, 3) // 5+1 contra 3+1
  assert.equal(r.S.pos[Michel], B1); assert.equal(r.S.pos[Paula], BT); assert.equal(r.cobro[0].robadas, 1)
})
test('refuerzos que llegan a una zona con guardia defienden con ella', () => {
  const r = juega(pon({ [Paula]: BT, [Michel]: ME, [Miguel]: MC }, { [BT]: 0, [ME]: 1, [MC]: 1 }), { ord: { [Paula]: a(ME) } }, { ord: { [Miguel]: a(ME) } }, 6, 3, 3)
  assert.equal(r.batallas[0].choque, false); assert.equal(r.batallas[0].D.length, 2); assert.equal(r.batallas[0].td, 7)
})
test('choque en zona sin nadie: sin ventaja, y si empatan es de nadie y cada uno a su sitio', () => {
  const S = pon({ [Camille]: PI, [Michel]: CC }, { [PI]: 0, [CC]: 1 }), r = juega(S, { ord: { [Camille]: a(BT) } }, { ord: { [Michel]: a(BT) } }, 4, 4)
  assert.ok(r.batallas[0].choque && r.batallas[0].empate); assert.equal(r.batallas[0].bono, 0); assert.equal(r.S.o[BT], null); assert.equal(r.S.pos[Camille], PI); assert.equal(r.S.pos[Michel], CC)
})
test('choque en una zona abandonada por su dueño: tampoco hay ventaja', () => {
  const r = juega(pon({ [Camille]: PI, [Michel]: CC }, { [PI]: 0, [CC]: 1, [BT]: 1 }), { ord: { [Camille]: a(BT) } }, { ord: { [Michel]: a(BT) } }, 4, 4)
  assert.ok(r.batallas[0].choque); assert.equal(r.batallas[0].bono, 0); assert.equal(r.S.o[BT], null)
})
test('si se cruzan no chocan: cada uno toma la zona del otro', () => {
  const r = juega(pon({ [Camille]: BT, [Michel]: CC }, { [BT]: 0, [CC]: 1 }), { ord: { [Camille]: a(CC) } }, { ord: { [Michel]: a(BT) } })
  assert.equal(r.batallas.length, 0); assert.equal(r.S.o[CC], 0); assert.equal(r.S.o[BT], 1); assert.equal(r.S.pos[Camille], CC)
})

test('el apoyo presta su dado al atacar y al defender', () => {
  const S = pon({ [Camille]: PI, [Claudia]: CE, [Michel]: BT, [Miguel]: CC }, { [PI]: 0, [CE]: 0, [ME]: 0, [BT]: 1, [CC]: 1 })
  S.pos[Claudia] = ME
  const r = juega(S, { ord: { [Camille]: a(BT), [Claudia]: apoya(BT) } }, { ord: { [Miguel]: apoya(BT) } }, 3, 3, 2, 2)
  assert.equal(r.batallas[0].ta, 6); assert.equal(r.batallas[0].td, 5); assert.equal(r.S.pos[Claudia], ME, 'quien apoya no se mueve')
})
test('el apoyo se corta si atacan la zona desde la que se apoya, y esa persona defiende la suya', () => {
  const S = pon({ [Camille]: PI, [Claudia]: ME, [Michel]: BT, [Miguel]: MC }, { [PI]: 0, [ME]: 0, [BT]: 1, [MC]: 1 })
  const r = juega(S, { ord: { [Camille]: a(BT), [Claudia]: apoya(BT) } }, { ord: { [Miguel]: a(ME) } }, 5, 2, 4, 4) // Bar: 5 contra 2+1. Metro: 4 contra 4+1
  assert.equal(r.apoyos[0].cortado, true); assert.equal(r.batallas.find((b) => b.z === BT).A.length, 1); assert.equal(r.S.o[ME], 0)
})
test('nadie puede cortar un apoyo desde la base', () => {
  const S = pon({ [Michel]: PI, [Camille]: B0, [Claudia]: B0 }, { [PI]: 1 }), r = juega(S, { ord: { [Camille]: a(PI), [Claudia]: apoya(PI) } }, {}, 3, 3, 4)
  assert.equal(r.S.o[PI], 0); assert.equal(r.S.pos[Claudia], B0)
})
test('un apoyo solo no defiende una zona vacía', () => {
  const r = juega(pon({ [Claudia]: ME, [Michel]: CC }, { [ME]: 0, [BT]: 0, [CC]: 1 }), { ord: { [Claudia]: apoya(BT) } }, { ord: { [Michel]: a(BT) } })
  assert.equal(r.S.o[BT], 1)
})
test('el tope de apoyos se puede cambiar', () => {
  C.topeApoyo = 1
  const r = juega(pon({ [Michel]: PI }, { [PI]: 1 }), { ord: { [Camille]: a(PI), [Claudia]: apoya(PI), [Mabel]: apoya(PI) } }, {}, 3, 3, 4)
  assert.equal(r.batallas[0].A.length, 2); assert.equal(r.apoyos.filter((x) => x.sobra).length, 1)
})

test('exprimir da el doble, y si atacan la zona no da nada y defiende con un punto menos', () => {
  const S = pon({ [Camille]: PI }, { [PI]: 0 }); assert.equal(juega(S, { ord: { [Camille]: exprime } }, {}).S.rec[0].comida, 3)
  const T = pon({ [Camille]: BT, [Michel]: CC }, { [BT]: 0, [CC]: 1 }), r = juega(T, { ord: { [Camille]: exprime } }, { ord: { [Michel]: a(BT) } }, 4, 4) // 4 contra 4-1+1
  assert.equal(r.batallas[0].td, 4); assert.equal(r.S.o[BT], 0); assert.equal(r.S.rec[0].comida, 1, 'no produce')
})
test('exprimir da también el doble de puntos, si no atacan la zona y no lo hace el pícaro', () => {
  const da = (S, p1 = {}, ...l) => juega(S, { ord: { [Camille]: exprime } }, p1, ...l).cobro[0]
  assert.equal(da(pon({ [Camille]: PI }, { [PI]: 0 })).pts, 2); assert.equal(da(pon({ [Camille]: ME }, { [ME]: 0 })).pts, 4)
  assert.equal(juega(pon({ [Camille]: PI, [Carmen]: PI }, { [PI]: 0 }), { ord: { [Camille]: exprime, [Carmen]: exprime } }, {}).cobro[0].pts, 2)
  assert.equal(da(pon({ [Camille]: BT, [Michel]: CC }, { [BT]: 0, [CC]: 1 }), { ord: { [Michel]: a(BT) } }, 2, 6).pts, 1)
  assert.equal(da(pon({ [Camille]: PI }, { [PI]: 0 }, pic(Camille))).pts, 1)
})
test('no se exprime en la base ni en zonas ajenas', () => { assert.ok(pega(S1, M, plan({ ord: { [Camille]: exprime } }), 0)) })
test('de cada recurso se guardan 4 como mucho', () => {
  const S = pon({}, { [PI]: 0, [BT]: 0, [CC]: 0 }); S.rec[0].comida = 3; assert.equal(juega(S, {}, {}).S.rec[0].comida, 4)
})
test('el farol: los recursos se gastan aunque no haya batalla', () => {
  const r = juega(pon(), { ord: { [Paula]: a(PI) }, ap: { [PI]: { alcohol: 1 }, [ME]: { energia: 1 } } }, {})
  assert.equal(r.S.rec[0].alcohol, 0); assert.equal(r.S.rec[0].energia, 0)
})
test('los tres recursos caben en la misma batalla, pero uno de cada', () => {
  const S = pon({ [Camille]: PI, [Michel]: BT }, { [PI]: 0, [BT]: 1 }), p = { ord: { [Camille]: a(BT) }, ap: { [BT]: { comida: 1, alcohol: 1, energia: 1 } } }
  const r = juega(S, p, {}, 2, 5, 3, 6) // sale un 2, repite y sale un 5, la copa saca un 3; defiende con un 6
  assert.equal(r.batallas[0].ta, 5 + 1 + 3 + 1); assert.equal(r.S.o[BT], 0)
  assert.ok(pega(S, M, plan({ ...p, ap: { [BT]: { comida: 2 } } }), 0))
})
test('energía: se queda el dado nuevo aunque sea peor', () => {
  const r = juega(pon({ [Claudia]: PI, [Michel]: BT }, { [PI]: 0, [BT]: 1 }), { ord: { [Claudia]: a(BT) }, ap: { [BT]: { energia: 1 } } }, {}, 4, 2, 3)
  assert.equal(r.batallas[0].ta, 2)
})
test('alcohol con un 1: se anula el dado más alto', () => {
  const r = juega(pon({ [Claudia]: PI, [Esther]: PI, [Michel]: BT }, { [PI]: 0, [BT]: 1 }), { ord: { [Claudia]: a(BT), [Esther]: a(BT) }, ap: { [BT]: { alcohol: 1 } } }, {}, 6, 3, 1, 4)
  assert.equal(r.batallas[0].ta, 3 + 1); assert.equal(r.S.o[BT], 1)
})
test('transporte: lleva a cualquier zona, gasta uno y no llega a las bases', () => {
  const S = pon(), r = juega(S, { ord: { [Claudia]: a(PA) } }, {}); assert.equal(r.S.o[PA], 0); assert.equal(r.S.rec[0].transporte, 0)
  assert.ok(pega(S, M, plan({ ord: { [Claudia]: a(PA), [Paula]: a(MC) } }), 0)); assert.ok(pega(S, M, plan({ ord: { [Claudia]: a(B1) } }), 0))
})

test('Paula y Mario suman 1 al atacar, pero no al defender', () => {
  assert.equal(juega(pon({ [Paula]: PI, [Michel]: BT }, { [PI]: 0, [BT]: 1 }), { ord: { [Paula]: a(BT) } }, {}, 4, 4).batallas[0].ta, 5)
  assert.equal(juega(pon({ [Paula]: BT, [Michel]: CC }, { [BT]: 0, [CC]: 1 }), {}, { ord: { [Michel]: a(BT) } }, 4, 4).batallas[0].td, 5)
})
test('Andrea y Antonio suman 1 al defender', () => { assert.equal(juega(pon({ [Andrea]: BT, [Michel]: CC }, { [BT]: 0, [CC]: 1 }), {}, { ord: { [Michel]: a(BT) } }, 4, 4).batallas[0].td, 6) })
test('Camille y Michel repiten el 1 una vez', () => { assert.equal(juega(pon({ [Camille]: PI, [Miguel]: BT }, { [PI]: 0, [BT]: 1 }), { ord: { [Camille]: a(BT) } }, {}, 1, 1, 4).batallas[0].ta, 1) })
test('Cristi y el Muñeco nunca bajan de 3', () => { assert.equal(juega(pon({ [Cristi]: PI, [Miguel]: BT }, { [PI]: 0, [BT]: 1 }), { ord: { [Cristi]: a(BT) } }, {}, 1, 4).batallas[0].ta, 3) })
test('Carmen y Alvarito ganan el empate al atacar y roban un recurso', () => {
  const S = pon({ [Carmen]: PI, [Miguel]: BT }, { [PI]: 0, [BT]: 1 }); S.rec[1] = { comida: 0, alcohol: 0, energia: 2, transporte: 0 }
  const r = juega(S, { ord: { [Carmen]: a(BT) } }, {}, 5, 4, 1)
  assert.equal(r.S.o[BT], 0); assert.equal(r.batallas[0].robo, 'energia'); assert.equal(r.S.rec[1].energia, 1); assert.equal(r.S.rec[0].energia, 2)
})
test('Carmen contra Alvarito en una zona vacía: el empate sigue siendo empate', () => {
  assert.ok(juega(pon({ [Carmen]: PI, [Alvarito]: CC }, { [PI]: 0, [CC]: 1 }), { ord: { [Carmen]: a(BT) } }, { ord: { [Alvarito]: a(BT) } }, 4, 4).batallas[0].empate)
})
test('Esther y Pablo se mueven dos zonas a pie', () => { assert.equal(destinos(S1, M, Esther)[ME], 'pie'); assert.equal(destinos(S1, M, Claudia)[ME], 'bus') })
test('Claudia y Miguel: un recurso más si no se mueven', () => {
  assert.equal(juega(pon({ [Claudia]: PI }, { [PI]: 0 }), {}, {}).S.rec[0].comida, 3); assert.equal(juega(pon({ [Claudia]: PI }, { [PI]: 0 }), { ord: { [Claudia]: exprime } }, {}).S.rec[0].comida, 4)
  assert.equal(juega(pon({}, { [PI]: 0 }), { ord: { [Claudia]: a(PI) } }, {}).S.rec[0].comida, 2)
})
test('Mabel y el Reno se repliegan a una zona suya de al lado, y solo ellos', () => {
  const S = pon({ [Mabel]: BT, [Claudia]: BT, [Mario]: CC, [Antonio]: CC, [Miguel]: CC }, { [BT]: 0, [PI]: 0, [CC]: 1 })
  const r = juega(S, {}, { ord: { [Mario]: a(BT), [Antonio]: a(BT), [Miguel]: a(BT) } }, 6, 6, 6, 1, 1)
  assert.equal(r.S.pos[Mabel], PI); assert.equal(r.S.pos[Claudia], B0)
})
test('Mabel vuelve a la base si al lado no hay sitio', () => {
  const S = pon({ [Mabel]: BT, [Paula]: PI, [Andrea]: PI, [Camille]: PI, [Mario]: CC }, { [BT]: 0, [PI]: 0, [CC]: 1 })
  assert.equal(juega(S, {}, { ord: { [Mario]: a(BT) } }, 6, 1).S.pos[Mabel], B0)
})

test('planes tramposos', () => {
  for (const [e, x] of [[0, { ord: { [Mario]: a(PI) } }], [0, { ord: { [Paula]: a(99) } }], [0, { ord: { [Paula]: a(PI), [Andrea]: a(PI), [Camille]: a(PI), [Carmen]: a(PI) } }], [0, { ord: { [Paula]: apoya(ME) } }], [0, { ap: { [B1]: { comida: 1 } } }], [0, { ap: { [PI]: { transporte: 1 } } }], [0, { ap: { [PI]: { comida: 1 }, [CE]: { comida: 1 } } }], [0, { ord: { [Paula]: { k: 'volar', z: PI } } }]]) assert.ok(pega(S1, M, plan(x), e), JSON.stringify(x))
})
test('resolver no cambia la partida de antes, y al azar nunca se rompe nada', () => {
  const az = (n) => Math.floor(Math.random() * n)
  for (let p = 0; p < 80; p++) {
    if (p === 40) vigentes()
    let S = nueva(M, demo.gente)
    for (let t = 0; t < 25; t++) {
      const planes = [0, 1].map((e) => {
        let pl = planVacio()
        for (const j of S.J.filter((j) => j.eq === e)) {
          const D = Object.keys(destinos(S, M, j.id)).map(Number), q = structuredClone(pl), k = az(5), T = atacables(S, M, j.id)
          if (T.length && az(2)) q.ord[j.id] = { k: 'atacar', z: T[az(T.length)] }; else if (k < 3) q.ord[j.id] = a(D[az(D.length)]); else if (k === 3) q.ord[j.id] = apoya(M.vec[S.pos[j.id]][az(M.vec[S.pos[j.id]].length)]); else q.ord[j.id] = exprime
          if (!az(4)) (q.ap[1 + az(12)] ||= {})[['comida', 'alcohol', 'energia'][az(3)]] = 1
          if (!pega(S, M, q, e)) pl = q
        }
        return pl
      }), antes = JSON.stringify(S), r = resuelve(S, M, planes), N = r.S
      assert.equal(JSON.stringify(S), antes)
      for (const j of N.J) { if (esPicaro(N, j.id)) assert.notEqual(N.pos[j.id], M.base[1 - j.eq]); else assert.equal(N.o[N.pos[j.id]], j.eq, 'cada uno acaba en una zona suya') }
      M.zonas.forEach((z, i) => { if (z.base != null) assert.equal(N.o[i], z.base); else for (const e of [0, 1]) assert.ok(en(N, i, e).length <= C.aforo + 1) })
      for (const q of N.rec) for (const k of RECURSOS) assert.ok(q[k] >= 0 && q[k] <= C.tope)
      S = N
    }
  }
})
test('las opciones que se enseñan salen de las mismas reglas', () => {
  const S = pon({ [Camille]: PI, [Miguel]: BT }, { [PI]: 0, [BT]: 1 }), p = plan({ ord: { [Camille]: a(BT) } }), x = opciones(S, M, p, 0, BT, 20000)
  assert.ok(Math.abs(x - 0.32) < 0.03, String(x)); assert.equal(opciones(pon(), M, plan({ ord: { [Camille]: a(PI) } }), 0, PI), 1)
})

// ---------- con el barrio (cifras vigentes) ----------
test('vigente: el barrio tira 1 dado y no hay suma fija al defender', () => { vigentes(); assert.equal(C.dadosBarrio, 1); assert.equal(C.bonoDefensa, 0) })
test('con barrio: una zona vacía del rival se defiende sola, y el empate es del dueño', () => {
  vigentes()
  const S = () => pon({ [Camille]: PI }, { [PI]: 0, [BT]: 1 }), va = { ord: { [Camille]: a(BT) } }
  const r = juega(S(), va, {}, 4, 4)
  assert.equal(r.S.o[BT], 1); assert.equal(r.S.pos[Camille], B0); assert.deepEqual(r.batallas[0].D.map((t) => !!t.barrio), [true]); assert.equal(r.libres.length, 0)
  const g = juega(S(), va, {}, 5, 4)
  assert.equal(g.S.o[BT], 0); assert.equal(g.S.pos[Camille], BT); assert.equal(g.cobro[0].robadas, 1)
})
test('con barrio: su dado se suma al de quien está dentro', () => {
  vigentes()
  const r = juega(pon({ [Camille]: PI, [Michel]: BT }, { [PI]: 0, [BT]: 1 }), { ord: { [Camille]: a(BT) } }, {}, 6, 3, 3)
  assert.equal(r.batallas[0].td, 6); assert.equal(r.batallas[0].bono, 0); assert.equal(r.S.o[BT], 1)
})
test('con barrio: un apoyo sí ayuda a una zona vacía', () => {
  vigentes()
  const r = juega(pon({ [Camille]: PI, [Miguel]: CC }, { [PI]: 0, [BT]: 1, [CC]: 1 }), { ord: { [Camille]: a(BT) } }, { ord: { [Miguel]: apoya(BT) } }, 6, 3, 3)
  assert.equal(r.batallas[0].td, 6); assert.equal(r.S.o[BT], 1); assert.equal(r.S.pos[Miguel], CC)
})
test('con barrio: la zona de nadie sigue siendo gratis y en el choque el barrio no tira', () => {
  vigentes()
  assert.equal(juega(pon(), { ord: { [Paula]: a(PI) } }, {}).S.o[PI], 0)
  const r = juega(pon({ [Camille]: PI, [Michel]: CC }, { [PI]: 0, [CC]: 1 }), { ord: { [Camille]: a(BT) } }, { ord: { [Michel]: a(BT) } }, 4, 4)
  assert.ok(r.batallas[0].choque && r.batallas[0].empate); assert.equal(r.S.o[BT], null)
})
test('con barrio: quien entra en su propia zona vacía a la vez que el rival la defiende con el barrio', () => {
  vigentes()
  const r = juega(pon({ [Camille]: PI, [Michel]: CC }, { [PI]: 0, [CC]: 1, [BT]: 1 }), { ord: { [Camille]: a(BT) } }, { ord: { [Michel]: a(BT) } }, 5, 3, 2)
  assert.equal(r.batallas[0].choque, false); assert.equal(r.S.o[BT], 1); assert.equal(r.S.pos[Michel], BT); assert.equal(r.S.pos[Camille], B0)
})
test('con barrio: la opción que se enseña cuenta su dado', () => {
  vigentes()
  const x = opciones(pon({ [Paula]: PI }, { [PI]: 0, [BT]: 1 }), M, plan({ ord: { [Paula]: a(BT) } }), 0, BT, 20000) // 1d6+1 contra 1d6: 21/36
  assert.ok(Math.abs(x - 21 / 36) < 0.03, String(x))
})

test('vigente: un recurso por zona, y quitar una zona no da punto extra', () => {
  vigentes()
  assert.ok(pega(pon(), M, plan({ ap: { [PI]: { comida: 1, alcohol: 1 } } }), 0)); assert.equal(pega(pon(), M, plan({ ap: { [PI]: { comida: 1 }, [CE]: { alcohol: 1 } } }), 0), null)
  const r = juega(pon({ [Camille]: PI }, { [PI]: 0, [BT]: 1 }), { ord: { [Camille]: a(BT) } }, {}, 5, 2); assert.equal(r.cobro[0].robadas, 1); assert.equal(r.S.pts[0], 2)
})
test('remontada: quien va 20 puntos por detrás tira un dado más al atacar, pero no al defender', () => {
  vigentes()
  const S = pon({ [Camille]: PI, [Michel]: CC }, { [PI]: 0, [BT]: 1, [CC]: 1 }), r = juega({ ...S, pts: [10, 40], rem: 0 }, { ord: { [Camille]: a(BT) } }, {}, 2, 4, 3) // 2 + 4 contra el barrio
  assert.equal(r.batallas[0].A.length, 2); assert.equal(r.S.o[BT], 0)
  assert.equal(juega({ ...S, rem: 1 }, { ord: { [Camille]: a(BT) } }, {}, 4, 3).batallas[0].D.length, 1)
  assert.equal(resuelve({ ...S, pts: [0, 19] }, M, [planVacio(), planVacio()]).S.rem, 0); assert.equal(resuelve({ ...S, pts: [0, 5] }, M, [planVacio(), planVacio()]).S.rem, null)
})

// ---------- pícaro ----------
const pic = (j0, j1 = null, visto = [false, false]) => ({ pic: { quien: [j0, j1], visto, bolsa: [[Paula], [Mario]] } }), pega1 = (z) => ({ k: 'atacar', z })
test('pícaro: escondido se cuela en zonas del rival sin pelear, sin tomarlas y sin que se vea', () => {
  vigentes()
  const S = pon({ [Camille]: PI, [Michel]: BT }, { [PI]: 0, [BT]: 1 }, pic(Camille)), r = juega(S, { ord: { [Camille]: a(BT) } }, {})
  assert.equal(r.batallas.length, 0); assert.equal(r.S.o[BT], 1); assert.equal(r.S.pos[Camille], BT); assert.equal(r.S.pic.visto[0], false); assert.equal(r.S.pos[Michel], BT)
  assert.equal(en(r.S, BT, 0).length, 0, 'no sale entre las fichas'); assert.ok(!destinos(S, M, Camille)[PA], 'no usa el transporte')
})
test('pícaro: tampoco toma las zonas de nadie, ni se nota si exprime', () => {
  vigentes()
  assert.equal(juega(pon({}, {}, pic(Camille)), { ord: { [Camille]: a(PI) } }, {}).S.o[PI], null)
  const r = juega(pon({ [Camille]: PI }, { [PI]: 0 }, pic(Camille)), { ord: { [Camille]: exprime } }, {}); assert.equal(r.S.rec[0].comida, 3); assert.equal(r.S.pic.visto[0], false)
})
test('pícaro: no defiende ni se entera nadie de que está', () => {
  vigentes()
  const r = juega(pon({ [Camille]: BT, [Michel]: CC }, { [BT]: 0, [CC]: 1 }, pic(Camille)), {}, { ord: { [Michel]: a(BT) } }, 5, 2) // solo contra el barrio
  assert.equal(r.batallas[0].D.length, 1); assert.equal(r.S.o[BT], 1); assert.equal(r.S.pos[Camille], BT)
})
test('pícaro: al atacar pelea como cualquiera, se le ve y se queda con la zona', () => {
  vigentes()
  const S = pon({ [Camille]: BT }, { [BT]: 1 }, pic(Camille)), r = juega(S, { ord: { [Camille]: pega1(BT) } }, {}, 5, 2)
  assert.equal(r.S.o[BT], 0); assert.equal(r.S.pos[Camille], BT); assert.equal(r.S.pic.visto[0], true)
  assert.equal(juega(S, { ord: { [Camille]: pega1(BT) } }, {}, 2, 5).S.pos[Camille], B0, 'si pierde, a la base')
})
test('pícaro: apoya sin que le corten y puede apoyar donde está', () => {
  vigentes()
  const S = pon({ [Camille]: BT, [Claudia]: PI, [Michel]: CC }, { [PI]: 0, [BT]: 1, [CC]: 1 }, pic(Camille)), r = juega(S, { ord: { [Camille]: apoya(BT), [Claudia]: a(BT) } }, { ord: { [Michel]: a(BT) } }, 3, 5, 2, 2)
  assert.equal(r.batallas[0].A.length, 2); assert.equal(r.S.o[BT], 0); assert.equal(r.S.pic.visto[0], true)
})
test('pícaro: tras dejarse ver tiene que pasar un turno escondido', () => {
  vigentes()
  const S = pon({ [Camille]: PI }, { [PI]: 0, [BT]: 1 }, pic(Camille, null, [true, false]))
  assert.equal(atacables(S, M, Camille).length, 0); assert.equal(apoyables(S, M, Camille).length, 0); assert.ok(pega(S, M, plan({ ord: { [Camille]: pega1(BT) } }), 0))
  assert.equal(juega(S, {}, {}).S.pic.visto[0], false)
})
test('pícaro: cambia cada dos batallas, por sorteo y sin repetir, y nunca es un refuerzo', () => {
  vigentes()
  let S = nueva(M, demo.gente); const salen = [[], []]
  for (let t = 0; t < 16; t++) { if (t % 2 === 0) [0, 1].forEach((e) => salen[e].push(S.pic.quien[e])); const antes = S.pic.quien; S = resuelve(S, M, [planVacio(), planVacio()]).S; if (t % 2) for (const e of [0, 1]) { assert.equal(S.pos[antes[e]], M.base[e]) } }
  assert.equal(new Set(salen[0]).size, 8); assert.equal(new Set(salen[1].slice(0, 6)).size, 6); assert.ok(salen[1].every((j) => !S.J[j].extra))
})
test('solo el pícaro puede dar la orden de atacar', () => { assert.ok(pega(pon({ [Camille]: PI }, { [PI]: 0, [BT]: 1 }), M, plan({ ord: { [Camille]: pega1(BT) } }), 0)) })
test('lo que ve cada equipo no delata al pícaro del rival', () => {
  vigentes(); let S = nueva(M, demo.gente), visto = 0, tapado = 0
  for (let k = 0; k < 14; k++) {
    const planes = [0, 1].map((e) => piensa(S, M, e, Math.random, { ruido: 0.5, vueltas: 1 })), r = resuelve(S, M, planes)
    for (const e of [0, 1]) {
      const d = 1 - e, v = loQueVe(S, planes, r, e), j = S.pic.quien[d], n = r.S.pic.quien[d]
      assert.equal(v.planes[d].ord[j], undefined); assert.deepEqual(v.planes[d].ap, {}); assert.equal(v.S.rec[d], null); assert.equal(v.fin.rec[d], null); assert.equal(v.cobro[d].rec, null); assert.deepEqual(v.fin.pic.bolsa[d], [])
      if (r.S.pic.visto[d]) { visto++; assert.equal(v.fin.pos[n], r.S.pos[n]) } else { tapado++; assert.equal(v.fin.pos[n], null) }
      assert.deepEqual(v.fin.pos.filter((_, i) => i !== n), r.S.pos.filter((_, i) => i !== n)); assert.deepEqual(v.planes[e], planes[e])
    }
    S = r.S
  }
  assert.ok(visto > 0 && tapado > 0)
})
test('las jugadas sueltas forman un plan que vale: manda la primera y lo que no cabe se descarta', () => {
  vigentes()
  const S = pon({ [Michel]: PI }), va = (j, o) => ({ j, o }), p = junta(S, M, 0, [va(Paula, a(PI)), va(Paula, a(CE)), va(Andrea, a(PI)), va(Carmen, a(PI)), va(Esther, a(PI)), va(Mario, a(CE)), va(Mabel, { k: 'vigilar' }), va(Cristi, a(SK)), va(Claudia, a(ES)), va(99, a(PI))], { [PI]: { comida: 1 }, [CE]: { comida: 1 }, [GI]: 'x' })
  assert.deepEqual(p.ord, { [Paula]: a(PI), [Andrea]: a(PI), [Carmen]: a(PI), [Cristi]: a(SK) }); assert.deepEqual(p.fijo, { [Mabel]: 1 }); assert.deepEqual(p.ap, { [PI]: { comida: 1 } }); assert.equal(pega(S, M, p, 0), null)
})
test('servidor: juega una partida entera, con órdenes sueltas y con basura, sin dejar un plan que no valga', () => {
  vigentes()
  const gente = demo.gente.map(([name], k) => ({ id: 100 + k, name })).filter((g) => g.name !== 'Pablo'), x = servidor.estrena(gente); let { s, vistas } = x
  assert.equal(x.gente.length, 16); assert.equal(x.gente.filter((g) => g == null).length, 3) // dos refuerzos y quien no está en la app
  for (let k = 0; k < 48; k++) {
    const ordenes = s.J.filter(() => Math.random() < 0.5).map((j) => ({ j: j.id, o: { k: ['mover', 'apoyar', 'atacar', 'exprimir', 'vigilar'][Math.floor(Math.random() * 5)], z: Math.floor(Math.random() * 16) } })), antes = JSON.parse(JSON.stringify(s))
    const r = servidor.juega(antes, JSON.parse(JSON.stringify(ordenes)), [null, { [k % 14]: { comida: 1 } }], vistas)
    for (const e of [0, 1]) { assert.equal(pega(s, M, r.planes[e], e), null); assert.equal(r.vistas[e].hist.length, Math.min(2, k + 1)); assert.equal(r.vistas[e].S.rec[1 - e], null); assert.equal(s.J[r.lideres[e]].eq, e) }
    for (const { j, o } of ordenes) if (o.k === 'vigilar') assert.equal(r.planes[s.J[j].eq].ord[j], undefined)
    s = r.s; vistas = r.vistas
  }
  assert.equal(s.turno, 49)
})
