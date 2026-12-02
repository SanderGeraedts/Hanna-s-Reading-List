import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'
import { deriveGarden } from '#/lib/garden/garden'
import { GardenAlbum } from './GardenAlbum'

/** The garden album (Garden part 2): a picture per season that is over, nothing stored but a seen mark. */

let next = 0
const book = (day: string): Book => ({ id: `b${next++}`, title: `Book ${next}`, authors: [], color: '#aa3355', status: 'read', addedAt: next, finished: [day], readingLog: { [day]: 0.4 } })
const books = [book('2026-02-10'), book('2026-04-02'), book('2026-07-20')]

beforeEach(() => {
  localStorage.clear()
  // no canvas in the test browser: the album shows the pages' names instead of pictures
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('the garden album', () => {
  it('lists the seasons that are over and offers Share and Save picture for one', () => {
    const garden = deriveGarden(books, [], { today: '2026-12-02' })
    render(<GardenAlbum books={books} garden={garden} year={2026} />)
    expect(screen.getByText(/Garden album 2026/)).toBeTruthy()
    expect(screen.getByText('· 4 pictures')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Summer 2026' }))
    expect(screen.getByRole('button', { name: 'Share' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Save picture' })).toBeTruthy()
    expect(screen.getByText('3 books · 3 reading days')).toBeTruthy()
    expect(screen.getByText('The next picture comes after 31 December.')).toBeTruthy()
  })

  it('says a new picture is there once, and only after the first visit', () => {
    const autumn = deriveGarden(books, [], { today: '2026-10-01' })
    const first = render(<GardenAlbum books={books} garden={autumn} year={2026} />)
    expect(first.container.textContent).not.toContain('New in your garden album')
    cleanup()
    const later = deriveGarden(books, [], { today: '2026-12-02' })
    const second = render(<GardenAlbum books={books} garden={later} year={2026} />)
    expect(second.container.textContent).toContain('New in your garden album: Autumn 2026.')
    cleanup()
    const again = render(<GardenAlbum books={books} garden={later} year={2026} />)
    expect(again.container.textContent).not.toContain('New in your garden album')
  })
})
