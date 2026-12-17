import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { PAGE_BOOKS, PAGE_SCENES, bookText, hasFlap, pageLabel, pageLine, pageOf, phoneStep, pieceText, popupPages, pullTabs, sceneKind } from './popupBook'

let next = 0
const book = (over: Partial<Book> = {}): Book => ({
  id: `b${next++}`,
  title: `Book ${next}`,
  authors: ['A. Writer'],
  color: '#333',
  status: 'want',
  addedAt: next,
  ...over,
})
const read = (day: string, over: Partial<Book> = {}) => book({ status: 'read', readCount: 1, progress: 1, finished: [day], ...over })
const series = (name: string, days: Array<string | null>, genres = ['Fantasy']) =>
  days.map((d, i) => (d ? read(d, { title: `${name} ${i + 1}`, series: name, seriesIndex: i + 1, genres }) : book({ title: `${name} ${i + 1}`, series: name, seriesIndex: i + 1, genres })))

describe('the pop-up book (T-0237)', () => {
  it('has a page per season from Winter 2026–27 up to today, none before', () => {
    expect(popupPages([], '2026-11-30')).toEqual([])
    const pages = popupPages([], '2027-06-10')
    expect(pages.map((p) => pageLabel(p.season, p.year))).toEqual(['Winter 2026–27', 'Spring 2027', 'Summer 2027'])
    expect(pageOf('2027-01-05')).toEqual({ season: 'winter', year: 2026 })
  })

  it('a series builds one scene that carries over into the next season with the new pieces added', () => {
    const books = series('The Hollow Crown', ['2026-12-05', '2027-01-10', '2027-04-02', null])
    const [winter, spring] = popupPages(books, '2027-04-20')
    expect(winter.scenes).toHaveLength(1)
    expect(winter.scenes[0].kind).toBe('castle')
    expect(winter.scenes[0].pieces.map((p) => [p.n, p.isNew])).toEqual([
      [1, true],
      [2, true],
    ])
    expect(spring.scenes[0].pieces.map((p) => [p.n, p.isNew])).toEqual([
      [1, false],
      [2, false],
      [3, true],
    ])
    expect(spring.scenes[0].finishedDay).toBeUndefined()
  })

  it('books read before the first page already stand in the scene, but give it no page of their own', () => {
    const books = series('Old Saga', ['2025-05-01', '2027-03-04'])
    const pages = popupPages(books, '2027-03-10')
    expect(pages[0].scenes).toEqual([])
    const scene = pages[1].scenes[0]
    expect(scene.pieces.map((p) => [p.n, p.isNew])).toEqual([
      [1, false],
      [2, true],
    ])
  })

  it('a finished series flies its pennant from the season it was finished in on', () => {
    const books = series('Two Moons', ['2026-12-05', '2027-03-15'], ['Science fiction'])
    const [winter, spring] = popupPages(books, '2027-03-20')
    expect(spring.scenes[0].kind).toBe('ship')
    expect(spring.scenes[0].finishedDay).toBe('2027-03-15')
    expect(spring.scenes[0].finishedHere).toBe(true)
    expect(winter.scenes[0].finishedDay).toBeUndefined()
    expect(pageLine(spring)).toBe('1 reading day, 1 book, 1 series finished')
  })

  it('stand-alone books pop up on the season they were finished in; sleep reads and wishes never', () => {
    const one = read('2026-12-24', { title: 'The Quiet Sea' })
    const sleepy = read('2026-12-25', { title: 'Bedtime', sleepRead: true })
    const wish = read('2026-12-26', { wish: true })
    const [winter] = popupPages([one, sleepy, wish], '2026-12-30')
    expect(winter.books.map((b) => b.book.title)).toEqual(['The Quiet Sea'])
    expect(bookText(winter.books[0])).toBe('The Quiet Sea: finished 24 December 2026')
  })

  it('reading days count once each, logged or finished', () => {
    const b = book({ status: 'reading', readingLog: { '2026-12-02': 0.1, '2026-12-03': 0.2, '2026-11-20': 0.3 } })
    const [winter] = popupPages([b, read('2026-12-03')], '2026-12-10')
    expect(winter.days).toBe(2)
  })

  it('a busy season puts what does not fit on the fold-out flap', () => {
    const solo = Array.from({ length: PAGE_BOOKS + 2 }, (_, i) => read(`2027-01-${String(i + 10).padStart(2, '0')}`))
    const lots = ['A', 'B', 'C'].flatMap((n) => series(n, ['2027-01-02', '2027-01-03']))
    const [winter] = popupPages([...solo, ...lots], '2027-02-01')
    expect(winter.scenes).toHaveLength(PAGE_SCENES)
    expect(winter.books).toHaveLength(PAGE_BOOKS)
    expect(winter.flap.books).toHaveLength(2)
    expect(winter.flap.scenes).toHaveLength(1)
    expect(hasFlap(winter)).toBe(true)
    expect(hasFlap(popupPages([solo[0]], '2027-02-01')[0])).toBe(false)
  })

  it('says what a piece is and when', () => {
    const books = series('The Hollow Crown', ['2026-12-05', '2027-03-03'])
    const spring = popupPages(books, '2027-03-05')[1]
    expect(pieceText(spring.scenes[0], spring.scenes[0].pieces[1])).toBe('The Hollow Crown 2 (The Hollow Crown, book 2): finished 3 March 2027')
    expect(pageLine(popupPages([], '2026-12-02')[0])).toBe('A new page for winter. Finish a book and it pops up here.')
  })

  it('picks a scene from the genres', () => {
    expect(sceneKind(['Science Fiction'])).toBe('ship')
    expect(sceneKind(['Romance', 'Fantasy'])).toBe('castle')
    expect(sceneKind(['Historical romance'])).toBe('garden')
    expect(sceneKind(['Cozy Mystery'])).toBe('town')
    expect(sceneKind([])).toBe('town')
  })

  it('the dev demo can start the book earlier', () => {
    const pages = popupPages(series('S', ['2026-02-01', '2026-12-05']), '2026-12-10', '2025-12-01')
    expect(pages).toHaveLength(5)
    expect(pages[0].scenes[0].pieces).toHaveLength(1)
    expect(pages[4].scenes[0].pieces.map((p) => p.isNew)).toEqual([false, true])
  })
})

describe('the pop-up book’s pull-tabs (17 Dec 2026)', () => {
  it('a starship scene flies, other scenes open a door, and the sky always has its sun or moon', () => {
    const ship = popupPages(series('Star Road', ['2027-04-02', null], ['Science Fiction']), '2027-04-20').at(-1)!
    expect(pullTabs(ship).map((t) => [t.kind, t.side, t.what])).toEqual([
      ['ship', 0, 'the starship flies across'],
      ['sun', 1, 'the sun rises'],
    ])
    const castle = popupPages(series('The Hollow Crown', ['2026-12-05', null]), '2026-12-20').at(-1)!
    expect(pullTabs(castle).map((t) => t.what)).toEqual(['the castle door opens', 'the moon rises'])
    expect(pullTabs(castle)[0].scene).toBe(castle.scenes[0].key)
  })

  it('a page with only stand-alone books (or nothing yet) has just the sky’s tab', () => {
    const page = popupPages([read('2027-07-02')], '2027-07-10').at(-1)!
    expect(pullTabs(page)).toEqual([{ kind: 'sun', side: 1, what: 'the sun rises' }])
    expect(pullTabs(popupPages([], '2027-10-02').at(-1)!).map((t) => t.kind)).toEqual(['moon'])
  })
})

describe('the pop-up book on a phone: one page at a time (17 Dec 2026)', () => {
  it('goes left page, right page, then on to the next season’s left page', () => {
    expect(phoneStep({ at: 0, side: 0 }, 1, 3)).toEqual({ at: 0, side: 1 })
    expect(phoneStep({ at: 0, side: 1 }, 1, 3)).toEqual({ at: 1, side: 0 })
    expect(phoneStep({ at: 2, side: 1 }, 1, 3)).toBeNull()
  })

  it('back goes to the left page, then to the right page of the season before', () => {
    expect(phoneStep({ at: 1, side: 1 }, -1, 3)).toEqual({ at: 1, side: 0 })
    expect(phoneStep({ at: 1, side: 0 }, -1, 3)).toEqual({ at: 0, side: 1 })
    expect(phoneStep({ at: 0, side: 0 }, -1, 3)).toBeNull()
  })

  it('an unfolded flap is a third side before the next season', () => {
    expect(phoneStep({ at: 0, side: 1 }, 1, 2, 3)).toEqual({ at: 0, side: 2 })
    expect(phoneStep({ at: 0, side: 2 }, 1, 2, 3)).toEqual({ at: 1, side: 0 })
  })
})
