import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { badges } from './badges'
import type { Badge } from './badges'
import { cardSquares } from './bingo'
import type { OwnChallenge } from './ownChallenges'

/** Badges, Hanna's choices (2 Dec 2026): more levels, bingo and A–Z steps, more secrets, her own badges. */

const TODAY = '2026-12-02'
const read = (id: string, day: string, extra: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: [`Author ${id}`],
  color: '#888888',
  status: 'read',
  addedAt: 0,
  finished: [day],
  readCount: 1,
  ...extra,
})
const find = (all: Badge[], id: string) => {
  const b = all.find((x) => x.id === id)
  if (!b) throw new Error(`no badge ${id}`)
  return b
}
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')

describe('bronze, silver and gold steps', () => {
  it('library books: 10 bronze, 25 silver, 50 gold, with progress towards the next', () => {
    const shelf = Array.from({ length: 30 }, (_, i) => read(`l${i}`, `2026-0${(i % 9) + 1}-10`, { formats: ['library'] }))
    const all = badges(shelf, TODAY)
    expect(find(all, 'library-10')).toMatchObject({ earned: true, tier: 'bronze' })
    expect(find(all, 'library-25')).toMatchObject({ earned: true, tier: 'silver', name: 'Library regular' })
    expect(find(all, 'library-50')).toMatchObject({ earned: false, tier: 'gold', progress: { done: 30, goal: 50 } })
  })
})

describe('bingo cards: 1, 3 and 10 (the A–Z/bingo badges that were skipped)', () => {
  const card = (year: number, n: number, bookId: string, day: string) => ({
    year,
    card: n,
    endsAt: `${day}|${bookId}|0`,
    squares: cardSquares(year, n).squares,
    ticks: { [cardSquares(year, n).squares[0]]: bookId },
  })
  it('counts every full card of every year, on the day the third one filled', () => {
    const shelf = [
      read('a', '2025-03-04', { bingoCards: [card(2025, 1, 'a', '2025-03-04')] }),
      read('b', '2026-03-04', { bingoCards: [card(2026, 1, 'b', '2026-03-04')] }),
      read('c', '2026-08-01', { bingoCards: [card(2026, 2, 'c', '2026-08-01')] }),
    ]
    const all = badges(shelf, TODAY)
    expect(find(all, 'bingo-1')).toMatchObject({ earned: true, on: '2025-03-04', name: 'Full bingo card', tier: 'bronze' })
    expect(find(all, 'bingo-3')).toMatchObject({ earned: true, on: '2026-08-01', tier: 'silver' })
    expect(find(all, 'bingo-10')).toMatchObject({ earned: false, tier: 'gold', progress: { done: 3, goal: 10 } })
    // two cards: not yet three
    expect(find(badges(shelf.slice(0, 2), TODAY), 'bingo-3')).toMatchObject({ earned: false, progress: { done: 2, goal: 3 } })
  })
})

describe('A to Z, and a second full alphabet', () => {
  it('earns A to Z on the 26th letter, and A to Z twice on the 52nd', () => {
    const round = (r: number) => LETTERS.map((l, i) => read(`${l}${r}`, `2026-${r === 1 ? '03' : '09'}-${String(i + 1).padStart(2, '0')}`, { title: `${l}${r} tale` }))
    const once = badges(round(1), TODAY)
    expect(find(once, 'alphabet-1')).toMatchObject({ earned: true, on: '2026-03-26', tier: 'bronze' })
    expect(find(once, 'alphabet-2')).toMatchObject({ earned: false, progress: { done: 1, goal: 2 }, tier: 'gold' })
    const twice = badges([...round(1), ...round(2)], TODAY)
    expect(find(twice, 'alphabet-2')).toMatchObject({ earned: true, on: '2026-09-26' })
  })
})

describe('more secret badges', () => {
  it('are hidden with a riddle until earned', () => {
    const all = badges([read('a', '2026-01-05', { title: 'The long one', pages: 300 })], TODAY)
    for (const id of ['double-feature', 'leap-day', 'tiny-tale', 'month-10', 'one-word'])
      expect(find(all, id), id).toMatchObject({ secret: true, earned: false })
  })

  it('Double feature: two books finished on the same day', () => {
    const all = badges([read('a', '2026-04-01', { title: 'A b' }), read('b', '2026-04-01', { title: 'C d' })], TODAY)
    expect(find(all, 'double-feature')).toMatchObject({ earned: true, on: '2026-04-01' })
  })

  it('Leap reader: a book finished on 29 February', () => {
    expect(find(badges([read('a', '2028-02-29', { title: 'A b' })], '2028-03-01'), 'leap-day')).toMatchObject({ earned: true, on: '2028-02-29' })
  })

  it('Tiny tale: under 100 pages, not counting a book she only listened to', () => {
    expect(find(badges([read('a', '2026-05-01', { title: 'A b', pages: 80 })], TODAY), 'tiny-tale').earned).toBe(true)
    expect(find(badges([read('a', '2026-05-01', { title: 'A b', pages: 100 })], TODAY), 'tiny-tale').earned).toBe(false)
    expect(find(badges([read('a', '2026-05-01', { title: 'A b', pages: 80, formats: ['audiobook'] })], TODAY), 'tiny-tale').earned).toBe(false)
  })

  it('Bookworm month: ten books in one calendar month, on the tenth', () => {
    const ten = Array.from({ length: 10 }, (_, i) => read(`m${i}`, `2026-06-${String(i + 10).padStart(2, '0')}`, { title: `A ${i}` }))
    expect(find(badges(ten, TODAY), 'month-10')).toMatchObject({ earned: true, on: '2026-06-19' })
    expect(find(badges(ten.slice(0, 9), TODAY), 'month-10').earned).toBe(false)
  })

  it('One word: a one-word title', () => {
    expect(find(badges([read('a', '2026-05-01', { title: 'Circe' })], TODAY), 'one-word').earned).toBe(true)
    expect(find(badges([read('a', '2026-05-01', { title: 'Twenty-one' })], TODAY), 'one-word').earned).toBe(true)
    expect(find(badges([read('a', '2026-05-01', { title: 'Two words' })], TODAY), 'one-word').earned).toBe(false)
  })
})

describe('her own challenge badges', () => {
  const mine = (extra: Partial<OwnChallenge> = {}): OwnChallenge => ({ id: 'cmine', name: 'Blue covers', target: 2, year: 2026, rule: 'any', ...extra })
  it('appear once she finishes the challenge, with her picture and colour', () => {
    const one = [read('a', '2026-02-01')]
    expect(badges(one, TODAY, { challenges: [mine({ badge: '🦋', colour: 'sky' })] }).find((b) => b.id === 'own:cmine')).toBeUndefined()
    const two = [...one, read('b', '2026-03-01')]
    const b = find(badges(two, TODAY, { challenges: [mine({ badge: '🦋', colour: 'sky' })] }), 'own:cmine')
    expect(b).toMatchObject({ earned: true, icon: '🦋', colour: '#b3d4f2', name: 'Blue covers', tier: 'gold' })
    expect(b.how).toMatch(/^Your own challenge: /)
  })

  it('has a default picture and no colour when she picked none (a challenge from before)', () => {
    const b = find(badges([read('a', '2026-02-01'), read('b', '2026-03-01')], TODAY, { challenges: [mine()] }), 'own:cmine')
    expect(b.icon).toBe('🎀')
    expect(b.colour).toBeUndefined()
  })

  it('is its own family whatever its id ends in', () => {
    const shelf = [read('a', '2026-02-01'), read('b', '2026-03-01')]
    const all = badges(shelf, TODAY, { challenges: [mine({ id: 'x-1' }), mine({ id: 'x-2', name: 'Other' })] })
    expect(find(all, 'own:x-1').tier).toBe('gold')
    expect(find(all, 'own:x-2').tier).toBe('gold')
  })
})
