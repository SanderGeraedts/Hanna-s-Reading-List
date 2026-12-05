import { describe, expect, it } from 'vitest'
import {
  COUNTDOWN_DAYS,
  MAX_CONCERTS,
  MAX_CONCERT_NAME,
  MEDLEY_EACH,
  cleanConcerts,
  concertDayLine,
  concertLines,
  concertMarks,
  concertTickets,
  concertToday,
  concertWhen,
  concertsOf,
  concertsToSaveBack,
  medley,
  mergeConcerts,
  nextConcert,
  withConcert,
  withoutConcert,
} from './concerts'
import type { Concert } from './concerts'
import type { PieceNote } from './music/orchestra'
import { byteSize, cleanExtras, extrasEmpty, extrasEntry, extrasOf } from './extras'
import { cleanChallenges } from './ownChallenges'

/** Her concerts (Hanna, 5 December 2026). */

const T0 = Date.UTC(2026, 11, 5, 10)
const winter = (): Concert[] => withConcert(undefined, { id: 'cwinter1', day: '2026-12-13', time: '20:00', name: 'Winter concert' }, T0)!

describe('adding, changing and deleting a concert', () => {
  it('adds one with a date, a time and a name', () => {
    expect(concertsOf(winter())).toEqual([{ i: 'cwinter1', d: '2026-12-13', t: '20:00', n: 'Winter concert', u: T0 }])
  })

  it('changes it in place, and keeps them in date order', () => {
    let list = winter()
    list = withConcert(list, { day: '2026-11-30', name: 'Autumn concert' }, T0 + 1)!
    list = withConcert(list, { id: 'cwinter1', day: '2026-12-14', time: '15:00', name: 'Winter matinee' }, T0 + 2)!
    expect(concertsOf(list).map((c) => [c.d, c.n, c.t])).toEqual([
      ['2026-11-30', 'Autumn concert', undefined],
      ['2026-12-14', 'Winter matinee', '15:00'],
    ])
  })

  it('never keeps a concert without a real date or a name; trims long names', () => {
    expect(withConcert(undefined, { day: '2026-13-01', name: 'x' }, T0)).toBeUndefined()
    expect(withConcert(undefined, { day: '2026-12-13', name: '   ' }, T0)).toBeUndefined()
    const long = withConcert(undefined, { day: '2026-12-13', time: '25:00', name: 'a'.repeat(80) }, T0)!
    expect(long[0].n).toHaveLength(MAX_CONCERT_NAME)
    expect(long[0].t).toBeUndefined()
  })

  it('a delete stays a short note, so another device deletes it too', () => {
    const gone = withoutConcert(winter(), 'cwinter1', T0 + 5)!
    expect(concertsOf(gone)).toEqual([])
    expect(gone[0]).toEqual({ i: 'cwinter1', d: '2026-12-13', n: '', u: T0 + 5, x: 1 })
    // the other device still had it: the delete wins, as the newer change
    expect(concertsOf(mergeConcerts(winter(), gone))).toEqual([])
    // and a change made after the delete brings it back
    const later = withConcert(winter(), { id: 'cwinter1', day: '2026-12-13', name: 'Winter concert' }, T0 + 9)
    expect(concertsOf(mergeConcerts(gone, later))).toHaveLength(1)
  })

  it('keeps the newest changes when there are too many', () => {
    let list: Concert[] | undefined
    for (let k = 0; k < MAX_CONCERTS + 5; k++) list = withConcert(list, { day: `2027-01-${String((k % 28) + 1).padStart(2, '0')}`, name: `Concert ${k}` }, T0 + k)
    expect(list).toHaveLength(MAX_CONCERTS)
    expect(list!.some((c) => c.n === `Concert ${MAX_CONCERTS + 4}`)).toBe(true)
    expect(list!.some((c) => c.n === 'Concert 0')).toBe(false)
  })

  it('a delete never pushes out one of her concerts (bug hunt, 5 December 2026)', () => {
    let list: Concert[] | undefined
    for (let k = 0; k < MAX_CONCERTS; k++) list = withConcert(list, { day: `2027-02-${String(k + 1).padStart(2, '0')}`, name: `Concert ${k}` }, T0 + k)
    // she deletes one and adds a new one: 16 concerts and a note of the delete
    list = withoutConcert(list, list!.find((c) => c.n === 'Concert 5')!.i, T0 + 100)
    list = withConcert(list, { day: '2027-03-01', name: 'Spring concert' }, T0 + 101)
    const names = concertsOf(list).map((c) => c.n)
    expect(names).toHaveLength(MAX_CONCERTS)
    // her oldest concert (the least recently changed) is still there; only the delete's note made room
    expect(names).toContain('Concert 0')
    expect(names).toContain('Spring concert')
    expect(names).not.toContain('Concert 5')
    expect(list).toHaveLength(MAX_CONCERTS)
  })

  it('drops what is not a concert when loading', () => {
    expect(cleanConcerts('nope')).toBeUndefined()
    expect(cleanConcerts([{ i: 'bad id', d: '2026-12-13', n: 'x', u: 1 }, { i: 'cabcd1', d: '2026-12-13', n: 'Ok', u: 1, extra: 'dropped' }])).toEqual([{ i: 'cabcd1', d: '2026-12-13', n: 'Ok', u: 1 }])
  })
})

describe('merging on load', () => {
  it('saves back what this device has and the server lacks, and nothing when they agree', () => {
    const here = withConcert(winter(), { day: '2027-03-20', name: 'Spring concert' }, T0 + 3)
    expect(concertsOf(concertsToSaveBack(winter(), here))).toHaveLength(2)
    expect(concertsToSaveBack(winter(), winter())).toBeUndefined()
    expect(concertsToSaveBack(undefined, undefined)).toBeUndefined()
  })
})

describe('before, on and after the day', () => {
  const list = winter()

  it('counts down in the morning strip from two weeks before', () => {
    expect(concertLines(list, '2026-11-28')).toEqual([])
    expect(concertLines(list, '2026-11-29')).toEqual([`🎼 Winter concert in ${COUNTDOWN_DAYS} days`])
    expect(concertLines(list, '2026-12-04')).toEqual(['🎼 Winter concert in 9 days'])
    expect(concertLines(list, '2026-12-12')).toEqual(['🎼 Winter concert tomorrow'])
  })

  it('wishes her good luck on the day and asks how it went the morning after', () => {
    expect(concertLines(list, '2026-12-13')).toEqual(['Good luck tonight! 🎼 Winter concert at 20:00.'])
    expect(concertLines(list, '2026-12-14')).toEqual(['How did it go? 🎼 Your ticket for Winter concert is in your Celebrations album.'])
    expect(concertLines(list, '2026-12-15')).toEqual([])
  })

  it('knows the next concert and concert day', () => {
    expect(nextConcert(list, '2026-12-05')?.n).toBe('Winter concert')
    expect(nextConcert(list, '2026-12-13')?.n).toBe('Winter concert')
    expect(nextConcert(list, '2026-12-14')).toBeNull()
    expect(concertToday(list, '2026-12-13')).toBe(true)
    expect(concertToday(list, '2026-12-12')).toBe(false)
  })

  it('gives a ticket from the morning after, newest first', () => {
    const two = withConcert(list, { day: '2026-11-01', name: 'Autumn concert' }, T0 + 1)
    expect(concertTickets(two, '2026-12-13').map((c) => c.n)).toEqual(['Autumn concert'])
    expect(concertTickets(two, '2026-12-14').map((c) => c.n)).toEqual(['Winter concert', 'Autumn concert'])
  })

  it('marks the day on the Calendar and says what it is in the day panel', () => {
    expect([...concertMarks(list, '2026-12-')]).toEqual([['2026-12-13', [{ emoji: '🎼', name: 'Winter concert' }]]])
    expect(concertMarks(list, '2026-11-').size).toBe(0)
    expect(concertDayLine(list[0], '2026-12-04')).toBe('In 9 days, at 20:00')
    expect(concertDayLine(list[0], '2026-12-13')).toBe('Tonight at 20:00: good luck!')
    expect(concertDayLine(list[0], '2026-12-20')).toBe('Your ticket is in your Celebrations album')
    expect(concertWhen(list[0])).toBe('13 December 2026, 20:00')
  })
})

describe("the gala's medley", () => {
  const note = (at: number, dur = 0.5): PieceNote => ({ at, f: 440, dur, voice: 'oboe' } as PieceNote)

  it('plays the opening of each piece one after the other, the newest three', () => {
    const a = [note(0), note(1)]
    const b = [note(0), note(MEDLEY_EACH + 3)]
    const c = [note(0, 2)]
    const d = [note(0)]
    const m = medley([a, b, c, d])
    // a is left out (only the newest three); b's late note is cut off
    expect(m).toHaveLength(3)
    expect(m[0].at).toBe(0)
    expect(m[1].at).toBeCloseTo(0.5 + 0.8)
    expect(m[2].at).toBeCloseTo(0.5 + 0.8 + 2 + 0.8)
  })

  it('cuts a long note at the end of its piece', () => {
    const m = medley([[note(MEDLEY_EACH - 1, 5)]])
    expect(m[0].dur).toBe(1)
    expect(medley([])).toEqual([])
  })
})

describe('in the synced extras', () => {
  it('rides in the extras entry and comes back the same, well under 2 kB when full', () => {
    const concerts = winter()
    const entry = extrasEntry({ concerts }, 2026)
    expect(extrasEmpty({ concerts })).toBe(false)
    expect(cleanExtras(JSON.parse(JSON.stringify(entry)), 2026).concerts).toEqual(concerts)
    expect(extrasOf(cleanChallenges([entry])).concerts).toEqual(concerts)
    let full: Concert[] | undefined
    for (let k = 0; k < MAX_CONCERTS; k++) full = withConcert(full, { day: '2027-01-01', time: '20:00', name: 'x'.repeat(MAX_CONCERT_NAME) }, T0 + k)
    expect(byteSize(full)).toBeLessThan(2 * 1024)
  })
})
