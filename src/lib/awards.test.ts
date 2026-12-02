import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { AWARDS, awardBooks, awardNightYear, cleanAwards, finishYear, nominees, pickWinner, toggleNomination, winners } from './awards'
import { cleanExtras, extrasOf, extrasEntry } from './extras'

const book = (id: string, extra: Partial<Book> = {}): Book => ({ id, title: id, authors: ['A'], color: '#335577', status: 'read', addedAt: 1, pages: 300, ...extra })
const award = (id: string) => AWARDS.find((a) => a.id === id)!

describe('year awards (Hanna, 29 November)', () => {
  it('opens award night from 20 December until 31 January', () => {
    expect(awardNightYear('2026-12-19')).toBeNull()
    expect(awardNightYear('2026-12-20')).toBe(2026)
    expect(awardNightYear('2027-01-31')).toBe(2026)
    expect(awardNightYear('2027-02-01')).toBeNull()
  })
  it('takes only books finished that year', () => {
    const books = [book('a', { finished: ['2026-03-01'] }), book('b', { finished: ['2025-03-01'] }), book('c', { status: 'want' })]
    expect(awardBooks(books, 2026).map((b) => b.id)).toEqual(['a'])
    expect(finishYear(books[0])).toBe(2026)
  })
  it('nominates, at most 3 per award, and takes a nomination back', () => {
    let aw = toggleNomination(undefined, 2026, 'cry', 'a')
    for (const id of ['b', 'c', 'd']) aw = toggleNomination(aw, 2026, 'cry', id)
    expect(aw[2026].n!.cry).toEqual(['b', 'c', 'd'])
    aw = toggleNomination(aw, 2026, 'cry', 'c')
    expect(aw[2026].n!.cry).toEqual(['b', 'd'])
    aw = toggleNomination(toggleNomination(aw, 2026, 'cry', 'b'), 2026, 'cry', 'd')
    expect(aw[2026]).toBeUndefined()
  })
  it('fills award night: her nominations, then the sticker, then the best rated', () => {
    const books = [
      book('top', { finished: ['2026-01-01'], rating: 5 }),
      book('tears', { finished: ['2026-02-01'], rating: 3, reactions: ['cried'] }),
      book('mine', { finished: ['2026-03-01'], rating: 2 }),
      book('meh', { finished: ['2026-04-01'], rating: 1 }),
    ]
    const aw = toggleNomination(undefined, 2026, 'cry', 'mine')
    expect(nominees(books, aw, 2026, award('cry')).map((b) => b.id)).toEqual(['mine', 'tears', 'top', 'meh'])
  })
  it('picks winners (tap again to un-pick) and lists them in the awards’ order', () => {
    const books = [book('a', { finished: ['2026-01-01'] }), book('b', { finished: ['2026-01-02'] })]
    let aw = pickWinner(undefined, 2026, 'cry', 'a')
    aw = pickWinner(aw, 2026, 'best', 'b')
    expect(winners(books, aw, 2026).map((w) => `${w.award.id}:${w.book.id}`)).toEqual(['best:b', 'cry:a'])
    expect(pickWinner(aw, 2026, 'cry', 'a')[2026].w).toEqual({ best: 'b' })
  })
  it('is saved safely in the extras: unknown awards dropped, nominations only for the newest 2 years', () => {
    expect(cleanAwards({ 2024: { n: { cry: ['x'] }, w: { cry: 'x' } }, 2025: { n: { cry: ['y'], nope: ['z'] } }, 2026: { w: { best: 'b', nope: 'z' } }, bad: 1 })).toEqual({
      2024: { w: { cry: 'x' } },
      2025: { n: { cry: ['y'] } },
      2026: { w: { best: 'b' } },
    })
    const awards = { 2026: { n: { cry: ['a'] }, w: { best: 'b' } } }
    const entry = extrasEntry({ awards }, 2026)
    expect(extrasOf([{ ...entry, ...cleanExtras(entry as unknown as Record<string, unknown>, 2026) }]).awards).toEqual(awards)
  })
})
