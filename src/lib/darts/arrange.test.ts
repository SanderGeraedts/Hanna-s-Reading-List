import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '../library'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const { sortBooks } = await import('../library')
const { shelfGroups } = await import('../separators')
const { setDartsShelfInfo } = await import('./arrange')

const book = (id: string): Book => ({ id, title: id, authors: ['A'], color: '#888', status: 'read', addedAt: 0 })

afterEach(() => setDartsShelfInfo(null))

describe('Arrange by darts on the shelf', () => {
  it('sorts the books into the groups in order and hides empty groups', () => {
    setDartsShelfInfo({
      bullseye: new Set(),
      checkout: new Set(['c']),
      bookOfTheMatch: new Set(),
      oneEighty: new Set(['e']),
      tournament: new Set(),
      scored: new Set(['c', 'e', 'g']),
    })
    const sorted = sortBooks([book('n'), book('g'), book('e'), book('c')], 'darts')
    expect(sorted.map((b) => b.id)).toEqual(['c', 'e', 'g', 'n'])
    expect(shelfGroups(sorted, 'darts').map((g) => g.label)).toEqual(['Checkout books', '180 books', 'In a game', 'Not in a game yet'])
  })

  it('everything is Not in a game yet without darts', () => {
    expect(shelfGroups([book('a'), book('b')], 'darts').map((g) => g.label)).toEqual(['Not in a game yet'])
  })
})
