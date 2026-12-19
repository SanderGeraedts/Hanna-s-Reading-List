import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import type { Book } from '#/lib/library'
import { finishCards } from '#/lib/finishCard'
import { WaitingCard } from './WaitingCard'

/** "Count for T or N?" on the finish card (T-0248, D-0144 §4). */

const book = (id: string, over: Partial<Book> = {}): Book => ({
  id,
  title: 'The Night Circus',
  authors: [],
  color: '#335',
  status: 'read',
  readCount: 1,
  finished: ['2026-12-19'],
  addedAt: 0,
  ...over,
})

function Waiting({ start }: { start: Book[] }) {
  const [books, setBooks] = useState(start)
  const update = (id: string, patch: Partial<Book>) => setBooks((list) => list.map((b) => (b.id === id ? { ...b, ...patch } : b)))
  return (
    <>
      <WaitingCard toRate={finishCards(books)} questions={[]} onUpdate={update} onShowBook={() => {}} />
      <pre data-testid="books">{JSON.stringify(books)}</pre>
    </>
  )
}
const saved = (id: string): Book => (JSON.parse(screen.getByTestId('books').textContent!) as Book[]).find((b) => b.id === id)!
const cardOf = (id: string) => document.querySelector<HTMLElement>(`[data-rating-for="${id}"]`)

afterEach(cleanup)

describe('Count for T or N? (D-0144)', () => {
  it('asks with T and N chips, nothing chosen, and Save saves her chip', () => {
    render(<Waiting start={[book('a')]} />)
    const card = within(cardOf('a')!)
    expect(card.getByText('Count for T or N?')).toBeTruthy()
    const t = card.getByRole('button', { name: 'Count The Night Circus for T' })
    const n = card.getByRole('button', { name: 'Count The Night Circus for N' })
    expect(t.getAttribute('aria-pressed')).toBe('false')
    expect(n.getAttribute('aria-pressed')).toBe('false')
    fireEvent.click(t)
    expect(t.getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(card.getByRole('button', { name: 'Save: The Night Circus' }))
    expect(saved('a').titleLetter).toBe('T')
    expect(cardOf('a')).toBeNull()
  })

  it('Save without a chip, and Skip, save the next word’s letter so it is never asked again', () => {
    render(<Waiting start={[book('a'), book('b', { title: 'De avonden' })]} />)
    fireEvent.click(within(cardOf('a')!).getByRole('button', { name: 'Save: The Night Circus' }))
    expect(saved('a').titleLetter).toBe('N')
    fireEvent.click(within(cardOf('b')!).getByRole('button', { name: 'Skip: De avonden' }))
    expect(saved('b').titleLetter).toBe('A')
    expect(cardOf('a')).toBeNull()
    expect(cardOf('b')).toBeNull()
  })

  it('still asks when stars, stickers and spice are answered, with only this part', () => {
    render(<Waiting start={[book('a', { rating: 4, spice: 0, reactions: ['cried'] })]} />)
    const card = within(cardOf('a')!)
    expect(card.getByText('Count for T or N?')).toBeTruthy()
    expect(card.queryByText('Stars')).toBeNull()
    expect(card.queryByText('Spice')).toBeNull()
  })

  it('does not ask for a book in her plan, one answered already, a sleep read, or a finish before it shipped', () => {
    render(
      <Waiting
        start={[
          book('plan', { azPlan: '2027:N' }),
          book('said', { titleLetter: 'T' }),
          book('old', { finished: ['2026-12-01'] }),
          book('plain', { title: 'Circe' }),
          book('sleep', { sleepRead: true }),
        ]}
      />,
    )
    expect(screen.queryByText(/Count for/)).toBeNull()
  })
})
