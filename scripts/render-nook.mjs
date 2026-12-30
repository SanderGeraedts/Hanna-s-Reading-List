// Renders the reading nook's room and pieces (T-0278, D-0162) from the models in scripts/nook-art/ into
// public/nook/, and writes their places to src/lib/nook/nookArt.ts.
// Dev only: `pnpm run render:nook`. Run it again after a model changes; src/lib/nook/nookArt.test.ts fails
// when a picture is missing, cut off or too heavy.
// `--spot chair` renders just the pieces of one spot again, `--only heart-cushion,views` just those.
//
// Every piece is rendered in the room, in both layouts, by day and by evening, and cut out with its shadow;
// and once by itself, small and whole (`small-*.webp`).
// The same models give the same pictures; NOOK_ART comes from the files, so a new render gives a new address.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { chromium } from 'playwright'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'public', 'nook')
const table = join(root, 'src', 'lib', 'nook', 'nookArt.ts')
const after = (flag) => (process.argv.includes(flag) ? process.argv[process.argv.indexOf(flag) + 1] : undefined)
// a graphics card makes it in a few minutes; ANGLE=swiftshader works everywhere, slowly
const ARGS = [`--use-angle=${process.env.ANGLE ?? (process.platform === 'win32' ? 'd3d11' : 'swiftshader')}`, '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']

const server = await createServer({
  root, configFile: false, logLevel: 'warn', cacheDir: 'node_modules/.vite-nook', resolve: { tsconfigPaths: true },
  optimizeDeps: { entries: ['scripts/nook-art/index.html'], include: ['three', 'three/addons/environments/RoomEnvironment.js', 'three/addons/geometries/RoundedBoxGeometry.js'] },
  server: { host: '127.0.0.1', port: 0, strictPort: false, hmr: false, watch: null },
})
await server.listen()
const url = `http://127.0.0.1:${server.httpServer.address().port}`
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
  await page.goto(`${url}/scripts/nook-art/index.html`)
  await page.waitForFunction(() => window.ready === true, null, { timeout: 120_000 })

  // which pieces: those of one spot, some by name, or everything
  let only = after('--only')?.split(',')
  if (after('--spot')) {
    const { PIECES, SPOTS, pieceSlug, spotOf } = await server.ssrLoadModule('/src/lib/nook.ts')
    only = PIECES.map((_, i) => i).filter((i) => SPOTS[spotOf(i)].id === after('--spot')).map(pieceSlug)
    if (!only.length) throw new Error(`No spot ${after('--spot')}`)
  }
  const want = (name) => !only || only.includes(name)
  mkdirSync(out, { recursive: true })
  mkdirSync(dirname(table), { recursive: true })
  const rooms = {}
  const boxes = {}
  if (only && existsSync(table)) {
    const [, a, , b] = readFileSync(table, 'utf8').split('/* json */')
    Object.assign(rooms, JSON.parse(a))
    Object.assign(boxes, JSON.parse(b))
  }
  const save = (name, u) => {
    if (!u.startsWith('data:image/webp;base64,')) throw new Error(`${name}: the browser did not make a WebP`)
    writeFileSync(join(out, `${name}.webp`), Buffer.from(u.slice(u.indexOf(',') + 1), 'base64'))
  }
  const ids = await page.evaluate(() => window.ids)
  if (want('views')) for (const v of await page.evaluate(() => window.views)) save(`view-${v}`, (await page.evaluate((n) => window.view(n), v)).url)
  // each piece by itself, for the pick window, the sheets and the Basket
  const smalls = await page.evaluate(() => window.smalls)
  for (const id of smalls.filter(want)) save(`small-${id}`, (await page.evaluate((i) => window.small(i), id)).url)
  for (const lay of ['wide', 'tall'])
    for (const light of ['day', 'evening']) {
      const set = `${lay}-${light}`
      if (want('room')) {
        const r = await page.evaluate(([a, b]) => window.room(a, b), [lay, light])
        save(`${set}-room`, r.url)
        rooms[lay] = [r.w, r.h, ...r.hole]
      }
      boxes[set] ??= {}
      for (const id of ids.filter(want)) {
        const p = await page.evaluate((a) => window.piece(...a), [lay, light, id])
        save(`${set}-${id}`, p.url)
        boxes[set][id] = [...p.box, ...p.own]
      }
      for (const id of Object.keys(boxes[set])) if (!ids.includes(id)) delete boxes[set][id]
      console.log(set, 'done')
    }

  // what disappears behind what: the worst of every two spots, back to front (src/lib/nook/pictures.ts)
  const { PIECES, SPOTS, spotOf, pieceSlug } = await server.ssrLoadModule('/src/lib/nook.ts')
  const { ORDER } = await server.ssrLoadModule('/src/lib/nook/pictures.ts')
  const inSpot = (id) => PIECES.map((_, i) => i).filter((i) => SPOTS[spotOf(i)].id === id).map(pieceSlug)
  const hidden = { wide: {}, tall: {} }
  for (const lay of ['wide', 'tall'])
    for (const [i, back] of ORDER.entries())
      for (const front of ORDER.slice(i + 1)) {
        // things lie on a rug
        if (back === 'rug') continue
        const worst = await page.evaluate((a) => window.hidden(...a), [lay, inSpot(back), inSpot(front)])
        if (worst[0] > 0) hidden[lay][`${back} behind ${front}`] = worst
      }

  const files = [...smalls.map((id) => `small-${id}`), ...['spring', 'summer', 'autumn', 'winter'].flatMap((s) => [`view-${s}-day`, `view-${s}-evening`]), ...Object.entries(boxes).flatMap(([set, b]) => ['room', ...Object.keys(b)].map((id) => `${set}-${id}`))].map((f) => `${f}.webp`).sort()
  for (const f of readdirSync(out)) if (!files.includes(f)) rmSync(join(out, f))
  const hash = createHash('sha256')
  let bytes = 0
  for (const f of files) {
    const b = readFileSync(join(out, f))
    bytes += b.length
    hash.update(f).update(b)
  }
  const rows = (o) => Object.keys(o).sort().map((k) => `    ${JSON.stringify(k)}: ${JSON.stringify(o[k])}`).join(',\n')
  writeFileSync(
    table,
    `// Written by scripts/render-nook.mjs (\`pnpm run render:nook\`). Don't edit it by hand.

/** Changes with every new render: the pictures are kept for good on her device, so a new one needs a new address. */
export const NOOK_ART = '${hash.digest('hex').slice(0, 10)}'

/** The room's width and height in px, then the box of the window's glass in it: x, y, width, height. */
export const ROOMS: Record<'wide' | 'tall', number[]> = /* json */${JSON.stringify(rooms)}/* json */

/** Per layout and light: each picture's box in the room, then the box of the thing itself, without its shadow. */
export const BOXES: Record<string, Record<string, number[]>> = /* json */{
${Object.keys(boxes).map((set) => `  ${JSON.stringify(set)}: {\n${rows(boxes[set])}\n  }`).join(',\n')}
}/* json */

/** The most a piece of one spot disappears behind one of another, whatever she chose: the share, and which two. */
export const HIDDEN: Record<'wide' | 'tall', Record<string, [share: number, what: string, behind: string]>> = ${JSON.stringify(hidden, null, 2)}
`,
  )
  console.log(`public/nook holds ${files.length} files, ${Math.round(bytes / 1000)} kB`)
} finally {
  await browser.close()
  await server.close()
}
