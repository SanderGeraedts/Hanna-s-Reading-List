// Renders the creatures' still pictures (T-0030 Design §1) from the real models into
// public/creatures/: {species}-{stage}[-shiny].webp (120) and egg-{tier}.webp (6), 192 × 192.
// Dev only: `pnpm run render:creatures`. Run it again after a model, palette or stage changes;
// src/components/creatures/stills.test.ts fails when a picture is missing.
// With `-- --shop` it renders only the shop's pictures (T-0031) into public/creatures/shop/:
// every item but the eggs, 192 × 192, and the habitats and the Cosy den, 320 × 200.
// With `-- --sheep` it renders only the toy sheep (T-0276) into public/creatures/sheep/: 30 pictures,
// 256 × 256. Raise SHEEP_VERSION (src/components/sheep) with them.
//
// It starts a bare Vite server (no app, no Netlify, no environment) for scripts/creature-stills/,
// opens it in headless Chrome with software WebGL and writes what the page renders.
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { chromium } from 'playwright'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const shop = process.argv.includes('--shop')
const sheep = process.argv.includes('--sheep')
// `-- --outfit-sheet <file.png>`: the outfits-on-creatures contact sheet for the UX review (T-0031 §15.7)
const sheetAt = process.argv.indexOf('--outfit-sheet')
const sheetFile = sheetAt > 0 ? process.argv[sheetAt + 1] : null
// `-- --pose-sheet <file.png> [--species red-panda,koala] [--tile 180]`: the four-legged animals'
// poses and outfits for the UX review (T-0148)
const poseAt = process.argv.indexOf('--pose-sheet')
const poseFile = poseAt > 0 ? process.argv[poseAt + 1] : null
const out = join(root, 'public', 'creatures')
const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']

const server = await createServer({
  root,
  configFile: false,
  logLevel: 'warn',
  resolve: { tsconfigPaths: true },
  server: { host: '127.0.0.1', port: 0, strictPort: false },
})
await server.listen()
const address = server.httpServer.address()
const url = `http://127.0.0.1:${address.port}/scripts/creature-stills/index.html`

let browser
try {
  browser = await chromium.launch({ headless: true, args: ARGS })
} catch {
  // no Playwright browser downloaded: use the installed Chrome
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ARGS })
}
try {
  const page = await browser.newPage()
  page.on('pageerror', (e) => console.error('page error:', e.message))
  await page.goto(url)
  await page.waitForFunction(() => window.ready === true, null, { timeout: 120_000 })
  if (sheetFile) {
    const sheet = await page.evaluate(() => window.renderOutfitSheet())
    writeFileSync(sheetFile, Buffer.from(sheet.url.slice('data:image/png;base64,'.length), 'base64'))
    console.log(`wrote the outfit sheet to ${sheetFile}: rows ${sheet.rows.join(', ')}; columns ${sheet.cols.join(', ')}`)
  }
  if (poseFile) {
    const tileAt = process.argv.indexOf('--tile')
    const speciesAt = process.argv.indexOf('--species')
    const only = speciesAt > 0 ? process.argv[speciesAt + 1].split(',') : undefined
    const sheet = await page.evaluate(([t, s]) => window.renderPoseSheet(t, s), [tileAt > 0 ? Number(process.argv[tileAt + 1]) : undefined, only])
    writeFileSync(poseFile, Buffer.from(sheet.url.slice('data:image/png;base64,'.length), 'base64'))
    console.log(`wrote the pose sheet to ${poseFile}: rows ${sheet.rows.join(', ')}`)
  }
  const files = sheetFile || poseFile ? {} : await page.evaluate((what) => window[what](), sheep ? 'renderSheep' : shop ? 'renderShop' : 'renderAll')
  // the shop's names carry their own folder; the sheep's don't
  const folder = sheep ? join(out, 'sheep') : out
  mkdirSync(join(out, 'shop'), { recursive: true })
  mkdirSync(folder, { recursive: true })
  let bytes = 0
  for (const [name, data] of Object.entries(files)) {
    if (!data.startsWith('data:image/webp;base64,')) throw new Error(`${name}: the browser did not make a WebP`)
    const buf = Buffer.from(data.slice('data:image/webp;base64,'.length), 'base64')
    bytes += buf.length
    writeFileSync(join(folder, name), buf)
  }
  console.log(`wrote ${Object.keys(files).length} pictures to public/creatures${sheep ? '/sheep' : shop ? '/shop' : ''} (${Math.round(bytes / 1024)} KB)`)
} finally {
  await browser.close()
  await server.close()
}
