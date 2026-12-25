// Pinta la maqueta del tablero y la deja lista para la app. Con --escenas, el sitio de cada batalla (con --k 9).
// node scripts/tablero/pinta.mjs [--contenido zonas.json] [--zonas burger,pub] [--escenas] [--k 4.6] [--pasadas 96] [--salida carpeta] [--rotulos rotulos.json]
import { build } from 'esbuild'
import { createRequire } from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
import demo from '../../src/zonas/contenidoDemo.js'
import letreros from './rotulos.js'
const { chromium } = createRequire(import.meta.url)('playwright'), A = process.argv.slice(2), op = (n, d) => { const i = A.indexOf('--' + n); return i < 0 ? d : A[i + 1] }
const rotulos = op('rotulos') ? { ...letreros, ...JSON.parse(fs.readFileSync(op('rotulos'), 'utf8')) } : letreros, T = op('contenido') ? JSON.parse(fs.readFileSync(op('contenido'), 'utf8')) : demo, sal = op('salida', '/tmp/tablero'), k = +op('k', 4.6), pasadas = +op('pasadas', 96), sueltas = op('zonas')?.split(',')
fs.mkdirSync(sal, { recursive: true })
const js = (await build({ entryPoints: [new URL('./escena.js', import.meta.url).pathname], bundle: true, write: false, format: 'iife', logLevel: 'error' })).outputFiles[0].text
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const una = async (o, f) => { const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERROR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 600))); await p.setContent('<body></body>'); await p.addScriptTag({ content: js }); const t = Date.now(), u = await p.evaluate((o) => window.pinta(o), { zonas: T.zonas, rotulos, k, pasadas, prueba: A.includes('--prueba'), ...o }); fs.writeFileSync(path.join(sal, f), Buffer.from(u.split(',')[1], 'base64')); console.log(f, `${((Date.now() - t) / 1000).toFixed(1)} s`, await p.evaluate(() => Math.round(window.tri))); await p.close() }
if (A.includes('--escenas')) for (const [zona, z] of T.zonas.entries()) { if (z.base == null && (!sueltas || sueltas.includes(z.d))) await una({ zona, escena: 1, sombra: 2048 }, `e-${z.d}.png`) }
else if (sueltas) for (const d of sueltas) await una({ zona: T.zonas.findIndex((z) => z.d === d), solo: [d], sombra: 1024 }, `z-${d}.png`)
else await una({ sombra: 4096 }, 'tablero.png')
await b.close()
