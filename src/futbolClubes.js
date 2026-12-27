import { faceKey } from './caras'
import { EQUIPOS } from './futbol'

// Los clubes de la liga y la copa: uno por persona, que es quien lo capitanea. gama: con dos de la misma, quien visita juega de blanco
const CLUBES = {
  miguel: { name: 'Real Reinicio', abr: 'REI', escudo: '💻', c: '#23283a', c2: '#3dff8f', dibujo: 'banda', p: '#12131c', gama: 'negro' },
  alvarito: { name: 'Rayo Enchufado', abr: 'ENC', escudo: '⚡', c: '#ffcf33', c2: '#12131c', dibujo: 'rayas', p: '#12131c', gama: 'calido' },
  andrea: { name: 'Sporting Vacuna', abr: 'VAC', escudo: '💉', c: '#19b5a5', c2: '#ffffff', dibujo: 'mitad', p: '#ffffff', gama: 'verde' },
  antonio: { name: 'Atlético Manguera', abr: 'MAN', escudo: '🚒', c: '#e0243a', c2: '#ffcf33', dibujo: 'aros', p: '#8d0d20', gama: 'rojo' },
  camille: { name: 'Olympique Cruasán', abr: 'CRU', escudo: '🥐', c: '#2b4fc0', c2: '#ffffff', dibujo: 'banda', p: '#ffffff', gama: 'azul' },
  carmen: { name: 'Recreativo Chancla', abr: 'CHA', escudo: '🏖️', c: '#ff8a2e', c2: '#ffffff', dibujo: 'rayas', p: '#1b6fb5', gama: 'calido' },
  claudia: { name: 'Racing Megáfono', abr: 'MEG', escudo: '📣', c: '#ff5fb0', c2: '#ffffff', dibujo: 'liso', p: '#8a1f5a', gama: 'rojo' },
  cristina: { name: 'Deportivo Biberón', abr: 'BIB', escudo: '👶', c: '#8fd0ff', c2: '#ffffff', dibujo: 'rayas', p: '#ffffff', gama: 'azul' },
  esther: { name: 'Embarque City', abr: 'EMB', escudo: '✈️', c: '#ffffff', c2: '#2563d8', dibujo: 'banda', p: '#2563d8', gama: 'blanco' },
  mabel: { name: 'Real Ibuprofeno', abr: 'IBU', escudo: '💊', c: '#12924f', c2: '#ffffff', dibujo: 'mitad', p: '#0d5a33', gama: 'verde' },
  mario: { name: 'Athletic Trinchera', abr: 'TRI', escudo: '🪖', c: '#6b7a3c', c2: '#343f1c', dibujo: 'aros', p: '#343f1c', gama: 'verde' },
  michel: { name: 'Club Pergamino', abr: 'PER', escudo: '📜', c: '#c79a5b', c2: '#5a2a0a', dibujo: 'rayas', p: '#5a2a0a', gama: 'calido' },
  pablo: { name: 'Inter de Freud', abr: 'FRE', escudo: '🧠', c: '#7a3fc9', c2: '#ffd45a', dibujo: 'banda', p: '#4a2189', gama: 'morado' },
  paula: { name: 'Patio United', abr: 'PAT', escudo: '🍎', c: '#8fe04a', c2: '#c4162c', dibujo: 'aros', p: '#c4162c', gama: 'verde' },
}
// El club número e. clubes: quién capitanea cada uno, del 1 al 14, como lo manda el servidor
// Lo que cada persona ha cambiado del suyo (futbol_club.marca), por su número: nombre, siglas, escudo y camiseta. Lo manda el servidor con cada respuesta
let marcas = {}
export const setMarcas = (m) => { if (m) marcas = m }
export function club(e, clubes, d) {
  const id = clubes?.[e - 1], p = d.gente.find((q) => q.id === id), k = CLUBES[faceKey(p?.name)] || { ...EQUIPOS[(e - 1) % EQUIPOS.length], gama: EQUIPOS[(e - 1) % EQUIPOS.length].fam }
  const m = marcas[id]
  return { ...k, ...(m && { ...m, gama: m.c }), e, id, cap: p?.name.split(' ')[0] || '¿?' }
}
