import { describe, expect, it } from 'vitest'
import {
  CELEBRATIONS,
  birthdayIn,
  celebrationsOn,
  easterSunday,
  intocht,
  kingsDay,
  lastWeekday,
  monthMarks,
  nextOccurrence,
  nthWeekday,
  occurrence,
  previousOccurrence,
  roomTouches,
} from './celebrations'

const ids = (day: string, s = {}) => celebrationsOn(day, s).map((o) => o.id)
const at = (day: string, hour = 12) => new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), hour, 0)

describe('celebration dates', () => {
  it('works out Easter Sunday', () => {
    expect(easterSunday(2024)).toBe('2024-03-31')
    expect(easterSunday(2025)).toBe('2025-04-20')
    expect(easterSunday(2026)).toBe('2026-04-05')
    expect(easterSunday(2027)).toBe('2027-03-28')
  })
  it("moves King's Day to the 26th when the 27th is a Sunday", () => {
    expect(kingsDay(2025)).toBe('2025-04-26')
    expect(kingsDay(2026)).toBe('2026-04-27')
    expect(kingsDay(2031)).toBe('2031-04-26')
  })
  it('finds the intocht on the Saturday from 12 to 18 November', () => {
    expect(intocht(2024)).toBe('2024-11-16')
    expect(intocht(2025)).toBe('2025-11-15')
    expect(intocht(2026)).toBe('2026-11-14')
  })
  it('finds nth and last weekdays', () => {
    expect(nthWeekday(2027, 5, 0, 2)).toBe('2027-05-09') // Mother's Day
    expect(nthWeekday(2027, 6, 0, 3)).toBe('2027-06-20') // Father's Day
    expect(nthWeekday(2025, 10, 3, 1)).toBe('2025-10-01') // Kinderboekenweek 2025 started 1 October
    expect(lastWeekday(2026, 10, 0)).toBe('2026-10-25') // the clocks go back
  })
  it('puts a 29 February birthday on 28 February in other years', () => {
    expect(birthdayIn(2027, '02-29')).toBe('2027-02-28')
    expect(birthdayIn(2028, '02-29')).toBe('2028-02-29')
    expect(birthdayIn(2027, 'nope')).toBeUndefined()
    expect(birthdayIn(2027, undefined)).toBeUndefined()
  })
  it('gives every celebration a span in a year once the birthdays are set', () => {
    for (const { id } of CELEBRATIONS) {
      const o = occurrence(id, 2027, { birthday: '05-14', dogBirthday: '09-03' })
      expect(o, id).not.toBeNull()
      expect(o!.from <= o!.to, id).toBe(true)
    }
  })
  it('leaves the birthdays out until they are set', () => {
    expect(occurrence('birthday', 2027)).toBeNull()
    expect(occurrence('dog-birthday', 2027)).toBeNull()
  })
})

describe('celebrationsOn', () => {
  it('names the days on a date', () => {
    expect(ids('2027-04-27')).toEqual(['kings-day'])
    expect(ids('2027-10-31')).toEqual(['autumn-cosy', 'halloween'])
    expect(ids('2027-06-21')).toContain('pride')
    expect(ids('2027-06-21')).toContain('summer-start')
    expect(ids('2027-03-03')).toEqual([])
  })
  it("carries New Year's Eve into 1 January", () => {
    const o = celebrationsOn('2027-01-01')
    expect(o.map((x) => x.id)).toEqual(['new-year'])
    expect(o[0].year).toBe(2026)
  })
  it('keeps Sinterklaas from the intocht to 6 December, beside the Christmas season', () => {
    expect(ids('2026-11-14')).toEqual(['sinterklaas'])
    expect(ids('2026-12-06')).toEqual(['sinterklaas'])
    expect(ids('2026-12-07')).toEqual([])
  })
  it('knows her birthday from her settings', () => {
    expect(ids('2027-05-14', { birthday: '05-14' })).toEqual(['birthday'])
    expect(ids('2027-05-14', { birthday: '05-14', off: ['birthday'] })).toEqual([])
  })
  it('skips what she switched off', () => {
    expect(ids('2027-10-31', { off: ['halloween', 'autumn-cosy'] })).toEqual([])
  })
})

describe('next and previous occurrences', () => {
  it('finds the next one, also across the year', () => {
    expect(nextOccurrence('valentine', '2026-11-30')!.from).toBe('2027-02-14')
    expect(nextOccurrence('new-year', '2027-01-01')!.year).toBe(2026)
    expect(previousOccurrence('birthday', '2027-05-14', { birthday: '05-14' })!.from).toBe('2026-05-14')
  })
})

describe('monthMarks', () => {
  it('marks a long celebration on its first day and its big day only', () => {
    const june = monthMarks(2027, 6)
    expect(june.get('2027-06-01')!.map((c) => c.id)).toContain('pride')
    expect(june.has('2027-06-02')).toBe(false)
    const dec = monthMarks(2027, 12)
    expect(dec.get('2027-12-05')!.map((c) => c.id)).toEqual(['sinterklaas'])
    expect(dec.has('2027-12-04')).toBe(false)
    expect(dec.get('2027-12-31')!.map((c) => c.id)).toEqual(['new-year'])
  })
})

describe('roomTouches', () => {
  it('shows the letter H until 5 December, then the shoe, and the surprise on the morning of the 6th', () => {
    expect(roomTouches(at('2026-11-20'))).toEqual(['sint-letter'])
    expect(roomTouches(at('2026-12-05'))).toEqual(['sint-letter', 'sint-shoe'])
    expect(roomTouches(at('2026-12-06', 9))).toEqual(['sint-shoe', 'sint-surprise'])
    expect(roomTouches(at('2026-12-06', 15))).toEqual([])
  })
  it('lights fireworks from 23:00 on 31 December and all of 1 January', () => {
    expect(roomTouches(at('2026-12-31', 20))).toEqual(['oliebollen'])
    expect(roomTouches(at('2026-12-31', 23))).toEqual(['oliebollen', 'fireworks'])
    expect(roomTouches(at('2027-01-01', 10))).toEqual(['oliebollen', 'fireworks'])
  })
  it('brings out the bats on Halloween evenings', () => {
    expect(roomTouches(at('2027-10-31', 12), { off: ['autumn-cosy'] })).toEqual(['halloween'])
    expect(roomTouches(at('2027-10-31', 20), { off: ['autumn-cosy'] })).toEqual(['halloween', 'halloween-night'])
  })
  it("has nothing in the room for the dog's birthday", () => {
    expect(roomTouches(at('2027-09-03'), { dogBirthday: '09-03' })).toEqual([])
  })
})
