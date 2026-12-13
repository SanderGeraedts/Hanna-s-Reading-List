import { describe, expect, it } from 'vitest'
import { demoPredict } from './predictDemo'
import { bracketOn, bracketTrophies, recordsOf, scores, toFill } from './predict'
import { averageBoard, averagesRound, checkoutBoard, checkoutRound, tournamentTotal } from './predictStats'

describe('the ?bracket=demo example', () => {
  it('is a Worlds bracket on today, half played, with a won Matchplay kept', () => {
    const p = demoPredict('2026-12-06')
    const w = bracketOn(p, [], '2026-12-06')
    expect(w).toMatchObject({ code: 'w', hand: true })
    const b = p.open[0]
    expect(b.go).toBe(1)
    expect(scores(b, 'Hanna')[0].of).toBe(20)
    expect(toFill(b)).toBeGreaterThanOrEqual(0)
    expect(p.kept[0]).toMatchObject({ code: 'm', won: 1 })
    expect(bracketTrophies(p, 'Hanna').map((t) => t.id)).toContain('bk-m-2026-07-18')
  })

  it('has stats for both blocks (T-0209): averages in the round being played, 180s on track, big fishes behind', () => {
    const p = demoPredict('2026-12-06')
    const b = p.open[0]
    const r = averagesRound(b)
    expect(averageBoard(b, r).top).toHaveLength(5)
    expect(averageBoard(b, r).low.length).toBeGreaterThan(0)
    expect(tournamentTotal(b, 't', recordsOf(p, 'w')).onTrack).toBe(true)
    const f = tournamentTotal(b, 'f', recordsOf(p, 'w'))
    expect(f.onTrack).toBe(false)
    expect(f.matches).toBe(19)
    expect(checkoutBoard(b, checkoutRound(b))).toHaveLength(5)
  })
})
