import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import type { Book } from '#/lib/library'
import { FollowUpDialog } from './FollowUpDialog'

afterEach(cleanup)

/** a wish just bought, with the follow-up open over it, the way the page shows it */
function setup(extra: Partial<Book> = {}) {
  const book: Book = { id: 'w1', title: 'Babel', authors: ['R. F. Kuang'], color: '#1f5f6b', status: 'want', addedAt: 1, formats: ['paperback'], ...extra }
  const state = { book, closed: 0 }
  function Harness() {
    const [now, setNow] = useState<Book | null>(book)
    const [open, setOpen] = useState(true)
    if (!open) return null
    return (
      <FollowUpDialog
        book={now}
        onUpdate={(_id, patch) => {
          state.book = { ...state.book, ...patch }
          setNow(state.book)
        }}
        onClose={() => {
          state.closed++
          setOpen(false)
        }}
      />
    )
  }
  render(<Harness />)
  return state
}

const price = () => screen.getByLabelText('What did it cost? (euros)') as HTMLInputElement
const skip = () => fireEvent.click(screen.getByRole('button', { name: 'Skip' }))

describe('Skip at "What did it cost?" saves no price (T-0299)', () => {
  it('a price typed, then Skip: the book has no price', () => {
    const state = setup()
    fireEvent.change(price(), { target: { value: '9' } })
    skip()
    expect(state.closed).toBe(1)
    expect(state.book.price).toBeUndefined()
  })

  it('a price typed and saved on leaving the field, then Skip: the book has no price', () => {
    const state = setup()
    fireEvent.change(price(), { target: { value: '9' } })
    fireEvent.blur(price())
    expect(state.book.price).toBe(9)
    skip()
    expect(state.closed).toBe(1)
    expect(state.book.price).toBeUndefined()
  })

  it('a price already known from the wish, then Skip: the book has no price', () => {
    const state = setup({ price: 22.49 })
    expect(price().value).toBe('22.49')
    skip()
    expect(state.closed).toBe(1)
    expect(state.book.price).toBeUndefined()
  })

  it('a price typed, then × or Escape: the price is saved', () => {
    const byX = setup()
    fireEvent.change(price(), { target: { value: '9' } })
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(byX.closed).toBe(1)
    expect(byX.book.price).toBe(9)
    cleanup()
    const byEscape = setup({ price: 22.49 })
    fireEvent.change(price(), { target: { value: '9' } })
    fireEvent.keyDown(price(), { key: 'Escape' })
    expect(byEscape.closed).toBe(1)
    expect(byEscape.book.price).toBe(9)
  })

  it('an e-book at €0 keeps its €0 when Skip is pressed at the link after it', () => {
    const state = setup({ formats: ['ebook'] })
    fireEvent.change(price(), { target: { value: '0' } })
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByLabelText('E-book link')).toBeTruthy()
    skip()
    expect(state.closed).toBe(1)
    expect(state.book.price).toBe(0)
  })
})
