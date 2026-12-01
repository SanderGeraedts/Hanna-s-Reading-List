import { cleanup, render, screen } from '@testing-library/react'
import { StrictMode } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import type { Book } from '#/lib/library'
import { BookPanel, openNextBookOn } from './BookPanel'

/**
 * T-0147: Missing details (T-0129) opens a book on its Details tab. The panel takes the
 * wanted tab once, keeps it, and every panel after that opens on Reading again (D-0041).
 */

const book = (id: string): Book => ({ id, title: `Book ${id}`, authors: [], color: '#2e5a8a', status: 'reading', addedAt: 1 }) as Book

const panel = (b: Book) => (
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
  />
)

const openTabName = () => screen.getAllByRole('tab').find((t) => t.getAttribute('aria-selected') === 'true')?.textContent

afterEach(cleanup)

describe('opening a book on a wanted tab (T-0147)', () => {
  it('opens the next panel on Details, and the panel after that on Reading', () => {
    openNextBookOn('details')
    render(panel(book('a')))
    expect(openTabName()).toBe('Details')
    cleanup()
    render(panel(book('a')))
    expect(openTabName()).toBe('Reading')
  })

  it('works under StrictMode too', () => {
    openNextBookOn('details')
    render(<StrictMode>{panel(book('a'))}</StrictMode>)
    expect(openTabName()).toBe('Details')
    cleanup()
    render(<StrictMode>{panel(book('b'))}</StrictMode>)
    expect(openTabName()).toBe('Reading')
  })

  it('another book shown in the same panel opens on Reading', () => {
    openNextBookOn('details')
    const { rerender } = render(panel(book('a')))
    expect(openTabName()).toBe('Details')
    rerender(panel(book('b')))
    expect(openTabName()).toBe('Reading')
  })

  it('a wanted tab set while a panel is open goes to the next book shown', () => {
    const { rerender } = render(panel(book('a')))
    expect(openTabName()).toBe('Reading')
    openNextBookOn('details')
    rerender(panel(book('b')))
    expect(openTabName()).toBe('Details')
  })
})
