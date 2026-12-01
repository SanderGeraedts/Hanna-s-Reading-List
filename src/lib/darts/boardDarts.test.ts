import { describe, expect, it } from 'vitest'
import { DART_HALF_WIDTH, RAINBOW_FLIGHTS, boardDarts, dartLine } from './boardDarts'
import { BULL, RINGS, dartboard } from './board'
import type { Board, SegmentState } from './board'
import { strongFlight } from './dartColours'

/** One clearly visible dart per ring hit (T-0153, Hanna's local test, 29 November). */

/** A made-up board with these rings hit per number (1–20) and on the bull. */
function boardWith(hit: (n: number) => number[], bull: number[]): Board {
  const segments: SegmentState[] = Array.from({ length: 21 }, (_, place) => {
    const number = place === BULL ? 25 : place + 1
    const hitRings = place === BULL ? bull : hit(number)
    return { number, place, goal: 0, swapped: false, rings: [], reached: hitRings.length ? Math.max(...hitRings) : 0, hitRings, score: 0 }
  })
  return { year: 2026, board: 1, from: '2026-01-01', segments, score: 0, hit: segments.reduce((t, s) => t + s.hitRings.length, 0), yearScore: 0, perfect: [] }
}

const dist = (p: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }) => {
  const [dx, dy] = [b.x - a.x, b.y - a.y]
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy)
}
/** the closest two darts come, as lines from tip to flight end (sampled) */
const closest = (a: ReturnType<typeof dartLine>, b: ReturnType<typeof dartLine>) => {
  let m = Infinity
  for (let i = 0; i <= 20; i++) {
    const p = { x: a[0].x + ((a[1].x - a[0].x) * i) / 20, y: a[0].y + ((a[1].y - a[0].y) * i) / 20 }
    m = Math.min(m, dist(p, b[0], b[1]))
  }
  return m
}

describe('the darts in the board', () => {
  it('a full board: 62 darts, as many as the rings hit, none touching another', () => {
    const board = boardWith(() => [1, 2, 3], [25, 50])
    expect(board.hit).toBe(RINGS)
    const darts = boardDarts(board)
    expect(darts).toHaveLength(board.hit)
    for (let i = 0; i < darts.length; i++)
      for (let j = i + 1; j < darts.length; j++) expect(closest(dartLine(darts[i]), dartLine(darts[j])), `${darts[i].number}${darts[i].ring} / ${darts[j].number}${darts[j].ring}`).toBeGreaterThan(DART_HALF_WIDTH)
  })

  it('every dart stays inside the board, clear of the numbers', () => {
    for (const d of boardDarts(boardWith(() => [1, 2, 3], [25, 50]))) for (const p of dartLine(d)) expect(Math.hypot(p.x, p.y)).toBeLessThan(100)
  })

  it('a real board shows exactly "N of 62 hit" darts', () => {
    const book = (id: string, over: object) => ({ id, title: id, authors: ['A'], color: '#333', status: 'read', addedAt: 1, ...over })
    const books = ['a', 'b', 'c'].map((id, i) => book(id, { pages: 450, finished: [`2026-03-0${i + 1}`] }))
    const board = dartboard(books as never, 2026, undefined, new Set())
    expect(board.hit).toBeGreaterThan(0)
    expect(boardDarts(board)).toHaveLength(board.hit)
  })

  it('flights come in the strong pastel rainbow in turn, starting with hers', () => {
    const darts = boardDarts(boardWith((n) => (n <= 6 ? [1] : []), []), RAINBOW_FLIGHTS[2])
    expect(darts.map((d) => d.flight)).toHaveLength(6)
    expect(new Set(darts.map((d) => d.flight)).size).toBe(6)
    expect(darts[0].flight).toBe(strongFlight(RAINBOW_FLIGHTS[2]))
  })
})
