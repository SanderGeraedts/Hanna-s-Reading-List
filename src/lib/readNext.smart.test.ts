import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { nextChances, pickReadNextSmart } from './readNext'

/** The smarter 🎲 on What next? (Hanna, 27 December 2026). */

const TODAY = '2026-12-27'
const at = (day: string) => Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10)))
let n = 0
const book = (patch: Partial<Book>): Book => ({
  id: `b${n++}`,
  title: 'A book',
  authors: ['Someone'],
  color: '#888888',
  status: 'want',
  addedAt: at('2026-12-01'),
  ...patch,
})

describe('the smarter 🎲', () => {
  it('a plain new book has chance 1 and no line', () => {
    const plain = book({})
    const c = nextChances([plain], [plain], TODAY).get(plain.id)!
    expect(c).toEqual({ weight: 1 })
  })

  it('the next book in a series she started says so', () => {
    const one = book({ title: 'Glass 1', series: 'Throne of Glass', seriesIndex: 1, status: 'read', finished: ['2026-05-01'] })
    const two = book({ title: 'Glass 2', series: 'Throne of Glass', seriesIndex: 2 })
    const shelf = [one, two]
    const c = nextChances(shelf, [two], TODAY).get(two.id)!
    expect(c.why).toBe('Next in Throne of Glass')
    expect(c.weight).toBe(3)
  })

  it('a book by the author of a loved book, or like one, names that book and its stars', () => {
    const loved = book({ title: 'Fourth Wing', authors: ['Rebecca Yarros'], status: 'read', rating: 5, finished: ['2026-03-01'], genres: ['Fantasy', 'Romance'] })
    const same = book({ title: 'The Last Letter', authors: ['Rebecca Yarros'] })
    const alike = book({ title: 'Other', authors: ['X'], genres: ['fantasy', 'romance'] })
    const unlike = book({ title: 'Thriller', authors: ['Y'], genres: ['Thriller'] })
    const shelf = [loved, same, alike, unlike]
    const c = nextChances(shelf, [same, alike, unlike], TODAY)
    expect(c.get(same.id)!.why).toBe('By Rebecca Yarros, like Fourth Wing, which you gave 5 stars')
    expect(c.get(alike.id)!.why).toBe('Like Fourth Wing, which you gave 5 stars')
    expect(c.get(unlike.id)!.why).toBeUndefined()
  })

  it('Up next gets a push, and a long wait says since when', () => {
    const next = book({ upNext: 1 })
    const old = book({ addedAt: at('2025-03-10') })
    const c = nextChances([next, old], [next, old], TODAY)
    expect(c.get(next.id)).toEqual({ weight: 3, why: 'In your Up next' })
    expect(c.get(old.id)!.why).toBe('Waiting since March 2025')
    expect(c.get(old.id)!.weight).toBe(3)
  })

  it('picks by the chances, never the book just shown, and every book can still come up', () => {
    const a = book({})
    const b = book({ upNext: 1 })
    const chances = nextChances([a, b], [a, b], TODAY)
    // total 4: a takes 0–1, b 1–4
    expect(pickReadNextSmart([a, b], chances, null, () => 0.1)!.id).toBe(a.id)
    expect(pickReadNextSmart([a, b], chances, null, () => 0.5)!.id).toBe(b.id)
    expect(pickReadNextSmart([a, b], chances, b.id, () => 0.9)!.id).toBe(a.id)
    expect(pickReadNextSmart([], chances, null)).toBeUndefined()
  })
})
