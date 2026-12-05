import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { GAMES, gamesWaiting, isGameId, mergeGamesExtras, waitingText, waitsIn } from './games'

const book = (id: string, finished: string[]): Book => ({ id, title: id, authors: ['A'], color: '#888888', status: 'read', addedAt: 0, finished })

describe('the Games page (Hanna, 5 Dec 2026)', () => {
  it('has a card per game: Tidy up, Garden, Packing, Kitchen', () => {
    expect(GAMES.map((g) => g.id)).toEqual(['tidy', 'garden', 'pack', 'kitchen'])
    expect(isGameId('pack')).toBe(true)
    expect(isGameId('darts')).toBe(false)
  })

  it('knows what waits in each game', () => {
    const books = [book('a', ['2026-11-10']), book('b', ['2026-12-06'])]
    const w = gamesWaiting(books, ['2026-12-05', '2026-12-06'], {}, '2026-12-07')
    expect(w).toEqual({ tidy: true, garden: 3, pack: 1, kitchen: 2 })
    expect(waitsIn(w, 'garden')).toBe(true)
    expect(waitingText(w, 'garden')).toBe('3 seed packets in the basket')
    expect(waitingText(w, 'pack')).toBe('1 month ready to pack')
    expect(waitingText(w, 'kitchen')).toBe('2 new bakes to make')
    const none = gamesWaiting([], [], {}, '2026-12-07')
    expect(GAMES.some((g) => waitsIn(none, g.id))).toBe(true) // three keys to start in Tidy up
    expect(waitsIn(none, 'pack') || waitsIn(none, 'kitchen') || waitsIn(none, 'garden')).toBe(false)
  })

  it("merges the games' keys against another view's save", () => {
    const merged = mergeGamesExtras({ pack: ['2026-10'], garden: { s: 9, o: 1, g: 'f0'.repeat(30), p: [] } }, { pack: ['2026-11'], garden: { s: 5, o: 2, g: 's0'.repeat(30), p: [] } })
    expect(merged.pack).toEqual(['2026-10', '2026-11'])
    expect(merged.garden?.s).toBe(9)
    expect(merged.bakes).toBeUndefined()
  })
})
