import Reflejos from './Reflejos'
import Memoria from './Memoria'
import Punteria from './Punteria'
import Palabras from './Palabras'
import Mates from './Mates'
import Atrapa from './Atrapa'

export const GAMES = {
  reflejos: { name: 'Reflejos', icon: '⚡', C: Reflejos, unit: 'pts' },
  memoria: { name: 'Memoria', icon: '🧠', C: Memoria, unit: 'pts' },
  punteria: { name: 'Puntería', icon: '🎯', C: Punteria, unit: 'pts' },
  palabras: { name: 'Palabras revueltas', icon: '🔤', C: Palabras, unit: 'pts' },
  mates: { name: 'Mates rápidas', icon: '➗', C: Mates, unit: 'pts' },
  atrapa: { name: 'Atrapa regalos', icon: '🛷', C: Atrapa, unit: 'pts' },
}
