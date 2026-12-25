import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import type { Book } from '#/lib/library'
import { QuickUpdate } from './QuickUpdate'

/** "+32 pages, like usual" in the quick update (T-0263): one tap moves her usual amount on. */

const log = (pages: number, perDay: number[]) => Object.fromEntries(perDay.map((n, i) => [`2026-12-${String(i + 1).padStart(2, '0')}`, n / pages]))
const book = (over: Partial<Book>): Book => ({ id: 'a', title: 'Circe', authors: [], color: '#000', status: 'reading', addedAt: 1, pages: 400, ...over })

function Host({ start }: { start: Book[] }) {
  const [books, setBooks] = useState(start)
  const update = (id: string, patch: Partial<Book> | ((b: Book) => Partial<Book>)) =>
    setBooks((list) => list.map((b) => (b.id === id ? { ...b, ...(typeof patch === 'function' ? patch(b) : patch) } : b)))
  return (
    <>
      <QuickUpdate books={books} onUpdate={update} onShowBook={() => {}} hidden={false} />
      <pre data-testid="books">{JSON.stringify(books)}</pre>
    </>
  )
}
const progress = () => (JSON.parse(screen.getByTestId('books').textContent!) as Book[])[0].progress

afterEach(cleanup)

describe('the like-usual button', () => {
  it('moves her usual pages on in one tap', () => {
    render(<Host start={[book({ progress: 0.25, readingLog: log(400, [30, 32, 34]) })]} />)
    fireEvent.click(screen.getByRole('button', { name: 'Quick update' }))
    fireEvent.click(screen.getByRole('button', { name: '+32 pages, like usual' }))
    expect(progress()).toBeCloseTo(132 / 400, 4)
  })

  it('is hidden without any history', () => {
    render(<Host start={[book({ progress: 0 })]} />)
    fireEvent.click(screen.getByRole('button', { name: 'Quick update' }))
    expect(screen.queryByRole('button', { name: /like usual/ })).toBeNull()
  })

  it('near the end it offers the finish instead of going past it', () => {
    render(<Host start={[book({ progress: 390 / 400, readingLog: log(400, [30, 32, 34]) })]} />)
    fireEvent.click(screen.getByRole('button', { name: 'Quick update' }))
    fireEvent.click(screen.getByRole('button', { name: 'Finish it, like usual 🎉' }))
    const b = (JSON.parse(screen.getByTestId('books').textContent!) as Book[])[0]
    expect(b.status).toBe('read')
    expect(b.progress).toBe(1)
  })
})
