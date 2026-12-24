// La cabra del grupo. Para cambiar de animal basta con otro archivo como este (mismo export: { Bicho, Cabeza, nombre, grito, … })
// y ponerlo en src/bichos/index.js: el corral, los cuidados y las trastadas no saben qué animal es.
import * as textos from './cabraTextos'

const INK = '#33211a', LANA = '#fbf1df', LANA_D = '#e2cfb1', MANCHA = '#b0703f', CUERNO = '#c9ad85', CUERNO_D = '#8f7450', PEZ = '#3b2b26'
const O = { stroke: INK, strokeWidth: 3, strokeLinejoin: 'round', strokeLinecap: 'round' }
const T = { ...O, fill: 'none' }
const LUZ = ['#ff5a4d', '#ffc93c', '#5fd38d', '#58b7ff']

// Ojo de cabra: iris ámbar y pupila tumbada. p: párpado (0 abierto, 1 cerrado); mira: hacia dónde
function Ojo({ x, p = 0.3, mira = 0, baja = 0, id }) {
  if (p >= 1) return <path d={`M${x - 14} 88 q14 10 28 0`} {...T} strokeWidth={4} />
  return (
    <g>
      <clipPath id={id}><ellipse cx={x} cy="86" rx="15" ry="16" /></clipPath>
      <ellipse cx={x} cy="86" rx="15" ry="16" fill="#fff7dc" {...O} />
      <g clipPath={`url(#${id})`}>
        <g className="mc-iris"><circle cx={x + mira} cy={87 + baja} r="11.500" fill="#f5b21f" /><rect x={x - 8 + mira} y={83.5 + baja} width="16" height="7" rx="3.500" fill={INK} /><circle cx={x + 4 + mira} cy={82 + baja} r="2.800" fill="#fff" /></g>
        <rect className="mc-parpado" x={x - 17} y={68} width="34" height={34 * p + 2} fill={LANA_D} />
        <path d={`M${x - 16} ${70 + 34 * p} h32`} {...T} />
      </g>
      <ellipse cx={x} cy="86" rx="15" ry="16" {...T} />
    </g>
  )
}

const CARA = {
  chula: { p: [0.4, 0.4], mira: 3, cejas: ['M88 66 L118 62', 'M142 56 Q158 50 172 60'], boca: 'M112 129 Q128 138 152 122' },
  feliz: { p: [0.22, 0.22], mira: 0, cejas: ['M90 60 Q102 52 116 58', 'M144 58 Q158 52 170 60'], boca: 'M108 124 Q130 150 152 124Z', dientes: 1 },
  hambre: { p: [0.12, 0.12], mira: 0, baja: 4, cejas: ['M88 62 L114 54', 'M146 54 L172 62'], boca: 'M112 128 Q130 142 148 128Z', lengua: 1 },
  aburrida: { p: [0.58, 0.58], mira: -4, cejas: ['M88 64 H116', 'M144 64 H172'], boca: 'M116 131 H146' },
  cabreo: { p: [0.3, 0.3], mira: 0, cejas: ['M88 54 L120 70', 'M172 54 L140 70'], boca: 'M112 134 Q130 122 148 134', humo: 1 },
  liandola: { p: [0.18, 0.18], mira: 4, cejas: ['M86 56 L119 68', 'M174 56 L141 68'], boca: 'M104 122 Q130 156 156 122 Q130 130 104 122Z', dientes: 2 },
  turbo: { p: [0, 0], mira: 0, cejas: ['M88 50 Q102 42 116 50', 'M144 50 Q158 42 172 50'], boca: 'M102 124 H158 Q156 142 130 142 Q104 142 102 124Z', dientes: 3 },
  dormida: { p: [1, 1], cejas: ['M90 68 Q102 64 114 68', 'M146 68 Q158 64 170 68'], boca: 'M120 131 Q130 136 140 131' },
}

const Cuerno = ({ flip }) => (
  <g transform={flip ? 'translate(260 0) scale(-1 1)' : undefined}>
    <path d="M116 56 Q112 14 70 4 Q58 2 56 10 Q82 18 86 40 Q88 54 94 62Z" fill={CUERNO} {...O} />
    <path d="M84 12 L75 20 M96 20 L83 30 M106 32 L88 41 M112 45 L91 52" {...T} stroke={CUERNO_D} strokeWidth="2.600" />
  </g>
)

function Cara({ mood, id, sucia, ropa = [] }) {
  const c = CARA[mood] || CARA.chula, gafas = ropa.includes('gafas') && !['dormida', 'turbo', 'liandola'].includes(mood)
  return (
    <g className="mc-cabeza">
      <g className="mc-oreja izq"><path d="M92 74 Q58 56 34 78 Q28 86 38 92 Q64 106 94 94Z" fill={MANCHA} {...O} /><path d="M84 80 Q60 70 44 82 Q62 94 84 88Z" fill="#e59a8c" /></g>
      <g className="mc-oreja der"><path d="M168 74 Q202 56 226 78 L216 82 L224 88 Q198 106 166 94Z" fill={LANA} {...O} /><path d="M176 80 Q198 70 210 80 Q196 94 176 88Z" fill="#e59a8c" /><circle cx="214" cy="96" r="6" fill="none" stroke="#f4b81f" strokeWidth="3.500" /></g>
      <Cuerno /><Cuerno flip />
      {/* luces del árbol enredadas en los cuernos */}
      <path d="M62 8 Q84 38 98 22 Q128 -4 158 26 Q178 40 196 8" fill="none" stroke="#1f6b45" strokeWidth="3" />
      {[[73, 22], [92, 27], [114, 13], [138, 11], [160, 28], [184, 25]].map(([x, y], i) => <path key={x} className="mc-luz" style={{ '--d': `${i * 0.3}s` }} d={`M${x} ${y}c7 5 6 13 0 17c-6-4-7-12 0-17z`} fill={LUZ[i % 4]} stroke={INK} strokeWidth="1.800" />)}
      <path d="M84 80 Q82 46 130 46 Q178 46 176 80 Q176 104 163 120 Q158 150 130 150 Q102 150 97 120 Q84 104 84 80Z" fill={LANA} {...O} />
      <path d="M130 47 Q176 47 174.500 80 Q175 98 166 112 Q146 108 140 88 Q136 66 146 49Z" fill={MANCHA} opacity=".92" />
      <path d="M84 80 Q82 46 130 46 Q178 46 176 80 Q176 104 163 120 Q158 150 130 150 Q102 150 97 120 Q84 104 84 80Z" {...T} />
      {/* perilla y hocico */}
      <path className="mc-perilla" d="M114 146 Q114 168 126 184 Q128 174 133 186 Q146 168 146 146Z" fill={LANA_D} {...O} />
      <path d="M100 124 Q104 106 130 106 Q156 106 160 124 Q158 150 130 150 Q102 150 100 124Z" fill="#f7d9c8" {...O} />
      <path d="M118 115 q4 5 8 1 M134 116 q4 4 8 -1" {...T} strokeWidth="3.500" />
      <g className="mc-boca">
        <path d={c.boca} fill={c.boca.endsWith('Z') ? '#7c2233' : 'none'} {...O} />
        {c.dientes === 1 && <path d="M121 129 h9 v9 h-9z M130 129 h9 v8 h-9z" fill="#fff" stroke={INK} strokeWidth="2" />}
        {c.dientes === 2 && <path d="M110 126 Q130 132 150 126 L144 134 L137 130 L130 137 L123 130 L116 134Z" fill="#fff" stroke={INK} strokeWidth="2" strokeLinejoin="round" />}
        {c.dientes === 3 && <path d="M104 125 H156 L155 132 H105Z M112 125 v7 M121 125 v7 M130 125 v7 M139 125 v7 M148 125 v7" fill="#fff" stroke={INK} strokeWidth="2" />}
        {c.lengua && <path className="mc-lengua" d="M124 135 Q122 154 132 156 Q142 154 139 134Z" fill="#ff8d9c" {...O} strokeWidth="2.500" />}
        {['chula', 'aburrida'].includes(mood) && <g className="mc-paja"><path d="M144 128 Q166 132 184 118" {...T} stroke="#d9a32c" strokeWidth="4" /><path d="M176 122 l12 -10 M178 121 l14 2" {...T} stroke="#d9a32c" strokeWidth="3" /></g>}
      </g>
      {!gafas && <><Ojo x={103} p={c.p[0]} mira={c.mira} baja={c.baja} id={`${id}a`} /><Ojo x={157} p={c.p[1]} mira={c.mira} baja={c.baja} id={`${id}b`} /></>}
      {gafas && <g><path d="M80 74 H180 L176 84 Q172 104 154 104 Q138 104 135 84 H125 Q122 104 106 104 Q88 104 84 84Z" fill="#17131c" {...O} /><path d="M92 82 l12 0 -9 13z M144 82 l12 0 -9 13z" fill="#6d7fd0" opacity=".8" /></g>}
      <g className="mc-cejas" fill="none" stroke={INK} strokeWidth="6.500" strokeLinecap="round"><path d={c.cejas[0]} /><path d={c.cejas[1]} /></g>
      {/* flequillo, o cresta punki */}
      {ropa.includes('cresta')
        ? <path d="M108 58 L102 22 L116 34 L118 4 L130 28 L142 2 L146 32 L160 20 L152 58 Q130 48 108 58Z" fill="#ff3f8e" {...O} />
        : <path className="mc-flequillo" d="M106 56 Q102 40 114 32 Q114 40 121 40 Q124 28 136 26 Q133 36 141 40 Q150 36 152 30 Q158 44 152 56 L143 66 L137 57 L129 71 L122 57 L114 65Z" fill={LANA_D} {...O} />}
      {ropa.includes('aro') && <path d="M123 121 Q122 134 130 134 Q138 134 137 121" fill="none" stroke="#f4b81f" strokeWidth="4" strokeLinecap="round" />}
      {/* gorro de Papá Noel con bocado, colgado de un cuerno */}
      <g className="mc-gorro" transform="translate(196 6) rotate(24)"><path d="M-20 14 Q-18 -14 6 -18 Q34 -16 36 16 Q28 6 20 4 Q22 12 18 16Z" fill="#d6283b" {...O} /><path d="M-24 12 Q-2 6 9 13 Q13 21 9 25 Q-4 18 -24 24 Q-30 18 -24 12Z" fill="#fff" {...O} /><circle cx="36" cy="21" r="8" fill="#fff" {...O} /></g>
      {sucia && <g fill="#7a5230" opacity=".88"><path d="M90 96 q8 -8 15 0 q6 9 -3 14 q-14 4 -12 -14z" /><path d="M150 60 q9 -4 13 4 q2 9 -8 8 q-10 -3 -5 -12z" /><circle cx="112" cy="140" r="5" /></g>}
      {c.humo && <g className="mc-humo" fill="#fff" opacity=".9"><circle cx="92" cy="126" r="7" /><circle cx="80" cy="121" r="10" /><circle cx="168" cy="126" r="7" /><circle cx="180" cy="121" r="10" /></g>}
    </g>
  )
}

// Cuerpo entero, 260×280. ropa: prendas ganadas entre todos
function Bicho({ mood = 'chula', sucia = false, ropa = [], id = 'cb' }) {
  const chupa = ropa.includes('chupa')
  return (
    <svg className={`mc-bicho ${mood}`} viewBox="0 -8 260 288" aria-hidden="true">
      <ellipse cx="130" cy="268" rx="82" ry="9" fill="#000" opacity=".2" />
      <g className="mc-cuerpo">
        <path className="mc-cola" d="M192 186 Q214 178 214 156 Q220 170 230 164 Q230 196 196 206Z" fill={LANA} {...O} />
        {/* patas de detrás */}
        <path d="M84 222 Q78 246 82 260 H104 L106 228Z M156 228 L160 260 H182 Q184 244 176 222Z" fill={LANA_D} {...O} />
        <path d="M81 252 H104 V265 H79 Q78 257 81 252Z M160 252 H182 Q185 258 184 265 H160Z" fill={PEZ} {...O} />
        {/* barriga lanuda */}
        <path d="M80 176 Q66 186 70 200 Q60 212 72 222 Q74 238 90 234 Q100 246 114 238 Q130 248 146 238 Q160 246 170 234 Q186 238 188 222 Q200 212 190 200 Q194 186 180 176 Q174 142 130 142 Q86 142 80 176Z" fill={LANA} {...O} />
        <path d="M160 160 Q188 166 184 194 Q176 210 160 200 Q146 184 160 160Z" fill={MANCHA} opacity=".92" />
        <path d="M84 206 q8 8 16 0 M104 222 q8 8 16 0 M142 220 q8 8 16 0" {...T} stroke={LANA_D} strokeWidth="3.500" />
        {/* pata de delante plantada y la otra encima de un regalo aplastado */}
        <path d="M100 200 Q96 240 99 260 H123 Q126 236 124 200Z" fill={LANA} /><path d="M99 214 Q97 240 99 260 H123 Q126 236 124 214" {...T} /><path d="M98 251 H124 V266 H96 Q95 258 98 251Z" fill={PEZ} {...O} />
        <g className="mc-regalo"><path d="M136 246 L198 240 L202 268 H138Z" fill="#2f72d6" {...O} /><path d="M160 244 L172 243 L174 268 H162Z" fill="#ffd45a" stroke={INK} strokeWidth="2" /><path d="M130 240 Q150 250 164 240 Q182 230 206 236 L205 246 Q184 240 166 250 Q148 258 131 250Z" fill="#4c8dee" {...O} /></g>
        <path d="M140 196 Q138 220 144 236 H168 Q172 216 166 196Z" fill={LANA} /><path d="M140 208 Q140 224 144 236 H168 Q171 222 168 208" {...T} /><path d="M142 228 H170 Q172 236 170 243 Q156 247 142 243 Q140 236 142 228Z" fill={PEZ} {...O} />
        {chupa && <g>
          <path d="M82 174 Q72 192 74 222 Q92 236 118 232 L122 160 Q96 150 82 174Z M178 174 Q188 192 186 222 Q168 236 142 232 L138 160 Q164 150 178 174Z" fill="#24202b" {...O} />
          <path d="M122 158 L102 160 L110 186 L121 176Z M138 158 L158 160 L150 186 L139 176Z" fill="#37313f" {...O} />
          <path d="M82 206 l16 5 M178 206 l-16 5" {...T} stroke="#d9dbe6" />
          {[[90, 172], [96, 166], [104, 163], [170, 172], [164, 166], [156, 163]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.800" fill="#e8eaf4" stroke={INK} strokeWidth="1" />)}
        </g>}
        {sucia && <g fill="#7a5230" opacity=".88"><path d="M92 196 q10 -10 18 0 q8 12 -4 16 q-18 4 -14 -16z" /><path d="M164 214 q8 -8 14 0 q4 10 -6 12 q-12 0 -8 -12z" /><circle cx="122" cy="226" r="6" /></g>}
        {/* collar con cencerro */}
        {ropa.includes('panuelo') ? <path d="M96 150 Q130 172 164 150 L166 160 Q150 170 140 176 L131 200 L120 176 Q104 170 94 160Z" fill="#d6283b" {...O} /> : <path d="M96 152 Q130 174 164 152 L163 162 Q130 184 97 162Z" fill="#d6283b" {...O} />}
        <g className="mc-cencerro"><path d="M160 164 h16 l5 20 h-26z" fill="#f4b81f" {...O} /><circle cx="168" cy="187" r="4" fill={INK} /></g>
      </g>
      <Cara mood={mood} id={id} sucia={sucia} ropa={ropa} />
      {sucia && <g className="mc-moscas" fill={INK}><g><circle cx="58" cy="136" r="3" /><path d="M55 133 q-5 -5 1 -6 M61 133 q5 -5 -1 -6" fill="#fff" stroke={INK} /></g><g><circle cx="206" cy="128" r="3" /><path d="M203 125 q-5 -5 1 -6 M209 125 q5 -5 -1 -6" fill="#fff" stroke={INK} /></g></g>}
      {mood === 'dormida' && <g className="mc-zzz" fill="#fff" stroke={INK} strokeWidth="1.500" fontFamily="Lilita, system-ui" fontSize="30"><text x="186" y="48">Z</text><text x="206" y="24" fontSize="24">z</text></g>}
    </svg>
  )
}
// Solo la cabeza, para la tarjeta de «Hoy» y la cabecera
const Cabeza = ({ mood = 'chula', ropa, sucia, id = 'cc', ...p }) => <svg className={`mc-bicho ${mood}`} viewBox="18 -10 224 198" aria-hidden="true" {...p}><Cara mood={mood} id={id} ropa={ropa} sucia={sucia} /></svg>

export default { Bicho, Cabeza, ...textos }
