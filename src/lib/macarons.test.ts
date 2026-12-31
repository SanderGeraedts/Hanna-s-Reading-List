import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { contrast } from './blanket/yarnColours'
import { MACARON_W, STAGE_W, STAND_HOLDS, apart, faceOf, faceWords, lookOver, macaronColours, macaronOf, macaronsIn, mix, shareOut, standOf } from './macarons'
import type { Placed } from './macarons'
import { PASTELS, shopYearList } from './sweetShop'
import { COVERS, macaronDemoBooks } from './macaronDemo'
import type { MacaronPreview } from './macaronDemo'

/** 🧁 The Macarons page (T-0266): a crocheted macaron per finished book, on a cake stand per year. */

const fin = (id: string, finished: string[], extra: Partial<Book> = {}): Book => ({ id, title: id, authors: ['A. Writer'], color: '#4f7cac', status: 'read', addedAt: 1, editedAt: 1, pages: 250, finished, ...extra })

describe('the macarons of a year', () => {
  it('one per book finished that year, oldest first: a re-read in the same year is one macaron', () => {
    const books = [fin('Circe', ['2026-06-02']), fin('Hobbit', ['2026-07-14', '2026-02-01']), fin('Klara', ['2024-03-03']), fin('Unread', [])]
    expect(macaronsIn(books, 2026).map((m) => [m.book.id, m.day])).toEqual([
      ['Hobbit', '2026-02-01'],
      ['Circe', '2026-06-02'],
    ])
    expect(macaronsIn(books, 2025)).toEqual([])
  })

  it('the arrows go through the years with a finish (the Sweet shop’s year list)', () => {
    expect(shopYearList([fin('a', ['2024-01-01']), fin('b', ['2026-05-05'])], 2026)).toEqual([2024, 2026])
  })

  it('4 sizes by pages, an audiobook by its length, no length is the second size', () => {
    const size = (extra: Partial<Book>) => macaronOf(fin('x', ['2026-01-01'], { pages: undefined, ...extra }), '2026-01-01').size
    expect([size({ pages: 150 }), size({ pages: 260 }), size({ pages: 420 }), size({ pages: 610 })]).toEqual(['S', 'M', 'L', 'XL'])
    expect(size({})).toBe('M')
    expect(size({ minutes: 1200, formats: ['audiobook'] })).not.toBe('S')
    expect(size({ minutes: 60, formats: ['audiobook'] })).toBe('S')
    expect(MACARON_W.S < MACARON_W.M && MACARON_W.M < MACARON_W.L && MACARON_W.L < MACARON_W.XL).toBe(true)
  })

  it('a book in a series marked as a sleep read is one too (Hanna, 28 Dec)', () => {
    const books = [fin('s1', ['2026-03-01'], { series: 'Moon', seriesIndex: 1, sleepSeries: 'moon' }), fin('s2', ['2026-04-01'], { series: 'Moon', seriesIndex: 2 }), fin('d', ['2026-05-01'])]
    expect(macaronsIn(books, 2026).map((m) => [m.book.id, m.sleep])).toEqual([['s1', true], ['s2', true], ['d', false]])
    expect(macaronsIn(books, 2026).map((m) => m.face.eyes)).toEqual(['closed', 'closed', 'open'])
  })

  it('flags a sleep read', () => {
    expect(macaronOf(fin('s', ['2026-01-01'], { sleepRead: true }), '2026-01-01').sleep).toBe(true)
    expect(macaronOf(fin('d', ['2026-01-01']), '2026-01-01').sleep).toBe(false)
  })
})

describe('the face (D-0164)', () => {
  const face = (extra: Partial<Book>) => {
    const { eyes, glasses } = macaronOf(fin('x', ['2026-01-01'], { pages: undefined, ...extra }), '2026-01-01').face
    return eyes + (glasses ? ' with glasses' : '')
  }

  it.each<[string, Partial<Book>, string]>([
    ['a plain book', { pages: 250 }, 'open'],
    ['three stars', { pages: 250, rating: 3 }, 'open'],
    ['4.5 stars is not five', { pages: 250, rating: 4.5 }, 'open'],
    ['five stars', { pages: 250, rating: 5 }, 'happy'],
    ['499 pages', { pages: 499 }, 'open'],
    ['500 pages', { pages: 500 }, 'open with glasses'],
    ['500 pages and 4.5 stars', { pages: 500, rating: 4.5 }, 'open with glasses'],
    ['500 pages and five stars', { pages: 500, rating: 5 }, 'happy with glasses'],
    ['no page count', {}, 'open'],
    ['no page count, five stars', { rating: 5 }, 'happy'],
    ['a long audiobook', { minutes: 1200, formats: ['audiobook'] }, 'open with glasses'],
    ['a long audiobook with five stars', { minutes: 1200, formats: ['audiobook'], rating: 5 }, 'happy with glasses'],
    ['a short audiobook', { minutes: 200, formats: ['audiobook'] }, 'open'],
    ['a sleep read', { pages: 250, sleepRead: true }, 'closed'],
    ['a sleep read with five stars', { pages: 250, sleepRead: true, rating: 5 }, 'closed'],
    ['a sleep read of 600 pages', { pages: 600, sleepRead: true }, 'closed'],
    ['a sleep read of 600 pages with five stars', { pages: 600, sleepRead: true, rating: 5 }, 'closed'],
    ['a sleep read without a page count', { sleepRead: true }, 'closed'],
    ['a long audiobook as a sleep read', { minutes: 1200, formats: ['audiobook'], sleepRead: true }, 'closed'],
  ])('%s', (_, extra, want) => expect(face(extra)).toBe(want))

  it('glasses go with the largest size, and nothing else', () => {
    for (const size of ['S', 'M', 'L', 'XL'] as const) for (const rating of [undefined, 1, 4.5, 5]) expect(faceOf({ rating }, size, false).glasses).toBe(size === 'XL')
  })

  it('in words for a screen reader: only what holds, the sleep read first', () => {
    const words = (extra: Partial<Book>) => faceWords(macaronOf(fin('x', ['2026-01-01'], extra), '2026-01-01').face)
    expect(words({})).toBe('')
    expect(words({ rating: 5 })).toBe('Five stars.')
    expect(words({ pages: 700 })).toBe('A long book.')
    expect(words({ pages: 700, rating: 5 })).toBe('Five stars. A long book.')
    expect(words({ pages: 700, rating: 5, sleepRead: true })).toBe('Sleep read.')
  })
})

describe('the colours (D-0164)', () => {
  // the twelve of the design, the extremes, and every hue light, full and dark
  const HUES = Array.from({ length: 36 }, (_, i) => i * 10).flatMap((h) =>
    [[90, 85], [100, 50], [60, 25], [20, 55]].map(([s, l]) => {
      const f = (n: number) => {
        const k = (n + h / 30) % 12
        return Math.round(255 * (l / 100 - (s / 100) * Math.min(l / 100, 1 - l / 100) * Math.max(-1, Math.min(k - 3, 9 - k, 1))))
      }
      return '#' + [f(0), f(8), f(4)].map((v) => v.toString(16).padStart(2, '0')).join('')
    }),
  )
  const EVERY = [...COVERS, '#ffffff', '#000000', ...HUES]

  it('the middle is always lighter than the halves, and everything on them shows', () => {
    for (const color of EVERY) {
      const c = macaronColours({ id: 'x', color })
      expect(contrast(c.middle, '#000000'), color).toBeGreaterThan(contrast(c.shell, '#000000'))
      expect(contrast(c.middle, c.shell), color).toBeGreaterThanOrEqual(1.4)
      expect(contrast(c.thread, c.shell), color).toBeGreaterThanOrEqual(2.7)
      expect(contrast(c.moon, c.shell), color).toBeGreaterThanOrEqual(1.6)
      expect(apart(c.cheek, c.shell), color).toBeGreaterThanOrEqual(19)
    }
  })

  it('the halves are the cover itself, no longer softened; only near white it goes a little darker', () => {
    for (const color of ['#ec9cb0', '#3d5f92', '#e0a93a', '#8e4fae', '#d8685f', '#2f4a3d']) expect(macaronColours({ id: 'x', color }).shell).toBe(color)
    expect(macaronColours({ id: 'x', color: '#f7f3ea' }).shell).toBe('#d1cbc2')
  })

  it('dark thread on light covers, cream on dark ones, and the glasses to go with it', () => {
    expect(macaronColours({ id: 'x', color: '#e0a93a' })).toMatchObject({ thread: '#3b2a2a', shine: '#fffaf0', glasses: '#a04a26' })
    expect(macaronColours({ id: 'x', color: '#3d5f92' })).toMatchObject({ thread: '#f6ecd8', shine: '#f6ecd8', glasses: '#e9c46a' })
  })

  it('darker cheeks on pink; the moon gold, cream or night blue', () => {
    expect(macaronColours({ id: 'x', color: '#ec9cb0' }).cheek).toBe('#d9577a')
    expect(macaronColours({ id: 'x', color: '#9fc97f' }).cheek).toBe('#f0a3b0')
    expect(['#1c1a22', '#e0a93a', '#f7f3ea'].map((color) => macaronColours({ id: 'x', color }).moon)).toEqual(['#f1d58c', '#fbf3dc', '#4d5f95'])
  })

  it('a book without a colour keeps its pastel, the same every time', () => {
    const { shell } = macaronColours({ id: 'plain', color: '' })
    expect(PASTELS.some((p) => apart(p, shell) < 12)).toBe(true)
    expect(macaronColours({ id: 'plain', color: '' }).shell).toBe(shell)
    expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080')
  })
})

describe('on the stand, or in the box of its month (D-0165)', () => {
  /** So many books each month, a few of them finished on the same day. */
  const yearOf = (months: number[], y = 2026) => months.flatMap((n, m) => Array.from({ length: n }, (_, k) => fin(`y${y}m${m + 1}-${String(k).padStart(2, '0')}`, [`${y}-${String(m + 1).padStart(2, '0')}-${String(1 + Math.floor(k / 2)).padStart(2, '0')}`])))
  const share = (books: Book[], y = 2026) => {
    const all = macaronsIn(books, y)
    return { all, ...shareOut(all) }
  }
  const ids = (list: readonly { book: Book }[]) => list.map((m) => m.book.id)
  const seen = ({ boxes }: ReturnType<typeof share>) => boxes.map((b) => [b.month, b.macarons.length, b.onStand])

  it.each<[number, number[], number[][]]>([
    [0, [], []],
    [1, [1], []],
    [20, [8, 12], []],
    [21, [8, 13], [[1, 1, 7]]],
    [28, [3, 2, 3, 2, 3, 2, 3, 2, 2, 2, 2, 2], [[1, 3, 0], [2, 2, 0], [3, 3, 0]]],
    [52, [5, 4, 5, 4, 5, 4, 5, 4, 5, 4, 5, 2], [[1, 5, 0], [2, 4, 0], [3, 5, 0], [4, 4, 0], [5, 5, 0], [6, 4, 0], [7, 5, 0]]],
    [100, [8, 1, 9, 7, 10, 8, 15, 9, 8, 9, 9, 7], [[1, 8, 0], [2, 1, 0], [3, 9, 0], [4, 7, 0], [5, 10, 0], [6, 8, 0], [7, 15, 0], [8, 9, 0], [9, 8, 0], [10, 5, 4]]],
  ])('%i books: the newest twenty on the stand, the others in their month', (n, months, want) => {
    const got = share(yearOf(months))
    expect(got.all).toHaveLength(n)
    expect(got.stand).toHaveLength(Math.min(20, n))
    expect(seen(got)).toEqual(want)
  })

  it('at every number of books each macaron is in exactly one place, none lost and none doubled', () => {
    const books = yearOf([8, 1, 9, 7, 10, 8, 15, 9, 8, 9, 9, 7])
    for (let n = 0; n <= 100; n++) {
      const got = share(books.slice(0, n))
      // the boxes in month order, then the stand: that is the year in finish order
      expect(ids([...got.boxes.flatMap((b) => b.macarons), ...got.stand]), `${n} books`).toEqual(ids(got.all))
      expect(new Set(ids(got.all)).size).toBe(n)
      expect(got.boxes.map((b) => b.month)).toEqual([...new Set(got.boxes.map((b) => b.month))].sort((a, b) => a - b))
      for (const b of got.boxes) {
        expect(b.macarons.length).toBeGreaterThan(0)
        expect(b.macarons.every((m) => Number(m.day.slice(5, 7)) === b.month)).toBe(true)
        expect(b.onStand).toBe(got.stand.filter((m) => Number(m.day.slice(5, 7)) === b.month).length)
      }
    }
  })

  it('the next book finished puts one macaron, the oldest, in its box', () => {
    const books = yearOf([12, 13])
    const [before, after] = [share(books.slice(0, 24)), share(books)]
    expect(seen(before)).toEqual([[1, 4, 8]])
    expect(seen(after)).toEqual([[1, 5, 7]])
    expect(after.boxes[0].macarons.at(-1)!.book.id).toBe(before.stand[0].book.id)
  })

  it('books finished on the same day go by title, also when that day is split between box and stand', () => {
    const books = Array.from({ length: 24 }, (_, k) => fin(`same${String(k).padStart(2, '0')}`, ['2026-05-09']))
    const got = share([...books].reverse())
    expect(ids(got.boxes[0].macarons)).toEqual(['same00', 'same01', 'same02', 'same03'])
    expect(got.stand[0].book.id).toBe('same04')
    expect(seen(got)).toEqual([[5, 4, 20]])
  })

  it('a re-read counts once, on the day it counts for the year', () => {
    const books = yearOf([0, 0, 21])
    const got = share([...books, fin('twice', ['2026-01-05', '2026-12-24'])])
    expect(got.all).toHaveLength(22)
    expect(seen(got)).toEqual([[1, 1, 0], [3, 1, 20]])
  })

  it('an earlier year follows the same rule, whatever came after it', () => {
    const old = yearOf([6, 6, 6, 6], 2025)
    const got = share([...old, ...yearOf([20, 20])], 2025)
    expect(seen(got)).toEqual([[1, 4, 2]])
    expect(got).toEqual(share(old, 2025))
  })

  it.each<[MacaronPreview, number, number]>([['macarons-28', 28, 3], ['macarons-big', 52, 7], ['macarons-100', 100, 10]])('the preview %s has %i books and %i boxes', (preview, books, boxes) => {
    const got = share(macaronDemoBooks(preview, 2026))
    expect([got.all.length, got.boxes.length]).toEqual([books, boxes])
  })
})

describe('the cake stand', () => {
  const year = (n: number) => macaronsIn(Array.from({ length: n }, (_, k) => fin(`b${k}`, [`2026-01-${String((k % 28) + 1).padStart(2, '0')}`], { title: `b${String(k).padStart(3, '0')}` })), 2026)

  it('fills the bottom plate first and works upwards, newest highest', () => {
    const stand = standOf(year(20))
    const tiers = stand.placed.map((p) => p.tier)
    expect(tiers).toEqual([...tiers].sort())
    expect(tiers[0]).toBe(0)
    expect(tiers.filter((t) => t === 0)).toHaveLength(10)
    expect(tiers.filter((t) => t === 2)).toHaveLength(3)
    expect(stand.placed[19].y).toBeLessThan(stand.placed[0].y)
  })

  it('on a plate the smaller macarons stand in front, so a small sleep read is never hidden behind a big one (UX send-back)', () => {
    const books = Array.from({ length: 10 }, (_, k) => fin(`p${k}`, [`2026-02-${String(k + 1).padStart(2, '0')}`], { pages: k === 3 ? 120 : 600, sleepRead: k === 3 }))
    const stand = standOf(macaronsIn(books, 2026))
    const small = stand.placed.find((p) => p.macaron.book.id === 'p3')!
    const front = Math.max(...stand.placed.map((p) => p.y))
    // the front row is the lower one on the plate (drawn later, in front)
    expect(small.y).toBeGreaterThan(front - 4)
    // placed after the whole back row, and drawn over it
    const backRow = stand.placed.filter((p) => p.y < front - 10)
    expect(backRow).toHaveLength(5)
    for (const p of backRow) {
      expect(stand.placed.indexOf(small)).toBeGreaterThan(stand.placed.indexOf(p))
      expect(small.z).toBeGreaterThan(p.z)
    }
  })

  it('sits each macaron the same way every time (seeded by the book)', () => {
    expect(standOf(year(12))).toEqual(standOf(year(12)))
    const one = standOf(year(1)).placed[0]
    expect(Math.abs(one.tilt)).toBeLessThanOrEqual(6)
  })

  it('the cloth ends right under the foot when boxes stand in front of it', () => {
    const [alone, withBoxes] = [standOf(year(20)), standOf(year(20), true)]
    expect(withBoxes.height).toBe(Math.ceil(withBoxes.tableY + 22))
    expect(alone.height).toBe(Math.ceil(alone.tableY + 54))
    expect(withBoxes.placed).toEqual(alone.placed)
  })

  it('what stands lower on the page lies in front, everywhere', () => {
    const { placed } = standOf(year(20))
    const order = [...placed].sort((a, b) => a.z - b.z)
    for (const [i, p] of order.entries()) if (i) expect(p.y).toBeGreaterThanOrEqual(order[i - 1].y)
    expect(new Set(placed.map((p) => p.z)).size).toBe(20)
  })

  // the macaron in the 216 spots of its picture: its outline, and where the eyes are
  const EYES = [[76, 71], [140, 71]]
  const inside = (x: number, y: number) => Math.hypot((x - 108) / 106, y < 84 ? (y - 84) / 70 : y > 140 ? (y - 140) / 61 : 0) < 1
  /** From the picture of one to the page and back: it is `w` square, turned round a point near its foot. */
  const turn = (x: number, y: number, deg: number) => [x * Math.cos((deg * Math.PI) / 180) - y * Math.sin((deg * Math.PI) / 180), x * Math.sin((deg * Math.PI) / 180) + y * Math.cos((deg * Math.PI) / 180)]
  const footOf = (p: Placed) => [p.x, p.y - p.w * 0.07]
  const toPage = (p: Placed, u: number, v: number) => {
    const [x, y] = turn(((u - 108) / 216) * p.w, ((v - 194.4) / 216) * p.w, p.tilt)
    return [footOf(p)[0] + x, footOf(p)[1] + y]
  }
  const covers = (p: Placed, x: number, y: number) => {
    const [u, v] = turn(x - footOf(p)[0], y - footOf(p)[1], -p.tilt)
    return inside((u / p.w) * 216 + 108, (v / p.w) * 216 + 194.4)
  }
  const seen = (p: Placed, all: Placed[], [cx, cy]: number[]) => {
    let [n, free] = [0, 0]
    for (let dx = -11; dx <= 11; dx += 2)
      for (let dy = -11; dy <= 11; dy += 2) {
        if (Math.hypot(dx, dy) > 12) continue
        n++
        const [x, y] = toPage(p, cx + dx, cy + dy)
        if (!all.some((q) => q.z > p.z && covers(q, x, y))) free++
      }
    return free / n
  }

  /** A year of `n` books of mixed sizes; another `turnOf`, another year. */
  const mixedYear = (n: number, turnOf: number) => {
    const books = Array.from({ length: n }, (_, k) => fin(`m${turnOf}-${k}`, [`2026-${String(Math.floor((k * 12) / n) + 1).padStart(2, '0')}-${String((k % 28) + 1).padStart(2, '0')}`], { pages: [150, 260, 420, 610][(k * 7 + turnOf * 3 + ((k * k + turnOf) % 5)) % 4] }))
    return standOf(shareOut(macaronsIn(books, 2026)).stand)
  }

  it('every macaron on a plate has its foot on that plate, from 1 to 20 books (UX send-back)', () => {
    const bad: string[] = []
    for (let n = 1; n <= STAND_HOLDS; n++)
      for (let turnOf = 0; turnOf < 40; turnOf++) {
        const { placed, plates } = mixedYear(n, turnOf)
        for (const p of placed) {
          const plate = plates[p.tier]
          // half as deep as the plate is there; the stand's plates are drawn 0.17 as deep as wide
          const rim = 0.17 * plate.rx * Math.sqrt(1 - ((p.x - STAGE_W / 2) / plate.rx) ** 2)
          if (!(p.y >= plate.y - rim + 1 && p.y <= plate.y + rim)) bad.push(`${n} books, year ${turnOf}, plate ${p.tier}: ${(p.y - plate.y).toFixed(1)} where the rim is ${rim.toFixed(1)}`)
        }
      }
    expect(bad).toEqual([])
  })

  it('a small sleep read among large ones is in full view, wherever and however many there are (UX send-back)', () => {
    const bad: string[] = []
    for (let n = 2; n <= STAND_HOLDS; n++)
      for (let at = 0; at < n; at++) {
        const books = Array.from({ length: n }, (_, k) => fin(`s${n}-${k}`, [`2026-02-${String(k + 1).padStart(2, '0')}`], { pages: k === at ? 120 : 600, sleepRead: k === at }))
        const { placed } = standOf(macaronsIn(books, 2026))
        const small = placed.find((p) => p.macaron.sleep)!
        let [spots, free] = [0, 0]
        for (let u = 4; u < 216; u += 8)
          for (let v = 4; v < 216; v += 8) {
            if (!inside(u, v)) continue
            spots++
            const [x, y] = toPage(small, u, v)
            if (!placed.some((q) => q.z > small.z && covers(q, x, y))) free++
          }
        if (free / spots < 0.9) bad.push(`${n} books, number ${at + 1} on plate ${small.tier}: ${Math.round((free / spots) * 100)} %`)
      }
    expect(bad).toEqual([])
  })

  it.each(Array.from({ length: 20 }, (_, i) => i + 1).concat(21, 28, 52, 100))('with %i books of mixed sizes both eyes of every macaron are at least half visible', (n) => {
    const bad: string[] = []
    for (let turnOf = 0; turnOf < 20; turnOf++) {
      const stand = mixedYear(n, turnOf)
      for (const p of stand.placed) {
        const least = Math.min(...EYES.map((e) => seen(p, stand.placed, e)))
        if (least < 0.5) bad.push(`year ${turnOf}, plate ${p.tier} ${p.macaron.size}: ${least.toFixed(2)}`)
        const xs = [2, 214].map((u) => toPage(p, u, 100)[0])
        expect(Math.min(...xs)).toBeGreaterThanOrEqual(0)
        expect(Math.max(...xs)).toBeLessThanOrEqual(STAGE_W)
        expect(toPage(p, 108, 10)[1]).toBeGreaterThanOrEqual(0)
        expect(p.y).toBeLessThanOrEqual(stand.height)
      }
    }
    expect(bad).toEqual([])
  })

  describe('one with an eye behind another goes a little aside (T-0313)', () => {
    const macaron = year(1)[0]
    const plates = [{ y: 0, rx: 120 }]
    const at = (x: number, y: number, w = 50) => ({ macaron, x, y, w, tilt: 0, tier: 0 })
    const look = (...placed: ReturnType<typeof at>[]) => {
      lookOver(placed, plates)
      const order = [...placed].sort((a, b) => a.y - b.y)
      return placed.map((p) => ({ ...p, z: order.indexOf(p) }))
    }
    const CX = STAGE_W / 2

    it('until both its eyes show, on its plate, while the one in front stays where it is', () => {
      const [back, front] = [at(CX + 4, -4), at(CX, 6)]
      const before = { ...front }
      const all = look(back, front)
      expect(front).toEqual(before)
      expect([back.x, back.y]).not.toEqual([CX + 4, -4])
      for (const eye of EYES) expect(seen(all[0], all, eye)).toBeGreaterThan(0.5)
      expect(Math.hypot((back.x - CX) / 120, back.y / (0.17 * 120))).toBeLessThanOrEqual(1)
    })

    it('and nobody moves when everyone can be seen', () => {
      const all = [at(CX - 50, -4), at(CX + 50, -4), at(CX, 10)]
      const before = structuredClone(all.map(({ x, y }) => ({ x, y })))
      look(...all)
      expect(all.map(({ x, y }) => ({ x, y }))).toEqual(before)
    })
  })

  it('an empty year is the empty stand', () => {
    const stand = standOf([])
    expect(stand.placed).toEqual([])
    expect(stand.plates).toHaveLength(3)
  })
})
