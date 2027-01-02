// src/mono/reglas.js
var N = 40;
var CARCEL = 10;
var R = { inicial: 1500, salida: 200, fianza: 50, casas: 32, hoteles: 12, min: 2, max: 8 };
var BARRIOS = {
  A: { color: "#8a5a3a", casa: 50, c: [1, 3] },
  B: { color: "#46b4e8", casa: 50, c: [6, 8, 9] },
  C: { color: "#e85aa8", casa: 100, c: [11, 13, 14] },
  D: { color: "#f08a24", casa: 100, c: [16, 18, 19] },
  E: { color: "#dc2a3f", casa: 150, c: [21, 23, 24] },
  F: { color: "#f2c21c", casa: 150, c: [26, 27, 29] },
  G: { color: "#24a05a", casa: 200, c: [31, 32, 34] },
  H: { color: "#2b57c9", casa: 200, c: [37, 39] },
  T: { color: "#3b3f52", c: [5, 15, 25, 35] },
  U: { color: "#8b96a5", c: [12, 28] }
};
var CALLES = {
  1: [60, 2, 10, 30, 90, 160, 250],
  3: [60, 4, 20, 60, 180, 320, 450],
  6: [100, 6, 30, 90, 270, 400, 550],
  8: [100, 6, 30, 90, 270, 400, 550],
  9: [120, 8, 40, 100, 300, 450, 600],
  11: [140, 10, 50, 150, 450, 625, 750],
  13: [140, 10, 50, 150, 450, 625, 750],
  14: [160, 12, 60, 180, 500, 700, 900],
  16: [180, 14, 70, 200, 550, 750, 950],
  18: [180, 14, 70, 200, 550, 750, 950],
  19: [200, 16, 80, 220, 600, 800, 1e3],
  21: [220, 18, 90, 250, 700, 875, 1050],
  23: [220, 18, 90, 250, 700, 875, 1050],
  24: [240, 20, 100, 300, 750, 925, 1100],
  26: [260, 22, 110, 330, 800, 975, 1150],
  27: [260, 22, 110, 330, 800, 975, 1150],
  29: [280, 24, 120, 360, 850, 1025, 1200],
  31: [300, 26, 130, 390, 900, 1100, 1275],
  32: [300, 26, 130, 390, 900, 1100, 1275],
  34: [320, 28, 150, 450, 1e3, 1200, 1400],
  37: [350, 35, 175, 500, 1100, 1300, 1500],
  39: [400, 50, 200, 600, 1400, 1700, 2e3]
};
var TRENES = [0, 25, 50, 100, 200];
var PAGO = { 4: 200, 38: 100 };
var OTRAS = { 0: "salida", 10: "carcel", 20: "descanso", 30: "alacarcel", 2: "mensaje", 17: "mensaje", 33: "mensaje", 7: "sorpresa", 22: "sorpresa", 36: "sorpresa", 4: "pago", 38: "pago" };
var CASILLAS = Array.from({ length: N }, (_, i) => {
  const b = Object.keys(BARRIOS).find((k) => BARRIOS[k].c.includes(i));
  if (!b) return { i, k: OTRAS[i] };
  return b === "T" ? { i, k: "tren", b, precio: 200 } : b === "U" ? { i, k: "servicio", b, precio: 150 } : { i, k: "calle", b, precio: CALLES[i][0], rentas: CALLES[i].slice(1) };
});
var PROPIAS = CASILLAS.filter((x) => x.b).map((x) => x.i);
var deQuien = (S, i) => S.C[i]?.d ?? null;
var suyas = (S, j) => PROPIAS.filter((i) => deQuien(S, i) === j);
var enBarrio = (S, j, b) => BARRIOS[b].c.filter((i) => deQuien(S, i) === j).length;
var entero = (S, j, b) => enBarrio(S, j, b) === BARRIOS[b].c.length;
var conCasas = (S, b) => BARRIOS[b].c.some((i) => S.C[i]?.c);
var vivos = (S) => S.J.map((_, j) => j).filter((j) => !S.J[j].fuera);
function alquiler(S, i, dados = 7, extra = false) {
  const x = CASILLAS[i], o = deQuien(S, i);
  if (o == null || S.C[i].h) return 0;
  if (x.k === "tren") return TRENES[enBarrio(S, o, "T")] * (extra ? 2 : 1);
  if (x.k === "servicio") return dados * (extra || enBarrio(S, o, "U") === 2 ? 10 : 4);
  const c = S.C[i].c;
  return c ? x.rentas[c] : x.rentas[0] * (entero(S, o, x.b) ? 2 : 1);
}
var hipoteca = (i) => CASILLAS[i].precio / 2;
var levantar = (i) => Math.round(hipoteca(i) * 1.1);
var fortuna = (S, j) => S.J[j].din + suyas(S, j).reduce((a, i) => a + CASILLAS[i].precio - (S.C[i].h ? hipoteca(i) : 0) + (S.C[i].c || 0) * (BARRIOS[CASILLAS[i].b].casa || 0), 0);
var juntable = (S, j) => S.J[j].din + suyas(S, j).reduce((a, i) => a + (S.C[i].h ? 0 : hipoteca(i)) + (S.C[i].c || 0) * (BARRIOS[CASILLAS[i].b].casa || 0) / 2, 0);
var orden = (S) => S.J.map((_, j) => j).sort((a, b) => (S.J[a].fuera || 0) - (S.J[b].fuera || 0) || fortuna(S, b) - fortuna(S, a) || a - b);
function espera(S) {
  if (S.gana != null) return { j: null, k: "acabada" };
  if (S.sub) return { j: S.sub.turno, k: "subasta" };
  if (S.deudas.length) return { j: S.deudas[0].j, k: "deuda" };
  if (S.pend != null) return { j: S.turno, k: "comprar" };
  return { j: S.turno, k: S.tira ? "tirar" : "fin" };
}
function pegas(S, j, i, que) {
  const x = CASILLAS[i], c = S.C[i], B = BARRIOS[x.b], g = B.c, e = espera(S);
  if (!c || c.d !== j) return "No es tuya";
  if (que === "casa") {
    if (x.k !== "calle") return "Aquí no se construye";
    if (e.j !== j || e.k !== "tirar" && e.k !== "fin") return "Se construye en tu turno";
    if (!entero(S, j, x.b)) return "Necesitas todo el barrio";
    if (g.some((k) => S.C[k].h)) return "Hay calles hipotecadas en el barrio";
    if (c.c === 5) return "Ya tiene hotel";
    if (g.some((k) => S.C[k].c < c.c)) return "Antes, iguala las otras calles del barrio";
    if (c.c < 4 && !S.casas) return "A la banca no le quedan casas";
    if (c.c === 4 && !S.hoteles) return "A la banca no le quedan hoteles";
    if (S.J[j].din < B.casa) return "No te llega";
  } else if (que === "vender") {
    if (!c.c) return "No tiene casas";
    if (g.some((k) => S.C[k].c > c.c)) return "Antes, vende en las otras calles del barrio";
  } else if (que === "hipoteca") {
    if (c.h) return "Ya está hipotecada";
    if (conCasas(S, x.b)) return "Antes, vende las casas del barrio";
  } else if (que === "levanta") {
    if (!c.h) return "No está hipotecada";
    if (S.J[j].din < levantar(i)) return "No te llega";
  } else if (que === "cambio" && x.k === "calle" && conCasas(S, x.b)) return "Antes, vende las casas del barrio";
  return null;
}
var baraja = (l, rnd) => {
  const t = l.slice(), r = [];
  while (t.length) r.push(t.splice(Math.floor(rnd() * t.length), 1)[0]);
  return r;
};
function nueva({ gente, mazos, op = {} }, rnd = Math.random) {
  const g = baraja(gente, rnd);
  return {
    v: 1,
    ronda: 1,
    turno: 0,
    tira: true,
    dob: 0,
    pend: null,
    sub: null,
    colaSub: [],
    deudas: [],
    of: [],
    ofn: 1,
    C: {},
    casas: R.casas,
    hoteles: R.hoteles,
    op,
    bote: 0,
    dados: [3, 4],
    gana: null,
    log: [],
    logn: 0,
    mazos,
    pilas: { sorpresa: baraja(mazos.sorpresa.map((_, n) => n), rnd), mensaje: baraja(mazos.mensaje.map((_, n) => n), rnd) },
    J: g.map((p) => ({ id: p.id, name: p.name, pos: 0, din: R.inicial, carcel: 0, pases: [], fuera: 0 }))
  };
}
var Regla = class extends Error {
};
var no = (t) => {
  throw new Regla(t);
};
var CUENTA = ["compra", "renta", "encarcela", "quiebra", "bote", "casa", "trato", "hipoteca", "adjudica", "desierta", "gana", "rechaza", "oferta", "pago", "levanta", "vende"];
function jugar(S0, j, a, rnd = Math.random) {
  const S = structuredClone(S0), p = S.J[j], ev = [], di = (k, x = {}) => ev.push({ k, j, ...x }), e = espera(S);
  if (S.gana != null) no("La partida ya ha acabado");
  if (!p || p.fuera) no("Ya no juegas esta partida");
  const entra = (q, n, por) => {
    if (n) {
      S.J[q].din += n;
      ev.push({ k: "din", j: q, n, por });
    }
  };
  function paga(q, n, a2, por) {
    if (!n) return;
    if (S.J[q].din < n || S.deudas.some((d) => d.j === q)) {
      S.deudas.push({ j: q, n, a: a2, por });
      return void ev.push({ k: "debe", j: q, n, a: a2 });
    }
    entra(q, -n, por);
    if (typeof a2 === "number") entra(a2, n, por);
    else if (S.op.bote) S.bote += n;
  }
  function mueve(n) {
    const de = p.pos;
    p.pos = (de + n + N) % N;
    di("mueve", { de, n });
    if (n > 0 && de + n >= N) entra(j, R.salida, "salida");
  }
  function encarcela(por) {
    di("encarcela", { por });
    p.pos = CARCEL;
    p.carcel = 1;
    S.tira = false;
    S.dob = 0;
  }
  function cae(s, extra = false) {
    const i = p.pos, x = CASILLAS[i], o = deQuien(S, i);
    di("cae", { c: i });
    if (x.precio) {
      if (o == null) S.pend = i;
      else if (o === j) di("micasa", { c: i });
      else if (S.C[i].h) di("hipotecada", { c: i, o });
      else {
        const n = alquiler(S, i, s, extra);
        di("renta", { c: i, o, n, extra });
        paga(j, n, o, "renta");
      }
    } else if (x.k === "pago") {
      di("pago", { c: i, n: PAGO[i] });
      paga(j, PAGO[i], "banca", "pago");
    } else if (x.k === "alacarcel") encarcela("casilla");
    else if (x.k === "descanso" && S.op.bote && S.bote) {
      const n = S.bote;
      S.bote = 0;
      di("bote", { n });
      entra(j, n, "bote");
    } else if (x.k === "sorpresa" || x.k === "mensaje") tarjeta(x.k, s);
  }
  function tarjeta(m, s) {
    const t = S.pilas[m].shift(), x = S.mazos[m][t], otros = vivos(S).filter((q) => q !== j);
    di("tarjeta", { m, t });
    if (x.e === "pase") return void p.pases.push([m, t]);
    S.pilas[m].push(t);
    if (x.e === "din") x.n > 0 ? entra(j, x.n, "tarjeta") : paga(j, -x.n, "banca", "tarjeta");
    else if (x.e === "todos") otros.forEach((q) => x.n > 0 ? paga(q, x.n, j, "tarjeta") : paga(j, -x.n, q, "tarjeta"));
    else if (x.e === "obras") paga(j, suyas(S, j).reduce((t2, i) => t2 + (S.C[i].c === 5 ? x.h : (S.C[i].c || 0) * x.n), 0), "banca", "tarjeta");
    else if (x.e === "carcel") encarcela("tarjeta");
    else if (x.e === "ir") {
      mueve((x.c - p.pos + N) % N || N);
      cae(s);
    } else if (x.e === "atras") {
      mueve(-x.n);
      cae(s);
    } else if (x.e === "cerca") {
      const l = BARRIOS[x.b].c, c = l.find((i) => i > p.pos) ?? l[0];
      mueve((c - p.pos + N) % N);
      cae(s, true);
    }
  }
  function subasta() {
    if (S.sub || S.deudas.length || !S.colaSub.length || S.gana != null) return;
    const c = S.colaSub.shift(), v = vivos(S), k = v.filter((q) => q >= S.turno).concat(v.filter((q) => q < S.turno));
    S.sub = S.op.libre ? { c, alto: 0, de: null, l: k, turno: null, libre: 1 } : { c, alto: 0, de: null, l: k, turno: k[0] };
    di("subasta", { c, sub: structuredClone(S.sub) });
  }
  function cierraSub(yaEsta = false) {
    const { c, alto, de, l } = S.sub;
    if (!yaEsta && (l.length > 1 || l.length === 1 && de == null)) return;
    S.sub = null;
    if (de == null) return di("desierta", { c });
    entra(de, -alto, "subasta");
    S.C[c] = { d: de, c: 0 };
    ev.push({ k: "adjudica", j: de, c, n: alto });
  }
  const limpia = () => {
    S.of = S.of.filter((f) => !S.J[f.j].fuera && !S.J[f.a].fuera && f.doy.every((i) => deQuien(S, i) === f.j && !pegas(S, f.j, i, "cambio")) && f.pido.every((i) => deQuien(S, i) === f.a && !pegas(S, f.a, i, "cambio")));
  };
  function siguiente() {
    const v = vivos(S), q = v.find((k) => k > S.turno) ?? v[0];
    if (q <= S.turno) S.ronda++;
    S.turno = q;
    S.tira = true;
    S.dob = 0;
    S.pend = null;
    ev.push({ k: "turno", j: q });
  }
  if (a.k === "tirar") {
    if (e.j !== j || e.k !== "tirar") no("Ahora no te toca tirar");
    const d = a.d || [1 + Math.floor(rnd() * 6), 1 + Math.floor(rnd() * 6)], s = d[0] + d[1], doble = d[0] === d[1];
    S.dados = d;
    di("dados", { d });
    S.tira = false;
    if (p.carcel) {
      if (doble) {
        p.carcel = 0;
        di("sale", { por: "dobles" });
      } else if (p.carcel < 3) {
        p.carcel++;
        di("sigue", { q: 4 - p.carcel });
      } else {
        p.carcel = 0;
        di("sale", { por: "fianza" });
        paga(j, R.fianza, "banca", "fianza");
      }
      if (!p.carcel) {
        mueve(s);
        cae(s);
      }
    } else if (doble && S.dob === 2) encarcela("dobles");
    else {
      S.dob += doble ? 1 : 0;
      S.tira = doble;
      mueve(s);
      cae(s);
      if (S.tira) di("otra");
    }
  } else if (a.k === "fianza" || a.k === "pase") {
    if (e.j !== j || e.k !== "tirar" || !p.carcel) no("Ahora no puedes salir");
    if (a.k === "pase") {
      const t = p.pases.shift() || no("No tienes ningún pase");
      S.pilas[t[0]].push(t[1]);
    } else {
      if (p.din < R.fianza) no("No te llega");
      paga(j, R.fianza, "banca", "fianza");
    }
    p.carcel = 0;
    di("sale", { por: a.k });
  } else if (a.k === "comprar" || a.k === "subastar") {
    if (e.j !== j || e.k !== "comprar") no("Ahora no hay nada que comprar");
    const c = S.pend, n = CASILLAS[c].precio;
    if (a.k === "comprar") {
      if (p.din < n) no("No te llega");
      S.pend = null;
      entra(j, -n, "compra");
      S.C[c] = { d: j, c: 0 };
      di("compra", { c, n });
    } else {
      S.pend = null;
      S.colaSub.unshift(c);
      subasta();
    }
  } else if (a.k === "puja" || a.k === "fuera") {
    if (e.k !== "subasta") no("La subasta ya ha acabado");
    const u = S.sub, l = u.l, k = l.indexOf(j);
    if (u.libre ? k < 0 : e.j !== j) no(u.libre ? "Ya te has plantado" : "No te toca pujar");
    if (u.libre && u.de === j) no("Ya vas ganando");
    if (a.k === "puja") {
      if (a.n <= u.alto) no("Se te han adelantado");
      if (!Number.isInteger(a.n) || a.n < 1) no("Hay que subir la puja");
      if (a.n > p.din) no("No te llega");
      u.alto = a.n;
      u.de = j;
      if (u.libre) {
        u.l = l.filter((q) => q === j || S.J[q].din > a.n);
        di("puja", { c: u.c, n: a.n, l: u.l });
      } else {
        u.turno = l[(k + 1) % l.length];
        di("puja", { c: u.c, n: a.n });
      }
    } else {
      u.l = l.filter((q) => q !== j);
      if (!u.libre) u.turno = u.l.length ? u.l[k % u.l.length] : null;
      di("sePlanta", { c: u.c });
    }
    cierraSub();
  } else if (a.k === "martillo") {
    if (!S.sub?.libre) no("No hay ninguna subasta");
    cierraSub(true);
  } else if (a.k === "casa") {
    const m = pegas(S, j, a.c, "casa");
    if (m) no(m);
    const c = S.C[a.c];
    entra(j, -BARRIOS[CASILLAS[a.c].b].casa, "casa");
    if (c.c === 4) {
      S.hoteles--;
      S.casas += 4;
    } else S.casas--;
    c.c++;
    di("casa", { c: a.c, n: c.c });
  } else if (a.k === "vender") {
    const m = pegas(S, j, a.c, "vender");
    if (m) no(m);
    const c = S.C[a.c], de = c.c, a2 = de === 5 ? Math.min(4, S.casas) : de - 1;
    if (de === 5) {
      S.hoteles++;
      S.casas -= a2;
    } else S.casas++;
    c.c = a2;
    entra(j, (de - a2) * BARRIOS[CASILLAS[a.c].b].casa / 2, "vender");
    di("vende", { c: a.c, n: a2 });
  } else if (a.k === "hipoteca") {
    const m = pegas(S, j, a.c, "hipoteca");
    if (m) no(m);
    S.C[a.c].h = 1;
    entra(j, hipoteca(a.c), "hipoteca");
    di("hipoteca", { c: a.c });
  } else if (a.k === "levanta") {
    const m = pegas(S, j, a.c, "levanta");
    if (m) no(m);
    delete S.C[a.c].h;
    entra(j, -levantar(a.c), "hipoteca");
    di("levanta", { c: a.c });
  } else if (a.k === "pagar") {
    if (e.k !== "deuda" || e.j !== j) no("No debes nada");
    const d = S.deudas[0];
    if (p.din < d.n) no("Todavía no te llega");
    S.deudas.shift();
    const resto = S.deudas;
    S.deudas = [];
    paga(j, d.n, d.a, d.por);
    S.deudas = resto;
    di("pagada", { n: d.n, a: d.a });
  } else if (a.k === "rendirse") {
    if (e.k !== "deuda" || e.j !== j) no("Solo puedes rendirte si no te llega para pagar");
    const o = typeof S.deudas[0].a === "number" && !S.J[S.deudas[0].a].fuera ? S.deudas[0].a : null, mias = suyas(S, j);
    di("quiebra", { a: o });
    mias.forEach((i) => {
      const c = S.C[i];
      if (c.c) {
        if (c.c === 5) S.hoteles++;
        else S.casas += c.c;
        p.din += c.c * BARRIOS[CASILLAS[i].b].casa / 2;
        c.c = 0;
      }
    });
    const n = p.din;
    p.din = 0;
    p.fuera = vivos(S).length;
    p.carcel = 0;
    S.deudas = S.deudas.filter((d) => d.j !== j && d.a !== j);
    if (o != null) {
      entra(o, n, "quiebra");
      let i10 = 0;
      mias.forEach((i) => {
        S.C[i].d = o;
        if (S.C[i].h) i10 += hipoteca(i) / 10;
      });
      S.J[o].pases.push(...p.pases);
      if (i10) paga(o, Math.round(i10), "banca", "hipoteca");
    } else {
      mias.forEach((i) => {
        delete S.C[i];
        S.colaSub.push(i);
      });
      p.pases.forEach(([m, t]) => S.pilas[m].push(t));
    }
    p.pases = [];
    if (vivos(S).length === 1) {
      S.gana = vivos(S)[0];
      S.deudas = [];
      S.colaSub = [];
      ev.push({ k: "gana", j: S.gana });
    } else if (S.turno === j) siguiente();
  } else if (a.k === "oferta") {
    const { a: o, doy = [], pido = [], mas = 0 } = a;
    if (!S.J[o] || S.J[o].fuera || o === j) no("Con esa persona no se puede");
    if (doy.some((i) => pegas(S, j, i, "cambio")) || pido.some((i) => pegas(S, o, i, "cambio"))) no("Alguna de esas calles no se puede cambiar");
    if (!Number.isInteger(mas) || !doy.length && mas <= 0 || !pido.length && mas >= 0) no("Los dos tenéis que dar algo");
    if (mas > p.din) no("No te llega");
    if (-mas > S.J[o].din) no("A la otra persona no le llega");
    S.of = S.of.filter((f2) => !(f2.j === j && f2.a === o));
    const f = { id: S.ofn++, j, a: o, doy, pido, mas };
    S.of.push(f);
    di("oferta", { a: o, f });
  } else if (a.k === "retira") {
    const f = S.of.find((x) => x.id === a.id && (x.j === j || x.a === j)) || no("Esa propuesta ya no está");
    S.of = S.of.filter((x) => x !== f);
    di(f.j === j ? "retira" : "rechaza", { f });
  } else if (a.k === "acepta") {
    const f = S.of.find((x2) => x2.id === a.id && x2.a === j) || no("Esa propuesta ya no está");
    if (S.sub) no("Espera a que acabe la subasta");
    if (f.mas > 0 && S.J[f.j].din < f.mas) no("A la otra persona ya no le llega");
    if (f.mas < 0 && p.din < -f.mas) no("No te llega");
    S.of = S.of.filter((x2) => x2 !== f);
    di("trato", { f });
    if (f.mas) {
      entra(f.j, -f.mas, "cambio");
      entra(j, f.mas, "cambio");
    }
    const pasa = (l, q) => {
      let i10 = 0;
      l.forEach((i) => {
        S.C[i].d = q;
        if (S.C[i].h) i10 += hipoteca(i) / 10;
      });
      return Math.round(i10);
    };
    const x = pasa(f.pido, f.j), y = pasa(f.doy, j);
    if (x) paga(f.j, x, "banca", "hipoteca");
    if (y) paga(j, y, "banca", "hipoteca");
  } else if (a.k === "terminar") {
    if (e.j !== j || e.k !== "fin") no("Todavía te queda algo por hacer");
    siguiente();
  } else no("Eso no se puede hacer");
  limpia();
  subasta();
  S.v++;
  ev.forEach((x) => {
    if (CUENTA.includes(x.k)) S.log.push({ ...x, i: ++S.logn });
  });
  S.log = S.log.slice(-120);
  return { S, ev };
}
function acabaTiempo(S0) {
  const S = structuredClone(S0), j = orden(S)[0], e = { k: "gana", j, por: "tiempo" };
  Object.assign(S, { gana: j, sub: null, pend: null, deudas: [], colaSub: [], of: [], v: S.v + 1 });
  S.log = [...S.log, { ...e, i: ++S.logn }].slice(-120);
  return { S, ev: [e] };
}
function vale(S, i, j) {
  const x = CASILLAS[i], g = BARRIOS[x.b].c, m = g.filter((k2) => k2 !== i && deQuien(S, k2) === j).length, falta = g.length - 1 - m;
  let k = 1;
  if (x.k === "calle") k = falta === 0 ? 2.6 : m ? 1.35 : 1.05;
  else if (x.k === "tren") k = [1, 1.3, 1.6, 2][m];
  else k = m ? 1.2 : 0.8;
  const rival = vivos(S).find((q) => q !== j && g.every((c) => c === i || deQuien(S, c) === q));
  if (rival != null && x.k === "calle") k = Math.max(k, 1.6);
  return x.precio * k - (S.C[i]?.h ? hipoteca(i) * 1.1 : 0);
}
var saldoCambio = (S, j, da, recibe, mas) => {
  const T = { ...S, C: structuredClone(S.C) }, o = deQuien(S, recibe[0]) ?? deQuien(S, da[0]);
  const suma = (X, q2) => suyas(X, q2).reduce((t, i) => t + vale(X, i, q2), 0);
  const antes = suma(S, j), q = recibe.length ? deQuien(S, recibe[0]) : null;
  recibe.forEach((i) => {
    T.C[i].d = j;
  });
  da.forEach((i) => {
    T.C[i].d = q ?? -1;
  });
  return suma(T, j) - antes + mas + (o == null ? 0 : 0);
};
function piensa(S, j, rnd = Math.random) {
  const e = espera(S), p = S.J[j];
  const f = !S.sub && S.of.find((x) => x.a === j);
  if (f) {
    const otro = f.j, yoGano = saldoCambio(S, j, f.pido, f.doy, f.mas), leDoyBarrio = f.pido.some((i) => CASILLAS[i].k === "calle" && BARRIOS[CASILLAS[i].b].c.every((c) => c === i || deQuien(S, c) === otro));
    const yoBarrio = f.doy.some((i) => CASILLAS[i].k === "calle" && BARRIOS[CASILLAS[i].b].c.every((c) => c === i || deQuien(S, c) === j));
    const pide = leDoyBarrio && !yoBarrio ? 180 : 10;
    return { k: yoGano >= pide && p.din + f.mas >= 40 ? "acepta" : "retira", id: f.id };
  }
  if (S.sub?.libre ? !S.sub.l.includes(j) || S.sub.de === j : e.j !== j) return null;
  const reserva = Math.min(300, 60 + 25 * vivos(S).filter((q) => q !== j).reduce((t, q) => t + Object.keys(BARRIOS).filter((b) => b < "I" && entero(S, q, b)).length, 0));
  if (e.k === "subasta") {
    const max = Math.min(p.din - 20, vale(S, S.sub.c, j) * (0.75 + 0.35 * ((S.sub.c * 7 + j * 13) % 10 / 10))), q = max - S.sub.alto, n = Math.floor(S.sub.alto / 10) * 10 + (q > 130 ? 50 : q > 60 ? 20 : 10);
    return n <= max ? { k: "puja", n } : { k: "fuera" };
  }
  if (e.k === "deuda") {
    if (p.din >= S.deudas[0].n) return { k: "pagar" };
    if (juntable(S, j) < S.deudas[0].n) return { k: "rendirse" };
    const m = suyas(S, j), h = m.filter((i) => !pegas(S, j, i, "hipoteca")).sort((a, b) => vale(S, a, j) / CASILLAS[a].precio - vale(S, b, j) / CASILLAS[b].precio || CASILLAS[a].precio - CASILLAS[b].precio)[0];
    if (h != null && !entero(S, j, CASILLAS[h].b)) return { k: "hipoteca", c: h };
    const v = m.filter((i) => !pegas(S, j, i, "vender")).sort((a, b) => a - b)[0];
    return v != null ? { k: "vender", c: v } : h != null ? { k: "hipoteca", c: h } : { k: "rendirse" };
  }
  if (e.k === "comprar") {
    const n = CASILLAS[S.pend].precio;
    return { k: p.din - n >= (vale(S, S.pend, j) > n * 1.5 ? 0 : 40) ? "comprar" : "subastar" };
  }
  const obra = suyas(S, j).filter((i) => !pegas(S, j, i, "casa") && p.din - BARRIOS[CASILLAS[i].b].casa >= reserva).sort((a, b) => (S.C[a].c >= 3) - (S.C[b].c >= 3) || b - a)[0];
  if (obra != null) return { k: "casa", c: obra };
  const lev = suyas(S, j).filter((i) => S.C[i].h && p.din - levantar(i) >= reserva + 150).sort((a, b) => vale(S, b, j) - vale(S, a, j))[0];
  if (lev != null) return { k: "levanta", c: lev };
  if (e.k === "fin" && rnd() < 0.3) {
    const o = propone(S, j, rnd);
    if (o) return o;
  }
  if (e.k === "tirar") {
    if (p.carcel) {
      const libres = 28 - Object.keys(S.C).length;
      if (p.pases.length) return { k: "pase" };
      if (libres > 6 && p.din > 250) return { k: "fianza" };
    }
    return { k: "tirar" };
  }
  return { k: "terminar" };
}
function propone(S, j, rnd = Math.random) {
  const l = [];
  for (const b of "ABCDEFGH") {
    const g = BARRIOS[b].c, falta = g.filter((i) => deQuien(S, i) !== j);
    if (falta.length !== 1 || deQuien(S, falta[0]) == null || pegas(S, deQuien(S, falta[0]), falta[0], "cambio")) continue;
    const c = falta[0], o = deQuien(S, c), saldo = S.J[j].din - 80;
    for (const d of [null, ...suyas(S, j).filter((i) => CASILLAS[i].b !== b && !pegas(S, j, i, "cambio") && !entero(S, j, CASILLAS[i].b))]) {
      const doy = d == null ? [] : [d], quiere = -saldoCambio(S, o, [c], doy, 0) + 190, mas = Math.ceil(quiere / 10) * 10, m = d != null && mas < 0 ? 0 : Math.max(d == null ? 10 : 0, mas);
      if (m <= saldo && saldoCambio(S, j, doy, [c], -m) > 20) l.push({ k: "oferta", a: o, doy, pido: [c], mas: m });
    }
  }
  return l.length ? l[Math.floor(rnd() * l.length)] : null;
}

// src/mono/servidor.js
var PLAZO = { tirar: 40, comprar: 30, fin: 45, deuda: 90, subasta: 12 };
var PUJA = 7;
var DORMIDA = 18e4;
var no2 = (t) => {
  throw new Error(t);
};
function prudente(S, j, k) {
  if (k === "tirar") return { k: "tirar" };
  if (k === "fin") return { k: "terminar" };
  return piensa(S, j);
}
var publica = ({ pilas, mazos, ...S }) => S;
var plazoDe = (k, op, ahora, pasos) => ahora + (PLAZO[k] || 40) * 1e3 * (op.calma ? 2 : 1) + 2500 + Math.min(2e4, pasos * 450);
var paso = (m, S, ev, meta, mazos) => {
  const fin = S.gana != null, { mazos: _, ...s } = S;
  return { estado: fin ? "fin" : "viva", s, pub: publica(S), ev, meta: fin ? { ...meta, plazo: null, pausa: null } : meta, ganan: fin ? orden(S).map((j) => S.J[j].id) : null };
};
function estrena(m, pid, mazos, ahora, rnd = Math.random) {
  if (m.estado !== "sala") no2("Esa partida ya ha empezado");
  if (m.host !== pid) no2("La empieza quien abrió la mesa");
  if (m.gente.length < 2) no2("Hacen falta dos personas");
  const S = nueva({ gente: m.gente, mazos, op: { bote: !!m.op.bote, libre: 1 } }, rnd);
  return paso(m, S, [{ k: "empieza", j: 0 }, { k: "turno", j: 0 }], { plazo: plazoDe("tirar", m.op, ahora, 10), pausa: null, acaba: m.op.min ? ahora + m.op.min * 6e4 : null, auto: {}, faltas: {} });
}
function resuelve(m, pid, a, mazos, ahora, rnd = Math.random) {
  if (m.estado !== "viva") no2("Esa partida no ha empezado");
  let S = { ...m.s, mazos }, ev = [], { plazo, pausa, acaba } = m.meta;
  const auto = { ...m.meta.auto }, faltas = structuredClone(m.meta.faltas || {}), yo = S.J.findIndex((p) => p.id === pid), antes = espera(S), antesSub = S.sub?.c, ident = (j) => S.J[j].id;
  if (yo < 0) no2("No juegas en esta mesa");
  const corre = (j, x) => {
    const ronda = S.ronda, r = jugar(S, j, x, rnd);
    S = r.S;
    ev.push(...r.ev);
    if (acaba && S.gana == null && S.ronda > ronda && ahora >= acaba) {
      const f = acabaTiempo(S);
      S = f.S;
      ev.push(...f.ev);
    }
  };
  const despierta = () => {
    if (pausa) {
      if (acaba) acaba += ahora - pausa;
      pausa = null;
    }
  };
  const martillo = () => corre(vivos(S)[0], { k: "martillo" });
  let nuevo = false;
  if (a.k === "reloj") {
    if (pausa || ahora < plazo - 400) return null;
    if (ahora - plazo > DORMIDA) {
      pausa = plazo;
      ev.push({ k: "pausa", j: yo, solo: true });
    } else if (antes.k === "subasta") martillo();
    else {
      const id = ident(antes.j), f = faltas[id] || { n: 0 };
      if (f.r !== S.ronda) faltas[id] = { n: f.n + 1, r: S.ronda };
      auto[id] = Math.max(auto[id] || 0, (faltas[id] || f).n >= 2 ? 2 : 1);
      ev.push({ k: "tarda", j: antes.j, n: auto[id] });
    }
  } else if (a.k === "pausa") {
    if (pausa) return null;
    pausa = ahora;
    ev.push({ k: "pausa", j: yo });
  } else if (a.k === "sigue") {
    if (!pausa) return null;
    despierta();
    nuevo = true;
    for (const id in auto) if (auto[id] < 3 || +id === pid) {
      delete auto[id];
      delete faltas[id];
    }
    ev.push({ k: "sigue", j: yo });
  } else if (a.k === "vuelvo") {
    if (!auto[pid]) return null;
    delete auto[pid];
    delete faltas[pid];
    if (pausa) {
      despierta();
      nuevo = true;
    }
    ev.push({ k: "vuelve", j: yo });
  } else if (a.k === "deja") {
    auto[pid] = 3;
    ev.push({ k: "seva", j: yo });
  } else {
    if (pausa) no2("La partida está en pausa");
    if (a.k === "martillo") no2("Eso no se puede hacer");
    if (a.k === "puja" && antes.k === "subasta" && ahora > plazo + 600) martillo();
    else {
      const { d: _, ...x } = a;
      corre(yo, x);
    }
    delete auto[pid];
    delete faltas[pid];
    nuevo = antes.j === yo || ev.some((e2) => (e2.k === "trato" || e2.k === "rechaza") && (e2.f.j === antes.j || e2.f.a === antes.j));
  }
  if (!pausa) for (let n = 0; n < 90 && S.gana == null; n++) {
    const v = vivos(S);
    if (v.every((j) => auto[ident(j)] === 3)) {
      const f = acabaTiempo(S);
      S = f.S;
      ev.push(...f.ev);
      break;
    }
    if (v.every((j) => (auto[ident(j)] || 0) >= 2)) {
      pausa = ahora;
      ev.push({ k: "pausa", j: yo, solo: true });
      break;
    }
    if (S.sub) {
      const q2 = S.sub.l.find((j) => (auto[ident(j)] || 0) >= 2 && j !== S.sub.de);
      if (q2 == null) break;
      corre(q2, { k: "fuera" });
      continue;
    }
    const o = v.find((j) => auto[ident(j)] === 3 && S.of.some((f) => f.a === j)), e2 = o != null ? { j: o, k: "oferta" } : espera(S), id = ident(e2.j), q = auto[id];
    if (!q) break;
    let x = q === 3 ? piensa(S, e2.j, rnd) : prudente(S, e2.j, e2.k);
    if (!x || x.k === "oferta") x = { k: e2.k === "tirar" ? "tirar" : "terminar" };
    corre(e2.j, x);
    if (q === 1 && espera(S).j !== e2.j) delete auto[id];
  }
  const e = espera(S);
  if (!pausa && S.gana == null) {
    if (a.k === "puja" && S.sub && S.sub.c === antesSub) plazo = ahora + PUJA * 1e3 * (m.op.calma ? 1.7 : 1) + 500;
    else if (nuevo || e.j !== antes.j || e.k !== antes.k || S.sub?.c !== antesSub || a.k === "reloj") plazo = plazoDe(e.k, m.op, ahora, ev.length);
  }
  return paso(m, S, ev, { plazo, pausa, acaba, auto, faltas });
}
export {
  PLAZO,
  PUJA,
  estrena,
  resuelve
};
