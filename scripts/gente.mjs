// Genera public/alumnos/gente.js: los bustos chibi del grupo para los juegos de los alumnos, que son HTML sueltos.
// Se ejecuta a mano cuando cambian los dibujos de paulaArt.jsx: node scripts/gente.mjs
import { build } from 'esbuild'
import { writeFileSync, rmSync } from 'node:fs'

const out = new URL('../node_modules/.gente.mjs', import.meta.url)
await build({ entryPoints: [new URL('../src/games/paulaArt.jsx', import.meta.url).pathname], bundle: true, format: 'esm', platform: 'node', jsx: 'automatic', external: ['react', 'react-dom', 'react/jsx-runtime', 'react-dom/server'], outfile: out.pathname })
const { bustSrc } = await import(out.href)
const who = ['mabel', 'cristina', 'antonio', 'claudia', 'esther', 'andrea', 'michel', 'camille', 'mario', 'paula', 'alvarito', 'carmen', 'pablo', 'miguel']
const all = Object.fromEntries(who.map(k => [k, Object.fromEntries(['idle', 'happy', 'oops'].map(m => [m, bustSrc(k, m)]))]))
writeFileSync(new URL('../public/alumnos/gente.js', import.meta.url), '// Generado con scripts/gente.mjs\nwindow.GENTE=' + JSON.stringify(all) + '\n')
rmSync(out)
