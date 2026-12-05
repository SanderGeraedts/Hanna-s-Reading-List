import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import type { Columns } from './dashboardLayout'
import { DEFAULT_LAYOUT } from './dashboardLayout'
import { dayPart, eveningLine, isDefaultToday, DARTS_NIGHT_LINE, morningLines, morningPlan, nudgeLine, readToday, timeOfDayColumns } from './dayPart'

/** The dashboard's morning and evening view (Hanna, 29 November 2026). */

let n = 0
const book = (title: string, extra: Partial<Book> = {}) => ({ id: `b${n++}`, title, authors: ['Ann'], color: '#333', status: 'want', addedAt: 1, ...extra }) as Book
const at = (h: number, m = 0) => new Date(2026, 11, 2, h, m)
const TODAY = '2026-12-02'

describe('morning or evening', () => {
  it('switches to the evening at 17:00 and back to the morning after midnight', () => {
    expect(dayPart(at(8))).toBe('morning')
    expect(dayPart(at(16, 59))).toBe('morning')
    expect(dayPart(at(17))).toBe('evening')
    expect(dayPart(at(23, 30))).toBe('evening')
    expect(dayPart(at(0, 10))).toBe('morning')
  })
})

describe('the Today order', () => {
  const def = DEFAULT_LAYOUT.sections.today

  it('morning: the fact of the day (and its checkout puzzle) comes up, under Waiting for you', () => {
    const [left, right] = timeOfDayColumns(def, 'morning')
    expect(left).toEqual(def[0])
    expect(right.slice(0, 2)).toEqual(['waiting', 'fact'])
    expect([...right].sort()).toEqual([...def[1]].sort())
  })

  it('evening: Your week right under Reading today, the fact at the bottom', () => {
    const [left, right] = timeOfDayColumns(def, 'evening')
    expect(left.slice(0, 2)).toEqual(['readingtoday', 'yourweek'])
    expect(right.at(-1)).toBe('fact')
    expect([...left].sort()).toEqual([...def[0]].sort())
  })

  it('keeps an order she arranged herself exactly as it is', () => {
    const hers: Columns = [['fact', 'readingtoday', 'upnext'], ['waiting', 'lent']]
    expect(isDefaultToday(hers)).toBe(false)
    expect(timeOfDayColumns(hers, 'morning')).toBe(hers)
    expect(timeOfDayColumns(hers, 'evening')).toBe(hers)
    // and never changes the default it was given
    timeOfDayColumns(def, 'evening')
    expect(isDefaultToday(DEFAULT_LAYOUT.sections.today)).toBe(true)
  })
})

describe('what she read today', () => {
  it('adds up pages and minutes from the reading log, sleep reads as reading only', () => {
    const books = [
      book('Dune', { status: 'reading', pages: 400, readingLog: { [TODAY]: 0.1, '2026-12-01': 0.2 } }),
      book('Audio', { status: 'reading', minutes: 600, readingLog: { [TODAY]: 0.05 } }),
      book('Old', { status: 'read', pages: 100, readingLog: { '2026-11-30': 1 } }),
    ]
    const r = readToday(books, TODAY)
    expect(r).toMatchObject({ read: true, pages: 40, minutes: 30 })
    expect(r.books.map((b) => b.title)).toEqual(['Dune', 'Audio'])
    expect(eveningLine(r)).toBe('Today you read 40 pages and 30 min listened of Dune and Audio.')
  })

  it('says nothing yet when she has not read today, and the nudge mentions her streak', () => {
    const r = readToday([book('Dune', { pages: 300, readingLog: { '2026-12-01': 0.1 } })], TODAY)
    expect(r.read).toBe(false)
    expect(eveningLine(r)).toBeNull()
    expect(nudgeLine(r, 5)).toContain('5-day streak')
    expect(nudgeLine(r, 0)).toContain('starts a streak')
    expect(nudgeLine({ ...r, read: true }, 5)).toContain('One more chapter')
  })
})

describe("today's plan", () => {
  it('names the book she is on, with its progress', () => {
    expect(morningPlan([book('Dune', { status: 'reading', progress: 0.52 })])).toBe("Today's plan: read on in Dune (52%).")
  })
  it('falls back to the first of Up next, and to nothing', () => {
    expect(morningPlan([book('Next', { upNext: 1 })])).toBe("Today's plan: start Next, first on Up next.")
    expect(morningPlan([])).toBeNull()
  })
})

describe('the darts night nudge', () => {
  it('comes first on the morning of a darts day', () => {
    const books = [book('Dune', { status: 'reading', progress: 0.52 })]
    expect(morningLines(books, TODAY, new Set([TODAY]))).toEqual([DARTS_NIGHT_LINE, "Today's plan: read on in Dune (52%)."])
    expect(DARTS_NIGHT_LINE).toBe('Darts night tonight: pages count double! 🎯')
  })
  it('stays away on other days and without a darts calendar', () => {
    expect(morningLines([], TODAY, new Set(['2026-12-03']))).toEqual([])
    expect(morningLines([], TODAY)).toEqual([])
    expect(morningLines([], TODAY, new Set([TODAY]))).toEqual([DARTS_NIGHT_LINE])
  })
})

describe('her concert in the morning strip (Hanna, 5 December 2026)', () => {
  const concerts = [{ i: 'cwinter1', d: '2026-12-13', t: '20:00', n: 'Winter concert', u: 1 }]
  it('counts down first, before the darts nudge and the plan', () => {
    expect(morningLines([], '2026-12-04', new Set(['2026-12-04']), concerts)).toEqual(['🎼 Winter concert in 9 days', DARTS_NIGHT_LINE])
  })
  it('wishes her good luck on the day and asks how it went the morning after', () => {
    expect(morningLines([], '2026-12-13', undefined, concerts)).toEqual(['Good luck tonight! 🎼 Winter concert at 20:00.'])
    expect(morningLines([], '2026-12-14', undefined, concerts)[0]).toMatch(/^How did it go\? 🎼/)
  })
})
