// Renders the things of the walled garden and of Packing (T-0280, D-0172) from the models in scripts/games-art/ into
// public/games/, and writes their version and sizes to src/lib/gameArt/gameArt.ts. Dev only: `pnpm run render:games`;
// `--only pack-book,walled-f` renders just the pictures whose names begin like that, `--samples 16` makes a quick try.
// `--compare <folder>` renders nothing for the app: it writes a few books in true colours there, to lay beside the painted ones.
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { chromium } from 'playwright'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'public', 'games')
const option = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null)
const only = option('--only')?.split(',')
const compare = option('--compare')
// a graphics card makes it in a minute or two; ANGLE=swiftshader works everywhere, slowly
const ARGS = [`--use-angle=${process.env.ANGLE ?? (process.platform === 'win32' ? 'd3d11' : 'swiftshader')}`, '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']

const server = await createServer({
  root, configFile: false, logLevel: 'warn', cacheDir: 'node_modules/.vite-games', resolve: { tsconfigPaths: true },
  optimizeDeps: { entries: ['scripts/games-art/index.html'], include: ['three', 'three/addons/environments/RoomEnvironment.js', 'three/addons/utils/BufferGeometryUtils.js'] },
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
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/scripts/games-art/index.html?samples=${option('--samples') ?? 64}`)
  await page.waitForFunction(() => window.gamesReady === true, null, { timeout: 120_000 })
  if (compare) {
    mkdirSync(compare, { recursive: true })
    for (const [i, a] of [[4, 1, '#cf7f95'], [2, 4, '#1f2430'], [4, 2, '#f7f3ea'], [1, 4, '#c81e1e', '#3fa7d6']].entries()) {
      const url = await page.evaluate(async ([w, h, colour, accent]) => {
        const { coloursOf } = await import('/src/lib/gameArt/paintBook.ts')
        const hex = ([r, g, b]) => '#' + [r, g, b].map((l) => Math.round((l <= 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055) * 255).toString(16).padStart(2, '0')).join('')
        const c = coloursOf(colour, accent)
        return window.trueBook(w, h, hex(c.cover), hex(c.trim), hex(c.band))
      }, a)
      writeFileSync(join(compare, `true-${i}.png`), bytesOf(url))
    }
  } else {
    const sizes = await page.evaluate(() => window.sizes())
    const jobs = await page.evaluate(async (codes) => (await import('/src/lib/gameArt/names.ts')).gameJobs(codes), Object.keys(sizes))
    mkdirSync(out, { recursive: true })
    for (const [name, job, ...a] of jobs) {
      if (only && !only.some((o) => name.startsWith(o))) continue
      const { url, w, h } = await page.evaluate(([j, x]) => window.games[j](...x), [job, a])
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
      join(root, 'src', 'lib', 'gameArt', 'gameArt.ts'),
      `// Written by scripts/render-games.mjs (\`pnpm run render:games\`). Don't edit it by hand.

/** Changes with every new render: the pictures are kept for good on her device, so a new one needs a new address. */
export const GAMES_ART = '${hash.digest('hex').slice(0, 10)}'

/** How wide and high each of the walled garden's things is in its picture, in the garden's units, and how far down it its feet are (0 to 1). */
export const WALLED_SIZES: Record<string, [w: number, h: number, feet: number]> = {
${Object.entries(sizes).map(([k, v]) => `  ${k}: [${v.join(', ')}],`).join('\n')}
}
`,
    )
    console.log(`public/games holds ${files.length} files, ${Math.round(bytes / 1000)} kB`)
  }
} finally {
  await browser.close()
  await server.close()
}
