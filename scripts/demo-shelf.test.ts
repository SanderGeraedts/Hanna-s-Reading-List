import { describe, expect, it } from 'vitest'
import type { Book } from '../src/lib/library'
import { deriveBookshop } from '../src/lib/bookshop/shop'
import { seriesEggs } from '../src/lib/creatures/seriesEggs'
import { SERIES_EGGS_START } from '../src/lib/creatures/numbers'
import { demoShelf } from './demo-shelf.mjs'

/** The demo shelf for the review (T-0136 Design §8): an open order and a series egg with 1 of 3 read. */
describe('demo shelf', () => {
  for (const today of [SERIES_EGGS_START, '2026-12-05', '2027-02-10']) {
    it(`has an open order and a 1-of-3 series egg on ${today}`, () => {
      const books: Book[] = demoShelf(today)
      const shop = deriveBookshop(books, [], new Date(`${today}T18:00:00`).getTime())
      expect(shop.order?.book.title).toBe('The Hobbit')
      const [egg] = seriesEggs(books, today)
      expect(egg).toMatchObject({ label: 'Dragon Saga', read: 1, out: 3, ready: false })
    })
  }
})
