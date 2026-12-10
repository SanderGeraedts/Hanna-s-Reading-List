import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { Book } from '#/lib/library'
import { GALLERY_KEY, PROGRESS_KEY, readGallery, readProgress } from '#/lib/coverJigsaw'
import { CoverJigsawGame } from './CoverJigsawGame'

const book = (id: string, extra: Partial<Book> = {}): Book => ({ id, title: id, authors: ['A'], color: '#336699', status: 'want', addedAt: 0, ...extra })
const cover = 'data:image/svg+xml;charset=utf-8,%3Csvg%2F%3E'
const books = [
  book('Moby Dick', { status: 'read', finished: ['2026-12-01'], coverUrl: cover, coverAspect: 2 / 3 }),
  book('No Picture', { status: 'read', finished: ['2026-12-02'] }),
  book('Still Reading', { status: 'reading', coverUrl: cover }),
]

beforeEach(() => {
  localStorage.clear()
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((f) => {
    f(0)
    return 0
  })
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const startTwelve = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Moby Dick' }))
  fireEvent.click(screen.getByRole('button', { name: '12 pieces' }))
  fireEvent.click(screen.getByRole('button', { name: /Start the puzzle/ }))
}

/** Picks piece `i` up with the keyboard, walks it to its own cell from the first free one and puts it down. */
function placeByKeys(i: number, firstFree: number) {
  const piece = screen.getByRole('button', { name: new RegExp(`^Piece ${i + 1} of 12,`) })
  act(() => piece.focus())
  fireEvent.keyDown(piece, { key: 'Enter' })
  fireEvent.keyDown(piece, { key: 'ArrowRight' }) // onto the board, at the first free cell
  const cols = 3
  const from = { r: Math.floor(firstFree / cols), c: firstFree % cols }
  const to = { r: Math.floor(i / cols), c: i % cols }
  for (let k = from.c; k < to.c; k++) fireEvent.keyDown(piece, { key: 'ArrowRight' })
  for (let k = from.c; k > to.c; k--) fireEvent.keyDown(piece, { key: 'ArrowLeft' })
  for (let k = from.r; k < to.r; k++) fireEvent.keyDown(piece, { key: 'ArrowDown' })
  fireEvent.keyDown(piece, { key: 'Enter' })
}

describe('cover jigsaw (T-0183)', () => {
  it('offers only finished books with a cover', () => {
    render(<CoverJigsawGame books={books} today="2026-12-09" />)
    expect(screen.getByRole('button', { name: 'Moby Dick' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'No Picture' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Still Reading' })).toBeNull()
    expect(screen.getByText(/Finished puzzles hang here/)).toBeTruthy()
  })

  it('cuts the cover into 12 shaped pieces that are images of the cover, with touch only on pieces', () => {
    const { container } = render(<CoverJigsawGame books={books} today="2026-12-09" />)
    startTwelve()
    const pieces = container.querySelectorAll('g.jg-piece')
    expect(pieces).toHaveLength(12)
    expect(container.querySelectorAll('clipPath path')).toHaveLength(12)
    expect(container.querySelector('g.jg-piece image')!.getAttribute('href')).toBe(cover)
    expect(container.querySelector('canvas')).toBeNull()
    expect(screen.getByText(/0 of 12 pieces in/)).toBeTruthy()
  })

  it('a piece goes in with the keyboard only on its own spot, and the puzzle is kept on the device', () => {
    render(<CoverJigsawGame books={books} today="2026-12-09" />)
    startTwelve()
    // piece 2 belongs in row 1, column 2: the first free cell (column 1) is not its spot
    const piece = screen.getByRole('button', { name: /^Piece 2 of 12, belongs in row 1, column 2/ })
    act(() => piece.focus())
    fireEvent.keyDown(piece, { key: 'Enter' })
    expect(piece.getAttribute('aria-pressed')).toBe('true')
    fireEvent.keyDown(piece, { key: 'ArrowRight' })
    expect(screen.getByText('Over row 1, column 1.')).toBeTruthy()
    fireEvent.keyDown(piece, { key: 'Enter' })
    expect(screen.getByText(/Not its spot/)).toBeTruthy()
    fireEvent.keyDown(piece, { key: 'ArrowRight' })
    fireEvent.keyDown(piece, { key: 'Enter' })
    expect(screen.getByText('In place. 11 pieces to go.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /^Piece 2 of 12/ })).toBeNull()
    expect(readProgress()).toMatchObject({ b: 'Moby Dick', n: 12, in: [1] })
  })

  it('carries on with the puzzle on the table and asks before starting another', () => {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify({ b: 'Moby Dick', n: 12, in: [0, 4] }))
    render(<CoverJigsawGame books={[...books, book('Emma', { status: 'read', finished: ['2026-11-01'], coverUrl: cover })]} today="2026-12-09" />)
    expect(screen.getByText(/Moby Dick, 12 pieces \(2 in\)/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Emma' }))
    fireEvent.click(screen.getByRole('button', { name: /Start the puzzle/ }))
    expect(screen.getByRole('alertdialog', { name: 'Start a new puzzle?' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Keep the other' }))
    fireEvent.click(screen.getByRole('button', { name: 'Carry on' }))
    expect(screen.getByText(/2 of 12 pieces in/)).toBeTruthy()
  })

  it('finishing hangs the cover framed on the gallery wall; a frame opens the book', () => {
    const onShowBook = vi.fn()
    render(<CoverJigsawGame books={books} today="2026-12-09" onShowBook={onShowBook} />)
    startTwelve()
    for (let i = 0; i < 12; i++) placeByKeys(i, i)
    expect(screen.getByText(/Finished! Moby Dick hangs on your gallery wall now/)).toBeTruthy()
    expect(readGallery()).toEqual([{ b: 'Moby Dick', n: 12, d: '2026-12-09' }])
    expect(readProgress()).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'To the gallery wall' }))
    const frame = screen.getByRole('button', { name: 'Moby Dick: 12 pieces, finished 9 December 2026' })
    expect(frame.className).toContain('jg-frame-12')
    fireEvent.click(frame)
    expect(onShowBook).toHaveBeenCalledWith('Moby Dick')
  })

  it('a 48-piece frame gets the fancy frame, and frames of books no longer on the shelf are not shown', () => {
    localStorage.setItem(
      GALLERY_KEY,
      JSON.stringify([
        { b: 'Moby Dick', n: 48, d: '2026-12-08' },
        { b: 'Gone', n: 24, d: '2026-12-07' },
      ]),
    )
    render(<CoverJigsawGame books={books} today="2026-12-09" />)
    expect(screen.getByRole('button', { name: /Moby Dick: 48 pieces/ }).className).toContain('jg-frame-48')
    expect(screen.queryByRole('button', { name: /Gone/ })).toBeNull()
  })
})
