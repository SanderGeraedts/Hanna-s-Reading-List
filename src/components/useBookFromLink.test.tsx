import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'
import { BookPanel } from './BookPanel'
import { useBookFromLink } from './useBookFromLink'

/**
 * T-0133: `/?book=<id>`, the reminder's link, opens that book's panel on its Reading tab with
 * focus on the Progress slider (Status for a book without one), and then takes `book` off the
 * address. An unknown id shows the shelf with no panel and no error.
 */

const book = (over: Partial<Book> = {}): Book =>
  ({ id: 'hob', title: 'The Hobbit', authors: ['Tolkien'], color: '#2e5a8a', status: 'reading', addedAt: 1, progress: 0.8, pages: 190, ...over }) as Book

/** The shelf page in miniature: the address's `book`, the hook, and the panel it opens. */
function Shelf({ wanted, books, settled = true, clear }: { wanted?: string; books: Book[]; settled?: boolean; clear: () => void }) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [fromLink, setFromLink] = useState<string | null>(null)
  useBookFromLink({
    wanted,
    books,
    ready: true,
    settled,
    open: (id) => {
      setFromLink(id)
      setSelectedId(id)
    },
    clear,
  })
  const selected = books.find((b) => b.id === selectedId)
  return (
    <main>
      <p>The shelf</p>
      {selected && (
        <BookPanel
          key={selected.id}
          book={selected}
          focusStart={fromLink === selected.id}
          onFace={() => {}}
          onStatus={() => {}}
          onProgress={() => {}}
          onUpdate={() => {}}
          genreOptions={[]}
          onChangeCover={() => {}}
          shelf={books}
          onMerge={() => {}}
          onRemove={() => {}}
          onClose={() => {}}
        />
      )}
    </main>
  )
}

afterEach(cleanup)

describe('opening a book from /?book=<id> (T-0133)', () => {
  it("a book being read: its panel on the Reading tab, the Progress slider focused, and book taken off the address", async () => {
    const clear = vi.fn()
    render(<Shelf wanted="hob" books={[book(), book({ id: 'other', title: 'Other' })]} clear={clear} />)
    expect(screen.getByRole('complementary', { name: 'Details for The Hobbit' })).toBeTruthy()
    expect(screen.getByRole('tab', { name: 'Reading' }).getAttribute('aria-selected')).toBe('true')
    const slider = screen.getByRole('slider', { name: 'Progress' })
    await waitFor(() => expect(document.activeElement).toBe(slider))
    expect(clear).toHaveBeenCalled()
  })

  it("a series' next book (want to read): focus on Status", async () => {
    render(<Shelf wanted="hob" books={[book({ status: 'want', progress: undefined })]} clear={() => {}} />)
    expect(screen.queryByRole('slider', { name: 'Progress' })).toBeNull()
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('combobox')))
  })

  it('an unknown id: the shelf, no panel, no error, and the id dropped once the sync has finished', () => {
    const clear = vi.fn()
    const { rerender } = render(<Shelf wanted="gone" books={[book()]} settled={false} clear={clear} />)
    expect(screen.getByText('The shelf')).toBeTruthy()
    expect(screen.queryByRole('complementary')).toBeNull()
    // still waiting for the sync: the address keeps the id
    expect(clear).not.toHaveBeenCalled()
    rerender(<Shelf wanted="gone" books={[book()]} settled clear={clear} />)
    expect(clear).toHaveBeenCalled()
    expect(screen.queryByRole('complementary')).toBeNull()
  })

  it('a book that only arrives with the sync opens when it is there', () => {
    const clear = vi.fn()
    const { rerender } = render(<Shelf wanted="hob" books={[]} settled={false} clear={clear} />)
    expect(screen.queryByRole('complementary')).toBeNull()
    rerender(<Shelf wanted="hob" books={[book()]} settled={false} clear={clear} />)
    expect(screen.getByRole('complementary', { name: 'Details for The Hobbit' })).toBeTruthy()
    expect(clear).toHaveBeenCalled()
  })

  it('a book opened by tapping it (not from the link) does not steal focus', async () => {
    render(
      <BookPanel
        book={book()}
        onFace={() => {}}
        onStatus={() => {}}
        onProgress={() => {}}
        onUpdate={() => {}}
        genreOptions={[]}
        onChangeCover={() => {}}
        shelf={[book()]}
        onMerge={() => {}}
        onRemove={() => {}}
        onClose={() => {}}
      />,
    )
    await new Promise((r) => requestAnimationFrame(() => r(null)))
    expect(document.activeElement).not.toBe(screen.getByRole('slider', { name: 'Progress' }))
  })
})
