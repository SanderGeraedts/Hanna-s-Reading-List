import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { GAMES, gamesWaiting, isGameId, mergeGamesExtras, waitingText, waitsIn } from './games'

const book = (id: string, finished: string[]): Book => ({ id, title: id, authors: ['A'], color: '#888888', status: 'read', addedAt: 0, finished })

describe('the Games page (Hanna, 5 Dec 2026)', () => {
  it('has a card per game she plays: Walled garden and Packing (the other seven went on 24 Dec 2026; Tidy up and the Kitchen in T-0166)', () => {
    expect(GAMES.map((g) => g.id)).toEqual(['garden', 'pack'])
    expect(isGameId('garden')).toBe(true)
    expect(isGameId('pack')).toBe(true)
    // an old link to a removed game opens the playroom
    for (const gone of ['bind', 'map', 'boats', 'jigsaw', 'sort', 'battles', 'post']) expect(isGameId(gone)).toBe(false)
    expect(isGameId('tidy')).toBe(false)
    expect(isGameId('kitchen')).toBe(false)
  })

  it('counts the packets of the garden with areas: none while it is still being read (T-0301)', () => {
    const waiting = (opened?: number | null) => gamesWaiting([book('a', ['2026-11-10'])], ['2026-12-05', '2026-12-06'], { opened }, '2026-12-07').garden
    const all = waiting()
    expect(all).toBeGreaterThan(1)
    expect([waiting(0), waiting(1), waiting(all + 5), waiting(null)]).toEqual([all, all - 1, 0, 0])
  })

  it('knows what waits in each game', () => {
    const books = [book('a', ['2026-11-10']), book('b', ['2026-12-06'])]
    const w = gamesWaiting(books, ['2026-12-05', '2026-12-06'], {}, '2026-12-07')
    expect(w).toEqual({ garden: 3, pack: 0 })
    // Book post is gone: its saved friends no longer put a line out anywhere
    const post = gamesWaiting([], [], { post: { n: 3, f: ['A', 'B', 'C', 'D'] } }, '2026-12-07')
    expect(post).toEqual({ garden: 0, pack: 0 })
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

  it("still keeps the removed games' saved state, so nothing she earned is lost (24 Dec 2026)", () => {
    const post = { n: 3, f: ['A', 'B', 'C', 'D'] }
    const merged = mergeGamesExtras({ post }, { post })
    expect(merged.post).toBeDefined()
  })
})
