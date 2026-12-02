import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { DUST_DAYS, OPEN_RESTART_DAYS, blowDustPatch, dustLevel, dustingSteps, lastTouched, openedPatch } from './dust'
import { badges as computeBadges } from './badges'

const TODAY = '2026-12-01'
const day = (s: string) => new Date(`${s}T12:00:00`).getTime()
const book = (extra: Partial<Book> = {}): Book => ({ id: 'b', title: 'A Book', authors: ['A'], color: '#335577', status: 'want', addedAt: day('2026-01-10'), pileFrom: '2026-12-01', ...extra })

describe('dust on the pile (Hanna, 29 November)', () => {
  it('comes after 6 months untouched, a bit more after a year', () => {
    expect(dustLevel(book({ addedAt: day('2026-09-01') }), TODAY)).toBe(0)
    expect(dustLevel(book({ addedAt: day('2026-05-01') }), TODAY)).toBe(1)
    expect(dustLevel(book({ addedAt: day('2025-06-01') }), TODAY)).toBe(2)
    expect(DUST_DAYS.light).toBeLessThan(DUST_DAYS.thick)
  })
  it('never on a book she read, is reading, or a wish', () => {
    const old = { addedAt: day('2024-01-01') }
    expect(dustLevel(book({ ...old, status: 'read', finished: ['2024-02-01'] }), TODAY)).toBe(0)
    expect(dustLevel(book({ ...old, status: 'reading' }), TODAY)).toBe(0)
    expect(dustLevel(book({ ...old, wish: true } as Partial<Book>), TODAY)).toBe(0)
  })
  it('the clock starts again when she logs it, starts it, or blew the dust off', () => {
    const old = { addedAt: day('2024-01-01') }
    expect(dustLevel(book({ ...old, readingLog: { '2026-10-01': 10 } }), TODAY)).toBe(0)
    expect(dustLevel(book({ ...old, started: ['2026-11-01'] }), TODAY)).toBe(0)
    expect(dustLevel(book({ ...old, dust: { off: '2026-11-30', blown: 1 } }), TODAY)).toBe(0)
    expect(lastTouched(book({ ...old, dust: { off: '2026-11-30' } }))).toBe('2026-11-30')
  })
  it('blowing it off counts, and opening only saves after a while', () => {
    const b = book({ addedAt: day('2025-01-01'), dust: { off: '2025-03-01', blown: 2 } })
    expect(blowDustPatch(b, TODAY)).toEqual({ dust: { off: TODAY, blown: 3 } })
    expect(openedPatch(b, TODAY)).toEqual({ dust: { off: TODAY, blown: 2 } })
    const fresh = book({ addedAt: day('2026-11-20') })
    expect(OPEN_RESTART_DAYS).toBeGreaterThan(11)
    expect(openedPatch(fresh, TODAY)).toBeNull()
    expect(openedPatch(book({ addedAt: day('2025-01-01'), status: 'read' }), TODAY)).toBeNull()
  })
  it('gives the Tidy shelf badge, bronze to gold, after 10, 25 and 50 blow-offs', () => {
    const books = Array.from({ length: 5 }, (_, i) => book({ id: `b${i}`, dust: { off: `2026-11-2${i}`, blown: 2 } }))
    expect(dustingSteps(books).reduce((s, x) => s + x.n, 0)).toBe(10)
    const badges = computeBadges(books, TODAY)
    const tidy = badges.filter((b) => b.id.startsWith('tidy-'))
    expect(tidy.map((b) => [b.id, b.tier, b.earned])).toEqual([
      ['tidy-10', 'bronze', true],
      ['tidy-25', 'silver', false],
      ['tidy-50', 'gold', false],
    ])
    expect(tidy[0].on).toBe('2026-11-24')
  })
})
