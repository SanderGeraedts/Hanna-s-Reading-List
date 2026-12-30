import { describe, expect, it } from 'vitest'
import { ASIDE_S, LADDER, LET_GO, TRAY, asideReach, besideWood, bookSpot, holdLadder, ladderAside, ladderCovers, ladderDragX, ladderGap, ladderOutAt, ladderReach, ladderShape, ladderShows, ladderStep, ladderTarget, newLadderMind, putHolds, scrollShare, stepLadder, trayHeight, trayOrder } from './libraryLadder'
import type { Eye, LadderBody, LadderSight, Spot } from './libraryLadder'
import { BOOK_HEIGHT, MAX_COVER_W, SHELF, caseHeightOf } from './shelfLayout'
import { frameCase } from '#/components/cameraAim'
import { rowMiddleY } from './tallCase'
import { STACK_JITTER } from './shelfNudges'

describe('the rolling library ladder (D-0134 §4)', () => {
  it('shows when her switch is on, but never on a phone (D-0160)', () => {
    expect(ladderShows(true, false)).toBe(true)
    expect(ladderShows(true, true)).toBe(false)
    expect(ladderShows(false, false)).toBe(false)
  })

  it('rolls with the scroll: the left end at the floor, the right end at the top', () => {
    const reach = ladderReach(1.1)
    expect(ladderTarget({ innerWidth: 1.1, share: 0 })).toBeCloseTo(-reach, 9)
    expect(ladderTarget({ innerWidth: 1.1, share: 1 })).toBeCloseTo(reach, 9)
    expect(ladderTarget({ innerWidth: 1.1, share: 0.5 })).toBeCloseTo(0, 9)
    expect(scrollShare(null, 0, 1)).toBe(0)
    expect(scrollShare(2, 1, 3)).toBe(0.5)
    expect(scrollShare(9, 1, 3)).toBe(1)
    expect(scrollShare(2, 2, 2)).toBe(0)
  })

  it('slides eased, and jumps with reduced motion', () => {
    const one = ladderStep(0, 1, 1 / 60, false)
    expect(one).toBeGreaterThan(0)
    expect(one).toBeLessThan(0.1)
    expect(ladderStep(0, 1, 1 / 60, true)).toBe(1)
    let x = 0
    for (let i = 0; i < 400; i++) x = ladderStep(x, 1, 1 / 60, false)
    expect(x).toBe(1)
  })

  it('hangs from the rail, leans out to the floor, with rungs all the way up', () => {
    const s = ladderShape(3.11)
    expect(s.top).toBeCloseTo(3.11 - LADDER.railDown, 9)
    expect(s.foot).toBeGreaterThan(0.2)
    expect(s.foot).toBeLessThan(0.5)
    expect(s.length * Math.cos(s.angle)).toBeCloseTo(s.top, 9)
    expect(s.rungs[0]).toBeCloseTo(LADDER.rungEvery, 9)
    expect(s.rungs[s.rungs.length - 1]).toBeLessThan(s.top)
    expect(s.rungs.length).toBeGreaterThan(8)
    // the ladder's front comes out further near the floor
    expect(ladderOutAt(0, 3.11)).toBeGreaterThan(ladderOutAt(2, 3.11))
    expect(ladderOutAt(s.top, 3.11)).toBeCloseTo(LADDER.railOut, 9)
  })
})

describe('the tray on the ladder: her Now-reading books (Hanna, 2 December)', () => {
  const b = (id: string, extra: { readingLog?: Record<string, number>; started?: string[]; addedAt?: number } = {}) => ({ id, ...extra })

  it('carries the Now-reading books, the one she read most recently on top', () => {
    const books = [
      b('a', { readingLog: { '2026-11-20': 30, '2026-11-28': 12 } }),
      b('b', { readingLog: { '2026-12-01': 40 } }),
      b('c', { started: ['2026-11-30'] }),
    ]
    expect(trayOrder(books, ['a', 'b', 'c'])).toEqual(['b', 'c', 'a'])
  })

  it('only the stack’s books, in the stack’s order on a tie; a day with 0 pages does not count', () => {
    const books = [b('a', { readingLog: { '2026-12-02': 0, '2026-11-01': 5 } }), b('b', { readingLog: { '2026-11-01': 9 } }), b('x', { readingLog: { '2026-12-02': 50 } })]
    expect(trayOrder(books, ['b', 'a'])).toEqual(['b', 'a'])
    expect(trayOrder(books, ['a', 'b', 'gone'])).toEqual(['a', 'b'])
  })

  it('falls back to when the book was added', () => {
    const books = [b('old', { addedAt: Date.UTC(2026, 0, 1) }), b('new', { addedAt: Date.UTC(2026, 10, 1) }), b('none')]
    expect(trayOrder(books, ['none', 'old', 'new'])).toEqual(['new', 'old', 'none'])
  })

  it('hangs a little below the middle of the view, on the ladder', () => {
    expect(trayHeight(2, 3)).toBeCloseTo(1.7, 9)
    expect(trayHeight(0.4, 3)).toBe(LADDER.rungEvery * 2)
    expect(trayHeight(5, 3)).toBe(2.75)
  })

  it('the tray holds the tallest and the widest book of a stack laid by hand (T-0283)', () => {
    expect(TRAY.w / 2).toBeGreaterThanOrEqual(BOOK_HEIGHT.max / 2 + STACK_JITTER)
    expect(TRAY.d).toBeGreaterThanOrEqual(MAX_COVER_W)
  })

  it('moves by hand along the rail with her pointer, never off it (Hanna, 2 December)', () => {
    const reach = ladderReach(1.1)
    expect(ladderDragX(0, 0.2, 0.35, 1.1)).toBeCloseTo(0.15, 9)
    expect(ladderDragX(-0.1, 0.4, 0.2, 1.1)).toBeCloseTo(-0.3, 9)
    expect(ladderDragX(0, 0, 5, 1.1)).toBeCloseTo(reach, 9)
    expect(ladderDragX(0, 0, -5, 1.1)).toBeCloseTo(-reach, 9)
    expect(ladderDragX(0.1, 0.3, 0.3, 1.1)).toBeCloseTo(0.1, 9)
  })

  it('taken hold of where it stepped aside to, past the usual end, it does not jump', () => {
    const aside = asideReach(0.95)
    expect(aside).toBeCloseTo(0.325, 9)
    expect(ladderDragX(aside, 0.3, 0.3, 0.95)).toBeCloseTo(aside, 9)
    expect(ladderDragX(aside, 0.3, 0.9, 0.95)).toBeCloseTo(aside, 9)
  })

  it('stays where it was put until she has scrolled 0.6 m', () => {
    const put = { x: 0.2, scrollY: 1.5 }
    expect(putHolds(put, 1.5)).toBe(true)
    expect(putHolds(put, 1.5 + LET_GO * 0.8)).toBe(true)
    expect(putHolds(put, 1.5 - LET_GO * 1.1)).toBe(false)
    expect(putHolds(null, 1.5)).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// The rule (D-0160)

const WIDTH = 0.95
const ROWS = 7
const HEIGHT = caseHeightOf(ROWS)
/** the camera of a 1280 × 800 computer screen */
const eyeAt = (y: number, zoom = 1, x = 0): Eye => ({ x, y, d: frameCase(WIDTH + SHELF.side * 2, HEIGHT, 1.6, false, zoom, 0.12, { stack: 0, widthPx: 1280, lemonLeft: true }).toCase })
const bodyAt = (y: number, pile: number | null = 0.14): LadderBody => ({ caseHeight: HEIGHT, trayY: trayHeight(y, HEIGHT - LADDER.railDown), pile })
const spotAt = (x: number, y: number, w = 0.03, h = 0.27): Spot => ({ x0: x - w / 2, x1: x + w / 2, y0: y - h / 2, y1: y + h / 2, out: 0 })

describe('does the ladder cover it, as the camera sees it (D-0160)', () => {
  it('covers what is behind its whole width, the gaps between the rungs too', () => {
    const eye = eyeAt(2)
    expect(ladderCovers(0, spotAt(0, 2.6), eye, bodyAt(2, null))).toBe(true)
    expect(ladderCovers(0, spotAt(0.4, 2.6), eye, bodyAt(2, null))).toBe(false)
  })

  it('judges the place on the screen, not x: a ladder leaning out left of the camera is seen further left', () => {
    const eye = eyeAt(0.9, 2)
    const spot = spotAt(-0.09, 0.3, 0.02)
    // by x alone the ladder's right edge (-0.12) is clear of the spot's left (-0.10) by 2 cm …
    expect(ladderGap(-0.3, spot, eye, bodyAt(0.9, null))).toBeGreaterThan(0.02)
    // … and seen from far left of it, it covers books well to its right
    expect(ladderCovers(-0.3, spot, { ...eye, x: -1 }, bodyAt(0.9, null))).toBe(true)
  })

  it('the tray counts only where it is as high on the screen as the spot, and only with a pile', () => {
    const eye = eyeAt(1.5)
    const beside = (y: number) => spotAt(LADDER.w / 2 + 0.06, y, 0.03, 0.05)
    expect(ladderCovers(0, beside(1.15), eye, bodyAt(1.5))).toBe(true)
    expect(ladderCovers(0, beside(1.15), eye, bodyAt(1.5, null))).toBe(false)
    expect(ladderCovers(0, beside(2.1), eye, bodyAt(1.5))).toBe(false)
  })

  it('parts at or behind the camera cover nothing', () => {
    expect(ladderGap(0, spotAt(0, 1.5), { x: 0, y: 1.5, d: 0.05 }, bodyAt(1.5))).toBe(Infinity)
  })

  it('from one of the two ends every standing and face-out book is clear: any shelf, scroll and zoom', () => {
    const worst = { spine: Infinity, cover: Infinity, widest: Infinity }
    for (const width of [1, 1.15])
      for (const zoom of [1, 2])
        for (const viewY of [0.9, 1.5, 2.2])
          for (const pan of zoom === 1 ? [-0.2, 0] : [-0.3, 0, 0.3])
            for (let row = 0; row < ROWS; row++)
              for (const [kind, w] of [['spine', 0.02], ['spine', 0.075], ['cover', 0.23], ['widest', MAX_COVER_W]] as const)
                for (let x = -width / 2 + w / 2; x <= width / 2 - w / 2; x += 0.01) {
                  const y = rowMiddleY(row, ROWS)
                  const eye = eyeAt(viewY, zoom, pan)
                  // only what is on the screen
                  if (Math.abs(y - viewY) > eye.d * 0.31 || Math.abs(x - pan) > eye.d * 0.5) continue
                  const spot = spotAt(x, y, w, 0.36)
                  worst[kind] = Math.min(worst[kind], ladderGap(ladderAside(0, spot, eye, bodyAt(viewY), width), spot, eye, bodyAt(viewY)))
                }
    expect(worst.spine).toBeGreaterThan(0.05)
    expect(worst.cover).toBeGreaterThan(0)
    // the very widest cover, zoomed in and panned aside: at most 2.5 cm of its edge stays behind the tray
    expect(worst.widest).toBeGreaterThan(-0.025)
  })

  it('goes to the end with the larger gap; the nearer one when equal', () => {
    const eye = eyeAt(1.5)
    const end = asideReach(WIDTH)
    expect(ladderAside(0, spotAt(-0.2, 1.8), eye, bodyAt(1.5), WIDTH)).toBe(end)
    expect(ladderAside(0, spotAt(0.2, 1.8), eye, bodyAt(1.5), WIDTH)).toBe(-end)
    expect(ladderAside(0.05, spotAt(0, 1.8), eye, bodyAt(1.5), WIDTH)).toBe(end)
    expect(ladderAside(-0.05, spotAt(0, 1.8), eye, bodyAt(1.5), WIDTH)).toBe(-end)
  })

  it('a book is a spot in every pose: spine, cover or lying', () => {
    const dims = { w: 0.18, h: 0.27, t: 0.03 }
    const at = { x: 0.1, y: 1, z: 0.02 }
    const wide = (pose: 'standing' | 'faceout' | 'flat') => {
      const s = bookSpot({ ...at, pose }, dims)
      return s.x1 - s.x0
    }
    expect(wide('standing')).toBeCloseTo(0.03, 9)
    expect(wide('faceout')).toBeCloseTo(0.18, 9)
    expect(wide('flat')).toBeCloseTo(0.27, 9)
    expect(bookSpot({ ...at, pose: 'standing' }, dims).out).toBeCloseTo(0.02 + 0.09 - SHELF.depth / 2, 9)
  })
})

/** A room with the ladder in it, run frame by frame. */
function room(over: Partial<LadderSight> = {}) {
  const m = newLadderMind()
  const books: Record<string, Spot> = {}
  let pointer: string | null = null
  const s: LadderSight = {
    dt: 1 / 60,
    reduced: false,
    innerWidth: WIDTH,
    body: bodyAt(1),
    scroll: { y: 1, min: 1, max: 3, x: 0 },
    zoom: 1,
    eye: eyeAt(1),
    arrive: eyeAt(1),
    easing: false,
    now: null,
    open: false,
    drag: null,
    under: () => pointer,
    spotOf: (id) => books[id] ?? null,
    dropSpot: (x) => spotAt(x, s.scroll.y! + 0.2, 0.08, 0.41),
    pressed: false,
    ...over,
  }
  const run = (seconds: number) => {
    const xs: number[] = []
    for (let i = 0; i < Math.round(seconds * 60); i++) {
      xs.push(stepLadder(m, s))
      s.now = null
    }
    return xs
  }
  const view = (y: number, x = 0, zoom = 1) => {
    s.scroll = { ...s.scroll, y, x }
    s.zoom = zoom
    s.eye = s.arrive = eyeAt(y, zoom, x)
    s.body = bodyAt(y, s.body.pile)
  }
  const book = (id: string, x: number) => (books[id] = spotAt(x, s.scroll.y! + 0.2))
  run(1)
  return { m, s, run, view, book, point: (id: string | null) => (pointer = id), x: () => m.x! }
}
const left = -ladderReach(WIDTH)
const asideEnd = asideReach(WIDTH)

describe('the ladder steps aside from what she wants, and nothing else moves it (D-0160)', () => {
  it('resting 300 ms on a covered book: 0.6 s later it stands at the far end, and the book is clear', () => {
    const r = room()
    const spot = r.book('a', -0.25)
    r.point('a')
    r.run(0.28)
    expect(r.x()).toBeCloseTo(left, 9)
    r.run(0.05 + ASIDE_S)
    expect(r.x()).toBe(asideEnd)
    expect(ladderCovers(r.x(), spot, r.s.eye, r.s.body)).toBe(false)
    // no timer brings it back, and neither does pointing somewhere uncovered or at nothing
    r.book('b', -0.4)
    r.point('b')
    r.run(10)
    r.point(null)
    r.run(10)
    expect(r.x()).toBe(asideEnd)
  })

  it('crossing covered books in under 300 ms each does nothing, nor does an uncovered one or the pile', () => {
    const r = room()
    for (let i = 0; i < 12; i++) {
      r.book(`b${i}`, -0.4 + i * 0.03)
      r.point(`b${i}`)
      r.run(0.25)
    }
    r.book('free', 0.3)
    r.point('free')
    r.run(5)
    // the pile, the tray and the wood are never reported as a shelf book
    r.point(null)
    r.run(5)
    expect(r.x()).toBeCloseTo(left, 9)
  })

  it('looks again before it moves: a book that is no longer under a still pointer does not count', () => {
    let real: string | null = 'a'
    let told: string | null = 'a'
    const r = room({ under: (check) => (check ? (told = real) : told) })
    r.book('a', -0.25)
    real = null
    // the view stood still all along, so only the look just before moving finds out
    r.m.point = { id: 'a', t: 0.2, done: false }
    r.run(3)
    expect(r.x()).toBeCloseTo(left, 9)
  })

  it('finds the book under a mouse that stopped beside the wood while the view drifted on', () => {
    let real: string | null = null
    let told: string | null = null
    const r = room({ under: (check) => (check ? (told = real) : told) })
    r.book('a', -0.25)
    r.run(5)
    real = 'a'
    r.run(0.2)
    expect(r.x()).toBeCloseTo(left, 9)
    r.run(1.2)
    expect(r.x()).toBe(asideEnd)
  })

  it('counts from when the view stands still', () => {
    const r = room()
    r.book('a', -0.25)
    r.point('a')
    r.s.easing = true
    r.run(2)
    expect(r.x()).toBeCloseTo(left, 9)
    r.s.easing = false
    r.run(1)
    expect(r.x()).toBe(asideEnd)
  })

  it('starts and stops softly, never past its place; a new spot half way turns it without a jump', () => {
    const r = room()
    r.book('a', -0.25)
    r.point('a')
    const xs = r.run(0.62)
    const steps = xs.slice(1).map((x, i) => x - xs[i])
    expect(Math.max(...steps)).toBeLessThan(0.05)
    r.s.now = spotAt(0.3, 1.2)
    const back = [xs.at(-1)!, ...r.run(1)]
    expect(back.at(-1)).toBe(-asideEnd)
    const turn = back.slice(1).map((x, i) => x - back[i])
    expect(Math.max(...back)).toBeLessThanOrEqual(asideEnd)
    expect(Math.min(...back)).toBeGreaterThanOrEqual(-asideEnd)
    const speed = [steps.at(-1)!, ...turn]
    expect(Math.max(...speed.slice(1).map((v, i) => Math.abs(v - speed[i])))).toBeLessThan(0.006)
  })

  it('reduced motion: the same rest, then it stands there at once', () => {
    const r = room({ reduced: true })
    r.book('a', -0.25)
    r.point('a')
    expect(new Set(r.run(2))).toEqual(new Set([left, asideEnd]))
  })

  it('0.5 m of scrolling keeps it aside, 0.7 m lets it roll with the scroll; a hand-placed one too', () => {
    for (const how of ['aside', 'hand']) {
      const r = room()
      if (how === 'aside') r.s.now = spotAt(-0.25, 1.2)
      else holdLadder(r.m, 0.1, { y: 1, x: 0, zoom: 1 })
      r.run(1)
      const x = r.x()
      r.view(1.5)
      r.run(3)
      expect(r.x()).toBe(x)
      r.view(1.7)
      r.run(6)
      expect(r.x()).toBeCloseTo(ladderTarget({ innerWidth: WIDTH, share: 0.35 }), 3)
    }
  })

  it('opening or finding a book: aside at once when it covers the place, else it stands still, though the view jumps', () => {
    const r = room()
    r.view(2.2)
    r.s.now = spotAt(-0.25, 2.3)
    r.s.open = true
    r.run(0.7)
    expect(r.x()).toBe(asideEnd)
    r.s.open = false
    r.run(5)
    expect(r.x()).toBe(asideEnd)
    r.view(1)
    r.s.now = spotAt(-0.3, 1.2)
    r.run(5)
    expect(r.x()).toBe(asideEnd)
  })

  it('zoomed in: clears the middle at once, again 300 ms after a pan, and never rolls', () => {
    const r = room()
    holdLadder(r.m, 0.1, { y: 1, x: 0, zoom: 1 })
    r.run(1)
    r.view(1, 0, 2)
    r.run(0.7)
    expect(r.x()).toBe(asideEnd)
    r.view(1, 0.3, 2)
    r.run(0.25)
    expect(r.x()).toBe(asideEnd)
    r.run(0.8)
    expect(r.x()).toBe(-asideEnd)
    r.view(2.6, 0, 2)
    r.run(5)
    expect(r.x()).toBe(-asideEnd)
    // zoomed out, the 0.6 m counts from there
    r.view(2.6)
    r.run(3)
    r.view(2.2)
    r.run(3)
    expect(r.x()).toBe(-asideEnd)
    r.view(1.9)
    r.run(5)
    expect(r.x()).toBeCloseTo(ladderTarget({ innerWidth: WIDTH, share: 0.45 }), 3)
  })

  it('dragging a book: the drop place clears after 300 ms within 4 cm', () => {
    const r = room()
    for (let i = 0; i < 10; i++) {
      r.s.drag = { x: -0.4 + i * 0.05, y: 1.2 }
      r.run(0.25)
    }
    expect(r.x()).toBeCloseTo(left, 9)
    r.s.drag = { x: -0.2, y: 1.2 }
    r.run(0.2)
    r.s.drag = { x: -0.18, y: 1.2 }
    r.run(0.8)
    expect(r.x()).toBe(asideEnd)
  })

  it('taking hold of it stops a glide at once; pressing a pile book only holds it until she lets go', () => {
    const r = room()
    r.s.now = spotAt(-0.25, 1.2)
    r.run(0.3)
    r.s.pressed = true
    const [a] = r.run(0.02)
    expect(new Set(r.run(0.5))).toEqual(new Set([a]))
    r.s.pressed = false
    r.run(0.7)
    expect(r.x()).toBe(asideEnd)
    r.s.now = spotAt(0.3, 1.2)
    r.run(0.3)
    holdLadder(r.m, r.x(), { y: 1, x: 0, zoom: 1 })
    const x = r.x()
    r.run(5)
    expect(r.x()).toBe(x)
  })
})

describe('a finger just beside the wood (T-0284 review)', () => {
  it('a tap and a rest are the book\'s, a quick sideways drag takes the ladder, up and down scrolls', () => {
    expect(besideWood(2, 1, 100)).toBe('wait')
    expect(besideWood(-9, 3, 100)).toBe('ladder')
    expect(besideWood(3, 9, 100)).toBe('book')
    // held still first: she moves the book, as anywhere on the shelf
    expect(besideWood(1, 0, 400)).toBe('book')
    expect(besideWood(20, 0, 400)).toBe('book')
  })
})
