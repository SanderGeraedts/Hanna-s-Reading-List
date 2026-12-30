// Renders the pictures of the Night scene and of its shelf (T-0304, D-0167) from the models in
// scripts/night-art/ into public/night/, and writes what the page needs to know of them to
// src/lib/night/sceneArt.ts: the places the hill was made for, its colours and the blankets'.
// Dev only: `pnpm run render:night`. Run it again after a model or a place in flockSpots.ts changes;
// src/lib/night/scenePictures.test.ts fails when the places no longer match, or a picture is missing or too heavy.
// `--only hill-phone,moon` renders just the pictures whose names begin like that.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { chromium } from 'playwright'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'public', 'night')
const table = join(root, 'src', 'lib', 'night', 'sceneArt.ts')
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1].split(',') : null
// a graphics card makes it in a minute; ANGLE=swiftshader works everywhere, slowly
const ARGS = [`--use-angle=${process.env.ANGLE ?? (process.platform === 'win32' ? 'd3d11' : 'swiftshader')}`, '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']

const server = await createServer({
  root, configFile: false, logLevel: 'warn', cacheDir: 'node_modules/.vite-night', resolve: { tsconfigPaths: true },
  optimizeDeps: { entries: ['scripts/night-art/index.html'], include: ['three', 'three/addons/environments/RoomEnvironment.js', 'three/addons/geometries/RoundedBoxGeometry.js'] },
  server: { host: '127.0.0.1', port: 0, strictPort: false, hmr: false, watch: null },
})
await server.listen()
let browser
try {
  browser = await chromium.launch({ headless: true, args: ARGS })
} catch {
  // no Playwright browser downloaded: use the installed Chrome
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ARGS })
}
try {
  const { BLANKETS } = await server.ssrLoadModule('/src/lib/night/blankets.ts')
  const page = await browser.newPage()
  page.on('pageerror', (e) => console.error('page error:', e.message))
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/scripts/night-art/index.html`)
  await page.waitForFunction(() => window.nightReady === true, null, { timeout: 120_000 })

  const SEASONS = ['winter', 'spring', 'summer', 'autumn']
  const jobs = [
    ...['wide', 'phone', 'square', 'tall'].flatMap((lay) => SEASONS.map((s) => [`hill-${lay}-${s}`, 'hill', s, lay])),
    ...SEASONS.map((s) => [`tuft-${s}`, 'tuft', s]),
    ...[0, 1, 2].map((i) => [`cloud-${i}`, 'cloud', i]),
    ...Array.from({ length: 30 }, (_, i) => [`moon-${i}`, 'moon', i / 30]),
    ...['star', 'dog', 'sign', 'sleepmoon', 'plank'].map((n) => [n, n]),
    ...BLANKETS.map((c, i) => [`blanket-${i}`, 'blanket', c]),
  ]
  mkdirSync(out, { recursive: true })
  const made = { hills: {}, blankets: [], sizes: {} }
  if (only && existsSync(table)) Object.assign(made, JSON.parse(readFileSync(table, 'utf8').split('/* json */')[1]))
  for (const [name, fn, ...a] of jobs) {
    if (only && !only.some((o) => name.startsWith(o))) continue
    const { url, w, h, at, tones } = await page.evaluate(([f, x]) => {
      const { canvas, ...pic } = window[f](...x)
      return pic
    }, [fn, a])
    if (!url.startsWith('data:image/webp;base64,')) throw new Error(`${name}: the browser did not make a WebP`)
    const file = Buffer.from(url.slice(url.indexOf(',') + 1), 'base64')
    writeFileSync(join(out, `${name}.webp`), file)
    made.sizes[name] = [w, h]
    if (at) (made.hills[a[1]] ??= { tones: {} }).at = at
    if (at) made.hills[a[1]].tones[a[0]] = tones
    if (fn === 'blanket') made.blankets[Number(name.slice(8))] = tones
    console.log(name, `${(file.length / 1000).toFixed(1)} kB`, w, h)
  }

  const files = jobs.map(([n]) => `${n}.webp`).sort()
  for (const f of readdirSync(out)) if (!files.includes(f)) rmSync(join(out, f))
  const hash = createHash('sha256')
  let bytes = 0
  for (const f of files) {
    const b = readFileSync(join(out, f))
    bytes += b.length
    hash.update(f).update(b)
  }
  writeFileSync(
    table,
    `// Written by scripts/render-night.mjs (\`pnpm run render:night\`). Don't edit it by hand.

/** Changes with every new render: the pictures are kept for good on her device, so a new one needs a new address. */
export const NIGHT_ART = '${hash.digest('hex').slice(0, 10)}'

type Tones = [middle: string, darkest: string, lightest: string]
export interface HillArt {
  /** The places it was made for, in the drawing's units; \`from\` is where the picture begins. */
  at: { size: number[]; from: number; top: number; edge: number[]; fence: number[]; stage: number[]; fenceBox: number[]; shellBox: number[] }
  /** Per season the ground's colours where the flock stands. */
  tones: Record<string, Tones>
}

/** The hills per layout, the knitting's colours behind each month's name, and every picture's width and height in px. */
export const SCENE_ART: { hills: Record<string, HillArt>; blankets: Tones[]; sizes: Record<string, number[]> } = /* json */${JSON.stringify(made, null, 2).replace(/\[\s+([^[\]{}]*?)\s+\]/g, (_, x) => `[${x.replace(/\s+/g, ' ')}]`)}/* json */
`,
  )
  console.log(`public/night holds ${files.length} files, ${Math.round(bytes / 1000)} kB`)
} finally {
  await browser.close()
  await server.close()
}
