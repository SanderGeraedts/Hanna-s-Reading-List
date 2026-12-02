import { describe, expect, it } from 'vitest'
import { calendarMarks, dayCelebrations, marksKey } from './calendarCelebrations'

const names = (m: Map<string, { name: string }[]>, day: string) => (m.get(day) ?? []).map((c) => c.name)

describe('celebration icons on the Calendar page', () => {
  it('puts Christmas on 25 December, with the other December days', () => {
    const m = calendarMarks(2026, 12)
    expect(m.get('2026-12-25')).toEqual([{ emoji: '🎄', name: 'Christmas' }])
    expect(names(m, '2026-12-05')).toContain('Sinterklaas')
    expect(names(m, '2026-12-31')).toContain("New Year's Eve")
    expect(m.has('2026-12-24')).toBe(false)
  })

  it('has no Christmas outside December', () => {
    const m = calendarMarks(2026, 11)
    expect([...m.values()].flat().some((c) => c.name === 'Christmas')).toBe(false)
  })

  it('shows her birthdays from her settings and leaves out what she switched off', () => {
    const m = calendarMarks(2027, 3, { birthday: '03-14', dogBirthday: '03-20' })
    expect(names(m, '2027-03-14')).toContain('Your birthday')
    expect(names(m, '2027-03-20')).toContain("Your dog's birthday")
    const off = calendarMarks(2027, 3, { birthday: '03-14', off: ['birthday'] })
    expect(names(off, '2027-03-14')).not.toContain('Your birthday')
  })

  it('keys each icon once, in the order of the month', () => {
    const key = marksKey(calendarMarks(2026, 12))
    const list = key.map((c) => c.name)
    expect(new Set(list).size).toBe(list.length)
    expect(list.indexOf('Sinterklaas')).toBeLessThan(list.indexOf('Christmas'))
    expect(list.indexOf('Christmas')).toBeLessThan(list.indexOf("New Year's Eve"))
    expect(marksKey(new Map())).toEqual([])
  })
})

describe('the day panel', () => {
  it('names Christmas', () => {
    expect(dayCelebrations('2026-12-25', {}, new Set(), '2026-12-02')).toEqual([{ emoji: '🎄', name: 'Christmas' }])
    expect(dayCelebrations('2026-12-24', {}, new Set(), '2026-12-02')).toEqual([])
  })

  it('shows a found keepsake, and keeps one not found yet a surprise', () => {
    const found = dayCelebrations('2026-12-05', {}, new Set(['2026-12-01']), '2026-12-02')
    expect(found).toEqual([{ emoji: '🎁', name: 'Sinterklaas', keepsake: 'Keepsake: 🍫 A chocolate letter H' }])
    const toFind = dayCelebrations('2026-12-31', {}, new Set(), '2026-12-02')
    expect(toFind).toEqual([{ emoji: '🎆', name: "New Year's Eve", keepsake: 'A keepsake to find: read on this day' }])
    const missed = dayCelebrations('2026-12-21', {}, new Set(), '2026-12-30')
    expect(missed[0].keepsake).toBe('Keepsake not found')
  })

  it('names New Year on 1 January and gives no keepsake line before the keepsakes began', () => {
    expect(dayCelebrations('2027-01-01', {}, new Set(), '2027-01-01')[0].name).toBe('New Year')
    const oldHalloween = dayCelebrations('2025-10-31', {}, new Set(), '2026-12-02')
    expect(oldHalloween.map((c) => c.name)).toContain('Halloween')
    expect(oldHalloween.every((c) => c.keepsake === undefined)).toBe(true)
  })
})
