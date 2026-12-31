// Renders the pictures of the Sweet shop (T-0279, D-0169) from the models in scripts/sweets-art/ into
// public/sweets/, and writes what the page needs to know of them to src/lib/sweets/sweetArt.ts.
// Dev only: `pnpm run render:sweets`; `--only wall,day-S` renders just the pictures whose names begin
// like that, `--samples 16` makes a quick try. `--compare <folder>` renders nothing for the app: it
// writes a few jars in true colours there, to lay beside the painted ones.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { chromium } from 'playwright'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'public', 'sweets')
const table = join(root, 'src', 'lib', 'sweets', 'sweetArt.ts')
const option = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null)
const only = option('--only')?.split(',')
const compare = option('--compare')
// a graphics card makes it in a minute or two; ANGLE=swiftshader works everywhere, slowly
const ARGS = [`--use-angle=${process.env.ANGLE ?? (process.platform === 'win32' ? 'd3d11' : 'swiftshader')}`, '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']

/** Dots per unit of a jar: sharp on a phone with 3 dots per px, and on a wide screen with 2. */
const PX = 4
/** The greys a day read's jar is rendered in: a cover's softened colour is never darker than the first (feltOf). */
const LEVELS = [0x3c, 0xff]
/** The most light a spot of it can hold; more is a white highlight anyway. */
const RAW = 1.5
const HEAPS = { day: ['a', 'b', 'c'], sleep: ['a', 'b'] }
const SIZES = ['S', 'M', 'L', 'XL']
const LID = '#2c3566'

const server = await createServer({
  root, configFile: false, logLevel: 'warn', cacheDir: 'node_modules/.vite-sweets', resolve: { tsconfigPaths: true },
  optimizeDeps: { entries: ['scripts/sweets-art/index.html'], include: ['three', 'three/addons/environments/RoomEnvironment.js', 'three/addons/geometries/RoundedBoxGeometry.js', 'three/addons/utils/BufferGeometryUtils.js'] },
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
const bytesOf = (url) => Buffer.from(url.slice(url.indexOf(',') + 1), 'base64')
try {
  const page = await browser.newPage()
  page.on('pageerror', (e) => console.error('page error:', e.message))
  page.on('console', (m) => m.type() === 'error' && console.error(m.text().slice(0, 600)))
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/scripts/sweets-art/index.html?samples=${option('--samples') ?? 96}`)
  await page.waitForFunction(() => window.sweetsReady === true, null, { timeout: 120_000 })
  const make = (fn, ...a) => page.evaluate(([f, x]) => window.sweets[f](...x), [fn, a])

  if (compare) {
    mkdirSync(compare, { recursive: true })
    for (const c of (option('--colours') ?? '#dc7b84,#484440,#ece7df,#8a8a86,#8147b4').split(',')) writeFileSync(join(compare, `true-L-a-${c.slice(1)}.png`), bytesOf(await make('trueJar', 'L', 'a', c, PX)))
  } else {
    const jobs = [
      ...['wall', 'bracket', 'awning', 'sign'].map((n) => [n, n, 2]),
      ...['ends', 'middle'].map((part) => [`plank-${part}`, 'plank', part, 2]),
      ...SIZES.map((s) => [`shadow-${s}`, 'jarShadow', s]),
      ...SIZES.flatMap((s) => HEAPS.day.map((h, i) => [`day-${s}-${i}`, 'dayJar', s, h, LEVELS, PX, RAW])),
      ...SIZES.flatMap((s) => HEAPS.sleep.map((h, i) => [`sleep-${s}-${i}`, 'sleepJar', s, h, LID, PX])),
    ]
    mkdirSync(out, { recursive: true })
    mkdirSync(dirname(table), { recursive: true })
    const made = { twinkles: {} }
    if (only && existsSync(table)) Object.assign(made, JSON.parse(readFileSync(table, 'utf8').split('/* json */')[1]))
    Object.assign(made, await page.evaluate(() => ({ ...window.sizes, frames: Object.fromEntries(Object.keys(window.sizes.JAR).flatMap((s) => [[`day-${s}`, window.frameOf(s, false)], [`sleep-${s}`, window.frameOf(s, true)]])) })))
    Object.assign(made, { PX, LEVELS, RAW, HEAPS: { day: HEAPS.day.length, sleep: HEAPS.sleep.length } })
    for (const [name, fn, ...a] of jobs) {
      if (only && !only.some((o) => name.startsWith(o))) continue
      const { url, w, h, twinkles } = await make(fn, ...a)
      if (!url.startsWith('data:image/webp;base64,')) throw new Error(`${name}: the browser did not make a WebP`)
      writeFileSync(join(out, `${name}.webp`), bytesOf(url))
      if (twinkles) made.twinkles[name] = twinkles
      console.log(name, `${(bytesOf(url).length / 1000).toFixed(1)} kB`, w, h)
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
      `// Written by scripts/render-sweets.mjs (\`pnpm run render:sweets\`). Don't edit it by hand.

/** Changes with every new render: the pictures are kept for good on her device, so a new one needs a new address. */
export const SWEETS_ART = '${hash.digest('hex').slice(0, 10)}'

type Frame = [left: number, right: number, bottom: number, top: number]
/**
 * JAR: width and height per size, in units; frames: what a jar's picture shows round the middle of its foot;
 * SHADOW: how much further its shadow's picture reaches; PX: dots per unit; LEVELS: the greys a day jar is
 * rendered in, one under the other, and RAW: the light its white stands for; HEAPS: how many heaps of
 * sweets a size has; twinkles: where a sleep jar's stars twinkle, in parts of its picture. The shop's pieces (PLANK, BRACKET, AWNING, BOARD) are in half units.
 */
export const SWEET_ART: {
  JAR: Record<string, [w: number, h: number]>
  frames: Record<string, Frame>
  SHADOW: { left: number; right: number; under: number; over: number }
  PLANK: { end: number; out: number; top: number; under: number; middle: number }
  BRACKET: { w: number; h: number }
  AWNING: { stripe: number; h: number }
  BOARD: number
  PX: number
  LEVELS: [dark: number, light: number]
  RAW: number
  HEAPS: { day: number; sleep: number }
  twinkles: Record<string, [x: number, y: number][]>
} = /* json */${JSON.stringify(made, null, 2).replace(/\[\s+([^[\]{}]*?)\s+\]/g, (_, x) => `[${x.replace(/\s+/g, ' ')}]`)}/* json */
`,
    )
    console.log(`public/sweets holds ${files.length} files, ${Math.round(bytes / 1000)} kB`)
  }
} finally {
  await browser.close()
  await server.close()
}
