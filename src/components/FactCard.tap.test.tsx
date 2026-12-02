import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { Book } from '#/lib/library'

// Open Library is never reached from a test: a fake that answers about one author
const getAuthorInfo = vi.fn()
vi.mock('#/server/openLibrary', () => ({ getAuthorInfo: (a: unknown) => getAuthorInfo(a) }))
vi.mock('#/server/shelf', () => ({ loadGoals: async () => null, saveGoal: async () => null }))

const { FactCard } = await import('./DashboardExtras')

const books: Book[] = [
  {
    id: 'h',
    title: 'The Hobbit',
    authors: ['J. R. R. Tolkien'],
    color: '#888888',
    status: 'read',
    addedAt: 0,
    year: 1937,
    finished: ['2025-12-02'],
    readingLog: { '2026-12-01': 0.1, '2026-12-02': 0.1 },
  },
]

beforeAll(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-02T12:00:00'))
})
afterAll(() => vi.useRealTimers())
afterEach(() => {
  cleanup()
  getAuthorInfo.mockReset()
})

describe('Fact of the day: tap it to see another (2 December 2026)', () => {
  it('the first tap shows what happened on this day; Back shows the fact of the day again', async () => {
    getAuthorInfo.mockResolvedValue({ name: 'J. R. R. Tolkien', birthDate: '3 January 1892' })
    render(<FactCard books={books} />)
    const daily = document.querySelector('.fact-text')!.textContent
    expect(screen.getByText('Tap the fact for another one.')).toBeTruthy()
    await act(async () => fireEvent.click(document.querySelector('.fact-tap')!))
    expect(screen.getByText('About your reading')).toBeTruthy()
    expect(document.querySelector('.fact-text')!.textContent).toBe('A year ago today you finished The Hobbit.')
    expect(getAuthorInfo).toHaveBeenCalledWith({ data: { name: 'J. R. R. Tolkien' } })
    // the next tap: about her books, with what Open Library said about her author
    await act(async () => fireEvent.click(document.querySelector('.fact-tap')!))
    expect(screen.getByText('About your books')).toBeTruthy()
    const texts: string[] = []
    for (let i = 0; i < 8; i++) {
      texts.push(document.querySelector('.fact-text')!.textContent ?? '')
      await act(async () => fireEvent.click(document.querySelector('.fact-tap')!))
    }
    expect(texts).toContain('J. R. R. Tolkien was born on 3 January 1892.')
    expect(texts).toContain('The oldest book on your shelf is The Hobbit, first published in 1937: 89 years ago.')
    fireEvent.click(screen.getByText('Back to today’s fact'))
    expect(document.querySelector('.fact-text')!.textContent).toBe(daily)
  })

  it('when Open Library does not answer, the taps carry on without it', async () => {
    getAuthorInfo.mockRejectedValue(new Error('offline'))
    render(<FactCard books={books} />)
    await act(async () => fireEvent.click(document.querySelector('.fact-tap')!))
    await act(async () => fireEvent.click(document.querySelector('.fact-tap')!))
    expect(screen.getByText('About your books')).toBeTruthy()
    expect(document.querySelector('.fact-text')!.textContent).toBe('The oldest book on your shelf is The Hobbit, first published in 1937: 89 years ago.')
    expect(screen.queryByText(/Something went wrong|error/i)).toBeNull()
  })
})
