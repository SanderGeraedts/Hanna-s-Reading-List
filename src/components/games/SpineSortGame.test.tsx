import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { Book } from '#/lib/library'
import { LEVEL_KEY } from '#/lib/spineSort'
import { SpineSortGame } from './SpineSortGame'

const book = (id: string, extra: Partial<Book> = {}): Book => ({ id, title: id, authors: ['A'], color: '#336699', status: 'want', addedAt: 0, ...extra })

beforeEach(() => localStorage.clear())
afterEach(cleanup)

describe('spine sort (T-0184)', () => {
  it('starts at level 1 with shelves, and lifts a top book on a tap', () => {
    render(<SpineSortGame books={[]} />)
    expect(screen.getByText('Level 1')).toBeTruthy()
    const shelves = screen.getAllByRole('button', { name: /^Shelf / })
    expect(shelves.length).toBe(5) // 3 colours + 2 empty shelves
    const full = shelves.find((b) => !/empty/.test(b.getAttribute('aria-label') ?? ''))!
    fireEvent.click(full)
    expect(full.getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByText(/Now tap where it goes/)).toBeTruthy()
  })
  it('remembers her level on this device', () => {
    localStorage.setItem(LEVEL_KEY, '3')
    render(<SpineSortGame books={[]} />)
    expect(screen.getByText('Level 3')).toBeTruthy()
  })
  it('turns every 5th level into a series to put back in order', () => {
    localStorage.setItem(LEVEL_KEY, '5')
    const s = (i: number) => book(`Book ${i}`, { status: 'read', finished: ['2026-01-01'], series: 'Moon', seriesIndex: i })
    render(<SpineSortGame books={[s(1), s(2), s(3)]} />)
    expect(screen.getByText('Series level')).toBeTruthy()
    expect(screen.getByText(/put Moon back in order/)).toBeTruthy()
    // put it in order by swapping: find each book's place and swap it into position
    for (let want = 1; want <= 3; want++) {
      const row = screen.getAllByRole('button').filter((b) => /^Book \d/.test(b.getAttribute('aria-label') ?? ''))
      const at = row.findIndex((b) => b.getAttribute('aria-label')!.startsWith(`Book ${want}`))
      if (at !== want - 1) {
        fireEvent.click(row[want - 1])
        fireEvent.click(row[at])
      }
    }
    expect(screen.getByText(/Moon is back in order/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Next level/ }))
    expect(screen.getByText('Level 6')).toBeTruthy()
    expect(localStorage.getItem(LEVEL_KEY)).toBe('6')
  })
  it('plays a colour level on a series level when she has no series yet', () => {
    localStorage.setItem(LEVEL_KEY, '5')
    render(<SpineSortGame books={[]} />)
    expect(screen.queryByText('Series level')).toBeNull()
    expect(screen.getAllByRole('button', { name: /^Shelf / }).length).toBeGreaterThan(2)
  })
})
