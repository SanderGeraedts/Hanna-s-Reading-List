import { existsSync, statSync } from 'node:fs'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { BASKET_HIGH, FOLDS, basketRadius, foldMesh, foldOf, layMesh, project } from './basketFold'
import { drapeMesh } from './drape'
import counts from './lightCounts.json'
import { ballsIn } from './paintBasket'
import { bedRows, onBed } from './paintBed'
import { SHAPE_COLOURS, ballTable, lookOf, partsOf } from './paintBook'
import type { LightCount, YarnTable } from './paintSquare'
import { LINEAR_OF, SIDE, mostDarker, paintOf, paintRows, squareArt, strandsAndGaps, yarnTable } from './paintSquare'
import { paintSparkles, sparklesOf } from './sparkles'
import { CORNERS, GRID, endBox, endsAt, endName, paintUnfinished } from './unfinished'
import { warp } from './warp'
import type { YarnArt } from './yarnArt'
import { byteOfLight, emptyArt, resample } from './yarnArt'
import { CREAM, contrast, luminance, yarnColours } from './yarnColours'

beforeAll(() => {
  vi.stubGlobal(
    'ImageData',
    class {
      data: Uint8ClampedArray
      constructor(
        public width: number,
        public height: number,
      ) {
        this.data = new Uint8ClampedArray(width * height * 4)
      }
    },
  )
})

const lab = (y: number) => (y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y)
const at = (t: Float32Array, i: number) => Math.min(1, 0.2126 * t[i * 3] + 0.7152 * t[i * 3 + 1] + 0.0722 * t[i * 3 + 2])

/** The share of the commonest single colour on the screen. */
function flattest({ ready }: YarnTable, count: LightCount): number {
  const by = new Map<number, number>()
  let all = 0
  count.forEach((n, i) => {
    by.set(ready[i], (by.get(ready[i]) ?? 0) + n)
    all += n
  })
  return Math.max(...by.values()) / all
}

/** A made-up square: evenly lit yarn, no holes, the odd ring's share `odd` everywhere. */
function plain(n: number, odd = 255, light = 180): YarnArt {
  const a = emptyArt(n, n)
  a.light.fill(light)
  a.odd.fill(odd)
  a.cover.fill(255)
  return a
}

describe('the yarn of every colour', () => {
  // §2 of docs/task-notes/T-0293.md: strands and gaps at least 1.5 apart, lightness less than 8 from its colour (pale yarn: 14 darker)
  const books: [string, string?][] = [['#d8433f', '#f2b04a'], ['#24396b', '#7fa8dc'], ['#1b1c26', '#8a2f3c'], ['#efc9cf', '#c98fa6'], ['#f0e6d2', '#7f9c86'], ['#000000'], ['#24396b'], ['#2f8f9d'], ['#b8e0d2'], ['#ffffff'], ['#d8433f', '#dc4a44']]
  it.each(['48', '1008'] as const)('has visible stitches and its own lightness at %s px a square', (size) => {
    for (const [color, accent] of books)
      [...yarnColours({ id: 'a', color, accent }).rings, CREAM].forEach((hex, r) => {
        const count = Float32Array.from(counts[size][r + 1]) as LightCount
        const { linear } = yarnTable(hex, count)
        const [strand, gap] = strandsAndGaps(count)
        expect((at(linear, strand) + 0.05) / (at(linear, gap) + 0.05), `${hex} on ring ${r + 1}`).toBeGreaterThanOrEqual(1.5)
        let [sum, all] = [0, 0]
        count.forEach((n, i) => {
          sum += n * lab(at(linear, i))
          all += n
        })
        const own = lab(luminance(hex))
        expect(sum / all - own, `${hex} on ring ${r + 1}`).toBeLessThan(8)
        expect(own - sum / all, `${hex} on ring ${r + 1}`).toBeLessThan(mostDarker(own) + 0.5)
        // a small ring has too few spots at 48 px to count this
        if (size === '1008') expect(flattest(yarnTable(hex, count), count), `${hex} on ring ${r + 1}`).toBeLessThan(0.05)
      })
  })

  it('only pale yarn may be more than 8 darker than its colour, and never more than 14', () => {
    expect([0, 30, 65].map((l) => mostDarker(l) < 8)).toEqual([true, true, true])
    expect(Math.max(...[80, 90, 100].map(mostDarker))).toBe(14)
  })

  it('has strands, not one flat white, in the palest petals, snowflakes and balls of wool', () => {
    const shown = (hex: string, count: LightCount, t: YarnTable, most = 0.05) => {
      expect(flattest(t, count), hex).toBeLessThan(most)
      let [sum, all] = [0, 0]
      count.forEach((n, i) => {
        sum += n * lab(at(t.linear, i))
        all += n
      })
      expect(lab(luminance(hex)) - sum / all, hex).toBeLessThan(15)
    }
    for (const kind of ['spring', 'winter'] as const) {
      const count = Float32Array.from(counts.shapes[kind]) as LightCount
      for (const [hex] of SHAPE_COLOURS[kind]) shown(hex, count, yarnTable(hex, count))
    }
    for (const kind of ['ball', 'ball2', 'ball3'] as const) {
      const count = Float32Array.from(counts.shapes[kind]) as LightCount
      for (const hex of ['#dccdae', '#efc9cf', '#ededed', '#f0e6d2']) shown(hex, count, ballTable(hex, count), 0.055) // a ball is smooth: a little more of it is equally light
      // its shade is warm, not grey
      const { linear } = ballTable('#ededed', count)
      expect(linear[80 * 3]).toBeGreaterThan(linear[80 * 3 + 2] * 1.2)
    }
  })
})

it('finds a table for any colour, with stitches to see', () => {
  const count = Float32Array.from(counts['48'][3]) as LightCount
  const [strand, gap] = strandsAndGaps(count)
  const steps = ['00', '40', '80', 'c0', 'ff']
  for (const r of steps)
    for (const g of steps)
      for (const b of steps) {
        // black itself is made workable before it gets here
        if (luminance(`#${r}${g}${b}`) < 0.004) continue
        const { linear } = yarnTable(`#${r}${g}${b}`, count)
        expect((at(linear, strand) + 0.05) / (at(linear, gap) + 0.05), `${r}${g}${b}`).toBeGreaterThan(1.4)
      }
})

describe('a shape of one yarn', () => {
  it('has colours, also when its other yarn is only there in an unlit spot (the moon on a phone was black)', () => {
    const count = new Float32Array(256)
    count[0] = 0.004
    const { linear, ready } = yarnTable('#f3dc93', count)
    expect([...linear].every(Number.isFinite)).toBe(true)
    expect(ready[200] >>> 24).toBe(255)
  })
})

describe('the artwork', () => {
  it('stays within what may be fetched', () => {
    const size = (...names: string[]) =>
      names.reduce((sum, n) => {
        const file = `public/blanket/${n}.webp`
        expect(existsSync(file), file).toBe(true)
        return sum + statSync(file).size
      }, 0)
    expect(size('small-light', 'small-where', 'basket', 'hook')).toBeLessThan(350 * 1024)
    expect(size('large-light', 'large-where')).toBeLessThan(900 * 1024)
  })

  it('averages light, not bytes, and only that of the yarn', async () => {
    const a = emptyArt(2, 2)
    a.cover.set([255, 255, 0, 0])
    a.light.set([byteOfLight(0.8), byteOfLight(0.2), 255, 255])
    a.odd.set([255, 0, 0, 0])
    const b = await resample(a, { x: 0, y: 0, w: 2, h: 2 }, 1, 1)
    expect(b.cover[0]).toBe(128)
    expect(Math.abs(b.light[0] - byteOfLight(0.5))).toBeLessThanOrEqual(1)
    expect(Math.abs(b.odd[0] - 0.8 * 255)).toBeLessThanOrEqual(2)
  })
})

describe('painting a square', () => {
  const rings: [string, string, string, string] = ['#d8433f', '#2f8f9d', '#24396b', '#f2b04a']
  it('gives every ring its colour, and mixes a border of two rings in linear light', async () => {
    const n = 110
    // one yarn of a kind, evenly lit, so the only colours are those of the rings
    for (const [odd, d, ring] of [[255, 1, 1], [0, 2.3, 2], [255, 3.3, 3], [0, 4.2, 4]]) {
      const art = await squareArt(plain(n, odd), n)
      const paint = paintOf(art, { rings, backing: '#4a3a3b' })
      const out = new Uint32Array(n * n)
      paintRows(out, art, paint)
      expect(out[(n / 2) * n + Math.floor(n / 2 + (d * n) / SIDE)]).toBe(paint.tables[ring].ready[180])
    }
    const art = await squareArt(plain(n, 128), n)
    const paint = paintOf(art, { rings, backing: '#4a3a3b' })
    const out = new Uint32Array(n * n)
    paintRows(out, art, paint)
    const spot = out[(n / 2) * n + n / 2]
    for (let c = 0; c < 3; c++) {
      const half = (paint.tables[1].linear[180 * 3 + c] + paint.tables[2].linear[180 * 3 + c]) / 2
      expect(LINEAR_OF[(spot >> (c * 8)) & 255]).toBeCloseTo(half, 1)
    }
  })

  it('crochets 16 parts: top, left, bottom, right, from the middle out, without cream', async () => {
    const n = GRID
    const art = await squareArt(plain(n), n)
    const paint = paintOf(art, { rings, backing: '#4a3a3b' })
    const ends = Object.fromEntries([1, 2, 3, 4].flatMap((r) => CORNERS.map((c) => [endName(r, c), emptyArt(endBox(r, c).size, endBox(r, c).size)])))
    const there = async (parts: number) => {
      const out = new Uint32Array(n * n)
      await paintUnfinished(out, art, await endsAt(ends, Math.ceil(parts / 4), n), paint, parts)
      const k = Math.round((3.3 * n) / SIDE)
      const m = n / 2
      return [[0, -k], [-k, 0], [0, k], [k, 0]].map(([x, y]) => out[(m + y) * n + m + x] !== 0)
    }
    expect(await there(8)).toEqual([false, false, false, false])
    expect(await there(9)).toEqual([true, false, false, false])
    expect(await there(11)).toEqual([true, true, true, false])
    expect(await there(12)).toEqual([true, true, true, true])
    const out = new Uint32Array(n * n)
    await paintUnfinished(out, art, await endsAt(ends, 4, n), paint, 15)
    expect(partsOf(0)).toBe(1)
    expect(partsOf(0.68)).toBe(11)
    expect(partsOf(1)).toBe(15)
  })

  it('looks the same every time, with sparkles only on rings 3 and 4', () => {
    const s = { id: 'b7', color: '#24396b', season: 'winter' as const, sleepRead: true }
    expect(lookOf(s)).toEqual(lookOf({ ...s }))
    expect(sparklesOf('b7', '#24396b')).toEqual(sparklesOf('b7', '#24396b'))
    for (const id of ['a', 'b', 'c']) {
      const all = sparklesOf(id, '#24396b')
      expect(all).toHaveLength(10)
      for (const p of all) {
        const d = Math.max(Math.abs(p.x - 0.5), Math.abs(p.y - 0.5)) * SIDE
        expect(d).toBeGreaterThan(2.4)
        expect(d).toBeLessThan(4.2)
      }
    }
  })
})

describe('sparkles on pale yarn', () => {
  it.each(['#f0e6d2', '#efc9cf', '#ffffff'])('are white light with a gold edge on %s, nowhere a brown spot', (main) => {
    const n = 340
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(main.slice(i, i + 2), 16))
    const out = new Uint32Array(n * n).fill((0xff000000 | (b << 16) | (g << 8) | r) >>> 0)
    const stars = sparklesOf('b7', main)
    paintSparkles(out, n, stars)
    const hex = (v: number) => `#${[0, 8, 16].map((s) => ((v >> s) & 255).toString(16).padStart(2, '0')).join('')}`
    const painted = [...new Set(out)].map(hex)
    // the old mustard was 0.29 at its darkest
    expect(Math.min(...painted.map(luminance))).toBeGreaterThan(0.55)
    const star = stars[0]
    expect(luminance(hex(out[Math.floor(star.y * n) * n + Math.floor(star.x * n)]))).toBeGreaterThan(0.97)
    // the gold is what makes it show
    expect(Math.max(...painted.map((c) => contrast(c, '#ffffff')))).toBeGreaterThan(1.4)
  })
  it('on dark yarn they are as they were', () => {
    expect(sparklesOf('b7', '#24396b').every((s) => !s.glow && ['#ffffff', '#fff1c4', '#ffe3a0'].includes(s.colour))).toBe(true)
  })
})

describe('the shapes it lies in', () => {
  const drape = { back: [[10, 0], [90, 0]], fold: [[0, 40], [100, 40]], hem: [[0, 80], [100, 80]], radius: 4, wave: 0 } as const
  it('drapes over the edge by six points', () => {
    const m = drapeMesh({ ...drape, back: [...drape.back], fold: [...drape.fold], hem: [...drape.hem] }, 4, 6, 3, 0, 2)
    const last = m.cols * m.rows - 1
    expect([m.x[0], m.y[0]]).toEqual([20, 0])
    expect(m.x[m.cols - 1]).toBeCloseTo(180, 3)
    expect([m.x[last], m.y[last]].map(Math.round)).toEqual([200, 160])
  })

  it('fills the bed from the front at the foot end to the back, then to the left', () => {
    const squares = Array.from({ length: 11 }, (_, i) => ({ id: `${i}` }))
    const at = onBed(squares, 2)
    expect([at(1, 8)?.id, at(1, 0)?.id, at(0, 8)?.id, at(0, 7)?.id, at(0, 6)]).toEqual(['0', '8', '9', '10', undefined])
  })

  it('shows the newest 12 rows of 130 squares, the older ones rolled up', () => {
    const squares = Array.from({ length: 130 }, (_, i) => ({ id: `${i}` }))
    const bed = bedRows(squares)
    expect([bed.rows, bed.rolled, bed.squares[0].id, bed.squares.length]).toEqual([12, true, '27', 103])
    expect(bedRows(squares.slice(0, 108))).toMatchObject({ rows: 12, rolled: false })
    expect(bedRows(squares.slice(0, 43))).toMatchObject({ rows: 5, rolled: false })
  })

  it('folds a square over the basket: part inside and behind the edge, the rest outside in front', () => {
    const m = foldMesh(FOLDS[0], 1)
    const middle = (row: number) => row * m.cols + (m.cols >> 1)
    const top = middle(m.inner)
    expect(m.inner / (m.rows - 1)).toBeGreaterThan(0.44)
    expect(m.inner / (m.rows - 1)).toBeLessThan(0.6)
    expect(m.y[middle(m.rows - 1)]).toBeGreaterThan(m.y[top] + 100)
    expect(m.z[middle(m.rows - 1)]).toBeGreaterThan(m.z[middle(0)])
  })

  it('lays a square just begun further out, so its one side shows outside the edge and still bends over it', () => {
    for (const place of [0, 1, 2]) {
      // its one side is the top one of ring 1: from 0.163 above the middle to the middle
      const begun = foldMesh(foldOf(place, 1), 1)
      const row = (share: number) => Math.round(share * (begun.rows - 1))
      const y = (m: typeof begun, share: number) => m.y[row(share) * m.cols + (m.cols >> 1)]
      expect(begun.inner).toBeLessThan(row(0.36))
      expect(begun.inner).toBeGreaterThan(row(0.25))
      // it hangs down outside, as the old one did not
      expect(y(begun, 0.5) - y(begun, 0.337)).toBeGreaterThan(25)
      expect(y(foldMesh(FOLDS[place], 1), 0.5) - y(foldMesh(FOLDS[place], 1), 0.337)).toBeLessThan(25)
    }
    expect(foldOf(0, 5)).toEqual(FOLDS[0])
  })

  it('lays the waiting squares in the basket: inside the back rim, flat, against a ball of wool', () => {
    const r = basketRadius(BASKET_HIGH) - 0.018
    // the back half of the opening, as a line in the picture
    const rim = Array.from({ length: 181 }, (_, i) => project([Math.sin((i / 90 - 1) * 1.5708) * r, BASKET_HIGH, -Math.cos((i / 90 - 1) * 1.5708) * r]))
    for (const under of [0, 1, 2, 3]) {
      const m = layMesh(under, 1)
      m.x.forEach((x, i) => {
        const back = rim.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a))
        expect(m.y[i], `${under}: ${i}`).toBeGreaterThan(back.y)
      })
      expect(Math.max(...m.x) - Math.min(...m.x)).toBeGreaterThan(1.3 * (Math.max(...m.y) - Math.min(...m.y)))
    }
    const m = layMesh(0, 1)
    for (const books of [0, 1, 2, 6]) {
      const balls = ballsIn(Array(books).fill('#d8433f'), true)
      expect(balls.length).toBe(Math.max(3, books))
      const against = balls.filter((b) => {
        const [p, side] = [project(b.at), project([b.at[0] + b.r, b.at[1], b.at[2]])]
        return m.x.some((x, i) => Math.hypot(x - p.x, m.y[i] - p.y) < side.x - p.x)
      })
      expect(against.length).toBeGreaterThan(0)
    }
    expect(ballsIn(['#d8433f'], false)).toHaveLength(1)
  })

  it('lays a picture over a grid, the nearest on top, and keeps its holes open', async () => {
    const src = new ImageData(4, 4)
    const px = new Uint32Array(src.data.buffer).fill(0xff0000ff)
    for (let i = 0; i < 4; i++) px[i] = 0
    const mesh = { cols: 2, rows: 2, x: Float32Array.of(5, 45, 5, 45), y: Float32Array.of(3, 3, 43, 43), z: new Float32Array(4), light: new Float32Array(4).fill(1) }
    const { image, x, y } = await warp(src, mesh)
    expect([x, y, image.width, image.height]).toEqual([5, 3, 40, 40])
    const spot = (u: number, v: number) => [...image.data.slice((v * 40 + u) * 4, (v * 40 + u) * 4 + 4)]
    expect(spot(20, 2)[3]).toBe(0)
    expect(spot(20, 30)).toEqual([255, 0, 0, 255])
    // the last rows of this grid come back over the first ones, and lie nearer
    const twice = { cols: 2, rows: 3, x: Float32Array.of(0, 40, 0, 40, 0, 40), y: Float32Array.of(0, 0, 40, 40, 0, 0), z: Float32Array.of(0, 0, 1, 1, 2, 2), light: Float32Array.of(1, 1, 1, 1, 0.25, 0.25) }
    px.fill(0xff0000ff)
    const over = (await warp(src, twice)).image
    expect(over.data[(10 * 40 + 20) * 4]).toBeLessThan(200)
  })
})
