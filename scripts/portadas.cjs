// Genera src/assets/portadas/<juego>.webp (fondo) y <juego>-gente.webp (personajes, fondo transparente) a partir de la
// portada de cada juego, para la portada del día. A mano, con la app en marcha (npx vite --port 5199):
//   node scripts/portadas.cjs [juego…]
const { chromium } = require('playwright')
const { mkdirSync, writeFileSync } = require('node:fs')
const path = require('node:path')
// «malo» no está: su portada sale de su propio escenario en 3D, con scripts/portada-malo.cjs
const GAMES = ['bombero', 'memoria', 'paritorio', 'equipaje', 'amor', 'psico', 'plaza', 'leo', 'jefe', 'portero', 'embolio', 'dosis', 'uvas', 'paula', 'arbol', 'laberinto', 'racha', 'cabalgata', 'mario', 'mabel']
const THEME = { memoria: { cardBack: 'pharmacy' } }
const dir = path.join(__dirname, '../src/assets/portadas'); mkdirSync(dir, { recursive: true })
;(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 760 }, deviceScaleFactor: 2 })
  const webp = (png, w, h, q) => p.evaluate(async ([src, w, h, q]) => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(i, 0, 0, w, h); return c.toDataURL('image/webp', q).split(',')[1] }, ['data:image/png;base64,' + png.toString('base64'), w, h, q])
  for (const g of process.argv.length > 2 ? process.argv.slice(2) : GAMES) {
    await p.goto(`http://localhost:5199/?demo=${g}&theme=${encodeURIComponent(JSON.stringify(THEME[g] || {}))}`)
    await p.waitForSelector('.cv-title, .dm-menu'); if (await p.$('.dm-menu')) await p.click('.dm-menu .btn.primary') // los que tienen ensayo por partes
    await p.waitForSelector('.cv-title'); await p.waitForTimeout(900)
    const only = (sel) => p.addStyleTag({ content: `*{animation:none!important;transition:none!important} .cover *{visibility:hidden!important} .cover ${sel}{visibility:visible!important} .cv-stage::after{display:none!important} .cv-bg{transform:none!important}` })
    const st = await only('.cv-bg'); await p.waitForTimeout(150)
    writeFileSync(path.join(dir, g + '.webp'), Buffer.from(await webp(await p.screenshot({ clip: { x: 0, y: 40, width: 390, height: 720 } }), 624, 1152, 0.74), 'base64'))
    await st.evaluate((e) => e.remove())
    if (await p.$('.cv-hero')) {
      await only('.cv-hero img'); await p.addStyleTag({ content: 'html,body,#root,.playing,.playing-bar,.cover{background:transparent!important;color:transparent!important;box-shadow:none!important} body::before,body::after,#root::before,#root::after{display:none!important} body,html{background-image:none!important}' }); await p.waitForTimeout(150)
      const r = await p.locator('.cv-cast').boundingBox()
      const png = await p.screenshot({ omitBackground: true, clip: { x: 0, y: r.y - 26, width: 390, height: r.height + 26 } })
      writeFileSync(path.join(dir, g + '-gente.webp'), Buffer.from(await webp(png, 780, Math.round((r.height + 26) * 2), 0.82), 'base64'))
    }
    console.log(g)
  }
  await b.close()
})()
