import { createHash } from 'node:crypto'
import { readFileSync, statSync } from 'node:fs'
import { inflateRawSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import type { SquareSheet } from '../blanket/loadArt'
import { artAt } from '../blanket/loadArt'
import { LINEAR_OF } from '../blanket/paintSquare'
import type { YarnArt } from '../blanket/yarnArt'
import { CREAM, contrast, step } from '../blanket/yarnColours'
import { NIGHT_ART } from './nightArt'
import sample from './nightArt.sample.json'
import type { QuiltSquareJob } from './paintQuilt'
import { QUILT_LAY, paintMonth } from './paintQuilt'
import type { Quilt } from './quilt'
import { quiltJob, quiltKey } from './quiltJob'
import type { QuiltSheepKind } from './quiltYarn'
import { PATCH, PICTURE_AT, PLAIN_SHADE, PLAIN_WIDE, RARE_WIDE, SHEEP_YARN, STRIP_SHADE, sheepSpots } from './quiltYarn'

/** The crocheted sheep quilt (T-0302): D-0163's rule for the rare sheep, on the colours and on painted squares. */

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))

const RARE = (Object.keys(SHEEP_YARN) as QuiltSheepKind[]).filter((k) => k !== 'white')

describe('a rare sheep stands out on every month (D-0163)', () => {
  it('has a kind to check for each of hers, and the pink one that is only a test', () => {
    expect(RARE.sort()).toEqual(['black', 'lilac', 'pink', 'pyjamas', 'starry'])
    expect(PATCH).toHaveLength(12)
  })

  it.each(RARE)('%s: its darkest large part has at least 3 contrast with every square and with plain wool', (kind) => {
    const { wool, edge } = SHEEP_YARN[kind]
    // light wool needs a dark edge; a gold edge is there beside wool that is dark enough itself
    const dark = edge && contrast(edge, '#000000') < contrast(wool, '#000000') ? edge : wool
    for (const [m, patch] of PATCH.entries()) expect(contrast(dark, patch), `month ${m + 1}`).toBeGreaterThanOrEqual(3)
    expect(contrast(dark, SHEEP_YARN.white.wool)).toBeGreaterThanOrEqual(3)
    if (edge) expect(contrast(edge, wool), 'edge to wool').toBeGreaterThanOrEqual(3)
  })

  it.each(RARE)('%s: still at least 3 under the shade of the plain quilt', (kind) => {
    const under = (hex: string) => '#' + channels(hex).map((v) => Math.round(v * (1 - PLAIN_SHADE)).toString(16).padStart(2, '0')).join('')
    const { wool, edge } = SHEEP_YARN[kind]
    const dark = edge && contrast(edge, '#000000') < contrast(wool, '#000000') ? edge : wool
    for (const [m, patch] of PATCH.entries()) expect(contrast(under(dark), under(patch)), `month ${m + 1}`).toBeGreaterThanOrEqual(3)
    expect(contrast(under(dark), under(SHEEP_YARN.white.wool))).toBeGreaterThanOrEqual(3)
  })

  it('and a plain sheep never has an edge', () => {
    expect(SHEEP_YARN.white).not.toHaveProperty('edge')
    expect(RARE.filter((k) => !SHEEP_YARN[k].edge)).toEqual(['black'])
  })
})

/** The square and the sheep of the artwork itself, at 160 spots a square: a test can't open a WebP. */
function sampleSheet(): SquareSheet<string> {
  const bytes = new Uint8Array(inflateRawSync(Buffer.from(sample.bytes, 'base64')))
  const read = (name: string): YarnArt => {
    const [w, from] = (sample.at as unknown as Record<string, [number, number]>)[name]
    const plane = (i: number) => bytes.slice(from + i * w * w, from + (i + 1) * w * w)
    return { w, h: w, light: plane(0), odd: plane(1), cover: plane(2) }
  }
  const shapes: SquareSheet<string>['shapes'] = {}
  for (const name of Object.keys(sample.at)) if (name !== 'square' && !name.endsWith('-shade')) shapes[name] = { art: read(name), shade: `${name}-shade` in sample.at ? read(`${name}-shade`) : undefined }
  // the months' pictures aren't in it: an empty one leaves the cells as they are
  const none: YarnArt = { w: 2, h: 2, light: new Uint8Array(4), odd: new Uint8Array(4), cover: new Uint8Array(4) }
  for (const name of ['winter', 'heart', 'tulip', 'drop', 'spring', 'summer', 'berry', 'seeds', 'shell', 'apple', 'pumpkin', 'autumn', 'trunk', 'fir']) shapes[name] = { art: none }
  const rim = { ...none }
  return { side: sample.side, rim: 0, pad: 0, square: read('square'), rims: { top: rim, bottom: rim, left: rim, right: rim }, shapes, lay: QUILT_LAY }
}

/** The average of a sheep's cell, in Lab. */
function cell(px: Uint32Array, n: number, at: { x: number; y: number }): number[] {
  const sum = [0, 0, 0]
  let all = 0
  for (let y = Math.round((at.y - 0.0715) * n); y < Math.round((at.y + 0.0715) * n); y++)
    for (let x = Math.round((at.x - 0.0725) * n); x < Math.round((at.x + 0.0725) * n); x++, all++) for (let c = 0; c < 3; c++) sum[c] += LINEAR_OF[(px[y * n + x] >> (8 * c)) & 255]
  const [r, g, b] = sum.map((v) => v / all)
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116)
  const [x, y, z] = [(0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505, 0.2126 * r + 0.7152 * g + 0.0722 * b, (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089].map(f)
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)]
}

describe('painted', () => {
  it('is checked on the artwork that ships', () => {
    // render it again (node scripts/render-blanket.mjs night) and both are written
    expect(sample.art).toBe(NIGHT_ART)
  })

  // the scene at 1280, the album at 320 and at 390 on a plain screen, the album at 1280
  it.each([49, 67, 77, 160])('every rare sheep differs at least 12 from a plain one at %i px a square, in all twelve months', async (px) => {
    const art = await artAt(sampleSheet(), px, () => {})
    // the same cell, once with a plain sheep and once with the rare one
    const spot = 14
    const square = (month: number, kind: QuiltSheepKind): QuiltSquareJob => ({ month, sheep: Array.from({ length: 31 }, (_, i) => ({ kind: i === spot ? kind : 'white', tilt: i % 3 })) })
    const at = sheepSpots(31)[spot]
    let least = Infinity
    for (let month = 1; month <= 12; month++) {
      const plain = cell(await paintMonth(art, square(month, 'white'), px < 100), px, at)
      for (const kind of RARE) {
        const rare = cell(await paintMonth(art, square(month, kind), px < 100), px, at)
        const apart = Math.hypot(...rare.map((v, i) => v - plain[i]))
        expect(apart, `${kind} in month ${month}`).toBeGreaterThanOrEqual(12)
        least = Math.min(least, apart)
      }
    }
  })
})

describe('the plain quilt is as light as the yarn that comes over it', () => {
  /** The average of a painted square inside its joins; on the grass with the moonlight of paintQuilt.ts. */
  const painted = (px: Uint32Array, n: number, moon = [255, 255, 255]) => {
    const sum = [0, 0, 0]
    const [from, to] = [Math.round(0.06 * n), Math.round(0.94 * n)]
    for (let y = from; y < to; y++) for (let x = from; x < to; x++) for (let c = 0; c < 3; c++) sum[c] += (px[y * n + x] >> (8 * c)) & 255
    return sum.map((v, c) => ((v / (to - from) ** 2) * moon[c]) / 255)
  }
  const MOON = [236, 238, 248]
  const shaded = (rgb: number[], shade: number) => rgb.map((v) => v * (1 - shade))

  it.each([[49, MOON], [66, MOON], [160, undefined]] as const)('within 15 in each channel, every month, at %i px a square', async (px, moon) => {
    const art = await artAt(sampleSheet(), px, () => {})
    // 27 plain sheep as the plain quilt draws them, ovals of 1 to 0.74
    const part = (27 * Math.PI * (PLAIN_WIDE / 2) * PLAIN_WIDE * 0.37) / 0.88 ** 2
    const wool = channels(SHEEP_YARN.white.wool)
    for (const [m, patch] of PATCH.entries()) {
      const yarn = painted(await paintMonth(art, { month: m + 1, sheep: Array.from({ length: 27 }, (_, i) => ({ kind: 'white', tilt: i % 3 })) }, px < 100), px, moon && [...moon])
      const plain = shaded(channels(patch).map((v, c) => v * (1 - part) + wool[c] * part), PLAIN_SHADE)
      plain.forEach((v, c) => expect(Math.abs(v - yarn[c]), `month ${m + 1}, channel ${c}`).toBeLessThanOrEqual(15))
    }
  })

  it("and so is January's strip", async () => {
    const art = await artAt(sampleSheet(), 49, () => {})
    const yarn = painted(await paintMonth(art, null, true), 49, MOON)
    shaded(channels(step(CREAM, 0, -0.06)), STRIP_SHADE).forEach((v, c) => expect(Math.abs(v - yarn[c]), `channel ${c}`).toBeLessThanOrEqual(15))
  })
})

describe('where the sheep stand', () => {
  it('keeps 31 of them on the square, clear of the picture, of the cream edge and of each other', () => {
    const spots = sheepSpots(31)
    expect(spots).toHaveLength(31)
    // where the cream join begins, from the artwork's rings
    const edge = 4.8 / 11.02
    const [halfWide, halfHigh] = [PLAIN_WIDE / 2, PLAIN_WIDE * 0.37]
    spots.forEach(({ x, y }, i) => {
      expect(Math.abs(x - 0.5) + halfWide, `sheep ${i + 1}`).toBeLessThanOrEqual(edge)
      expect(Math.abs(y - 0.5) + halfHigh, `sheep ${i + 1}`).toBeLessThanOrEqual(edge)
      // the picture is at most 0.28 wide, round its own middle
      const [dx, dy] = [Math.max(0, x - RARE_WIDE / 2 - PICTURE_AT), Math.max(0, y - halfHigh - PICTURE_AT)]
      expect(Math.max(dx, dy), `sheep ${i + 1}`).toBeGreaterThan(0.1)
      for (const o of spots.slice(i + 1)) expect(Math.abs(o.x - x) >= PLAIN_WIDE || Math.abs(o.y - y) >= 2 * halfHigh).toBe(true)
    })
  })
})

describe('what the painter gets', () => {
  const quilt: Pick<Quilt, 'squares'> = {
    squares: [
      { month: '2026-01', label: 'Jan', sheep: [{ day: '2026-01-03', kind: 'white' }, { day: '2026-01-04', kind: 'lilac' }] },
      { month: '2026-02', label: 'Feb', sheep: [] },
    ],
  }

  it('is one sheep per night, of its own kind, and the months in their order', () => {
    const job = quiltJob(quilt, 77)
    expect(job.squares.map((s) => [s.month, s.sheep.map((x) => x.kind)])).toEqual([[1, ['white', 'lilac']], [2, []]])
    for (const s of job.squares[0].sheep) expect([0, 1, 2]).toContain(s.tilt)
    // the same night always leans the same way
    expect(quiltJob(quilt, 77)).toEqual(job)
  })

  it('and it is painted again only when a night, a kind or a month differs', () => {
    const [jan, feb] = quilt.squares
    const key = quiltKey(quilt)
    expect(quiltKey({ squares: [{ ...jan, sheep: [...jan.sheep] }, feb] })).toBe(key)
    for (const squares of [[jan], [jan, { ...feb, month: '2026-03' }], [{ ...jan, sheep: jan.sheep.slice(1) }, feb], [{ ...jan, sheep: [jan.sheep[0], { ...jan.sheep[1], kind: 'black' as const }] }, feb], [{ ...jan, month: '2025-01' }, feb]]) expect(quiltKey({ squares })).not.toBe(key)
  })
})

describe('the files', () => {
  const file = (name: string) => `public/blanket/${name}.webp`
  it('are at most 130 kB together', () => {
    expect(statSync(file('night-light')).size + statSync(file('night-where')).size).toBeLessThanOrEqual(130_000)
  })

  it("leave the blanket's own as they were before the quilt", () => {
    const now = Object.fromEntries(['basket', 'hook', 'large-light', 'large-where', 'small-light', 'small-where'].map((n) => [n, createHash('sha256').update(readFileSync(file(n))).digest('hex').slice(0, 16)]))
    // a new render of the blanket itself gives new ones: then write those here
    expect(now).toEqual({
      basket: '54f1339c306b7e57',
      hook: 'e74eff529f585d5b',
      'large-light': 'bdd90a98f083f1ba',
      'large-where': '8fea6ea177692e3d',
      'small-light': '0feac00bdce7462a',
      'small-where': 'c5b0b9db01c0a6a8',
    })
  })

  it('and the cream of the joins is the blanket’s', () => expect(CREAM).toBe('#efe4cd'))
})
