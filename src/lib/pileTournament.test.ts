import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { champion, currentMatch, matchText, pick, roundName, sizesFor, startBracket, tournamentPool } from './pileTournament'

const book = (id: string, extra: Partial<Book> = {}): Book => ({ id, title: id, authors: ['A'], color: '#335577', status: 'want', addedAt: 1, ...extra })
const pile = (n: number) => Array.from({ length: n }, (_, i) => book(`b${i}`, { pages: i % 2 ? 200 : 500 }))

describe('the pile tournament (Hanna, 29 November)', () => {
  it('offers 4, 8 or 16 when there are enough books', () => {
    expect(sizesFor(3)).toEqual([])
    expect(sizesFor(9)).toEqual([4, 8])
    expect(sizesFor(40)).toEqual([4, 8, 16])
  })
  it('plays the books meeting her wishes first, as many as asked, a power of two', () => {
    const pool = tournamentPool(pile(20), { length: 'short' }, 8, () => 0.3)
    expect(pool).toHaveLength(8)
    expect(pool.every((b) => b.pages === 200)).toBe(true)
    expect(tournamentPool(pile(6), {}, 8)).toHaveLength(4)
  })
  it('goes round by round to one winner', () => {
    let b = startBracket(pile(8))
    expect(roundName(b)).toBe('Quarter-final')
    expect(matchText(b)).toBe('Match 1 of 4')
    while (!champion(b)) b = pick(b, currentMatch(b)![1].id)
    expect(champion(b)!.id).toBe('b7')
    expect(b.number).toBe(4)
  })
  it('names the last rounds and ignores a pick that is not in the match', () => {
    const b = startBracket(pile(4))
    expect(roundName(b)).toBe('Semi-final')
    expect(pick(b, 'b3')).toBe(b)
    const final = pick(pick(b, 'b0'), 'b2')
    expect(roundName(final)).toBe('Final')
    expect(currentMatch(final)!.map((x) => x.id)).toEqual(['b0', 'b2'])
  })
})
