import cabra from './cabra'
// El animal lo dice la columna «bicho» de la tabla mascota
export const BICHOS = { cabra }
export const bicho = (k) => BICHOS[k] || cabra
