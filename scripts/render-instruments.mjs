// Renders the pictures of the instruments (T-0282, D-0171) from the models in scripts/instrument-art/ into
// public/instruments/, and writes what the app needs to know of them to src/lib/music/instrumentArt.ts.
// Dev only: `pnpm run render:instruments`; `--only violin,night-harp` renders just those, `--samples 16` makes a
// quick try. `--look <file.jpg> '<pose as JSON>'` renders nothing for the app: it shows the models before a wall.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { chromium } from 'playwright'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'public', 'instruments')
const table = join(root, 'src', 'lib', 'music', 'instrumentArt.ts')
const option = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null)
const only = option('--only')?.split(',')
const samples = Number(option('--samples') ?? 96)
// a graphics card makes it in a minute; ANGLE=swiftshader works everywhere, slowly
const ARGS = [`--use-angle=${process.env.ANGLE ?? (process.platform === 'win32' ? 'd3d11' : 'swiftshader')}`, '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
/** Dots per unit: sharp on a phone with 3 dots per px, and on a wide screen with 2. */
const PX = { orchestra: 4, night: 4 }

const server = await createServer({
  root, configFile: false, logLevel: 'warn', cacheDir: 'node_modules/.vite-instruments', resolve: { tsconfigPaths: true },
  optimizeDeps: { entries: ['scripts/instrument-art/index.html'], include: ['three', 'three/addons/environments/RoomEnvironment.js', 'three/addons/geometries/RoundedBoxGeometry.js'] },
  server: { host: '127.0.0.1', port: 0, strictPort: false, hmr: false, watch: null },
})
await server.listen()
const browser = await chromium.launch({ headless: true, args: ARGS }).catch(() => chromium.launch({ channel: 'chrome', headless: true, args: ARGS }))
const bytesOf = (url) => Buffer.from(url.slice(url.indexOf(',') + 1), 'base64')
try {
  const page = await browser.newPage()
  page.on('pageerror', (e) => console.error('page error:', e.message))
  page.on('console', (m) => m.type() === 'error' && console.error(m.text().slice(0, 600)))
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/scripts/instrument-art/index.html`)
  await page.waitForFunction(() => window.instrumentsReady === true, null, { timeout: 120_000 })
  if (process.argv.includes('--look')) {
    const at = process.argv.indexOf('--look')
    const looks = process.argv.slice(at + 1)
    for (let i = 0; i + 1 < looks.length; i += 2) writeFileSync(looks[i], bytesOf(await page.evaluate((o) => window.instruments.pose(o), { samples, ...JSON.parse(looks[i + 1]) })))
  } else {
    mkdirSync(out, { recursive: true })
    const made = only && existsSync(table) ? JSON.parse(readFileSync(table, 'utf8').split('/* json */')[1]) : { orchestra: {}, night: {} }
    const names = await page.evaluate(() => ({ orchestra: window.instruments.SET, night: window.instruments.NIGHT }))
    const files = []
    for (const set of ['orchestra', 'night'])
      for (const name of names[set]) {
        const file = set === 'night' ? `night-${name}` : name
        files.push(`${file}.webp`)
        if (only && !only.includes(file)) continue
        const { url, ...rest } = await page.evaluate(([a, b, c, o]) => window.instruments.picture(a, b, c, o), [set, name, PX[set], { samples }])
        if (!url.startsWith('data:image/webp;base64,')) throw new Error(`${file}: the browser did not make a WebP`)
        writeFileSync(join(out, `${file}.webp`), bytesOf(url))
        made[set][name] = rest
        console.log(file, `${(bytesOf(url).length / 1000).toFixed(1)} kB`, rest.box.join(' '), `shape ${rest.shape.length}`)
      }
    for (const f of readdirSync(out)) if (!files.includes(f)) rmSync(join(out, f))
    const hash = createHash('sha256')
    let bytes = 0
    for (const f of files.sort()) {
      const b = readFileSync(join(out, f))
      bytes += b.length
      hash.update(f).update(b)
    }
    writeFileSync(
      table,
      `// Written by scripts/render-instruments.mjs (\`pnpm run render:instruments\`). Don't edit it by hand.
import type { Instrument } from './instruments'
import type { NightInstrumentId } from './nightStage'

/** Changes with every new render: the pictures are kept for good on her device, so a new one needs a new address. */
export const INSTRUMENT_ART_VERSION = '${hash.digest('hex').slice(0, 10)}'

/** An instrument's picture: its place round the middle of its foot (y = 0 is the floor), from where to where it stands on the floor, and the plain shape and colour that stand there first. */
export interface InstrumentArt {
  box: [x: number, y: number, w: number, h: number]
  foot: [from: number, to: number]
  shape: string
  colour: string
}

export const INSTRUMENT_ART: { orchestra: Record<Instrument, InstrumentArt>; night: Record<NightInstrumentId, InstrumentArt> } = /* json */${JSON.stringify(made, null, 1).replace(/\[\s+([^[\]{}]*?)\s+\]/g, (_, x) => `[${x.replace(/\s+/g, ' ')}]`)}/* json */
`,
    )
    console.log(`public/instruments holds ${files.length} files, ${Math.round(bytes / 1000)} kB`)
  }
} finally {
  await browser.close()
  await server.close()
}
