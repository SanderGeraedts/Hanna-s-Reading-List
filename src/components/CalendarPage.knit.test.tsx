import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))
vi.mock('#/server/openLibrary', () => ({
  searchBooks: async () => [],
  getWorkDetails: async () => null,
  browseBooks: async () => [],
  lookupIsbn: async () => null,
  getPublishDate: async () => null,
  getCoverChoices: async () => [],
}))

const { CalendarPage } = await import('./CalendarPage')

const css = readFileSync(join(process.cwd(), 'src', 'styles.css'), 'utf8')
/** The last rule for a selector (later rules win at the same weight). */
const rule = (selector: string) => {
  const at = css.lastIndexOf(`\n${selector} {`)
  if (at < 0) throw new Error(`${selector} is not styled`)
  return css.slice(at, css.indexOf('}', at))
}

/** The knitted month (T-0244): wool shades, one mark a day, the month card. */

const read: Book = {
  id: 'r',
  title: 'The Garden Raven',
  authors: ['Someone'],
  color: '#888888',
  status: 'read',
  addedAt: 0,
  pages: 400,
  started: ['2026-12-01'],
  finished: ['2026-12-13'],
  readingLog: { '2026-12-01': 0.02, '2026-12-13': 0.3 },
  journal: { '2026-12-13': 'Lovely' },
}
const day = (n: number) => screen.getAllByRole('button').find((b) => (b.getAttribute('aria-label') ?? '').startsWith(`${n} December`))!

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 19, 10, 0))
})
afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.useRealTimers()
})

describe('the knitted month', () => {
  it('shades each day by how much she read and says it in the day’s name', () => {
    render(<CalendarPage books={[read]} onShowBook={() => {}} onUpdate={() => {}} startMonth="2026-12" />)
    expect(day(13).closest('td')!.className).toContain('level-4')
    expect(day(13).getAttribute('aria-label')).toMatch(/^13 December: read a lot; The Garden Raven, you /)
    expect(day(1).closest('td')!.className).toContain('level-1')
    expect(day(1).getAttribute('aria-label')).toMatch(/^1 December: read; /)
    expect(day(2).closest('td')!.className).toContain('level-0')
    expect(day(19).closest('td')!.className).toContain('today')
  })

  it('shows one mark a day: Christmas, not the note', () => {
    render(<CalendarPage books={[{ ...read, readingLog: { '2026-12-25': 0.1 }, journal: { '2026-12-25': 'x' }, finished: [] }]} onShowBook={() => {}} onUpdate={() => {}} startMonth="2026-12" />)
    const marks = day(25).querySelectorAll('.day-chip-mark')
    expect(marks.length).toBe(1)
    expect(marks[0].textContent).toBe('🎄')
  })

  it('has a month card whose best day opens that day', () => {
    render(<CalendarPage books={[read]} onShowBook={() => {}} onUpdate={() => {}} startMonth="2026-12" />)
    const card = screen.getByRole('region', { name: 'December 2026 in numbers' })
    expect(card.textContent).toContain('1book finished')
    expect(card.textContent).toContain('128pages')
    expect(card.textContent).toContain('2reading days')
    fireEvent.click(screen.getByRole('button', { name: 'Sun 13' }))
    expect(day(13).getAttribute('aria-pressed')).toBe('true')
    expect(document.querySelector('.calendar-day')!.textContent).toContain('✎ A note')
  })

  it('makes the best day a big link, beating the dashboard’s plain link style', () => {
    const r = rule('.calendar-month-facts .link-btn.calendar-best-day')
    expect(r).toContain('font-family: var(--serif)')
    expect(r).toContain('font-size: 1.6rem')
    expect(r).toContain('color: var(--accent)')
    expect(r).toContain('text-decoration: underline')
  })

  it('lets the page shrink to a phone and its rows wrap', () => {
    expect(rule('.calendar-page')).toContain('grid-template-columns: minmax(0, 1fr)')
    expect(css).toMatch(/\.calendar-page > \.challenges-head,\s*\.calendar-page > \.calendar-nav,\s*\.calendar-page \.segmented \{\s*flex-wrap: wrap;/)
  })

  it('shows a clear focus ring on a day, today too, without dropping today’s stitches', () => {
    const focus = rule('.calendar-big .day-cell:focus-visible')
    expect(focus).toContain('outline: 3px solid var(--text)')
    expect(rule('.calendar-big td.today .day-cell::after')).toContain('border: 2px dashed var(--yarn-deep)')
    expect(css).not.toMatch(/\.calendar-big td\.today \.day-cell \{[^}]*outline/)
  })

  it('writes the Week’s day numbers in the card’s text colour', () => {
    expect(rule('.calendar-week-day')).toContain('color: var(--text)')
  })

  it('writes the Week’s tournament name in the text colour, not plum on a dark card', () => {
    const r = rule('.week-tournament')
    expect(r).toContain('color: var(--text)')
    expect(r).not.toContain('--darts-plum')
  })

  it('puts the mark under the number on a phone, so the chips never overlap (tester, T-0244)', () => {
    const at = css.search(/@media \(max-width: 380px\) \{\s*\.calendar-big \.day-chip-mark \{/)
    expect(at).toBeGreaterThan(0)
    const block = css.slice(at, css.indexOf('\n}', at))
    expect(block).toMatch(/\.day-chip-mark \{\s*left: 0\.2rem;\s*right: auto;\s*top: 1\.45rem;/)
    expect(block).toMatch(/\.day-cell:has\(\.day-chip-mark\) \{\s*padding-top: 2\.7rem;/)
  })

  it('has no card for a month to come', () => {
    render(<CalendarPage books={[read]} onShowBook={() => {}} onUpdate={() => {}} startMonth="2027-02" />)
    expect(screen.queryByRole('region', { name: /in numbers/ })).toBeNull()
  })
})
