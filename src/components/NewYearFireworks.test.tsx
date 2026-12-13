import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { Book } from '#/lib/library'
import { NEW_YEAR_SEEN_KEY } from '#/lib/newYear'
import { CelebrationCard } from './CelebrationCard'
import { FIREWORKS_MS, NewYearFireworks } from './NewYearFireworks'

/** New Year's Eve's countdown and New Year's fireworks over the shelf (T-0204). */

const books = [
  { id: 'a', title: 'A', pages: 300, finished: ['2026-03-01'] },
  { id: 'b', title: 'B', pages: 200, finished: ['2026-12-31'] },
] as unknown as Book[]

const motion = (reduce: boolean) =>
  vi.spyOn(window, 'matchMedia').mockImplementation((q: string) => ({ matches: reduce && q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList)

beforeEach(() => localStorage.clear())
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe("New Year's Eve's countdown", () => {
  it('shows in the celebration card on 31 December, counting to the new year', () => {
    render(<CelebrationCard books={books} settings={{}} now={new Date(2026, 11, 31, 19, 48)} />)
    expect(screen.getByRole('timer').textContent).toBe('🕛 4 h 12 min to 2027')
  })
  it('is gone on 1 January', () => {
    render(<CelebrationCard books={books} settings={{}} now={new Date(2027, 0, 1, 10, 0)} />)
    expect(screen.queryByRole('timer')).toBeNull()
  })
})

describe("New Year's fireworks", () => {
  it('on the first visit on 1 January: fireworks, then the "2027!" card with last year; once per device', () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] })
    vi.setSystemTime(new Date(2027, 0, 1, 9, 30))
    motion(false)
    const story = vi.fn()
    const { container } = render(<NewYearFireworks books={books} shown onStory={story} />)
    expect(container.querySelector('.ny-fireworks')).toBeTruthy()
    expect(screen.getByRole('heading', { name: '2027!' })).toBeTruthy()
    expect(screen.getByText('Your 2026: 2 books finished and 500 pages.')).toBeTruthy()
    expect(localStorage.getItem(NEW_YEAR_SEEN_KEY)).toBe('2027')
    act(() => void vi.advanceTimersByTime(FIREWORKS_MS + 10))
    expect(container.querySelector('.ny-fireworks')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Play your 2026 story' }))
    expect(story).toHaveBeenCalledWith(2026)
    expect(screen.queryByRole('heading', { name: '2027!' })).toBeNull()
    cleanup()
    // the next visit that day: nothing
    render(<NewYearFireworks books={books} shown />)
    expect(screen.queryByRole('heading', { name: '2027!' })).toBeNull()
  })

  it('a tap ends the fireworks; ✕ closes the card', () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] })
    vi.setSystemTime(new Date(2027, 0, 1, 0, 0, 5))
    motion(false)
    const { container } = render(<NewYearFireworks books={books} shown />)
    fireEvent.click(container.querySelector('.ny-fireworks')!)
    expect(container.querySelector('.ny-fireworks')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('with reduced motion: only the card', () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] })
    vi.setSystemTime(new Date(2027, 0, 1, 12, 0))
    motion(true)
    const { container } = render(<NewYearFireworks books={books} shown />)
    expect(container.querySelector('.ny-fireworks')).toBeNull()
    expect(screen.getByRole('heading', { name: '2027!' })).toBeTruthy()
  })

  it('waits until the shelf is on screen', () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] })
    vi.setSystemTime(new Date(2027, 0, 1, 12, 0))
    motion(false)
    const { rerender } = render(<NewYearFireworks books={books} shown={false} />)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(localStorage.getItem(NEW_YEAR_SEEN_KEY)).toBeNull()
    rerender(<NewYearFireworks books={books} shown />)
    expect(screen.getByRole('dialog')).toBeTruthy()
  })

  it('at midnight on New Year\'s Eve, while she is on the site', () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] })
    vi.setSystemTime(new Date(2026, 11, 31, 23, 59, 0))
    motion(true)
    render(<NewYearFireworks books={books} shown />)
    expect(screen.queryByRole('dialog')).toBeNull()
    act(() => void vi.advanceTimersByTime(61_000))
    expect(screen.getByRole('heading', { name: '2027!' })).toBeTruthy()
  })
})
