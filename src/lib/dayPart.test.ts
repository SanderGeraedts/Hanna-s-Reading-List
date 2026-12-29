import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { dayPart, eveningLine, DARTS_NIGHT_LINE, morningLines, morningPlan, nudgeLine, readToday } from './dayPart'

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
    // the greeting card's big number says it (T-0275)
    expect(eveningLine(r)).toBeNull()
  })

  it('says nothing yet when she has not read today, and the nudge leaves the count to the big number', () => {
    const r = readToday([book('Dune', { pages: 300, readingLog: { '2026-12-01': 0.1 } })], TODAY)
    expect(r.read).toBe(false)
    expect(eveningLine(r)).toBeNull()
    expect(nudgeLine(r, 5)).toBe('Read a bit more? A few pages tonight keeps your streak going. 🔥')
    expect(nudgeLine(r, 0)).toContain('starts a streak')
    expect(nudgeLine({ ...r, read: true }, 5)).toContain('One more chapter')
  })
})

describe('today in words, only when the big number has nothing to say (T-0275)', () => {
  it('a sleep read only, and a book without pages or minutes', () => {
    expect(eveningLine(readToday([book('Moon', { status: 'reading', sleepRead: true, pages: 200, readingLog: { [TODAY]: 0.1 } })], TODAY))).toBe('Today you read before sleep. 🌙')
    expect(eveningLine(readToday([book('Zine', { status: 'reading', readingLog: { [TODAY]: 0.1 } })], TODAY))).toBe('Today you read in Zine.')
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
