import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { Book } from '#/lib/library'
import { DayStrip } from './DayStrip'

/** The top of the dashboard: morning or evening (Hanna, 29 November 2026). */

let n = 0
const book = (title: string, extra: Partial<Book> = {}) => ({ id: `b${n++}`, title, authors: ['Ann'], color: '#333', status: 'want', addedAt: 1, ...extra }) as Book

/** the big number as she sees it */
const figure = () => {
  const number = document.querySelector('.day-number')
  return number && { label: document.querySelector('.day-number-label')!.textContent, number: number.textContent, unit: document.querySelector('.day-number-side strong')!.textContent, soft: number.classList.contains('soft') }
}

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('the day strip', () => {
  it("shows today's plan in the morning", () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 2, 8, 0), toFake: ['Date'] })
    render(<DayStrip part="morning" books={[book('Dune', { status: 'reading', progress: 0.4 })]} />)
    expect(screen.getByText('Good morning ☀️')).toBeTruthy()
    expect(screen.getByText("Today's plan: read on in Dune (40%).")).toBeTruthy()
  })

  it('says darts night tonight on the morning of a darts day', () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 2, 8, 0), toFake: ['Date'] })
    render(<DayStrip part="morning" books={[]} dartsDays={new Set(['2026-12-02'])} />)
    expect(screen.getByText('Darts night tonight: pages count double! 🎯')).toBeTruthy()
  })

  it('shows what she read today and the nudge in the evening', () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 2, 20, 0), toFake: ['Date'] })
    render(<DayStrip part="evening" books={[book('Dune', { status: 'reading', pages: 300, readingLog: { '2026-12-02': 0.1 } })]} />)
    expect(screen.getByText('Good evening 🌙')).toBeTruthy()
    expect(figure()).toEqual({ label: 'Today:', number: '30', unit: 'pages', soft: false })
    expect(screen.queryByText(/Today you read/)).toBeNull()
    expect(screen.getByText(/Read a bit more\?/)).toBeTruthy()
  })

  it('keeps only the monthly challenge ring: bingo and A–Z live in Fun & extras (Hanna, 28 Dec 2026)', () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 2, 8, 0), toFake: ['Date'] })
    // a book finished this year starting with A: the A–Z ring has started
    render(<DayStrip part="morning" books={[book('Anna', { status: 'read', finished: ['2026-03-01'] })]} />)
    expect(screen.queryByRole('button', { name: /A–Z|bingo/ })).toBeNull()
  })
})

describe('the big number (T-0275)', () => {
  const at = (h = 12) => vi.useFakeTimers({ now: new Date(2026, 11, 2, h, 0), toFake: ['Date'] })
  const dune = (log: Record<string, number>) => book('Dune', { id: 'dune', status: 'reading', pages: 100, readingLog: log })

  it('turns "Yesterday: 84 pages" into "Today: 10 pages" when she logs, without a reload', () => {
    at()
    const { rerender } = render(<DayStrip part="morning" books={[dune({ '2026-12-01': 0.84 })]} />)
    expect(figure()).toEqual({ label: 'Yesterday:', number: '84', unit: 'pages', soft: true })
    expect(screen.getByRole('status').textContent).toBe('Yesterday: 84 pages. 1 day in a row.')
    rerender(<DayStrip part="morning" books={[dune({ '2026-12-01': 0.84, '2026-12-02': 0.1 })]} />)
    expect(figure()).toEqual({ label: 'Today:', number: '10', unit: 'pages', soft: false })
    expect(screen.getByRole('status').textContent).toBe('Today: 10 pages. 2 days in a row.')
  })

  it('says the streak once, and opens the calendar with it; without a streak the invitation', () => {
    at()
    const onOpenCalendar = vi.fn()
    const { rerender } = render(<DayStrip part="morning" books={[dune({ '2026-12-01': 0.84 })]} onOpenCalendar={onOpenCalendar} />)
    fireEvent.click(screen.getByRole('button', { name: '🔥 1 day in a row' }))
    expect(onOpenCalendar).toHaveBeenCalledTimes(1)
    rerender(<DayStrip part="morning" books={[dune({ '2026-11-20': 0.84 })]} />)
    expect(figure()).toMatchObject({ label: 'Last time:', number: '84' })
    expect(screen.getAllByText('Read a little today to start a streak.')).toHaveLength(1)
    // the evening nudge says it already
    rerender(<DayStrip part="evening" books={[dune({ '2026-11-20': 0.84 })]} />)
    expect(screen.queryByText('Read a little today to start a streak.')).toBeNull()
    expect(screen.getByText(/starts a streak/)).toBeTruthy()
  })

  it('keeps the earlier number on a sleep read, with today in words', () => {
    at(20)
    render(<DayStrip part="evening" books={[dune({ '2026-12-01': 0.84 }), book('Moon', { status: 'reading', pages: 100, sleepRead: true, readingLog: { '2026-12-02': 0.2 } })]} />)
    expect(figure()).toMatchObject({ label: 'Yesterday:', number: '84' })
    expect(screen.getByText('Today you read before sleep. 🌙')).toBeTruthy()
  })

  it('shows no number on an empty shelf, and never a 0', () => {
    at()
    render(<DayStrip part="morning" books={[]} />)
    expect(figure()).toBeNull()
    expect(document.querySelector('.day-strip')!.textContent).toBe('Good morning ☀️')
  })

  it("shows at most three of the day's covers, then +1, and a tap opens the book", () => {
    at()
    const onShowBook = vi.fn()
    render(<DayStrip part="morning" books={['A', 'B', 'C', 'D'].map((t, i) => book(t, { id: t, status: 'reading', pages: 100, readingLog: { '2026-12-02': 0.4 - i / 10 } }))} onShowBook={onShowBook} />)
    expect(document.querySelectorAll('.day-covers .cover-btn')).toHaveLength(3)
    expect(screen.getByText('+1')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Open B' }))
    expect(onShowBook).toHaveBeenCalledWith('B')
  })

  it('shows the month goal only when she set one, gold once reached', () => {
    at()
    const onOpen = vi.fn()
    const { rerender } = render(<DayStrip part="morning" books={[dune({ '2026-12-02': 0.4 })]} />)
    expect(document.querySelector('.day-strip-goal')).toBeNull()
    rerender(<DayStrip part="morning" books={[dune({ '2026-12-02': 0.4 })]} goal={{ k: 'p', n: 1000 }} onOpenChallenges={onOpen} />)
    fireEvent.click(screen.getByText('40 of 1,000 pages in December'))
    expect(onOpen).toHaveBeenCalledWith('goal')
    expect(document.querySelector('.day-strip-goal .full')).toBeNull()
    rerender(<DayStrip part="morning" books={[dune({ '2026-12-02': 0.4 })]} goal={{ k: 'p', n: 40 }} />)
    expect(screen.getByText('Goal reached! 🎉')).toBeTruthy()
    expect(document.querySelector('.day-strip-goal .full')).toBeTruthy()
  })

  it('has one still toy, only decoration, and says when it cannot be loaded', () => {
    at()
    const onFail = vi.fn()
    render(<DayStrip part="morning" books={[]} toy={{ src: '/creatures/fox.webp', onFail }} />)
    const toys = document.querySelectorAll<HTMLImageElement>('.day-toy')
    expect(toys).toHaveLength(1)
    expect(toys[0].alt).toBe('')
    act(() => void fireEvent.error(toys[0]))
    expect(onFail).toHaveBeenCalledTimes(1)
  })
})

describe("the goodnight line's 'Night →' (4 Dec 2026)", () => {
  it('opens the Night page after 22:00, and is not there earlier in the evening', () => {
    const onOpenNight = vi.fn()
    vi.useFakeTimers({ now: new Date(2026, 11, 2, 22, 30), toFake: ['Date'] })
    render(<DayStrip part="evening" books={[]} onOpenNight={onOpenNight} />)
    screen.getByRole('button', { name: 'Night →' }).click()
    expect(onOpenNight).toHaveBeenCalled()
    cleanup()
    vi.useFakeTimers({ now: new Date(2026, 11, 2, 20, 0), toFake: ['Date'] })
    render(<DayStrip part="evening" books={[]} onOpenNight={onOpenNight} />)
    expect(screen.queryByRole('button', { name: 'Night →' })).toBeNull()
  })
})
