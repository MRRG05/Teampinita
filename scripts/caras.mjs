// Genera src/assets/caras/*.svg: los muñecos del grupo como archivos sueltos para la app (portada, ranking, muro, gala),
// así la app no tiene que cargar los dibujos de los juegos. Se ejecuta a mano cuando cambian: node scripts/caras.mjs
import { build } from 'esbuild'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'

const load = async (file, name) => {
  const out = new URL(`../node_modules/.${name}.mjs`, import.meta.url)
  await build({ entryPoints: [new URL(`../src/games/${file}`, import.meta.url).pathname], bundle: true, format: 'esm', platform: 'node', jsx: 'automatic', external: ['react', 'react-dom', 'react/jsx-runtime', 'react-dom/server'], outfile: out.pathname })
  const m = await import(out.href); rmSync(out); return m
}
const { bustSrc } = await load('paulaArt.jsx', 'caras')
const { emboliomanSVG } = await load('emboliomanArt.js', 'embolio')
const dir = new URL('../src/assets/caras/', import.meta.url)
rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true })
const save = (name, svg) => writeFileSync(new URL(`${name}.svg`, dir), svg.trim() + '\n')

const who = ['mabel', 'cristina', 'antonio', 'claudia', 'esther', 'andrea', 'michel', 'camille', 'mario', 'paula', 'alvarito', 'carmen', 'pablo', 'miguel']
for (const k of who) for (const m of ['idle', 'happy']) save(`${k}-${m}`, decodeURIComponent(bustSrc(k, m).split(',').slice(1).join(',')))
save('embolioman', emboliomanSVG(0, 'normal'))
