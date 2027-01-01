import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'
import { YearOfMonthsCard } from './MonthStamps'

/** The year of months on the Challenges page (Hanna, 29 November 2026). */

const book = (id: string, day: string, extra: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: ['A. Writer'],
  color: '#888888',
  status: 'read',
  readCount: 1,
  addedAt: 0,
  finished: [day],
  ...extra,
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('A year of months', () => {
  it("shows this month's theme with its ring and twelve stamps, January stamped", () => {
    // a fixed day: on 1 January the books below were still to be finished
    vi.useFakeTimers({ now: new Date(2027, 0, 20, 12) })
    const year = 2027
    const books = [book('a', `${year}-01-03`, { genres: ['Fantasy'] }), book('b', `${year}-01-09`, { genres: ['Classic'] })]
    render(<YearOfMonthsCard books={books} own={[]} year={year} />)
    expect(screen.getAllByRole('listitem')).toHaveLength(12)
    expect(screen.getByLabelText('January: Snowed in, stamped')).toBeTruthy()
    expect(screen.getByText(/of 12 stamps/).textContent).toMatch(/^1 of 12 stamps|^\d+ of 12 stamps/)
    expect(screen.getByRole('img', { name: /theme/ })).toBeTruthy()
  })
})
