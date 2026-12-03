import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'
import { finishCards } from '#/lib/finishCard'
import { WaitingCard } from './WaitingCard'

/**
 * One finish card in Waiting for you (3 December 2026): stars, stickers and spice together on one
 * card per finished book, only what is missing, saved in one go with Save; Later and Skip.
 */

const book = (id: string, over: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: [],
  color: '#335',
  status: 'read',
  readCount: 1,
  finished: ['2026-12-01'],
  addedAt: 0,
  ...over,
})

function Waiting({ start, onShowBook = () => {} }: { start: Book[]; onShowBook?: (id: string) => void }) {
  const [books, setBooks] = useState(start)
  const [later, setLater] = useState<string[]>([])
  const update = (id: string, patch: Partial<Book>) => setBooks((list) => list.map((b) => (b.id === id ? { ...b, ...patch } : b)))
  return (
    <>
      <WaitingCard
        toRate={finishCards(books).filter((b) => !later.includes(b.id))}
        questions={[]}
        onUpdate={update}
        onShowBook={onShowBook}
        onLater={(b) => setLater((l) => [...l, b.id])}
      />
      <pre data-testid="books">{JSON.stringify(books)}</pre>
    </>
  )
}
const saved = (id: string): Book => (JSON.parse(screen.getByTestId('books').textContent!) as Book[]).find((b) => b.id === id)!
const cardOf = (id: string) => document.querySelector(`[data-rating-for="${id}"]`)

afterEach(cleanup)

describe('the finish card', () => {
  it('has stars, stickers and spice on one card, and Save saves them together', () => {
    render(<Waiting start={[book('a')]} />)
    const card = cardOf('a')!
    expect(card.textContent).toContain('Stars')
    expect(card.textContent).toContain('Stickers')
    expect(card.textContent).toContain('Spice')
    // nothing is saved while she picks
    fireEvent.keyDown(screen.getByRole('slider', { name: 'Rating for Book a' }), { key: 'ArrowRight' })
    fireEvent.click(screen.getByRole('button', { name: 'cried' }))
    fireEvent.click(screen.getByRole('button', { name: 'No spice' }))
    expect(saved('a').rating).toBeUndefined()
    expect(cardOf('a')).not.toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Save: Book a' }))
    const b = saved('a')
    expect(b.rating).toBe(0.5)
    expect(b.reactions).toEqual(['cried'])
    expect(b.spice).toBe(0)
    expect(b.ratingAsked).toBe('2026-12-01')
    expect(cardOf('a')).toBeNull()
  })

  it('only asks what is missing: a rated book asks stickers and spice', () => {
    render(<Waiting start={[book('a', { rating: 4 })]} />)
    const card = cardOf('a')!
    expect(card.textContent).not.toContain('Stars')
    expect(screen.queryByRole('slider', { name: 'Rating for Book a' })).toBeNull()
    expect(card.textContent).toContain('Stickers')
    expect(card.textContent).toContain('Spice')
  })

  it('a fully answered book has no card', () => {
    render(<Waiting start={[book('a', { rating: 4, reactions: ['cosy'], spice: 1 })]} />)
    expect(cardOf('a')).toBeNull()
    expect(screen.getByText('Nothing waiting.')).toBeTruthy()
  })

  it('Skip saves nothing and takes the card off', () => {
    render(<Waiting start={[book('a')]} />)
    fireEvent.click(screen.getByRole('button', { name: 'cried' }))
    fireEvent.click(screen.getByRole('button', { name: 'Skip: Book a' }))
    expect(saved('a').reactions).toBeUndefined()
    expect(saved('a').ratingAsked).toBe('2026-12-01')
    expect(cardOf('a')).toBeNull()
  })

  it('Later puts it away without saving or counting it as asked', () => {
    render(<Waiting start={[book('a')]} />)
    fireEvent.click(screen.getByRole('button', { name: 'Later: Book a' }))
    expect(cardOf('a')).toBeNull()
    expect(saved('a').ratingAsked).toBeUndefined()
  })

  it('several finished books: one card each, newest first, more than three behind one tap', () => {
    const days = ['2026-11-20', '2026-11-25', '2026-12-02', '2026-11-28', '2026-12-01']
    render(<Waiting start={days.map((d, i) => book(`b${i}`, { finished: [d] }))} />)
    const shown = [...document.querySelectorAll('[data-rating-for]')].map((el) => (el as HTMLElement).dataset.ratingFor)
    expect(shown).toEqual(['b2', 'b4', 'b3'])
    fireEvent.click(screen.getByRole('button', { name: '2 more finished books' }))
    expect(document.querySelectorAll('[data-rating-for]')).toHaveLength(5)
  })

  it('the title and the cover open the book panel', () => {
    const onShowBook = vi.fn()
    render(<Waiting start={[book('a')]} onShowBook={onShowBook} />)
    fireEvent.click(screen.getByRole('button', { name: 'Book a' }))
    fireEvent.click(screen.getByRole('button', { name: 'Open Book a' }))
    expect(onShowBook).toHaveBeenCalledTimes(2)
    expect(onShowBook).toHaveBeenCalledWith('a')
  })
})
