// src/zonas/config.js
var CIFRAS = {
  // Mapa y tropas
  aforo: 3,
  // tropas de un equipo en una zona; en la base caben todas
  // Combate
  bonoDefensa: 0,
  // lo que suma quien defiende una zona que ya era suya. El dado del barrio lo sustituye (Miguel, 24-dic)
  dadosBarrio: 1,
  // dados que tira el barrio por el dueño, haya gente o no. Con 0, una zona vacía se toma sin combate
  topeApoyo: Infinity,
  // apoyos que puede recibir un equipo en una zona
  apoyoBase: true,
  // se puede apoyar desde la base
  porBatalla: 1,
  // recursos que se pueden poner en una zona
  penaExprimir: 1,
  // lo que pierde el dado de quien exprime si le atacan
  // Recursos
  tope: 4,
  // de cada uno
  salida: 0,
  // con cuántos de cada empieza el equipo (Miguel, 25-dic: sin nada, para que exprimir pese más)
  exprimir: 2,
  // por cuánto se multiplica lo que da la zona
  // Puntos
  puntosExprimir: 1,
  // al exprimir una zona sin que la ataquen, cuántas veces más dan sus puntos. 0, solo recursos
  puntoDistrito: 2,
  // extra por turno al tener las zonas de un distrito
  puntoRobo: 0,
  // al quitarle una zona al rival
  remontada: 20,
  // el equipo que va estos puntos por detrás tira un dado más cuando ataca. 0, nunca
  // Pícaro: uno por equipo, y el rival solo lo ve el turno que ataca o apoya
  picaro: true,
  turnosPicaro: 2,
  // batallas que dura cada uno
  descansoPicaro: true,
  // tras dejarse ver pasa un turno escondido
  penaPicaro: 0,
  // lo que pierde su dado
  // Ritmo (hora de Madrid). El ensayo no lleva reloj
  empieza: "2026-12-28",
  acaba: "2027-01-04",
  // primer y último día. Propuestos: para mover el final basta con cambiar «acaba»
  horas: [16, 17, 18, 19, 20, 21]
  // cuándo se resuelve cada turno (Miguel, 25-dic: 5 o 6 al día, de 15 a 21)
};

// src/zonas/reglas.js
var RECURSOS = ["comida", "alcohol", "energia", "transporte"];
var APOYOS = ["comida", "alcohol", "energia"];
var REFUERZOS = [["Muñeco de nieve", "muneco"], ["Reno", "reno"], ["Elfo", "elfo"], ["Pingüino", "pinguino"]];
var otro = (e) => 1 - e;
function reparte(gente) {
  const J = gente.map(([name, eq, pod], id) => ({ id, name, eq, pod })), n = [0, 1].map((e2) => J.filter((j) => j.eq === e2));
  const e = n[0].length < n[1].length ? 0 : 1, tiene = n[e].map((j) => j.pod), faltan = n[otro(e)].map((j) => j.pod).filter((p) => !tiene.includes(p)).sort((a, b) => (a === "cura") - (b === "cura"));
  for (let k = 0; n[e].length + k < n[otro(e)].length; k++) J.push({ id: J.length, name: REFUERZOS[k % 4][0], extra: REFUERZOS[k % 4][1], eq: e, pod: faltan[k] });
  return J;
}
function nueva(M, gente, rnd = Math.random) {
  const J = reparte(gente), uno = () => Object.fromEntries(RECURSOS.map((r) => [r, CIFRAS.salida]));
  const S = { turno: 1, J, pos: J.map((j) => M.base[j.eq]), o: M.zonas.map((z) => z.base ?? null), pts: [0, 0], rec: [uno(), uno()], manda: [0, 0], rem: null, pic: { quien: [null, null], visto: [false, false], bolsa: [[], []] } };
  if (CIFRAS.picaro) for (const e of [0, 1]) sortea(S, e, rnd);
  return S;
}
function sortea(S, e, rnd) {
  const P = S.pic, antes = P.quien[e];
  if (!P.bolsa[e].length) P.bolsa[e] = personas(S, e).map((j2) => j2.id);
  const l = P.bolsa[e].filter((j2) => j2 !== antes), j = l[Math.floor(rnd() * l.length)];
  P.bolsa[e] = P.bolsa[e].filter((k) => k !== j);
  P.quien[e] = j;
  P.visto[e] = false;
}
var suyos = (S, e) => S.J.filter((j) => j.eq === e);
var personas = (S, e) => suyos(S, e).filter((j) => !j.extra);
var esPicaro = (S, j) => S.pic.quien[S.J[j].eq] === j;
var tropa = (S, e) => suyos(S, e).filter((j) => !esPicaro(S, j.id));
var en = (S, z, e = null) => S.J.filter((j) => S.pos[j.id] === z && (e == null || j.eq === e) && !esPicaro(S, j.id));
var lider = (S, e) => {
  const p = personas(S, e);
  return p[S.manda[e] % p.length];
};
var distrito = (M, di) => M.zonas.map((_, z) => z).filter((z) => M.zonas[z].di === di);
var completo = (S, M, di, e) => distrito(M, di).every((z) => S.o[z] === e);
var planVacio = () => ({ ord: {}, ap: {}, fijo: {} });
var orden = (plan, j) => plan.ord[j] || { k: "vigilar" };
var destino = (S, plan, j) => plan.ord[j]?.k === "mover" ? plan.ord[j].z : S.pos[j];
var van = (S, plan, e, z) => suyos(S, e).filter((j) => esPicaro(S, j.id) ? plan.ord[j.id]?.k === "atacar" && plan.ord[j.id].z === z : destino(S, plan, j.id) === z);
function destinos(S, M, j) {
  const p = S.J[j], a = S.pos[j], no = M.base[otro(p.eq)], D = { [a]: "pie" };
  for (let k = 0; k < (p.pod === "salta" ? 2 : 1); k++) for (const y of Object.keys(D)) for (const z of M.vec[y]) if (z !== no) D[z] = "pie";
  if (!esPicaro(S, j)) M.zonas.forEach((q, z) => {
    if (q.base == null && !D[z]) D[z] = "bus";
  });
  delete D[a];
  return D;
}
var alLado = (S, M, j) => M.vec[S.pos[j]].filter((z) => M.zonas[z].base == null);
var conLaSuya = (S, M, j) => [...M.zonas[S.pos[j]].base == null ? [S.pos[j]] : [], ...alLado(S, M, j)];
var quemado = (S, j) => esPicaro(S, j) && CIFRAS.descansoPicaro && S.pic.visto[S.J[j].eq];
var apoyables = (S, M, j) => quemado(S, j) ? [] : M.zonas[S.pos[j]].base != null && !CIFRAS.apoyoBase ? [] : esPicaro(S, j) ? conLaSuya(S, M, j) : alLado(S, M, j);
var atacables = (S, M, j) => esPicaro(S, j) && !quemado(S, j) ? conLaSuya(S, M, j).filter((z) => S.o[z] !== S.J[j].eq) : [];
var puedeExprimir = (S, M, j) => M.zonas[S.pos[j]].base == null && S.o[S.pos[j]] === S.J[j].eq;
var enBus = (S, M, plan) => Object.entries(plan.ord).filter(([j, o]) => o.k === "mover" && destinos(S, M, +j)[o.z] === "bus").length;
function gasto(S, M, plan) {
  const g = { comida: 0, alcohol: 0, energia: 0, transporte: enBus(S, M, plan) };
  for (const x of Object.values(plan.ap)) for (const r of APOYOS) if (x[r]) g[r]++;
  return g;
}
function pega(S, M, plan, e) {
  const esZona = (z) => M.zonas[z] && M.zonas[z].base == null;
  for (const [j, o] of Object.entries(plan.ord)) {
    if (S.J[j]?.eq !== e) return "Esa persona no es de tu equipo";
    if (o.k === "mover" ? !destinos(S, M, +j)[o.z] : o.k === "apoyar" ? !apoyables(S, M, +j).includes(o.z) : o.k === "atacar" ? !atacables(S, M, +j).includes(o.z) : o.k !== "exprimir") return o.k === "apoyar" ? "Solo se apoya a una zona de al lado" : "Ahí no se puede ir";
    if (o.k === "exprimir" && !puedeExprimir(S, M, +j)) return "Solo se exprime en una zona vuestra";
  }
  if (M.zonas.some((q, z) => q.base == null && tropa(S, e).filter((j) => destino(S, plan, j.id) === z).length > CIFRAS.aforo)) return `En cada zona caben ${CIFRAS.aforo} como mucho`;
  if (Object.entries(plan.ap).some(([z, x]) => !esZona(z) || Object.entries(x).some(([r2, n]) => !APOYOS.includes(r2) || n && n !== 1))) return "Esos recursos no se pueden poner ahí";
  if (Object.values(plan.ap).some((x) => APOYOS.filter((r2) => x[r2]).length > CIFRAS.porBatalla)) return `En cada zona, ${CIFRAS.porBatalla} recurso como mucho`;
  const g = gasto(S, M, plan), r = RECURSOS.find((k) => g[k] > S.rec[e][k]);
  return r ? `No os queda tanto: ${r}` : null;
}
var d6 = (rnd) => 1 + Math.floor(rnd() * 6);
var vale = (t) => t.pedo ? 0 : t.d + t.mas;
var suma = (l) => l.reduce((n, t) => n + vale(t), 0);
function tirada(S, grupo, ap, ataca, rnd) {
  const una = (t) => {
    t.d = d6(rnd);
    const p = S.J[t.j].pod;
    if (p === "repite" && t.d === 1) {
      t.antes = 1;
      t.d = d6(rnd);
    }
    if (p === "minimo" && t.d < 3) {
      t.antes = t.d;
      t.d = 3;
    }
    return t;
  };
  const T = grupo.map((x) => una({ ...x, mas: (S.J[x.j].pod === "carga" && ataca && !x.apoya ? 1 : 0) + (S.J[x.j].pod === "escudo" && !ataca ? 1 : 0) - (x.exprime ? CIFRAS.penaExprimir : 0) - (esPicaro(S, x.j) ? CIFRAS.penaPicaro : 0) }));
  if (ap.energia && T.length) {
    const t = T.reduce((a, b) => vale(b) < vale(a) ? b : a), era = t.d;
    delete t.antes;
    una(t);
    t.energia = era;
  }
  if (ap.alcohol && T.length) {
    const c = { copa: 1, d: d6(rnd), mas: 0 };
    if (c.d === 1) T.reduce((a, b) => vale(b) > vale(a) ? b : a).pedo = 1;
    T.push(c);
  }
  if (ap.comida) T.forEach((t) => {
    t.mas++;
  });
  return T;
}
function pelea(S, { z, eq, dueno, choque, ata, def, ap = {}, apD = {} }, rnd) {
  const barrio = dueno != null && !choque, des = (l) => l.some((t) => !t.apoya && S.J[t.j].pod === "desempate"), A = tirada(S, ata, ap, true, rnd), D = tirada(S, def, apD, !!choque, rnd);
  if (S.rem === eq && !choque) A.push({ remonta: 1, d: d6(rnd), mas: 0 });
  if (barrio) for (let k = 0; k < CIFRAS.dadosBarrio; k++) D.unshift({ barrio: 1, d: d6(rnd), mas: 0 });
  const bono = barrio && def.some((t) => !t.apoya) ? CIFRAS.bonoDefensa : 0, ta = suma(A), td = suma(D) + bono, dif = ta - td || (choque ? des(ata) - des(def) : des(ata) ? 1 : -1);
  return { z, eq, dueno, choque: !!choque, ap, apD, A, D, bono, ta, td, gana: dif > 0, empate: dif === 0 };
}
function resuelve(S0, M, planes, rnd = Math.random) {
  planes.forEach((p, e) => {
    const mal = pega(S0, M, p, e);
    if (mal) throw new Error(mal);
  });
  const S = structuredClone(S0), batallas = [], libres = [], robos = [];
  planes.forEach((p, e) => {
    const g = gasto(S0, M, p);
    RECURSOS.forEach((r) => {
      S.rec[e][r] -= g[r];
    });
  });
  const P = (j) => planes[S.J[j].eq], ordenDe = (j) => orden(P(j), j), pica = (j) => esPicaro(S0, j), mueve = (j) => ordenDe(j).k === (pica(j) ? "atacar" : "mover");
  S.J.forEach((j) => {
    S.pos[j.id] = pica(j.id) && mueve(j.id) ? ordenDe(j.id).z : destino(S0, P(j.id), j.id);
  });
  const atacada = M.zonas.map((q, z) => q.base == null && [0, 1].map((e) => S.J.some((j) => j.eq === e && mueve(j.id) && S.pos[j.id] === z)));
  const apoyos = S.J.filter((j) => orden(P(j.id), j.id).k === "apoyar").map((j) => ({ j: j.id, z: P(j.id).ord[j.id].z, cortado: !pica(j.id) && !!(atacada[S0.pos[j.id]] && atacada[S0.pos[j.id]][otro(j.eq)]) }));
  const llegan = M.zonas.map(() => [[], []]);
  for (const a of apoyos) if (!a.cortado) {
    const l = llegan[a.z][S.J[a.j].eq];
    if (l.length < CIFRAS.topeApoyo) l.push(a.j);
    else a.sobra = true;
  }
  const vuelven = [], toma = (z, e) => {
    S.o[z] = e;
  };
  M.zonas.forEach((q, z) => {
    if (q.base != null) return;
    const G = [0, 1].map((e2) => van(S0, planes[e2], e2, z).map((j) => j.id)), d = S0.o[z];
    if (d == null ? !G[0].length && !G[1].length : !G[otro(d)].length) return;
    const guardia = d != null && G[d].some((j) => !mueve(j)), dos = G[0].length && G[1].length, choque = !guardia && dos && !CIFRAS.dadosBarrio ? true : d == null && !!dos, e = d != null ? otro(d) : G[0].length ? 0 : 1;
    if (!dos && (d == null || !CIFRAS.dadosBarrio)) {
      toma(z, e);
      return libres.push({ z, eq: e, dueno: d });
    }
    const grupo = (e2) => [...G[e2].map((j) => ({ j, ...orden(P(j), j).k === "exprimir" ? { exprime: 1 } : {} })), ...llegan[z][e2].map((j) => ({ j, apoya: 1 }))];
    const b = pelea(S, { z, eq: e, dueno: d, choque, ata: grupo(e), def: grupo(otro(e)), ap: planes[e].ap[z], apD: planes[otro(e)].ap[z] }, rnd);
    batallas.push(b);
    const fuera = (j, como) => vuelven.push({ j, z, como });
    if (b.empate) {
      S.o[z] = null;
      G.flat().forEach((j) => fuera(j, mueve(j) ? "origen" : "casa"));
      return;
    }
    const gana2 = b.gana ? e : otro(e), pierde = otro(gana2);
    if (gana2 !== d) toma(z, gana2);
    G[pierde].forEach((j) => fuera(j, S.J[j].pod === "cura" ? "lado" : "casa"));
    if (b.eq === gana2 || choque) {
      const l = G[gana2], dif = Math.abs(b.ta - b.td);
      if (dif <= 1 && l.some((j) => S.J[j].pod === "desempate" && mueve(j))) robos.push({ z, eq: gana2 });
    }
  });
  for (const r of robos) {
    const l = RECURSOS.filter((k) => S.rec[otro(r.eq)][k] > 0);
    if (!l.length) continue;
    r.que = l[Math.floor(rnd() * l.length)];
    S.rec[otro(r.eq)][r.que]--;
    if (S.rec[r.eq][r.que] < CIFRAS.tope) S.rec[r.eq][r.que]++;
    batallas.find((b) => b.z === r.z).robo = r.que;
  }
  const cabe = (z, e) => S.o[z] === e && (z === M.base[e] || en(S, z, e).length < CIFRAS.aforo);
  vuelven.forEach((v) => {
    S.pos[v.j] = -1;
  });
  for (const v of vuelven) {
    const e = S.J[v.j].eq, lado = () => M.vec[v.z].filter((k) => k !== M.base[e] && cabe(k, e)).sort((a2, b) => M.zonas[b].v - M.zonas[a2].v)[0];
    const a = v.como === "origen" && cabe(S0.pos[v.j], e) ? S0.pos[v.j] : v.como !== "casa" ? lado() : null;
    S.pos[v.j] = v.a = a ?? M.base[e];
  }
  const cobro = [0, 1].map((e) => {
    const c = { zonas: 0, mantener: 0, exprimidas: 0, distritos: [], robadas: 0, rec: {}, de: {} }, da = (r, n, z) => {
      const q = Math.min(n, CIFRAS.tope - S.rec[e][r]);
      if (q > 0) {
        S.rec[e][r] += q;
        c.rec[r] = (c.rec[r] || 0) + q;
        (c.de[r] ||= []).push(z);
      }
    };
    M.zonas.forEach((q, z) => {
      if (S.o[z] !== e || q.base != null) return;
      c.zonas++;
      c.mantener += q.v;
      if (S0.o[z] === otro(e)) c.robadas++;
      const quietos = suyos(S0, e).filter((j) => S0.pos[j.id] === z && !mueve(j.id)), ex = quietos.some((j) => orden(planes[e], j.id).k === "exprimir"), at = atacada[z][otro(e)];
      if (ex && at) return;
      if (quietos.some((j) => orden(planes[e], j.id).k === "exprimir" && !pica(j.id))) c.exprimidas += q.v * CIFRAS.puntosExprimir;
      da(q.t, (ex ? CIFRAS.exprimir : 1) + (quietos.some((j) => j.pod === "cosecha" && S.pos[j.id] === z) ? 1 : 0), z);
    });
    for (const di of new Set(M.zonas.filter((q) => q.di != null).map((q) => q.di))) if (completo(S, M, di, e)) c.distritos.push(di);
    c.pts = c.mantener + c.exprimidas + c.distritos.length * CIFRAS.puntoDistrito + c.robadas * CIFRAS.puntoRobo;
    S.pts[e] += c.pts;
    return c;
  });
  for (const e of [0, 1]) {
    const j = S.pic.quien[e];
    if (j == null) continue;
    S.pic.visto[e] = ["atacar", "apoyar"].includes(ordenDe(j).k);
    if (S0.turno % CIFRAS.turnosPicaro === 0) {
      S.pos[j] = M.base[e];
      sortea(S, e, rnd);
    }
  }
  const lejos = S.pts[0] - S.pts[1];
  S.rem = CIFRAS.remontada && Math.abs(lejos) >= CIFRAS.remontada ? lejos < 0 ? 0 : 1 : null;
  S.turno++;
  S.manda = S.manda.map((n) => n + 1);
  return { S, batallas, libres, apoyos, cobro };
}
var libre = (S, plan, j) => !plan.ord[j] && !plan.fijo[j];
function junta(S, M, e, ordenes, ap) {
  const plan = planVacio();
  for (const { j, o } of ordenes) {
    if (S.J[j]?.eq !== e || !libre(S, plan, j)) continue;
    if (o.k === "vigilar") {
      plan.fijo[j] = 1;
      continue;
    }
    plan.ord[j] = o;
    if (pega(S, M, plan, e)) delete plan.ord[j];
  }
  for (const [z, x] of Object.entries(ap || {})) {
    plan.ap[z] = x;
    if (!x || typeof x !== "object" || pega(S, M, plan, e)) delete plan.ap[z];
  }
  return plan;
}
function paraVer(S, e) {
  const d = otro(e), Y = structuredClone(S);
  if (!S.pic.visto[d] && S.pic.quien[d] != null) Y.pos[S.pic.quien[d]] = null;
  Y.pic.bolsa[d] = [];
  Y.rec[d] = null;
  return Y;
}
function loQueVe(S, planes, r, e) {
  const d = otro(e), j = S.pic.quien[d];
  const suyo = { ...planVacio(), ord: Object.fromEntries(Object.entries(planes[d].ord).filter(([k]) => +k !== j)) };
  return { S: paraVer(S, e), fin: paraVer(r.S, e), planes: [0, 1].map((k) => k === e ? planes[e] : suyo), batallas: r.batallas, libres: r.libres, cobro: r.cobro.map((c, k) => k === e ? c : { ...c, rec: null, de: null }) };
}

// src/zonas/bot.js
var f = [[1]];
for (let n = 1; n <= 20; n++) {
  f[n] = Array(n * 6 + 1).fill(0);
  f[n - 1].forEach((p, k) => {
    for (let d = 1; d < 7; d++) f[n][k + d] += p / 6;
  });
}
var memo = /* @__PURE__ */ new Map();
var entera = (a, d, m) => {
  const k = a * 1e5 + d * 1e3 + m + 60;
  let v = memo.get(k);
  if (v === void 0) {
    v = 0;
    f[a].forEach((p, i) => {
      if (p) f[d].forEach((q, j) => {
        if (i + m > j) v += p * q;
      });
    });
    memo.set(k, v);
  }
  return v;
};
var gana = (a, d, m) => {
  const l = Math.floor(m), q = m - l;
  return q ? entera(a, d, l) * (1 - q) + entera(a, d, l + 1) * q : entera(a, d, l);
};
var extra = (pod, ataca) => pod === (ataca ? "carga" : "escudo") ? 1 : pod === "repite" ? 0.4 : pod === "minimo" ? 0.5 : 0;
function mesa(S, M, gusto) {
  const Q = [0, 1].map((e) => tropa(S, e)), pos = Q.map((l) => l.map((j) => S.pos[j.id])), base = (z) => M.zonas[z].base != null, dis = [...new Set(M.zonas.filter((q) => q.di != null).map((q) => q.di))].map((di) => M.zonas.map((_, z) => z).filter((z) => M.zonas[z].di === di));
  const ops = Q.map((l, e) => l.map((j) => {
    const p = S.pos[j.id], D = destinos(S, M, j.id), L = [{ k: 0, z: p }];
    for (const z of Object.keys(D).map(Number)) if (D[z] === "pie") L.push({ k: 0, z });
    else if (S.rec[e].transporte > 0) L.push({ k: 0, z, bus: 1 });
    for (const z of apoyables(S, M, j.id)) L.push({ k: 1, z });
    if (puedeExprimir(S, M, j.id)) L.push({ k: 2, z: p });
    return L;
  }));
  const va = (pl, e, z) => pl[e].some((o, i) => o.k === 0 && o.z === z && pos[e][i] !== z);
  const cabe = (q, e) => {
    const n = {};
    let b = 0;
    q.forEach((o, i) => {
      const z = o.k === 0 ? o.z : pos[e][i];
      n[z] = (n[z] || 0) + 1;
      if (o.bus) b++;
    });
    return b <= S.rec[e].transporte && Object.keys(n).every((z) => base(z) || n[z] <= CIFRAS.aforo);
  };
  const N = M.zonas.length;
  function nota(pl, yo, pic) {
    const R = [0, 1].map(() => ({ n: new Int8Array(N), g: new Int8Array(N), at: new Float64Array(N), de: new Float64Array(N), ap: new Int8Array(N), x: new Float64Array(N) }));
    for (const e of [0, 1]) pl[e].forEach((o, i) => {
      const p = pos[e][i], z = o.k === 0 ? o.z : p, r = R[e], pod = Q[e][i].pod;
      r.n[z]++;
      if (z === p) r.g[z]++;
      r.at[z] += extra(pod, true);
      r.de[z] += extra(pod, false) - (o.k === 2 ? CIFRAS.penaExprimir : 0);
      if (o.k === 1 && r.ap[o.z] < CIFRAS.topeApoyo && (base(p) || !va(pl, 1 - e, p))) {
        r.ap[o.z]++;
        r.x[o.z] += extra(pod, false) * 0.5;
      }
    });
    if (pic?.k === "atacar") {
      const r = R[yo], x = extra(S.J[S.pic.quien[yo]].pod, true) - CIFRAS.penaPicaro;
      r.n[pic.z]++;
      r.at[pic.z] += x;
    }
    if (pic?.k === "apoyar") {
      R[yo].ap[pic.z]++;
      R[yo].x[pic.z] -= CIFRAS.penaPicaro;
    }
    const A = R[yo], B = R[1 - yo], pz = new Float64Array(N);
    let v = 0;
    const asalta = (X, Y, z) => !Y.n[z] && !CIFRAS.dadosBarrio ? 1 : gana(X.n[z] + X.ap[z] + (S.rem != null && X === R[S.rem] ? 1 : 0), Y.n[z] + Y.ap[z] + CIFRAS.dadosBarrio, X.at[z] + X.x[z] - Y.de[z] - Y.x[z] - (Y.n[z] ? CIFRAS.bonoDefensa : 0));
    for (let z = 0; z < N; z++) {
      if (base(z)) continue;
      const a = A.n[z], b = B.n[z], o = S.o[z];
      let p, q;
      if (a && b && (o == null || !CIFRAS.dadosBarrio && !R[o].g[z])) {
        const na = a + A.ap[z], nb = b + B.ap[z], m = A.at[z] + A.x[z] - B.at[z] - B.x[z];
        p = gana(na, nb, m);
        q = gana(nb, na, -m);
      } else if (o === yo) {
        q = b ? asalta(B, A, z) : 0;
        p = 1 - q;
      } else if (o === 1 - yo) {
        p = a ? asalta(A, B, z) : 0;
        q = 1 - p;
      } else {
        p = a ? 1 : 0;
        q = b ? 1 : 0;
      }
      pz[z] = p - q;
      v += (p - q) * (M.zonas[z].v * 2.2 + 0.5) * gusto[z];
      if (o === 1 - yo) v += p * CIFRAS.puntoRobo;
      if (o === yo) v -= q * CIFRAS.puntoRobo;
      if (a && b) v -= 0.45 * (a * (1 - p) - b * (1 - q));
    }
    for (const d of dis) {
      let g = 1, h = 1;
      for (const z of d) {
        g *= Math.max(0, (1 + pz[z]) / 2);
        h *= Math.max(0, (1 - pz[z]) / 2);
      }
      v += 1.7 * CIFRAS.puntoDistrito * (g - h);
    }
    pl[yo].forEach((o, i) => {
      const p = pos[yo][i], z = o.k === 0 ? o.z : p;
      if (base(z)) v -= 0.35;
      if (o.bus) v -= 0.8;
      if (o.k === 2) {
        if (!va(pl, 1 - yo, p) && !pl[yo].some((x, k) => k < i && x.k === 2 && pos[yo][k] === p)) v += 0.45 * (CIFRAS.exprimir - 1) + M.zonas[p].v * CIFRAS.puntosExprimir;
      } else if (o.k === 0 && z === p && !base(z)) v += Q[yo][i].pod === "cosecha" ? 0.4 : -0.02;
    });
    return v;
  }
  return { Q, pos, ops, cabe, nota };
}
var baraja = (l, rnd) => {
  const a = l.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const k = Math.floor(rnd() * (i + 1));
    [a[i], a[k]] = [a[k], a[i]];
  }
  return a;
};
function mejora(X, e, rivales, q0, mueve, M, rnd, pic) {
  const val = (x) => rivales.reduce((s, r) => s + X.nota(e ? [r, x] : [x, r], e, pic), 0) / rivales.length;
  let q = q0, b = val(q);
  for (let v = 0; v < 3; v++) {
    let c = false;
    for (const i of baraja(mueve, rnd)) for (const o of baraja(X.ops[e][i], rnd)) {
      const y = q.slice();
      y[i] = o;
      if (!X.cabe(y, e)) continue;
      const n = val(y);
      if (n > b + 1e-9) {
        b = n;
        q = y;
        c = true;
      }
    }
    for (let k = 0; k < 25; k++) {
      const z = Math.floor(rnd() * M.zonas.length), y = q.slice();
      let n = 0;
      for (const i of baraja(mueve, rnd)) {
        if (n >= 2 + k % 2) break;
        const l = X.ops[e][i].filter((o) => o.z === z && !o.bus && o.k < 2);
        if (l.length) {
          y[i] = l[Math.floor(rnd() * l.length)];
          n++;
        }
      }
      if (n < 2 || !X.cabe(y, e)) continue;
      const s = val(y);
      if (s > b + 1e-9) {
        b = s;
        q = y;
        c = true;
      }
    }
    if (!c) break;
  }
  return q;
}
function picaro(X, S, M, e, q, rivales, rnd, ruido) {
  const j = S.pic.quien[e], p = S.pos[j], v0 = rivales.reduce((s, r) => s + X.nota(e ? [r, q] : [q, r], e), 0) / rivales.length;
  const vale2 = (pic) => rivales.reduce((s, r) => s + X.nota(e ? [r, q] : [q, r], e, pic), 0) / rivales.length - v0;
  const guardia = (z) => S.o[z] === otro(e) ? tropa(S, otro(e)).filter((k) => S.pos[k.id] === z).length + CIFRAS.dadosBarrio : 0;
  const promete = (a) => Math.max(0, ...[a, ...M.vec[a]].filter((z) => M.zonas[z].base == null && S.o[z] === otro(e)).map((z) => (M.zonas[z].v * 2.2 + 1) / (1 + guardia(z)))) * 0.55;
  const l = [{ o: null, n: promete(p) * 0.9 }];
  for (const z of Object.keys(destinos(S, M, j)).map(Number)) l.push({ o: { k: "mover", z }, n: promete(z) });
  for (const z of atacables(S, M, j)) l.push({ o: { k: "atacar", z }, n: vale2({ k: "atacar", z }) });
  for (const z of apoyables(S, M, j)) l.push({ o: { k: "apoyar", z }, n: vale2({ k: "apoyar", z }) + promete(p) * 0.5 });
  if (puedeExprimir(S, M, j)) l.push({ o: { k: "exprimir" }, n: 0.4 + promete(p) * 0.5 });
  return l.map((x) => ({ ...x, n: x.n + (rnd() - 0.5) * (0.4 + ruido) })).sort((a, b) => b.n - a.n)[0].o;
}
function piensa(S, M, e, rnd = Math.random, { ruido = 0, plan: P, vueltas = 4 } = {}) {
  const gusto = M.zonas.map(() => 1 + (rnd() - 0.5) * 2 * ruido), X = mesa(S, M, gusto), todos = X.Q.map((l) => l.map((_, i) => i)), mueve = P ? todos[e].filter((i) => libre(S, P, X.Q[e][i].id)) : todos[e];
  const fija = (o, j2) => o.k === "mover" ? { k: 0, z: o.z, ...destinos(S, M, j2)[o.z] === "bus" ? { bus: 1 } : {} } : o.k === "apoyar" ? { k: 1, z: o.z } : { k: o.k === "exprimir" ? 2 : 0, z: S.pos[j2] };
  const quieto = (k) => X.Q[k].map((j2) => P && k === e ? fija(orden(P, j2.id), j2.id) : { k: 0, z: S.pos[j2.id] });
  const azar = (k) => {
    let q2 = quieto(k);
    for (const i of k === e ? mueve : todos[k]) {
      const l = X.ops[k][i].filter((o) => !o.bus), y = q2.slice();
      y[i] = l[Math.floor(rnd() * l.length)];
      if (X.cabe(y, k)) q2 = y;
    }
    return q2;
  };
  const bolsa = [0, 1].map((k) => [quieto(k), azar(k)]);
  for (let r = 0; r < vueltas; r++) [0, 1].map((k) => mejora(X, k, bolsa[otro(k)].slice(-3), azar(k), k === e ? mueve : todos[k], M, rnd)).forEach((q2, k) => bolsa[k].push(q2));
  let q = bolsa[e].slice(-3)[Math.floor(rnd() * 3)];
  const j = S.pic.quien[e], otros = bolsa[otro(e)].slice(-3), pic = j == null ? null : P && !libre(S, P, j) ? P.ord[j] : picaro(X, S, M, e, q, otros, rnd, ruido);
  if (pic?.k === "atacar" || pic?.k === "apoyar") q = mejora(X, e, otros, q, mueve, M, rnd, pic);
  const plan = { ...planVacio(), ...P ? { fijo: P.fijo, ap: P.ap } : {} };
  q.forEach((o, i) => {
    const j2 = X.Q[e][i].id;
    if (o.k === 1) plan.ord[j2] = { k: "apoyar", z: o.z };
    else if (o.k === 2) plan.ord[j2] = { k: "exprimir" };
    else if (o.z !== S.pos[j2]) plan.ord[j2] = { k: "mover", z: o.z };
  });
  if (pic) plan.ord[j] = pic;
  if (P) return plan;
  return gasta(S, M, plan, e, rnd, bolsa[otro(e)].slice(-3).map((r) => r.map((o, i) => o.k === 0 ? o.z : X.pos[otro(e)][i])));
}
function gasta(S, M, plan0, e, rnd = Math.random, rivales = null) {
  const plan = { ...plan0, ap: { ...plan0.ap } }, R = rivales || [tropa(S, otro(e)).map((j) => S.pos[j.id])], quedan = { ...S.rec[e] };
  quedan.transporte = 0;
  for (const x of Object.values(plan.ap)) for (const r of APOYOS) if (x[r]) quedan[r]--;
  const L = M.zonas.map((q, z) => ({ z, van: van(S, plan, e, z), p: R.filter((l) => l.includes(z)).length / R.length, v: q.v })).filter((x) => M.zonas[x.z].base == null && x.van.length && x.p > 0).map((x) => ({ ...x, peso: x.p * (x.v + 1) * (S.o[x.z] === e ? 0.8 : 1) + rnd() * 0.4 })).sort((a, b) => b.peso - a.peso);
  L.slice(0, 3).forEach((x, i) => {
    for (const r of baraja(APOYOS, rnd)) if (quedan[r] > (i ? 1 : 0) && Object.keys(plan.ap[x.z] || {}).length < CIFRAS.porBatalla && !plan.ap[x.z]?.[r] && rnd() < 0.7) {
      plan.ap[x.z] = { ...plan.ap[x.z], [r]: 1 };
      quedan[r]--;
    }
  });
  return plan;
}

// src/zonas/contenidoDemo.js
var Z = (n, a, d, t, di, v, x, y) => ({ n, a, d, t, di, v, x, y });
var contenidoDemo_default = {
  titulo: ["La conquista", "de la ciudad"],
  lugar: "la ciudad",
  distritos: [{ n: "Restaurantes", a: "los", c: "#a8501c" }, { n: "Ciudad", a: "la", c: "#0f6b78" }, { n: "Deporte", a: "el", c: "#3d7424" }, { n: "Alcohol", a: "el", c: "#6b3fa0" }],
  zonas: [
    // cada distrito es una columna y da un solo recurso
    { n: "Pastelería", a: "la", base: 0, d: "pasteleria", x: 200, y: 46 },
    Z("Trattoria", "la", "trattoria", "comida", 0, 1, 52, 134),
    Z("Casco antiguo", "el", "iglesia", "transporte", 1, 1, 150, 156),
    Z("Pádel", "el", "padel", "energia", 2, 1, 250, 149),
    Z("Café con libros", "el", "libros", "alcohol", 3, 1, 349, 138),
    Z("Kebab", "el", "kebab", "comida", 0, 1, 50, 276),
    Z("Metro", "el", "estacion", "transporte", 1, 2, 151, 284),
    Z("Campus", "el", "campus", "energia", 2, 2, 249, 276),
    Z("Cervecería", "la", "cerveceria", "alcohol", 3, 1, 350, 284),
    Z("Pizzería", "la", "pizzalarga", "comida", 0, 1, 51, 422),
    Z("Barrio nuevo", "el", "torre", "transporte", 1, 1, 150, 411),
    Z("Gimnasio", "el", "fitness", "energia", 2, 1, 250, 404),
    Z("Bar de carretera", "el", "motero", "alcohol", 3, 1, 348, 426),
    { n: "Taberna", a: "la", base: 1, d: "taberna", x: 200, y: 514 }
  ],
  // eq 0 niñas, 1 niños. Las parejas de ventajas, en PODER (reglas.js)
  gente: [
    ["Paula", 0, "carga"],
    ["Andrea Zapico", 0, "escudo"],
    ["Camille", 0, "repite"],
    ["Carmen", 0, "desempate"],
    ["Esther", 0, "salta"],
    ["Claudia", 0, "cosecha"],
    ["Mabel", 0, "cura"],
    ["Cristi", 0, "minimo"],
    ["Mario", 1, "carga"],
    ["Antonio", 1, "escudo"],
    ["Michel", 1, "repite"],
    ["Alvarito", 1, "desempate"],
    ["Pablo", 1, "salta"],
    ["Miguel", 1, "cosecha"]
  ],
  motes: {}
};

// src/zonas/mapa.js
var W = 400;
var H = 560;
var CALLE = 5.5;
function corta(pol, a, b, m = 0) {
  const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy), mx = (a.x + b.x) / 2 - dx / l * m, my = (a.y + b.y) / 2 - dy / l * m;
  const lado = (p) => (p[0] - mx) * dx + (p[1] - my) * dy, out = [];
  pol.forEach((p, i) => {
    const q = pol[(i + 1) % pol.length], lp = lado(p), lq = lado(q);
    if (lp <= 0) out.push(p);
    if (lp < 0 && lq > 0 || lp > 0 && lq < 0) {
      const t = lp / (lp - lq);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
  });
  return out;
}
var marco = (m) => [[m, m], [W - m, m], [W - m, H - m], [m, H - m]];
function redondea(pol, r = 15, n = 6) {
  const q = pol.filter((p, i) => {
    const a = pol[(i + pol.length - 1) % pol.length];
    return Math.hypot(p[0] - a[0], p[1] - a[1]) > 2;
  });
  return q.flatMap((p, i) => {
    const a = q[(i + q.length - 1) % q.length], b = q[(i + 1) % q.length], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), ra = Math.min(r, la * 0.45), rb = Math.min(r, lb * 0.45);
    const u = [p[0] + (a[0] - p[0]) / la * ra, p[1] + (a[1] - p[1]) / la * ra], v = [p[0] + (b[0] - p[0]) / lb * rb, p[1] + (b[1] - p[1]) / lb * rb];
    return Array.from({ length: n + 1 }, (_, k) => {
      const t = k / n, s = 1 - t;
      return [s * s * u[0] + 2 * s * t * p[0] + t * t * v[0], s * s * u[1] + 2 * s * t * p[1] + t * t * v[1]];
    });
  });
}
var traza = (l) => `M${l.map((u) => `${u[0].toFixed(1)} ${u[1].toFixed(1)}`).join("L")}Z`;
function creaMapa(zonas) {
  const pol = zonas.map((a) => zonas.reduce((p, b) => a === b ? p : corta(p, a, b), marco(0)));
  const vec = zonas.map(() => []), cruces = [];
  pol.forEach((p, i) => p.forEach((u, k) => {
    const v = p[(k + 1) % p.length], mx = (u[0] + v[0]) / 2, my = (u[1] + v[1]) / 2;
    if (u[0] > 6 && u[0] < W - 6 && u[1] > 6 && u[1] < H - 6 && !cruces.some((c) => Math.hypot(c[0] - u[0], c[1] - u[1]) < 9)) cruces.push(u);
    if (Math.hypot(u[0] - v[0], u[1] - v[1]) < 12) return;
    const di = Math.hypot(mx - zonas[i].x, my - zonas[i].y);
    const j = zonas.findIndex((z, n) => n !== i && Math.abs(Math.hypot(mx - z.x, my - z.y) - di) < 0.01);
    if (j >= 0 && !vec[i].includes(j)) vec[i].push(j);
  }));
  const borde = zonas.map((a) => redondea(zonas.reduce((p, b) => a === b ? p : corta(p, a, b, CALLE), marco(CALLE))));
  return { zonas, vec, borde, cruces, d: borde.map(traza), base: [0, 1].map((e) => zonas.findIndex((z) => z.base === e)) };
}
var VISTA = { x: -27, y: -92, w: W + 54, h: H + 130 };

// src/zonas/servidor.js
var MAPA = creaMapa(contenidoDemo_default.zonas);
var lideres = (S) => [0, 1].map((e) => lider(S, e).id);
function estrena(jugadores, rnd = Math.random) {
  const S = nueva(MAPA, contenidoDemo_default.gente, rnd);
  S.manda = [0, 1].map(() => Math.floor(rnd() * 24));
  return { s: S, vistas: [0, 1].map((e) => ({ S: paraVer(S, e), hist: [] })), gente: S.J.map((j) => j.extra ? null : jugadores.find((p) => p.name === j.name)?.id ?? null), lideres: lideres(S) };
}
function juega(S, ordenes, ap, vistas, rnd = Math.random) {
  const planes = [0, 1].map((e) => {
    const p = junta(S, MAPA, e, ordenes, ap[e]);
    let x = piensa(S, MAPA, e, rnd, { plan: p, vueltas: 2 });
    if (!ap[e]) x = gasta(S, MAPA, x, e, rnd);
    return pega(S, MAPA, x, e) ? p : x;
  }), r = resuelve(S, MAPA, planes, rnd);
  return { s: r.S, planes, r: { batallas: r.batallas, libres: r.libres, apoyos: r.apoyos, cobro: r.cobro }, vistas: [0, 1].map((e) => ({ S: paraVer(r.S, e), hist: [...vistas?.[e]?.hist || [], loQueVe(S, planes, r, e)].slice(-2) })), lideres: lideres(r.S) };
}
export {
  MAPA,
  estrena,
  juega
};
