import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { deriveBookshop } from '#/lib/bookshop/shop'
import { catSpot } from '#/lib/bookshop/extras'
import type { Book } from '#/lib/library'
import { ShopFlat } from './ShopFlat'

/** T-0230 round 2 (Hanna, 24 Dec 2026): only the cat, the visiting dog and the customers are felt toys. */

afterEach(cleanup)

const books: Book[] = Array.from({ length: 6 }, (_, i) => ({ id: `b${i}`, title: `Book ${i}`, authors: ['A'], color: '#88aacc', status: 'read', addedAt: 0, finished: ['2026-12-01'], pages: 300 }))

describe('the bookshop’s felt toys', () => {
  it('has one felt filter, and only the napping cat and the people wear it', () => {
    const shop = deriveBookshop(books, [], new Date('2026-12-20T12:00:00').getTime())
    // a day the cat naps on the stacks
    let day = 1
    while (catSpot(`2026-12-${String(day).padStart(2, '0')}`) !== 'stacks') day++
    const { container } = render(<ShopFlat shop={{ ...shop, today: `2026-12-${String(day).padStart(2, '0')}` }} compact />)
    const filters = container.querySelectorAll('filter')
    expect(filters).toHaveLength(1)
    const id = filters[0].id
    const users = [...container.querySelectorAll('[filter]')]
    expect(users.length).toBeGreaterThan(0)
    for (const el of users) {
      expect(el.getAttribute('filter')).toBe(`url(#${id})`)
      // only the felt toys: the cat, the dog and the customers
      expect(el.closest('.shop-nap, .shop-visit-dog, .shop-customer'), 'a felt toy').not.toBeNull()
    }
    expect(container.querySelector('.shop-nap [filter]')).not.toBeNull()
  })
})
