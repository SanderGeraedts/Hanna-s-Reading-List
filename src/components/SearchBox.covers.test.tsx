import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'
import { SearchBox } from './SearchBox'

/** T-0243: the search list shows each book's cover (its colour without one); a pick hands over its id. */

const books = [
  { id: 'c1', title: 'Cover Story', authors: ['A Writer'], color: '#2e5a8a', status: 'want', addedAt: 1, coverUrl: 'https://example.test/c1.jpg' },
  { id: 'c2', title: 'Colourful', authors: ['B Writer'], color: '#8a2e5a', status: 'want', addedAt: 2 },
] as Book[]

function search(query: string, onPick = vi.fn()) {
  render(<SearchBox books={books} detectedSeries={new Map()} onPick={onPick} />)
  fireEvent.click(screen.getByRole('button', { name: 'Search the shelf' }))
  fireEvent.change(screen.getByRole('searchbox', { name: 'Search the shelf' }), { target: { value: query } })
  return onPick
}

beforeEach(() => localStorage.clear())
afterEach(cleanup)

describe('covers in the search list', () => {
  it('shows the cover of a book that has one, as decoration', () => {
    search('cover')
    const row = screen.getByRole('button', { name: /Cover Story/ })
    const img = row.querySelector('img')
    expect(img?.getAttribute('src')).toBe('https://example.test/c1.jpg')
    expect(img?.getAttribute('alt')).toBe('')
    expect(img?.getAttribute('loading')).toBe('lazy')
  })

  it("shows the book's colour where it has no cover", () => {
    search('colourful')
    const row = screen.getByRole('button', { name: /Colourful/ })
    expect(row.querySelector('img')).toBeNull()
    const blank = row.querySelector<HTMLElement>('.dash-cover.blank')
    expect(blank?.style.background).toBe('#8a2e5a')
    expect(blank?.getAttribute('aria-hidden')).toBe('true')
  })

  it('reads as its title and author, and keeps the full title for a cut one', () => {
    search('cover')
    const row = screen.getByRole('button', { name: 'Cover Story A Writer' })
    expect(row.querySelector('strong')?.getAttribute('title')).toBe('Cover Story')
  })

  it('picks a book with a click, and closes the list', () => {
    const onPick = search('colourful')
    fireEvent.click(screen.getByRole('button', { name: /Colourful/ }))
    expect(onPick).toHaveBeenCalledWith('c2')
    expect(screen.queryByRole('searchbox')).toBeNull()
  })

  it('picks the chosen row with Enter, and keeps the chip for the glow', () => {
    const onPick = search('writer')
    const input = screen.getByRole('searchbox', { name: 'Search the shelf' })
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    const second = screen.getAllByRole('listitem')[1].querySelector('strong')?.textContent
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onPick).toHaveBeenCalledExactlyOnceWith(books.find((b) => b.title === second)?.id)
    expect(screen.getByRole('button', { name: /Stop lighting up books matching “writer”/ }).textContent).toBe('“writer” · 2 ✕')
  })
})
