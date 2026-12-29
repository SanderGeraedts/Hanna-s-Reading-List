import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { Book } from '#/lib/library'
import { SEASON_STORY_SEEN } from '#/lib/seasonStory'
import { useSeasonStoryWaiting } from './SeasonStory'
import { WaitingCard } from './WaitingCard'

/**
 * The season story in Waiting for you (Hanna, 5 December 2026): on the first day of a new season a
 * line waits until she opens it; it never pops up by itself, ▶ Play opens it, it ends with
 * "Welcome to <next season>", and closing it marks it seen on this device.
 */

const book = (b: Partial<Book> & { id: string }): Book => ({ title: b.id, authors: [], status: 'read', color: '#000', addedAt: 0, readCount: 1, ...b }) as Book
const BOOKS = [book({ id: 'Piranesi', rating: 5, pages: 272, finished: ['2026-10-02'] }), book({ id: 'Circe', rating: 4, finished: ['2026-11-12'] })]

function Harness({ today }: { today: string }) {
  const season = useSeasonStoryWaiting(BOOKS, today, { onShowBook: () => {} })
  return <WaitingCard toRate={[]} questions={[]} onUpdate={() => {}} onShowBook={() => {}} season={season} />
}

beforeEach(() => localStorage.clear())
afterEach(cleanup)

describe('the season story card', () => {
  it('waits from the new season’s first day, and opens only from ▶ Play', () => {
    render(<Harness today="2026-12-01" />)
    expect(screen.getByText('🍂 Your autumn story is ready')).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.queryByText('Nothing waiting.')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '▶ Play' }))
    expect(screen.getByRole('dialog', { name: 'Autumn 2026: your season story' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Autumn 2026' })).toBeTruthy()
  })

  it('goes through the season to "Welcome to winter", and closing marks it seen', () => {
    render(<Harness today="2026-12-01" />)
    fireEvent.click(screen.getByRole('button', { name: '▶ Play' }))
    const titles: string[] = []
    for (let i = 0; i < 20; i++) {
      titles.push(screen.getByRole('dialog').querySelector('h2')!.textContent!)
      const next = screen.queryByRole('button', { name: 'Next ›' })
      if (!next) break
      fireEvent.click(next)
    }
    expect(titles).toContain('Books read')
    expect(titles).toContain('Favourite of the autumn')
    expect(titles).toContain('The autumn holidays')
    expect(titles.at(-1)).toBe('Welcome to winter')
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(localStorage.getItem(SEASON_STORY_SEEN)).toBe('2026-autumn')
    expect(screen.queryByText('🍂 Your autumn story is ready')).toBeNull()
  })

  it('is not there in the middle of a season, nor once seen', () => {
    render(<Harness today="2027-01-15" />)
    expect(screen.queryByText(/story is ready/)).toBeNull()
    cleanup()
    localStorage.setItem(SEASON_STORY_SEEN, '2026-autumn')
    render(<Harness today="2026-12-02" />)
    expect(screen.queryByText(/story is ready/)).toBeNull()
  })

  it('keeps her focus when the dashboard redraws, and gives it back to ▶ Play on close (bug hunt, 5 December 2026)', () => {
    const { rerender } = render(<Harness today="2026-12-01" />)
    const play = screen.getByRole('button', { name: '▶ Play' })
    play.focus()
    fireEvent.click(play)
    const next = screen.getByRole('button', { name: 'Next ›' })
    next.focus()
    // the dashboard draws again (a save, the clock): a new onClose comes in
    rerender(<Harness today="2026-12-01" />)
    expect(document.activeElement).toBe(next)
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    // the line is gone once seen, so the focus can only go back while ▶ Play is still there; never into the closed story
    expect(document.activeElement === document.body || document.activeElement === play).toBe(true)
  })
})
