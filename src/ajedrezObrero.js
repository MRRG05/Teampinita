// La máquina del ajedrez piensa aquí, aparte de la pantalla
import { coloca, elige } from './ajedrezMotor'

onmessage = ({ data: { n, x } }) => postMessage({ n, m: elige(coloca(x.inicio, x.modo, x.jugadas), x.nivel, x.semilla) })
