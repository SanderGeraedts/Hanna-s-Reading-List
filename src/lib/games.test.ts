import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { GAMES, gamesWaiting, isGameId, mergeGamesExtras, waitingText, waitsIn } from './games'

const book = (id: string, finished: string[]): Book => ({ id, title: id, authors: ['A'], color: '#888888', status: 'read', addedAt: 0, finished })

describe('the Games page (Hanna, 5 Dec 2026)', () => {
  it('has a card per game: Garden, Packing, Bookbinding, Treasure map, Paper boats, Cover jigsaw, Spine sort, Bookish Battles and Book post last (Tidy up and the Kitchen are gone, T-0166)', () => {
    expect(GAMES.map((g) => g.id)).toEqual(['garden', 'pack', 'bind', 'map', 'boats', 'jigsaw', 'sort', 'battles', 'post'])
    expect(isGameId('bind')).toBe(true)
    expect(isGameId('pack')).toBe(true)
    expect(isGameId('tidy')).toBe(false)
    expect(isGameId('kitchen')).toBe(false)
  })

  it('knows what waits in each game', () => {
    const books = [book('a', ['2026-11-10']), book('b', ['2026-12-06'])]
    const w = gamesWaiting(books, ['2026-12-05', '2026-12-06'], {}, '2026-12-07')
    expect(w).toEqual({ garden: 3, pack: 0, bind: 0, map: 0, boats: 0, jigsaw: 0, sort: 0, battles: 0, post: 0 })
    // Bookbinding never has a dot: it is always there to play (T-0167)
    expect(waitsIn(w, 'bind')).toBe(false)
    expect(waitingText(w, 'bind')).toBeNull()
    // Book post: only a new friend who wrote for the first time puts a dot out (T-0168)
    const post = gamesWaiting([], [], { post: { n: 3, f: ['A', 'B', 'C', 'D'] } }, '2026-12-07')
    expect(waitsIn(post, 'post')).toBe(true)
    expect(waitingText(post, 'post')).toBe('A new friend wrote to you in Book post')
    expect(waitsIn(gamesWaiting([], [], {}, '2026-12-07'), 'post')).toBe(false)
    expect(waitsIn(w, 'garden')).toBe(true)
    expect(waitingText(w, 'garden')).toBe('3 seed packets in the basket')
    // Packing never has a dot either: she packs when she feels like it (Hanna, T-0176)
    expect(waitsIn(w, 'pack')).toBe(false)
    expect(waitingText(w, 'pack')).toBeNull()
    const none = gamesWaiting([], [], {}, '2026-12-07')
    expect(GAMES.some((g) => waitsIn(none, g.id))).toBe(false)
  })

  it("merges the games' keys against another view's save", () => {
    const merged = mergeGamesExtras({ pack: ['2026-10'], garden: { s: 9, o: 1, g: 'f0'.repeat(30), p: [] } }, { pack: ['2026-11'], garden: { s: 5, o: 2, g: 's0'.repeat(30), p: [] } })
    expect(merged.pack).toEqual(['2026-10', '2026-11'])
    expect(merged.garden?.s).toBe(9)
  })
})
