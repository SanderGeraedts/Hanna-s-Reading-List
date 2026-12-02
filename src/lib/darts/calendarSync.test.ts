import { describe, expect, it } from 'vitest'
import { mergeCalendar } from './calendarSync'
import { dartsDays, setDartsDay } from './store'
import type { Darts } from './store'
import { decodeWindows, encodeWindows } from './tournaments'

/** A tournament that has started keeps its dates and darts days (Hanna, 3 December 2026). */
describe('a running tournament stays as it was', () => {
  const window = { code: 'g', start: '2026-12-01', end: '2026-12-10' }
  let d: Darts = { t: encodeWindows([window]) }
  for (const day of ['2026-12-01', '2026-12-05', '2026-12-08']) d = setDartsDay(d, day, true, '2026-11-30')

  it('a darts day taken out of the calendar mid-tournament stays', () => {
    const next = mergeCalendar(d, { days: ['2026-12-05'], windows: [window] }, '2026-12-04', ['2026-12-05', '2026-12-08'])
    expect([...dartsDays(next)].sort()).toEqual(['2026-12-01', '2026-12-05', '2026-12-08'])
  })

  it('a new day or moved dates mid-tournament change nothing; after it ends the calendar counts again', () => {
    const next = mergeCalendar(d, { days: ['2026-12-05', '2026-12-06', '2026-12-08', '2026-12-20'], windows: [{ ...window, end: '2026-12-12' }] }, '2026-12-04')
    expect(dartsDays(next).has('2026-12-06')).toBe(false)
    expect(dartsDays(next).has('2026-12-20')).toBe(true)
    expect(decodeWindows(next.t)).toEqual([window])
  })

  it('before it starts, the calendar still moves it', () => {
    const next = mergeCalendar(d, { days: [], windows: [{ ...window, start: '2026-12-02' }] }, '2026-11-30')
    expect(decodeWindows(next.t)).toEqual([{ ...window, start: '2026-12-02' }])
  })
})
