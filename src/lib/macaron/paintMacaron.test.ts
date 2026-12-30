import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { inflateRawSync } from 'node:zlib'
import { beforeAll, describe, expect, it } from 'vitest'
import { plainAt } from '#/components/macarons/MacaronPlain'
import { MOST } from '#/components/macarons/useMacaronYarn'
import { emptyArt } from '../blanket/yarnArt'
import type { YarnArt } from '../blanket/yarnArt'
import { COVERS } from '../macaronDemo'
import { apart, faceOf, macaronColours } from '../macarons'
import type { MacaronFace } from '../macarons'
import { MACARON_ART, MACARON_SHEETS } from './macaronArt'
import sample from './macaronArt.sample.json'
import type { MacaronPieces } from './paintMacaron'
import { macaronAt, paintMacaronWith, piecesOf } from './paintMacaron'

/** The crocheted macaron (T-0303): its files, and the painter, on small made-up artwork: a test can't open a WebP. */

const file = (name: string) => join(process.cwd(), 'public', 'blanket', name)
const FILES = ['macaron-stand-light', 'macaron-stand-where', 'macaron-card-light', 'macaron-card-where']

describe('the artwork', () => {
  it('is the one its measures belong to, and small enough to fetch', () => {
    // render it again (node scripts/render-blanket.mjs macaron) and all are written
    const hash = createHash('sha256')
    for (const name of FILES) hash.update(name).update(readFileSync(file(`${name}.webp`)))
    expect(hash.digest('hex').slice(0, 10)).toBe(MACARON_ART)
    const [light, where, cardLight, cardWhere] = FILES.map((n) => statSync(file(`${n}.webp`)).size)
    expect(light + where).toBeLessThanOrEqual(45_000)
    expect(cardLight + cardWhere).toBeLessThanOrEqual(90_000)
    expect(readdirSync(join(process.cwd(), 'public', 'blanket')).filter((f) => f.startsWith('macaron')).sort()).toEqual(FILES.map((n) => `${n}.webp`).sort())
  })

  it('leaves the files of the blanket and the sheep quilt as they were', () => {
    // the blanket's own six are in quiltYarn.test.ts
    const now = ['night-light', 'night-where'].map((n) => createHash('sha256').update(readFileSync(file(`${n}.webp`))).digest('hex').slice(0, 16))
    expect(now).toEqual(['92a733fd93c70718', 'f8da9887d2f8f248'])
  })

  it('has every piece of every face for both models, inside the macaron’s picture', () => {
    for (const model of ['stand', 'card'] as const) {
      const { side, at, off } = MACARON_SHEETS[model]
      expect(side).toBe(MOST[model])
      for (const eyes of ['open', 'happy', 'closed'] as const)
        for (const glasses of [false, true])
          for (const [name] of piecesOf({ eyes, glasses }, macaronColours({ id: 'x', color: '#3d5f92' })))
            for (const n of [name, `${name}-shade`]) {
              expect(at[n], n).toBeTruthy()
              expect(off[n][0] + at[n][2], n).toBeLessThanOrEqual(side)
              expect(off[n][1] + at[n][3], n).toBeLessThanOrEqual(side)
            }
    }
  })
})

/** A block of yarn with some grain; its first yarn left of `split`, the second right of it. */
function block(w: number, h: number, split = w): YarnArt {
  const a = emptyArt(w, h)
  for (let p = 0; p < w * h; p++) [a.light[p], a.odd[p], a.cover[p]] = [120 + ((p * 7) % 100), p % w < split ? 255 : 0, 255]
  return a
}
const shade = (w: number, h: number, v: number): YarnArt => ({ ...block(w, h), light: new Uint8Array(w * h).fill(v) })
const SIDE = 40
/** Halves at the top, the middle below; each piece in a corner of its own. */
const pieces: MacaronPieces = {
  side: SIDE,
  pieces: {
    macaron: block(30, 30, 15),
    ...Object.fromEntries(['cheeks', 'open', 'happy', 'behind', 'closed', 'glasses'].flatMap((n) => [[n, block(4, 4, n === 'open' || n === 'closed' ? 2 : 4)], [`${n}-shade`, shade(6, 6, 128)]])),
  },
  off: {
    macaron: [5, 5],
    ...Object.fromEntries(['cheeks', 'open', 'happy', 'behind', 'closed', 'glasses'].flatMap((n, i) => { const [x, y] = [7 + (i % 3) * 9, 7 + (i > 2 ? 14 : 0)]; return [[n, [x, y]], [`${n}-shade`, [x - 1, y - 1]]] })),
  },
}
const PLACE = Object.fromEntries(['cheeks', 'open', 'happy', 'behind', 'closed', 'glasses'].map((n) => [n, pieces.off[n]]))

beforeAll(() => {
  globalThis.ImageData ??= class {
    data: Uint8ClampedArray
    constructor(
      public width: number,
      public height: number,
    ) {
      this.data = new Uint8ClampedArray(width * height * 4)
    }
  } as unknown as typeof ImageData
})

const colours = macaronColours({ id: 'x', color: '#3d5f92' })
const paint = (face: MacaronFace, px = SIDE) => paintMacaronWith(macaronAt(pieces, px), { px, colours, face })
/** The average of a few spots, as numbers from 0 to 255. */
const mean = (im: ImageData, x: number, y: number, w: number, h: number) => [0, 1, 2, 3].map((c) => {
  let s = 0
  for (let v = y; v < y + h; v++) for (let u = x; u < x + w; u++) s += im.data[(v * im.width + u) * 4 + c]
  return s / (w * h)
})

describe('the plain macaron is as light as the yarn that comes over it', () => {
  const N = sample.px
  /** The bare macaron of the artwork itself, small. */
  const bare = (model: 'stand' | 'card'): MacaronPieces => {
    const bytes = new Uint8Array(inflateRawSync(Buffer.from(sample[model], 'base64')))
    const plane = (i: number) => bytes.slice(i * N * N, (i + 1) * N * N)
    const none = emptyArt(2, 2)
    return { side: N, off: { macaron: [0, 0], cheeks: [0, 0], 'cheeks-shade': [0, 0], open: [0, 0], 'open-shade': [0, 0] }, pieces: { macaron: { w: N, h: N, light: plane(0), odd: plane(1), cover: plane(2) }, cheeks: none, open: none, 'cheeks-shade': shade(1, 1, 255), 'open-shade': shade(1, 1, 255) } }
  }
  const hex = (rgb: number[]) => '#' + rgb.map((v) => Math.round(Math.min(255, v)).toString(16).padStart(2, '0')).join('')

  it('is checked on the artwork that ships', () => expect(sample.art).toBe(MACARON_ART))

  it.each(['stand', 'card'] as const)('%s, on every cover', async (model) => {
    const art = bare(model)
    const { odd, cover } = art.pieces.macaron
    for (const color of [...COVERS, '#ffffff', '#000000']) {
      const own = macaronColours({ id: 'x', color })
      const im = await paintMacaronWith(macaronAt(art, N), { px: N, colours: own, face: { eyes: 'open', glasses: false } })
      const [yarn, plain] = [[0, 0, 0], [0, 0, 0]]
      let n = 0
      for (let p = 0; p < N * N; p++) {
        if (cover[p] < 255) continue
        const [x, y] = [((p % N) + 0.5) * (216 / N), (Math.floor(p / N) + 0.5) * (216 / N)]
        const part = odd[p] < 128 ? 'middle' : y < 125 ? 'top' : 'bottom'
        const flat = plainAt(part === 'middle' ? own.middle : own.shell, part, x, y)
        n++
        for (let c = 0; c < 3; c++) [yarn[c], plain[c]] = [yarn[c] + im.data[p * 4 + c] ** 2, plain[c] + flat[c] ** 2]
      }
      const [a, b] = [yarn, plain].map((s) => hex(s.map((v) => Math.sqrt(v / n))))
      expect(apart(a, b), `${color}: yarn ${a}, plain ${b}`).toBeLessThanOrEqual(5)
    }
  })
})

describe('painting', () => {
  it('is yarn on nothing: see-through round it, solid inside', async () => {
    const im = await paint({ eyes: 'open', glasses: false })
    expect([im.width, im.height]).toEqual([SIDE, SIDE])
    expect(mean(im, 0, 0, SIDE, 5)[3]).toBe(0)
    expect(mean(im, 5, 5, 30, 30)[3]).toBe(255)
  })

  it('lays only the pieces of this face, each with its shade round it', async () => {
    const eyes: [MacaronFace, string[]][] = [
      [faceOf({}, 'M', false), ['cheeks', 'open']],
      [faceOf({ rating: 5 }, 'M', false), ['cheeks', 'happy']],
      [faceOf({ rating: 5 }, 'XL', false), ['cheeks', 'behind', 'glasses']],
      [faceOf({}, 'XL', false), ['cheeks', 'open', 'glasses']],
      [faceOf({ rating: 5 }, 'XL', true), ['cheeks', 'closed']],
    ]
    for (const [face, want] of eyes) {
      expect(piecesOf(face, colours).map(([n]) => n)).toEqual(want)
      const im = await paint(face)
      const bare = await paintMacaronWith(macaronAt({ ...pieces, pieces: { ...pieces.pieces, cheeks: emptyArt(4, 4), 'cheeks-shade': shade(6, 6, 255) }, off: pieces.off }, SIDE), { px: SIDE, colours, face: { eyes: 'open', glasses: false } })
      for (const [name, [x, y]] of Object.entries(PLACE)) {
        // the shade lies one spot further than the piece itself
        const [now, was] = [mean(im, x - 1, y - 1, 6, 1), mean(bare, x - 1, y - 1, 6, 1)]
        if (name !== 'open') expect(now[2] < was[2] - 20, `${name} with ${want.join()}`).toBe(want.includes(name))
      }
    }
  })

  it('the middle is lighter than the halves, and a sleep read has its moon in its own colour', async () => {
    const im = await paint({ eyes: 'closed', glasses: false })
    expect(mean(im, 28, 15, 6, 4)[1]).toBeGreaterThan(mean(im, 8, 15, 6, 4)[1] + 30)
    const [x, y] = PLACE.closed
    const [thread, moon] = [mean(im, x, y, 2, 4), mean(im, x + 2, y, 2, 4)]
    // gold: far less blue than cream thread
    expect(thread[2] - moon[2]).toBeGreaterThan(40)
  })

  it('at a smaller size every piece stays at its place', async () => {
    const im = await paint({ eyes: 'closed', glasses: false }, 17)
    expect(im.width).toBe(17)
    const k = 17 / SIDE
    const [x, y] = PLACE.closed.map((v) => Math.round(v * k))
    expect(mean(im, x, y, 1, 1)[0]).toBeGreaterThan(mean(im, Math.round(8 * k), Math.round(15 * k), 1, 1)[0] + 40)
    expect(mean(im, 0, 0, 17, 2)[3]).toBe(0)
  })
})
