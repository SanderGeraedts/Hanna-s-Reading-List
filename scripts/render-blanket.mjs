// Renders the shared artwork of the crocheted blanket and the wool basket (T-0293, D-0157) from the
// models in scripts/blanket-art/ into public/blanket/, and writes its measures to
// src/lib/blanket/blanketArt.ts. Dev only: `node scripts/render-blanket.mjs`. Run it again after a model
// changes. Nothing here is per book: the app gives the yarn its colours (src/lib/blanket/).
// `node scripts/render-blanket.mjs night` renders only the yarn of the Night page's sheep quilt (T-0302):
// its own two files and src/lib/night/nightArt.ts. The blanket's stay as they are, and the other way round.
// `node scripts/render-blanket.mjs macaron` renders the crocheted macaron with its faces (T-0303): two pairs
// of files, for the cake stand and for the label, and src/lib/macaron/macaronArt.ts.
import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { deflateRawSync } from 'node:zlib'
import { createServer } from 'vite'
import { chromium } from 'playwright'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'public', 'blanket')
const what = process.argv[2] ?? 'blanket'
// a graphics card makes it in a minute; ANGLE=swiftshader works everywhere, slowly
const ARGS = [`--use-angle=${process.env.ANGLE ?? (process.platform === 'win32' ? 'd3d11' : 'swiftshader')}`, '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']

const server = await createServer({
  root,
  configFile: false,
  logLevel: 'warn',
  cacheDir: 'node_modules/.vite-blanket',
  optimizeDeps: { entries: ['scripts/blanket-art/index.html'], include: ['three', 'three/addons/environments/RoomEnvironment.js'] },
  server: { host: '127.0.0.1', port: 0, strictPort: false, hmr: false, watch: null },
})
await server.listen()
const browser = await chromium.launch({ headless: true, args: ARGS }).catch(() => chromium.launch({ channel: 'chrome', headless: true, args: ARGS }))
try {
  const page = await browser.newPage()
  page.on('pageerror', (e) => console.error('page error:', e.message))
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/scripts/blanket-art/index.html`)
  await page.waitForFunction(() => window.ready === true, null, { timeout: 120_000 })
  mkdirSync(out, { recursive: true })
  const hash = createHash('sha256')
  const sizes = {}
  const write = (files) => {
    for (const [name, url] of Object.entries(files)) {
      if (!url.startsWith('data:image/webp;base64,')) throw new Error(`${name}: the browser did not make a WebP`)
      const b = Buffer.from(url.slice(url.indexOf(',') + 1), 'base64')
      writeFileSync(join(out, `${name}.webp`), b)
      hash.update(name).update(b)
      sizes[name] = b.length
    }
    return hash.digest('hex').slice(0, 10)
  }
  const jobs = { blanket: renderBlanket, night: renderNight, macaron: renderMacaron }
  if (!jobs[what]) throw new Error(`nothing to render called ${what}`)
  await jobs[what]()

  async function renderMacaron() {
    const { files, table, sample } = await page.evaluate(() => window.macaronArtwork({ stand: 0.8, card: 0.75 }))
    const version = write(files)
    writeFileSync(
      join(root, 'src', 'lib', 'macaron', 'macaronArt.ts'),
      `// Written by scripts/render-blanket.mjs macaron. Don't edit it by hand.
import type { Sheet } from '../blanket/blanketArt'

/** Changes with every new render: the pictures are kept for good on her device, so a new one needs a new address. */
export const MACARON_ART = '${version}'

export interface MacaronSheet {
  /** Spots per side of the whole macaron's picture: it can be painted at this size and any smaller one. */
  side: number
  /** Where each piece lies in the files. */
  at: Sheet['at']
  /** Where its top left belongs on the macaron. */
  off: Record<string, readonly [x: number, y: number]>
}

/** For the cake stand, and large for the label. */
export const MACARON_SHEETS: Record<'stand' | 'card', MacaronSheet> = ${JSON.stringify(table)}
`,
    )
    const packed = (s) => deflateRawSync(Buffer.from(s, 'base64'), { level: 9 }).toString('base64')
    writeFileSync(join(root, 'src', 'lib', 'macaron', 'macaronArt.sample.json'), JSON.stringify({ art: version, px: sample.px, stand: packed(sample.stand), card: packed(sample.card) }) + '\n')
    console.log(sizes, { stand: sizes['macaron-stand-light'] + sizes['macaron-stand-where'], card: sizes['macaron-card-light'] + sizes['macaron-card-where'] })
  }

  async function renderNight() {
    const { files, sheet, sample } = await page.evaluate((q) => window.nightArtwork(q), Number(process.env.QUALITY ?? 0.75))
    const version = write(files)
    writeFileSync(
      join(root, 'src', 'lib', 'night', 'nightArt.ts'),
      `// Written by scripts/render-blanket.mjs night. Don't edit it by hand.
import type { Sheet } from '../blanket/blanketArt'

/** Changes with every new render: the pictures are kept for good on her device, so a new one needs a new address. */
export const NIGHT_ART = '${version}'

export const NIGHT_SHEET: Sheet = ${JSON.stringify(sheet)}
`,
    )
    // what the test of the rare sheep paints from (quiltYarn.test.ts)
    const { bytes, ...rest } = sample
    writeFileSync(join(root, 'src', 'lib', 'night', 'nightArt.sample.json'), JSON.stringify({ art: version, ...rest, bytes: deflateRawSync(Buffer.from(bytes, 'base64'), { level: 9 }).toString('base64') }) + '\n')
    console.log(sizes, { together: Object.values(sizes).reduce((s, n) => s + n, 0) })
  }

  async function renderBlanket() {
    const { files, table, counts } = await page.evaluate(() => window.artwork())
    const version = write(files)
    writeFileSync(
      join(root, 'src', 'lib', 'blanket', 'blanketArt.ts'),
      `// Written by scripts/render-blanket.mjs. Don't edit it by hand.

/** Changes with every new render: the pictures are kept for good on her device, so a new one needs a new address. */
export const BLANKET_ART = '${version}'

type Box = readonly [x: number, y: number, w: number, h: number]
export interface Sheet {
  /** Spots per side of one square. */
  side: number
  /** The strip round the square with the outer half of its join. */
  rim: number
  /** What the pieces of the square hold beyond their own edge. */
  pad: number
  at: Record<string, Box>
}

export const SHEETS: Record<'small' | 'large', Sheet> = ${JSON.stringify(table.sheets, null, 2)}

/** Where the basket and the hook stand in the basket's picture (PICTURE in basketFold.ts), in px. */
export const BASKET = ${JSON.stringify(table.basket ?? {}, null, 2)} as const
`,
    )
    writeFileSync(join(root, 'src', 'lib', 'blanket', 'lightCounts.json'), JSON.stringify(counts) + '\n')
    const sum = (part) => Object.entries(sizes).filter(([n]) => n.startsWith('large') === part).reduce((s, [, b]) => s + b, 0)
    console.log(sizes, { small: sum(false), large: sum(true) })
  }
} finally {
  await browser.close()
  await server.close()
}
