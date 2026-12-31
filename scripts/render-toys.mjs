// Renders the villagers, the aquarium's fish and finds, and the bookshop's customers (T-0277, D-0170) from
// the models in src/components/toys/ and scripts/toys-art/ into public/toys/, and writes their version to
// src/lib/toys/toyArt.ts. Dev only: `pnpm run render:toys`; `--only owl,castle` renders just the pictures
// whose names begin like that, `--samples 16` makes a quick try. `--beside <file.png>` renders nothing for
// the app: it lays pictures beside the same toys as they move, and says what those cost.
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { chromium } from 'playwright'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'public', 'toys')
const option = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null)
const only = option('--only')?.split(',')
// a graphics card makes it in a minute or two; ANGLE=swiftshader works everywhere, slowly
const ARGS = [`--use-angle=${process.env.ANGLE ?? (process.platform === 'win32' ? 'd3d11' : 'swiftshader')}`, '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']

const server = await createServer({
  root, configFile: false, logLevel: 'warn', cacheDir: 'node_modules/.vite-toys', resolve: { tsconfigPaths: true },
  optimizeDeps: { entries: ['scripts/toys-art/index.html'], include: ['three', 'three/addons/environments/RoomEnvironment.js', 'three/examples/jsm/utils/BufferGeometryUtils.js'] },
  server: { host: '127.0.0.1', port: 0, strictPort: false, hmr: false, watch: null },
})
await server.listen()
// without a Playwright browser of its own: the installed Chrome
const browser = await chromium.launch({ headless: true, args: ARGS }).catch(() => chromium.launch({ channel: 'chrome', headless: true, args: ARGS }))
const bytesOf = (url) => Buffer.from(url.slice(url.indexOf(',') + 1), 'base64')
try {
  const page = await browser.newPage()
  page.on('pageerror', (e) => console.error('page error:', e.message))
  page.on('console', (m) => m.type() === 'error' && console.error(m.text().slice(0, 600)))
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/scripts/toys-art/index.html?samples=${option('--samples') ?? 64}&q=${option('--quality') ?? 0.86}`)
  await page.waitForFunction(() => window.toysReady === true, null, { timeout: 120_000 })
  if (option('--beside')) {
    const kinds = ['clownfish', 'angelfish', 'pufferfish', 'betta', 'goldfish', 'tang', 'lionfish', 'butterflyfish', 'jellyfish', 'seahorse', 'lanternfish', 'ray']
    const animals = ['owl', 'hedgehog', 'mouse', 'seal', 'rabbit', 'badger', 'bear', 'cat', 'fox', 'squirrel']
    const rows = option('--of') === 'villagers' ? [...animals.map((a) => ['villager', a, 0, { wave: true }]), ['villager', 'fox', 1, { coat: '#7f95b5', bothArms: true, hold: '#b85a3a' }]] : kinds.map((x) => ['fish', x, 0])
    const { url, costs } = await page.evaluate((r) => window.beside(r), rows)
    writeFileSync(option('--beside'), bytesOf(url))
    for (const c of costs) console.log(c.toy.padEnd(16), JSON.stringify(c.high), JSON.stringify(c.low), 'off', c.off.join(' / '))
  } else {
    const jobs = await page.evaluate(async () => (await import('/src/lib/toys/pictures.ts')).toyJobs())
    mkdirSync(out, { recursive: true })
    for (const [name, job, ...a] of jobs) {
      if (only && !only.some((o) => name.startsWith(o))) continue
      const { url, w, h } = await page.evaluate(([j, x]) => window.toys[j](...x), [job, a])
      if (!url.startsWith('data:image/webp;base64,')) throw new Error(`${name}: the browser did not make a WebP`)
      writeFileSync(join(out, `${name}.webp`), bytesOf(url))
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
      join(root, 'src', 'lib', 'toys', 'toyArt.ts'),
      `// Written by scripts/render-toys.mjs (\`pnpm run render:toys\`). Don't edit it by hand.

/** Changes with every new render: the pictures are kept for good on her device, so a new one needs a new address. */
export const TOYS_ART = '${hash.digest('hex').slice(0, 10)}'
`,
    )
    console.log(`public/toys holds ${files.length} files, ${Math.round(bytes / 1000)} kB`)
  }
} finally {
  await browser.close()
  await server.close()
}
