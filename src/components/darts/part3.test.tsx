import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { Book } from '#/lib/library'
import type { Darts } from '#/lib/darts/store'
import { setDartsDay } from '#/lib/darts/store'
import { encodeWindows } from '#/lib/darts/tournaments'
import { CalendarLink, GUIDE, WRONG } from './CalendarLink'
import { DartsWeekCard, DartsWeekDays } from './DartsWeekCard'
import { BookRanking } from './BookRanking'
import { TournamentsSlot } from './TournamentsSlot'
import { FactCard } from '../DashboardExtras'
import type { DartsState } from './useDarts'
import { lineBitsCalendar } from './lineCalendar'

/** Darts part 3's pieces as a user meets them (T-0152 Design). Made-up calendar parts only. */

const ID = 'c_fakecalendar0000'
const TOKEN = 'madeuptoken1234567890abcdef'
const GOOD = `https://calendar.google.com/calendar/ical/${ID}%40group.calendar.google.com/private-${TOKEN}/basic.ics`

const stateOf = (darts: Darts, today: string, save: (d: Darts) => boolean = vi.fn((_d: Darts) => true)): DartsState => ({
  darts,
  save,
  notSent: false,
  byDay: {},
  finishes: [],
  game: null,
  today,
})

beforeEach(() => localStorage.clear())
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('the darts calendar link', () => {
  it('shows the six steps under "How do I get it?"', () => {
    render(<CalendarLink linked={false} onLink={() => {}} onRemove={() => {}} />)
    expect(screen.getByText('How do I get it?')).toBeTruthy()
    expect(screen.getAllByRole('listitem')).toHaveLength(6)
    expect(GUIDE[5]).toBe('Paste it here.')
  })

  it('a wrong address says so under the field, keeps it, and saves nothing', () => {
    const onLink = vi.fn()
    render(<CalendarLink linked={false} onLink={onLink} onRemove={() => {}} />)
    const field = screen.getByLabelText('Secret iCal address') as HTMLInputElement
    expect(field.getAttribute('autocomplete')).toBe('off')
    expect(field.getAttribute('spellcheck')).toBe('false')
    fireEvent.change(field, { target: { value: 'https://example.com/calendar.ics' } })
    fireEvent.click(screen.getByText('Link'))
    expect(screen.getByRole('alert').textContent).toBe(WRONG)
    expect(field.getAttribute('aria-describedby')).toBe(screen.getByRole('alert').id)
    expect(field.value).toBe('https://example.com/calendar.ics')
    expect(onLink).not.toHaveBeenCalled()
  })

  it('a right one (Enter links too) saves only the two parts, then "Linked ✓" shows no part of it', () => {
    let linked = false
    const onLink = vi.fn(() => {
      linked = true
    })
    const { container, rerender } = render(<CalendarLink linked={linked} onLink={onLink} onRemove={() => {}} />)
    const field = screen.getByLabelText('Secret iCal address')
    fireEvent.change(field, { target: { value: GOOD } })
    fireEvent.keyDown(field, { key: 'Enter' })
    expect(onLink).toHaveBeenCalledWith(`${ID}/${TOKEN}`)
    rerender(<CalendarLink linked={linked} onLink={onLink} onRemove={() => {}} />)
    expect(screen.getByText('Linked ✓')).toBeTruthy()
    expect(screen.getByText('Replace')).toBeTruthy()
    expect(screen.getByText('Remove')).toBeTruthy()
    expect(container.innerHTML).not.toContain(TOKEN)
    expect(container.innerHTML).not.toContain(ID)
    // Replace shows an empty field again, never pre-filled
    fireEvent.click(screen.getByText('Replace'))
    expect((screen.getByLabelText('Secret iCal address') as HTMLInputElement).value).toBe('')
    expect(screen.getByText('Cancel')).toBeTruthy()
  })

  it('Remove goes at once, with a short Undo and no pop-up', () => {
    const onRemove = vi.fn()
    const onUndo = vi.fn()
    const { rerender } = render(<CalendarLink linked onLink={() => {}} onRemove={onRemove} onUndo={onUndo} />)
    fireEvent.click(screen.getByText('Remove'))
    expect(onRemove).toHaveBeenCalled()
    rerender(<CalendarLink linked={false} onLink={() => {}} onRemove={onRemove} onUndo={onUndo} />)
    expect(screen.queryByRole('dialog')).toBeNull()
    fireEvent.click(screen.getByText('Undo'))
    expect(onUndo).toHaveBeenCalled()
  })
})

describe('Monday ticks', () => {
  it('seven day buttons in a group, pressed when ticked, read as "Thursday 3, ticked"; days before today fixed', () => {
    const save = vi.fn((_d: Darts) => true)
    const darts = setDartsDay({}, '2026-12-03', true, '2026-12-01')
    render(<DartsWeekDays state={stateOf(darts, '2026-12-01', save)} />)
    const group = screen.getByRole('group', { name: 'Darts this week' })
    const days = group.querySelectorAll('button')
    expect(days).toHaveLength(7)
    const thu = screen.getByRole('button', { name: 'Thursday 3, ticked' })
    expect(thu.getAttribute('aria-pressed')).toBe('true')
    expect((screen.getByRole('button', { name: 'Monday 30' }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Friday 4' }))
    const saved = save.mock.calls[0][0] as Darts
    expect(saved.d).toBeDefined()
  })

  it('"No darts this week" answers with nothing ticked', () => {
    const onNone = vi.fn()
    const save = vi.fn((_d: Darts) => true)
    render(<DartsWeekCard state={stateOf({}, '2026-11-30', save)} onNone={onNone} />)
    expect(screen.getByText('Darts this week?')).toBeTruthy()
    fireEvent.click(screen.getByText('No darts this week'))
    expect(onNone).toHaveBeenCalled()
    expect(save).not.toHaveBeenCalled()
  })
})

describe('the dashboard line bits', () => {
  it('"Darts day ✓" on a darts day and the countdown from 30 days before', () => {
    const darts: Darts = { ...setDartsDay({}, '2026-11-29', true, '2026-11-29'), t: encodeWindows([{ code: 'w', start: '2026-12-11', end: '2027-01-03' }]) }
    expect(lineBitsCalendar(stateOf(darts, '2026-11-29'))).toEqual(['Darts day ✓', 'Worlds start in 12 days'])
    expect(lineBitsCalendar(stateOf({}, '2026-11-29'))).toEqual([])
  })
})

const book = (id: string, over: Partial<Book> = {}): Book =>
  ({ id, title: `Title ${id}`, authors: ['A'], status: 'read', addedAt: '2026-01-01', ...over }) as Book

describe('the book ranking', () => {
  it('picks by tap or keyboard, Back undoes the last pick, and the champion is saved', () => {
    const books = [1, 2, 3, 4].map((i) => book(`b${i}`, { rating: 5 - i * 0.5, finished: ['2026-05-0' + i] }))
    const save = vi.fn((_d: Darts) => true)
    render(<BookRanking books={books} state={stateOf({}, '2026-11-29', save)} />)
    expect(screen.getByText('Book ranking 2026')).toBeTruthy()
    expect(screen.getByText('Semi-final · match 1 of 2')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Pick Title b4' }))
    expect(screen.getByText('Semi-final · match 2 of 2')).toBeTruthy()
    fireEvent.click(screen.getByText('Back'))
    expect(screen.getByText('Semi-final · match 1 of 2')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Pick Title b1' }))
    fireEvent.click(screen.getByRole('button', { name: 'Pick Title b2' }))
    expect(screen.getByText('Final · match 1 of 1')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Pick Title b2' }))
    expect(screen.getByText('Champion: Title b2 🏆')).toBeTruthy()
    expect((save.mock.calls.at(-1)![0] as Darts).w).toEqual({ 2026: 'b2' })
  })

  it('under 2 books finished this year it says how to start', () => {
    render(<BookRanking books={[book('x', { finished: ['2026-01-01'] })]} state={stateOf({}, '2026-11-29')} />)
    expect(screen.getByText('Finish 2 books this year to start your ranking.')).toBeTruthy()
  })
})

describe('the tournaments slot', () => {
  const pages = (from: string, n: number, per: number) => {
    const log: Record<string, number> = {}
    for (let i = 0; i < n; i++) {
      const d = new Date(`${from}T00:00:00Z`)
      d.setUTCDate(d.getUTCDate() + i)
      log[d.toISOString().slice(0, 10)] = per
    }
    return log
  }

  it('a running knock-out shows her path; the whole bracket has a round picker; Between legs on a darts day', () => {
    let d: Darts = { k: '2026-11-01', t: encodeWindows([{ code: 'w', start: '2026-12-11', end: '2027-01-03' }]) }
    for (const day of ['2026-12-11', '2026-12-13', '2026-12-15', '2026-12-17', '2026-12-19']) d = setDartsDay(d, day, true, '2026-12-01')
    const books = [book('r', { status: 'reading', pages: 3000, readingLog: pages('2026-11-01', 50, 0.02) } as Partial<Book>)]
    render(<TournamentsSlot books={books} state={stateOf(d, '2026-12-13')} nick="Queen" worm="The Bookworm" />)
    expect(screen.getByRole('heading', { name: 'World Championship 2027' })).toBeTruthy()
    expect(screen.getByText(/^Last 32 · You \d+ – \d+ /)).toBeTruthy()
    fireEvent.click(screen.getByText('Whole bracket'))
    expect(screen.getByRole('group', { name: 'Round' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Between legs' })).toBeTruthy()
    expect(screen.getByText('Darts night · pages ×2')).toBeTruthy()
    // review fix 3: Between legs starts part 3's cards, across both columns on a computer
    expect(screen.getByRole('heading', { name: 'Between legs' }).closest('section')!.classList.contains('darts-wide')).toBe(true)
    expect(screen.getByRole('heading', { name: 'Order of Merit' })).toBeTruthy()
  })

  it('the Premier League shows a table of 8 with her row', () => {
    let d: Darts = { k: '2026-11-01', t: encodeWindows([{ code: 'p', start: '2027-02-04', end: '2027-02-25' }]) }
    for (const day of ['2027-02-04', '2027-02-11', '2027-02-18', '2027-02-25']) d = setDartsDay(d, day, true, '2027-01-01')
    render(<TournamentsSlot books={[]} state={stateOf(d, '2027-02-12')} nick="Queen" worm="The Bookworm" />)
    expect(screen.getByRole('heading', { name: 'Premier League 2027' })).toBeTruthy()
    const rows = document.querySelectorAll('.darts-tournament-table tbody tr, section[aria-labelledby="darts-tournament-p"] tbody tr')
    expect(rows).toHaveLength(8)
    expect(document.querySelector('section[aria-labelledby="darts-tournament-p"] tr.her')?.textContent).toContain('Queen')
    expect(screen.getByText(/^Next night: Thu · vs /)).toBeTruthy()
  })
})

describe('Fact of the day on a darts day', () => {
  it('is labelled "🎯 Darts fact"', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 3, 10, 0))
    const books = [book('r', { status: 'reading', pages: 300, readingLog: { '2026-12-03': 0.1 } } as Partial<Book>)]
    render(<FactCard books={books} dartsDays={new Set(['2026-12-03'])} />)
    expect(screen.getByText('Darts fact')).toBeTruthy()
  })
})

describe('the lit room scoreboard (second review)', () => {
  it('a 12-character name never runs into the score: smaller text, then cut with "…"', async () => {
    const { fitName, scoreboardFont } = await import('./DartsRoom')
    // a stand-in for the canvas: every character 0.6 of the font size wide
    const width = (f: number, s: string) => Array.from(s).length * f * 0.6
    const room = 242 - width(26, '245') - 18 - 14
    const f = scoreboardFont('The Bookworm', room, width)
    expect(f).toBeLessThan(26)
    expect(width(f, fitName('The Bookworm', room, (s) => width(f, s)))).toBeLessThanOrEqual(room)
    const long = fitName('Bartholomew the Great', room, (s) => width(18, s))
    expect(long.endsWith('…')).toBe(true)
    expect(width(18, long)).toBeLessThanOrEqual(room)
    expect(fitName('Queen', room, (s) => width(26, s))).toBe('Queen')
  })

  it('with sets and legs (every day, Hanna 3 December) the name stops before the sets column', async () => {
    const { NAME_ROOM, SCORE_COLUMNS, fitName, scoreboardFont } = await import('./DartsRoom')
    const width = (f: number, s: string) => Array.from(s).length * f * 0.6
    // the columns sit left to right: sets, legs, then the score ("501" at 26 px) without touching
    expect(SCORE_COLUMNS.sets).toBeLessThan(SCORE_COLUMNS.legs)
    expect(SCORE_COLUMNS.legs + width(20, '2') / 2).toBeLessThan(SCORE_COLUMNS.score - width(26, '501'))
    expect(14 + NAME_ROOM).toBeLessThan(SCORE_COLUMNS.sets - width(20, '2') / 2)
    const f = scoreboardFont('The Bookworm', NAME_ROOM, width)
    expect(width(f, fitName('The Bookworm', NAME_ROOM, (s) => width(f, s)))).toBeLessThanOrEqual(NAME_ROOM)
  })

  it("Between legs keeps a card's own class, not part 1's list class", () => {
    const d = setDartsDay({ k: '2026-11-01' }, '2026-12-03', true, '2026-12-01')
    render(<TournamentsSlot books={[]} state={stateOf(d, '2026-12-03')} nick="Queen" worm="The Bookworm" />)
    const card = screen.getByRole('heading', { name: 'Between legs' }).closest('section')!
    expect(card.classList.contains('darts-between')).toBe(true)
    expect(card.classList.contains('darts-legs')).toBe(false)
  })
})
