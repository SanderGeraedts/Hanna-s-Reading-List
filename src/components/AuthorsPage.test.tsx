import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import type { Book } from '#/lib/library'
import { AuthorsPage } from './AuthorsPage'
import { BookPanel } from './BookPanel'

/** ✍️ Authors (T-0260): the list, an author's page and the byline links in a book's panel. */

const TODAY = '2026-12-24'
let n = 0
const book = (title: string, extra: Partial<Book> = {}) =>
  ({ id: `b${n++}`, title, authors: ['Mira Holt'], color: '#333', status: 'want', addedAt: 1, pileFrom: '2026-12-01', ...extra }) as Book
const read = (title: string, day: string, extra: Partial<Book> = {}) => book(title, { status: 'read', readCount: 1, finished: [day], ...extra })

const shelf = [
  read('Lantern 1', '2021-03-04', { series: 'Lantern', seriesIndex: 1, rating: 4, pages: 1000 }),
  read('Lantern 2', '2026-12-12', { series: 'Lantern', seriesIndex: 2, rating: 4.5, pages: 842 }),
  book('Lantern 3', { series: 'Lantern', seriesIndex: 3 }),
  book('Two Pens', { authors: ['Mira Holt', 'Ada Brennan'] }),
  read('Brennan Solo', '2026-01-01', { authors: ['Ada Brennan'] }),
  book('Wren 1', { authors: ['J. K. Wren'] }),
  book('Wren 2', { authors: ['J.K. Wren'] }),
  book('Wren 3', { authors: ['jk wren'] }),
]

function Harness({ books = shelf, start = null as string | null }) {
  const [author, setAuthor] = useState<string | null>(start)
  const [open, setOpen] = useState<string | null>(null)
  return (
    <>
      <AuthorsPage books={books} author={author} onAuthor={setAuthor} onShowBook={setOpen} panelOpen={!!open} today={TODAY} />
      {open && (
        <button type="button" onClick={() => setOpen(null)}>
          close panel {open}
        </button>
      )}
    </>
  )
}

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('the Authors list', () => {
  it('lists authors most read first, merges spellings, and filters by the start of a word', () => {
    render(<Harness />)
    expect(screen.getByText('3 authors on your shelf')).toBeTruthy()
    const rows = screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'))
    expect(rows).toEqual(['Mira Holt: 2 read, 4 on your shelf', 'Ada Brennan: 1 read, 2 on your shelf', 'J. K. Wren: 0 read, 3 on your shelf'])
    expect(screen.getByRole('img', { name: '2 of 4 read' })).toBeTruthy()
    const search = screen.getByRole('searchbox', { name: 'Find an author' })
    fireEvent.change(search, { target: { value: 'bren' } })
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual([expect.stringContaining('Ada Brennan')])
    fireEvent.change(search, { target: { value: 'e' } })
    expect(screen.getByText('No author matches “e”.')).toBeTruthy()
    expect(screen.getByText('3 authors on your shelf')).toBeTruthy()
  })

  it('says so on an empty shelf, without a search field', () => {
    render(<Harness books={[]} />)
    expect(screen.getByText('No authors yet: once a book is on your shelf, its author shows here.')).toBeTruthy()
    expect(screen.queryByRole('searchbox')).toBeNull()
  })
})

describe('an author page', () => {
  it('shows her numbers, the groups in order, the co-author and their series; back returns focus to the row', () => {
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'Mira Holt: 2 read, 4 on your shelf' }))
    const h1 = screen.getByRole('heading', { level: 1, name: 'Mira Holt' })
    expect(document.activeElement).toBe(h1)
    expect(screen.getByText('4 books on your shelf')).toBeTruthy()
    for (const t of ['2 read', '1,842 pages', 'First finished Mar 2021', 'Latest 12 Dec 2026']) expect(screen.getByText(t)).toBeTruthy()
    expect(screen.getByText(/★ 4.3 average/)).toBeTruthy()
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['Read', 'On your pile', 'Their series', 'Lantern'])
    const pile = within(screen.getByRole('region', { name: 'On your pile' }))
    expect(pile.getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(['Lantern 3, on your pile', 'Two Pens, on your pile'])
    expect(pile.getByText('with Ada Brennan')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Lantern 2, read, 4½ stars' })).toBeTruthy()
    // the Series page's card, without the typed release day
    expect(screen.getByText('Mira Holt · 2 of 3 read')).toBeTruthy()
    expect(screen.queryByText("+ Next book's release day")).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: '← Authors' }))
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Mira Holt: 2 read, 4 on your shelf')
  })

  it('opens a book from its row and gives the focus back to the row when the panel closes', () => {
    render(<Harness start="mira holt" />)
    const row = screen.getByRole('button', { name: 'Two Pens, on your pile' })
    fireEvent.click(row)
    fireEvent.click(screen.getByRole('button', { name: /close panel/ }))
    expect(document.activeElement).toBe(row)
  })

  it('shows one page for every spelling, and a line when nothing is read or the author is gone', () => {
    render(<Harness start="jk wren" />)
    expect(screen.getByRole('heading', { level: 1, name: 'J. K. Wren' })).toBeTruthy()
    expect(screen.getByText("You haven't finished a book by J. K. Wren yet.")).toBeTruthy()
    cleanup()
    render(<Harness start="nobody here" />)
    expect(screen.getByText('No books by this author on your shelf any more.')).toBeTruthy()
  })
})

describe('the byline in a book panel', () => {
  const panel = (b: Book, onAuthor?: (name: string) => void) =>
    render(
      <BookPanel
        book={b}
        onFace={() => {}}
        onStatus={() => {}}
        onProgress={() => {}}
        onUpdate={() => {}}
        genreOptions={[]}
        onChangeCover={() => {}}
        shelf={[b]}
        onMerge={() => {}}
        onRemove={() => {}}
        onClose={() => {}}
        onAuthor={onAuthor}
      />,
    )

  it('makes each author a link to their page, and leaves "Unknown author" plain', () => {
    const onAuthor = vi.fn()
    panel(book('Duo', { authors: ['Mira Holt', 'Ada Brennan'] }), onAuthor)
    fireEvent.click(screen.getByRole('button', { name: 'All your books by Ada Brennan' }))
    expect(onAuthor).toHaveBeenCalledWith('Ada Brennan')
    expect(screen.getByRole('button', { name: 'All your books by Mira Holt' })).toBeTruthy()
    cleanup()
    panel(book('Nobody', { authors: [] }), onAuthor)
    expect(screen.getByText('Unknown author')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /All your books by/ })).toBeNull()
  })
})

