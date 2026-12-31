import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { detectSeries, seriesGroups } from './series'
import { sleepReadIds, sleepSeriesKeys } from './sleepSeries'

/** Made-up shelves, the same every time: numbered titles, shared openings, series by hand, wishes, sleep series. */
function shelves(count: number): Book[][] {
  let h = 20261231
  const rnd = () => {
    h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9) >>> 0
    return ((h ^ (h >>> 13)) >>> 0) / 4294967296
  }
  const pick = <T>(list: readonly T[]) => list[Math.floor(rnd() * list.length)]
  const word = () => pick(['Salt', 'Glass', 'Winter', 'Harbour', 'and the', 'of', 'Fox', 'Lantern', 'Tide', 'der', 'Raven'])
  const title = (n: number) =>
    pick([
      () => `${word()} ${word()} ${word()}`,
      () => `The ${word()} ${word()} and the ${word()}`,
      () => `${word()} Court ${n}: ${word()}`,
      () => `${word()} Tales, Teil ${n}: ${word()}`,
      () => `${word()} (${word()} Chronicles, #${n}${pick(['', '.5'])})`,
      () => `${word()}: ${word()} Nights, Book ${n}`,
      () => `${word()} - ${word()} Saga ${n}`,
    ])()
  return Array.from({ length: count }, (_, s) =>
    Array.from({ length: Math.floor(rnd() * 60) }, (_, i) => {
      const series = rnd() < 0.2 ? pick(['Harbour Nights', 'harbour  nights', 'Willow Court', ' ']) : undefined
      return {
        id: `s${s}-${i}`,
        title: title(1 + Math.floor(rnd() * 12)),
        authors: rnd() < 0.05 ? [] : [pick(['Mira Holt', 'A. Holt', 'Jonas Veld', 'Ada Brennan'])],
        color: '#7b2d26',
        status: 'want',
        addedAt: i,
        ...(series !== undefined && { series, ...(rnd() < 0.7 && { seriesIndex: i }) }),
        ...(rnd() < 0.1 && { sleepRead: true }),
        ...(rnd() < 0.2 && { sleepSeries: pick(['harbour nights', 'willow court']) }),
      } as Book
    }),
  )
}

const all = (books: Book[]) => JSON.stringify([[...detectSeries(books)], [...seriesGroups(books)], [...sleepSeriesKeys(books)], [...sleepReadIds(books)]])

describe('the remembered series (T-0312)', () => {
  it('are exactly what they were before they were remembered, on 400 made-up shelves', () => {
    const made = shelves(400)
    const answers = made.map(all)
    // worked out once with the code from before T-0312
    expect(createHash('sha256').update(answers.join('\n')).digest('hex')).toBe('4569eed7e953069c57242fd5cb61349e343f42663915710bbf2e4fca18b516f6')
    // asked again in another order, with copies, and more shelves than are remembered
    for (let i = made.length - 1; i >= 0; i--) {
      expect(all([...made[i]])).toBe(answers[i])
      const other = (i * 7) % made.length
      expect(all(made[other])).toBe(answers[other])
    }
  })

  it('are not worked out again while the facts they come from stay the same', () => {
    const books = shelves(3)[2].concat(shelves(5)[4])
    const [series, groups] = [detectSeries(books), seriesGroups(books)]
    // copied, and with something else changed: the same answer object, so nothing was worked out
    const changed = books.map((b) => ({ ...b, status: 'read' as const, genres: ['Fantasy'], rating: 4 }))
    expect(detectSeries(changed)).toBe(series)
    expect(seriesGroups(changed)).toBe(groups)
  })

  it('are worked out again when a title, series, number, author, book or the order changes, also in place', () => {
    const book = (id: string, over: Partial<Book>): Book => ({ id, title: id, authors: ['Mira Holt'], color: '#111', status: 'want', addedAt: 0, ...over })
    const books = [book('a', { title: 'Salt Court 1: Fox' }), book('b', { title: 'Salt Court 2: Tide' }), book('c', { title: 'The Glass Fox' })]
    expect(seriesGroups(books).get('a')?.name).toBe('Salt Court')
    books[1] = { ...books[1], title: 'Something Else' }
    expect(seriesGroups(books).get('a')?.key).toBe('')
    books[1].series = 'Salt Court'
    expect(seriesGroups(books).get('b')).toMatchObject({ name: 'Salt Court', index: undefined })
    books[1].seriesIndex = 7
    expect(seriesGroups(books).get('b')?.index).toBe(7)
    books.push(book('d', { title: 'The Glass Raven' }))
    expect(seriesGroups(books).get('d')?.key).toBe('the glass')
    books[3].authors = ['Jonas Veld']
    expect(seriesGroups(books).get('d')?.key).toBe('')
    books.reverse()
    expect([...seriesGroups(books).keys()]).toEqual(['d', 'c', 'b', 'a'])
    books.pop()
    expect(seriesGroups(books).get('b')?.key).toBe('')
  })
})
