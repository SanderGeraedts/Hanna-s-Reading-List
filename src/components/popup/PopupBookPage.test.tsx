import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'
import { PopupBookPage } from './PopupBookPage'

let next = 0
const read = (day: string, over: Partial<Book> = {}): Book => ({
  id: `b${next++}`,
  title: `Book ${next}`,
  authors: ['A. Writer'],
  color: '#8a5a44',
  status: 'read',
  readCount: 1,
  progress: 1,
  finished: [day],
  addedAt: next,
  ...over,
})
const crown = (i: number, day: string) => read(day, { title: `Crown ${i}`, series: 'The Hollow Crown', seriesIndex: i, genres: ['Fantasy'] })

afterEach(cleanup)

describe('the Pop-up book page (T-0237)', () => {
  const books = [crown(1, '2026-12-05'), crown(2, '2027-03-03'), read('2027-03-10', { title: 'The Quiet Sea' })]

  it('opens on this season, and turning back shows the scene with fewer pieces', () => {
    render(<PopupBookPage books={books} today="2027-03-20" />)
    expect(screen.getByRole('heading', { name: 'Spring 2027' })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Crown 2 \(The Hollow Crown, book 2\)/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Crown 1 \(The Hollow Crown, book 1\)/ })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Turn back to Winter 2026–27' }))
    expect(screen.getByRole('heading', { name: 'Winter 2026–27' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Crown 2/ })).toBeNull()
    expect(screen.getByRole('button', { name: 'Turn to Spring 2027' })).toBeTruthy()
  })

  it('tapping a piece names its book and opens it', () => {
    const onShowBook = vi.fn()
    render(<PopupBookPage books={books} today="2027-03-20" onShowBook={onShowBook} />)
    fireEvent.click(screen.getByRole('button', { name: /The Quiet Sea/ }))
    expect(screen.getByRole('status').textContent).toContain('The Quiet Sea: finished 10 March 2027')
    fireEvent.click(screen.getByRole('button', { name: 'Open the book' }))
    expect(onShowBook).toHaveBeenCalledWith(books[2].id)
  })

  it('a busy season unfolds its flap', () => {
    const many = Array.from({ length: 8 }, (_, i) => read(`2027-01-${String(i + 10).padStart(2, '0')}`))
    render(<PopupBookPage books={many} today="2027-02-01" />)
    expect(screen.queryByRole('group', { name: /fold-out flap/ })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Unfold the flap ›' }))
    expect(screen.getByRole('group', { name: /fold-out flap/ })).toBeTruthy()
    expect(screen.getAllByRole('button', { name: /finished/ })).toHaveLength(8)
  })

  it('a new season says so', () => {
    render(<PopupBookPage books={[]} today="2026-12-02" />)
    expect(screen.getByText('A new page for winter. Finish a book and it pops up here.')).toBeTruthy()
  })
})
