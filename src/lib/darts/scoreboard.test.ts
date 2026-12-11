import { describe, expect, it } from 'vitest'
import { scoreboard } from './scoreboard'
import { HER } from './tournaments'

const days = ['2026-12-11', '2026-12-12', '2026-12-13']

describe('scoreboard', () => {
  it('reads her side whichever side of the match she is on', () => {
    const a = scoreboard({ a: HER, b: 7, sa: 120, sb: 90 }, days, '2026-12-12')
    const b = scoreboard({ a: 7, b: HER, sa: 90, sb: 120 }, days, '2026-12-12')
    for (const s of [a, b]) {
      expect(s).toMatchObject({ her: 120, theirs: 90, opponent: 7, lead: 30, day: 2, days: 3, lastDay: '2026-12-13' })
      expect(s.status).toBe('You lead by 30 pages')
    }
  })
  it('says how many pages to draw level when behind', () => {
    expect(scoreboard({ a: HER, b: 3, sa: 40, sb: 41 }, days, '2026-12-11').status).toBe('1 page behind: read 1 page to draw level')
    expect(scoreboard({ a: HER, b: 3, sa: 40, sb: 75 }, days, '2026-12-13').status).toBe('35 pages behind: read 35 pages to draw level before tonight ends')
  })
  it('a tie is hers', () => {
    expect(scoreboard({ a: HER, b: 3, sa: 50, sb: 50 }, days, '2026-12-11').status).toBe('Level! A tie goes your way')
  })
  it('cheers on the last day when in front', () => {
    expect(scoreboard({ a: HER, b: 3, sa: 90, sb: 50 }, days, '2026-12-13').status).toBe('You lead by 40 pages. Last day: hold on!')
  })
})
