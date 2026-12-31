// Lo que paga la máquina: con estos puntos se cobra tantas veces lo apostado. Se cobra solo el escalón más alto.
export const ESCALONES = [{ p: 40000, v: 0.5 }, { p: 80000, v: 1 }, { p: 200000, v: 2 }, { p: 500000, v: 4 }, { p: 1000000, v: 10 }]
export const veces = (p) => ESCALONES.reduce((a, e) => (p >= e.p ? e.v : a), 0)
export const FICHAS = [10, 20, 50], AL_DIA = 10
export const cobro = (p, stake) => Math.round(veces(p) * stake)
export const siguiente = (p) => ESCALONES.find((e) => p < e.p)
export const AL_BOTE = 0.1 // de cada partida, lo que va al bote de la mejor marca del día
