import { describe, expect, it } from 'vitest'
import { matchTime, resultsOrder } from './orderOfPlay'
import { fillOfficialDraw } from './worldsDraw'
import { matchAt, newBracket, setMatchDay, setResult } from './predict'
import type { Predict } from './predict'

const filled = () => fillOfficialDraw({} as Predict, newBracket('w', '2026-12-11', { size: 128 })).bracket

describe('results in playing order (Hanna, 13 Dec 2026, T-0213)', () => {
  it('the Worlds first round: by day, then the order of play', () => {
    const b = filled()
    const order = resultsOrder(b, 0, 64)
    expect(order).toHaveLength(64)
    expect(new Set(order).size).toBe(64)
    const at = order.map((i) => matchTime(b, matchAt(128, 0, i))!.order)
    expect(at).toEqual([...at].sort((x, y) => x - y))
    // opening night: Cullen v Morris is the first match played, Littler v Kist (draw match 0) the third
    expect(order.indexOf(0)).toBe(2)
  })

  it('a match with a result moves below every open one, also in playing order', () => {
    let b = filled()
    const first = resultsOrder(b, 0, 64)
    b = setResult(b, matchAt(128, 0, first[0]), 2 * first[0], '2026-12-11')
    b = setResult(b, matchAt(128, 0, first[2]), 2 * first[2], '2026-12-11')
    const order = resultsOrder(b, 0, 64)
    expect(order.slice(-2)).toEqual([first[0], first[2]])
    expect(order.slice(0, 62)).toEqual(first.filter((i) => i !== first[0] && i !== first[2]))
  })

  it('without an order of play: by match day, then the draw; no day last', () => {
    let b = { ...newBracket('x', '2026-03-01', { size: 8 }), names: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] }
    b = setMatchDay(b, 0, '2026-03-03')
    b = setMatchDay(b, 1, '2026-03-02')
    b = setMatchDay(b, 3, '2026-03-02')
    expect(resultsOrder(b, 0, 4)).toEqual([1, 3, 0, 2])
    b = setResult(b, 1, 2, '2026-03-02')
    expect(resultsOrder(b, 0, 4)).toEqual([3, 0, 2, 1])
  })
})
