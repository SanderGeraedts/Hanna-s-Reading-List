import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import type { Book } from '#/lib/library'
import { DayStrip } from './DayStrip'

/** The top of the dashboard: morning or evening (Hanna, 29 November 2026). */

let n = 0
const book = (title: string, extra: Partial<Book> = {}) => ({ id: `b${n++}`, title, authors: ['Ann'], color: '#333', status: 'want', addedAt: 1, ...extra }) as Book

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
    expect(screen.getByText('Today you read 30 pages of Dune.')).toBeTruthy()
    expect(screen.getByText(/Read a bit more\?/)).toBeTruthy()
  })

  it('shows the challenge rings she started at the top, and opens the challenge', () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 2, 8, 0), toFake: ['Date'] })
    const onOpen = vi.fn()
    // a book finished this year starting with A: the A–Z ring has started
    render(<DayStrip part="morning" books={[book('Anna', { status: 'read', finished: ['2026-03-01'] })]} onOpenChallenges={onOpen} />)
    const ring = screen.getByRole('button', { name: /A–Z/ })
    ring.click()
    expect(onOpen).toHaveBeenCalledWith('alphabet')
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
