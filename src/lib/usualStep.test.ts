import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { median, roundUsual, usualFor, usualLabel, usualOffer } from './usualStep'

/** "+32 pages, like usual" in the quick update (T-0263). */

const book = (id: string, over: Partial<Book> = {}): Book => ({ id, title: id, authors: [], color: '#000', status: 'reading', addedAt: 1, ...over })
/** a log of pages read per day, as shares of a `pages`-page book */
const pagesLog = (pages: number, perDay: number[]) => Object.fromEntries(perDay.map((n, i) => [`2026-12-${String(i + 1).padStart(2, '0')}`, n / pages]))

describe('her usual step', () => {
  it('is the median of the last 10 log days of the book, so one long day does not count much', () => {
    const b = book('a', { pages: 400, progress: 0.1, readingLog: pagesLog(400, [99, 99, 99, 30, 32, 31, 33, 30, 200, 32, 34, 31]) })
    // the last ten: 99, 30, 32, 31, 33, 30, 200, 32, 34, 31 → median 32
    expect(usualFor(b, [b])).toEqual({ n: 32, unit: 'pages', own: true })
    expect(usualLabel(usualOffer(b, [b])!)).toBe('+32 pages, like usual')
  })

  it('a book with fewer than 3 logs of its own uses her overall usual for that kind', () => {
    const old = book('old', { pages: 300, readingLog: pagesLog(300, [20, 22, 24, 26]) })
    const audio = book('audio', { minutes: 600, readingLog: { '2026-12-20': 0.5 } })
    const fresh = book('new', { pages: 500, readingLog: { '2026-12-28': 100 / 500 } })
    const u = usualFor(fresh, [old, audio, fresh])!
    // pages only: 20, 22, 24, 26 and 100 → 24
    expect(u).toEqual({ n: 24, unit: 'pages', own: false })
  })

  it('minutes for an audiobook (to 5 minutes), percent for a book without pages', () => {
    const audio = book('a', { minutes: 600, readingLog: { '2026-12-01': 44 / 600, '2026-12-02': 47 / 600, '2026-12-03': 41 / 600 } })
    expect(usualFor(audio, [audio])).toEqual({ n: 45, unit: 'time', own: true })
    expect(usualLabel(usualOffer(audio, [audio])!)).toBe('+45 min, like usual')
    const ebook = book('e', { readingLog: { '2026-12-01': 0.05, '2026-12-02': 0.06, '2026-12-03': 0.04 } })
    expect(usualLabel(usualOffer(ebook, [ebook])!)).toBe('+5%, like usual')
  })

  it('is hidden without any history', () => {
    const b = book('a', { pages: 300 })
    expect(usualFor(b, [b])).toBeNull()
    expect(usualOffer(b, [b])).toBeNull()
  })

  it('never goes past the end: then it offers the finish, and nothing at the end', () => {
    const b = book('a', { pages: 300, progress: 290 / 300, readingLog: pagesLog(300, [30, 30, 30]) })
    expect(usualOffer(b, [b])?.kind).toBe('finish')
    expect(usualLabel(usualOffer(b, [b])!)).toBe('Finish it, like usual 🎉')
    expect(usualOffer({ ...b, progress: 1 }, [b])).toBeNull()
    expect(usualOffer({ ...b, progress: 200 / 300 }, [b])?.kind).toBe('step')
  })

  it('median and rounding', () => {
    expect(median([3, 1, 2])).toBe(2)
    expect(median([1, 2, 3, 10])).toBe(2.5)
    expect(roundUsual(0.2, 'pages')).toBe(1)
    expect(roundUsual(32.4, 'pages')).toBe(32)
    expect(roundUsual(8, 'time')).toBe(8)
    expect(roundUsual(43, 'time')).toBe(45)
  })
})
