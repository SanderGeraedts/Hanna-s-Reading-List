import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { finishedTitles, paleColour, replayBooks, replayEvents, replayOrder, tickerDay, yearStarted } from './replay'
import { replayDemo, replayDemoCase } from './replayDemo'

const noon = (day: string) => {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d, 12).getTime()
}
const book = (id: string, added: string, extra: Partial<Book> = {}): Book => ({ id, title: id, authors: ['A'], color: '#336699', status: 'want', addedAt: noon(added), ...extra })

describe('replayEvents', () => {
  it('has a got event on the day a book was added and a finished event on its finish day', () => {
    const e = replayEvents([book('a', '2027-02-01', { finished: ['2027-03-04'], status: 'read' })], 2027, '2027-12-31')
    expect(e.map((x) => [x.day, x.kind, x.id])).toEqual([
      ['2027-02-01', 'got', 'a'],
      ['2027-03-04', 'finished', 'a'],
    ])
    expect(e[1].fromBefore).toBeUndefined()
  })

  it('lets a book from before 1 January take part only on its finish day, straight onto the top', () => {
    const e = replayEvents([book('old', '2026-11-10', { finished: ['2027-03-09'] }), book('unread', '2026-11-10')], 2027, '2027-12-31')
    expect(e).toHaveLength(1)
    expect(e[0]).toMatchObject({ kind: 'finished', id: 'old', fromBefore: true })
  })

  it('stops at "until" and ignores other years', () => {
    const books = [book('a', '2027-08-01'), book('b', '2028-01-01'), book('c', '2027-01-02', { finished: ['2026-12-01', '2027-09-01'] })]
    expect(replayEvents(books, 2027, '2027-07-15').map((e) => e.id)).toEqual(['c'])
  })

  it('leaves out wishes, merged copies and books not out yet', () => {
    const books = [book('wish', '2027-01-05', { wish: true }), book('gone', '2027-01-05'), book('kept', '2027-01-05', { mergedIds: ['gone'] }), book('soon', '2027-01-05', { releaseDate: '2027-09-01' })]
    expect(replayBooks(books, '2027-03-01').map((b) => b.id)).toEqual(['kept'])
    expect(replayEvents(books, 2027, '2027-03-01').map((e) => e.id)).toEqual(['kept'])
  })

  it('puts the day’s got books before its finished ones', () => {
    const e = replayEvents([book('f', '2027-01-01', { finished: ['2027-01-05'] }), book('g', '2027-01-05')], 2027, '2027-12-31')
    expect(e.filter((x) => x.day === '2027-01-05').map((x) => x.kind)).toEqual(['got', 'finished'])
  })
})

describe('highlights', () => {
  const { books } = replayDemo('year')
  const events = replayEvents(books, 2027, '2027-12-31')
  const lines = events.flatMap((e) => e.highlights.map((h) => [e.day, h.text]))

  it('marks the first book, the finished series and the five-star books with their exact words', () => {
    expect(lines).toContainEqual(['2027-01-19', 'First book of 2027'])
    expect(lines).toContainEqual(['2027-06-18', 'Series finished: The Lantern Keepers'])
    expect(lines.filter(([, t]) => t.startsWith('★★★★★ '))).toEqual([
      ['2027-02-11', '★★★★★ The Cartographer’s Daughter'],
      ['2027-05-08', '★★★★★ Night Train to Ostend'],
      ['2027-10-03', '★★★★★ A Map of Rain'],
    ])
    expect(lines).toHaveLength(5)
    const five = events.flatMap((e) => e.highlights).find((h) => h.kind === 'five')!
    expect(five.spoken).toBe('Five stars: The Cartographer’s Daughter')
  })
})

describe('the demo year', () => {
  it('has about 40 books, 25 finished in 2027, a busy day of three, the 2026 book in March and never the merged copy', () => {
    const { books } = replayDemo('year')
    expect(books.length).toBe(40)
    const events = replayEvents(books, 2027, '2027-12-31')
    const done = events.filter((e) => e.kind === 'finished')
    expect(done).toHaveLength(25)
    expect(done.filter((e) => e.day === '2027-06-05')).toHaveLength(3)
    expect(done.find((e) => e.fromBefore)?.day).toBe('2027-03-09')
    const gone = books.find((b) => b.title === 'The Gone Copy')!.id
    expect(events.some((e) => e.id === gone)).toBe(false)
  })

  it('starts on 1 January with nothing yet, and the pill waits', () => {
    const d = replayDemo('start')
    expect(d.today).toBe('2027-01-01')
    expect(yearStarted(d.books, 2027, d.today)).toBe(false)
    expect(yearStarted(d.books, 2027, '2027-01-04')).toBe(true)
  })

  it('reads its case from the address', () => {
    expect(replayDemoCase('?replay-demo=mid')).toBe('mid')
    expect(replayDemoCase('?replay-demo=nope')).toBeNull()
    expect(replayDemoCase('')).toBeNull()
  })
})

describe('little helpers', () => {
  it('orders by her Arrange by, or keeps her own shelf order', () => {
    const books = [book('b', '2027-01-01', { title: 'Beta' }), book('a', '2027-01-01', { title: 'Alpha' })]
    expect([...replayOrder(books, 'title').keys()]).toEqual(['a', 'b'])
    expect([...replayOrder(books, null).keys()]).toEqual(['b', 'a'])
  })

  it('says the day as "14 March"', () => {
    expect(tickerDay('2027-03-14')).toBe('14 March')
    expect(tickerDay('2027-01-01')).toBe('1 January')
  })

  it('mixes a colour 75 % toward paper', () => {
    expect(paleColour('#000000')).toBe('#b3ada2')
    expect(paleColour('#efe6d8')).toBe('#efe6d8')
  })

  it('lists the finished titles in order', () => {
    const books = [book('x', '2027-01-01', { title: 'X', finished: ['2027-02-01'] }), book('y', '2027-01-01', { title: 'Y', finished: ['2027-01-20'] })]
    expect(finishedTitles(replayEvents(books, 2027, '2027-12-31'), books)).toEqual(['Y', 'X'])
  })
})
