import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import type { Book } from '#/lib/library'

// a tiny clarinet & oboe topic, so a few reading days see all of it (T-0141)
vi.mock('#/lib/interestFacts', async (orig) => {
  const real = await orig<typeof import('#/lib/interestFacts')>()
  return {
    ...real,
    INTEREST_TOPICS: [
      { id: 'dog', label: 'dog', facts: real.DOG_FACTS },
      { id: 'reeds', label: 'clarinet & oboe', facts: ['The oboe gives the orchestra its A.'] },
    ],
  }
})

const { FactCard } = await import('./DashboardExtras')

const reader = (days: string[]): Book => ({
  id: 'r',
  title: 'A book',
  authors: [],
  color: '#888888',
  status: 'reading',
  addedAt: 0,
  readingLog: Object.fromEntries(days.map((d) => [d, 0.1])),
})

beforeAll(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-05T12:00:00'))
})
afterAll(() => vi.useRealTimers())
afterEach(cleanup)

describe('Fact of the day when a topic has run out (T-0141)', () => {
  it('says “You’ve seen every clarinet & oboe fact!” and keeps giving facts from the other topics', () => {
    render(<FactCard books={[reader(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05'])]} />)
    expect(screen.getByText('You’ve seen every clarinet & oboe fact!')).toBeTruthy()
    expect(screen.queryByText(/You’ve seen every dog fact/)).toBeNull()
    expect(screen.queryByText(/You’ve seen every book fact/)).toBeNull()
    // day 5 is a general turn: clarinet & oboe is skipped, so it is a general-knowledge fact, not the oboe one again
    expect(screen.queryByText('The oboe gives the orchestra its A.')).toBeNull()
    expect(document.querySelector('.fact-text')!.textContent).not.toBe('')
  })

  it('shows no line before any topic has run out', () => {
    render(<FactCard books={[reader(['2026-12-01'])]} />)
    expect(screen.queryByText(/You’ve seen every/)).toBeNull()
  })
})
