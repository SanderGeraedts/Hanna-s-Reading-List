import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'
import { SENT_BACK_KEY, readSentBack } from '#/lib/blindDate'
import { BlindDateCard, UNWRAP_MS } from './BlindDateCard'
import { UpNextCard } from './UpNext'
import { FinishCard } from './FinishCard'

/**
 * The blind date sheet (T-0179): one parcel with only a length clue, unwrapped into "Let's read
 * it" or "Not now"; with reduced motion it opens at once. The bow in Up next, the sticker on the
 * finish card.
 */

const book = (id: string, extra: Partial<Book> = {}): Book => ({ id, title: `Title ${id}`, authors: [`Author ${id}`], color: '#ccc', status: 'want', addedAt: 1, ...extra })

const matchReduced = (reduce: boolean) => {
  window.matchMedia = ((query: string) => ({
    matches: reduce && query.includes('prefers-reduced-motion'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    onchange: null,
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia
}

beforeEach(() => {
  localStorage.clear()
  matchReduced(true)
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('the blind date sheet', () => {
  it('shows one parcel with only its length, never the title, until unwrapped', () => {
    render(<BlindDateCard choices={[book('a', { pages: 340 })]} onAccept={() => {}} onClose={() => {}} />)
    expect(screen.getByText('about 350 pages')).toBeTruthy()
    expect(screen.queryByText('Title a')).toBeNull()
    expect(screen.queryByText('Author a')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Unwrap' }))
    expect(screen.getAllByText('Title a').length).toBeGreaterThan(0)
  })

  it("Let's read it hands the book on and closes", () => {
    const onAccept = vi.fn()
    const onClose = vi.fn()
    render(<BlindDateCard choices={[book('a')]} onAccept={onAccept} onClose={onClose} />)
    fireEvent.click(screen.getByRole('button', { name: 'Unwrap' }))
    fireEvent.click(screen.getByRole('button', { name: /Let’s read it/ }))
    expect(onAccept).toHaveBeenCalledWith(expect.objectContaining({ id: 'a' }))
    expect(onClose).toHaveBeenCalled()
  })

  it('Not now sends it back (on this device) and another parcel can come at once, not the same one', () => {
    const onAccept = vi.fn()
    render(<BlindDateCard choices={[book('a', { pages: 100 })]} onAccept={onAccept} onClose={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: 'Unwrap' }))
    fireEvent.click(screen.getByRole('button', { name: 'Not now' }))
    expect(onAccept).not.toHaveBeenCalled()
    expect(Object.keys(readSentBack())).toEqual(['a'])
    expect(localStorage.getItem(SENT_BACK_KEY)).toContain('"a"')
    fireEvent.click(screen.getByRole('button', { name: /Another parcel/ }))
    // the only book was just sent back: nothing else to wrap
    expect(screen.getByText(/No parcels right now/)).toBeTruthy()
  })

  it('with motion welcome, the paper comes off first', () => {
    matchReduced(false)
    vi.useFakeTimers()
    const { rerender } = render(<BlindDateCard choices={[book('a')]} onAccept={() => {}} onClose={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: 'Unwrap' }))
    expect(screen.queryByText('Title a')).toBeNull()
    // the page re-renders meanwhile (a new onClose): the paper still comes off
    rerender(<BlindDateCard choices={[book('a')]} onAccept={() => {}} onClose={() => {}} />)
    act(() => {
      vi.advanceTimersByTime(UNWRAP_MS)
    })
    expect(screen.getAllByText('Title a').length).toBeGreaterThan(0)
  })

  it('says so when there is nothing to wrap', () => {
    render(<BlindDateCard choices={[]} onAccept={() => {}} onClose={() => {}} />)
    expect(screen.getByText(/No parcels right now/)).toBeTruthy()
  })
})

describe('the bow and the sticker', () => {
  it('a blind date wears a bow in Up next', () => {
    const books = [book('a', { upNext: 1, blindDate: '2026-12-09' }), book('b', { upNext: 2 })]
    const { container } = render(<UpNextCard books={books} onShowBook={() => {}} onUpdate={() => {}} />)
    expect(container.querySelectorAll('.up-next-bow')).toHaveLength(1)
    expect(screen.getByRole('button', { name: '1. Title a (a blind date)' })).toBeTruthy()
  })

  it('a finished blind date shows its sticker on the finish card; another book does not', () => {
    const done = book('a', { blindDate: '2026-12-09', status: 'read', finished: ['2026-12-20'] })
    render(<FinishCard book={done} onShowBook={() => {}} onSave={() => {}} onSkip={() => {}} />)
    expect(screen.getByText(/A blind date, finished!/)).toBeTruthy()
    cleanup()
    render(<FinishCard book={{ ...done, blindDate: undefined }} onShowBook={() => {}} onSave={() => {}} onSkip={() => {}} />)
    expect(screen.queryByText(/A blind date, finished!/)).toBeNull()
  })
})
