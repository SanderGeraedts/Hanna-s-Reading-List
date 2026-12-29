// Renders the garden's pictures (T-0288, D-0154) from the models in scripts/garden-art/ into
// public/garden/, and writes their measures to src/lib/garden/gardenArt.ts.
// Dev only: `pnpm run render:garden`. Run it again after a model changes;
// src/lib/garden/gardenArt.test.ts fails when a picture is missing or too heavy.
// `-- --only rose,oak` renders just those again (a ground is `ground-tall` or `ground-wide`).
//
// A season that looks the same as an earlier one (a pine in spring and summer) shares its file.
// GARDEN_ART is worked out from the files themselves, so a new render gives a new address.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { chromium } from 'playwright'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'public', 'garden')
const table = join(root, 'src', 'lib', 'garden', 'gardenArt.ts')
const SEASONS = ['spring', 'summer', 'autumn', 'winter']
const onlyAt = process.argv.indexOf('--only')
const only = onlyAt > 0 ? process.argv[onlyAt + 1].split(',') : null
// a graphics card makes it in a minute; ANGLE=swiftshader works everywhere, slowly
const ARGS = [`--use-angle=${process.env.ANGLE ?? (process.platform === 'win32' ? 'd3d11' : 'swiftshader')}`, '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']

const read = () => {
  if (!only || !existsSync(table)) return {}
  return JSON.parse(readFileSync(table, 'utf8').split('/* pictures */')[1])
}

const server = await createServer({ root, configFile: false, logLevel: 'warn', resolve: { tsconfigPaths: true }, server: { host: '127.0.0.1', port: 0, strictPort: false, hmr: false, watch: null } })
await server.listen()
const url = `http://127.0.0.1:${server.httpServer.address().port}/scripts/garden-art/index.html`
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
  mkdirSync(out, { recursive: true })
  const pics = read()
  const names = (await page.evaluate(() => window.names)).filter((n) => !only || only.includes(n))
  for (const name of names) {
    const seen = new Map()
    pics[name] = []
    for (const [i, season] of SEASONS.entries()) {
      const pic = await page.evaluate(([n, s]) => window.picture(n, s), [name, season])
      if (!pic) {
        // not in this season (a snowman in July)
        pics[name].push(null)
        rmSync(join(out, `${name}-${season}.webp`), { force: true })
        continue
      }
      if (!pic.url.startsWith('data:image/webp;base64,')) throw new Error(`${name}: the browser did not make a WebP`)
      const file = join(out, `${name}-${season}.webp`)
      const had = seen.get(pic.url)
      if (had === undefined) {
        seen.set(pic.url, i)
        writeFileSync(file, Buffer.from(pic.url.slice(pic.url.indexOf(',') + 1), 'base64'))
      } else rmSync(file, { force: true })
      pics[name].push([had ?? i, pic.w, pic.h, pic.ax, pic.ay])
    }
  }
  const files = new Set(Object.entries(pics).flatMap(([n, l]) => l.flatMap((p) => (p ? [`${n}-${SEASONS[p[0]]}.webp`] : []))))
  for (const f of readdirSync(out)) if (f.endsWith('.webp') && !files.has(f)) rmSync(join(out, f))
  const hash = createHash('sha256')
  let bytes = 0
  for (const f of [...files].sort()) {
    const b = readFileSync(join(out, f))
    bytes += b.length
    hash.update(f).update(b)
  }
  const rows = Object.keys(pics).sort().map((n) => `  ${JSON.stringify(n)}: ${JSON.stringify(pics[n])}`)
  writeFileSync(
    table,
    `// Written by scripts/render-garden.mjs (\`pnpm run render:garden\`). Don't edit it by hand.

/** Changes with every new render: the pictures are kept for good on her device, so a new one needs a new address. */
export const GARDEN_ART = '${hash.digest('hex').slice(0, 10)}'

/**
 * Per name, for spring, summer, autumn and winter: which season's file (0 to 3), its width and height in
 * px, and the point in it that stands on the ground. \`null\`: it isn't there in that season.
 */
export const GARDEN_PICTURES: Record<string, (number[] | null)[]> = /* pictures */{
${rows.join(',\n')}
}/* pictures */
`,
  )
  console.log(`wrote ${names.length} names; public/garden holds ${files.size} files, ${Math.round(bytes / 1024)} kB`)
} finally {
  await browser.close()
  await server.close()
}
