import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'
import { CreatureWish } from './CreatureWish'

/** A creature's wish opens the books she could use for it (Hanna, 5 December 2026). */

afterEach(cleanup)
const pet = { id: 'p', name: 'Pip', hatchDay: '2026-01-01' }
const book = (b: Partial<Book> & { id: string }): Book => ({ title: `Book ${b.id}`, authors: [], status: 'want', color: '#000', addedAt: Date.UTC(2026, 11, 10), ...b }) as Book

describe('CreatureWish', () => {
  it('a genre wish shows the matching pile books; a tap opens one', () => {
    const show = vi.fn()
    render(<CreatureWish wish={{ pet, text: 'read a little fantasy today', done: false, genre: 'Fantasy' }} books={[book({ id: 'a', genres: ['Fantasy'] })]} onShowBook={show} />)
    fireEvent.click(screen.getByRole('button', { name: /Pip wishes/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Book a' }))
    expect(show).toHaveBeenCalledWith('a')
  })

  it('none on her pile: says so and offers the bookcase filtered on the genre', () => {
    const genre = vi.fn()
    render(<CreatureWish wish={{ pet, text: 'read a little horror today', done: false, genre: 'Horror' }} books={[]} onShowBook={() => {}} onOpenGenre={genre} />)
    fireEvent.click(screen.getByRole('button', { name: /Pip wishes/ }))
    expect(screen.getByText(/No horror book on your pile yet/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Horror on your bookcase/ }))
    expect(genre).toHaveBeenCalledWith('Horror')
  })

  it('a pages wish opens the book she is reading', () => {
    const show = vi.fn()
    render(<CreatureWish wish={{ pet, text: 'read 20 pages today', done: false }} books={[book({ id: 'now', status: 'reading' })]} onShowBook={show} />)
    fireEvent.click(screen.getByRole('button', { name: /Pip wishes/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Book now' }))
    expect(show).toHaveBeenCalledWith('now')
  })
})
