import { describe, expect, it } from 'vitest'
import { demoPredict } from './predictDemo'
import { bracketOn, bracketTrophies, scores, toFill } from './predict'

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
})
