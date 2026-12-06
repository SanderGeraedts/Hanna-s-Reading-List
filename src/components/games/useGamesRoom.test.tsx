import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import type { OwnChallenge } from '#/lib/ownChallenges'
import type { Room } from '#/lib/gamesRoom'

/**
 * Bookbinding and Book post move from the extras entry into the `games` field once the server keeps
 * it (T-0171): nothing lost, the extras keys taken out, an old copy never beating newer games data;
 * and with a server without the field nothing changes and nothing is written to it.
 */

const server: { list: OwnChallenge[]; games: Room | null; saves: number } = { list: [], games: null, saves: 0 }
vi.mock('#/server/shelf', () => ({
  loadShelf: async () => null,
  saveShelf: async () => ({ updated: 't' }),
  loadChallenges: async () => structuredClone(server.list),
  saveChallenges: async ({ data }: { data: { challenges: OwnChallenge[] } }) => {
    server.list = structuredClone(data.challenges)
    return true
  },
}))
vi.mock('#/server/games', async () => {
  const { cleanRoom, mergeRoom } = await import('#/lib/gamesRoom')
  return {
    loadRoom: async () => (server.games ? { kept: true, room: cleanRoom(server.games) } : { kept: false }),
    saveRoom: async ({ data }: { data: Room }) => {
      if (!server.games) return { kept: false }
      server.saves++
      server.games = mergeRoom(cleanRoom(server.games), cleanRoom(data))
      return { kept: true, room: server.games }
    },
  }
})

const { useOwnChallenges } = await import('../OwnChallenges')
const { useGamesRoom, useGamesRoomSync } = await import('./useGamesRoom')
const { withExtras, extrasOf } = await import('#/lib/extras')
const { editionCode } = await import('#/lib/bookbinding')
const { packPostcard } = await import('#/lib/bookPost/store')

const C1: OwnChallenge = { id: 'c1', name: 'Fantasy year', target: 10, year: 2026, rule: 'any' }
const code = (i: number) => editionCode({ key: `k${String(i).padStart(5, '0')}`, colour: 1, look: 0, foil: 0, ribbon: 0, corner: 0, emblem: 0 })
const bindOf = (n: number, s: number, from = 0) => ({ s, n, u: 0, e: Array.from({ length: n }, (_, i) => code(from + i)) })
const card = (i: number) => packPostcard({ who: 'a', paper: 0, ribbon: 0, stamp: 0, seal: 0, day: '2026-12-06', book: `b${String(i).padStart(7, '0')}` })
const postOf = (n: number, from = 0) => ({ n, c: Array.from({ length: Math.min(n, 12) }, (_, i) => card(from + i)) })

/** the main page: her extras, the games room, and the sync between them */
function usePage(id: string) {
  const [, , , extras, , , , updateExtras] = useOwnChallenges(id)
  useGamesRoomSync(id, extras, updateExtras)
  return { extras, room: useGamesRoom(id) }
}

beforeEach(() => {
  localStorage.clear()
  server.games = null
  server.saves = 0
})
afterEach(cleanup)

describe('the games room (T-0171)', () => {
  it('moves Bookbinding and Book post over from the extras, nothing lost, and takes them out of the extras', async () => {
    server.list = withExtras([C1], { attic: 1, bind: bindOf(12, 100), post: { ...postOf(12), f: ['Fern'] } }, 2026)
    server.games = { post: postOf(14, 50) }
    const page = renderHook(() => usePage('u1'))
    await waitFor(() => expect(page.result.current.room.kept).toBe(true))
    await waitFor(() => expect(extrasOf(server.list).bind).toBeUndefined())
    expect(extrasOf(server.list).post).toBeUndefined()
    expect(extrasOf(server.list).attic).toBe(1)
    const room = page.result.current.room
    expect(room.caps).toEqual({ bind: 30, post: 30 })
    expect(room.bind!.e).toEqual(bindOf(12, 100).e)
    // Book post: the copy with more parcels, and her friend's name from the old one
    expect(room.post).toMatchObject({ n: 14, f: ['Fern'] })
    await waitFor(() => expect(server.games!.bind!.e).toHaveLength(12))
    expect(server.games!.post).toMatchObject({ n: 14, f: ['Fern'] })
  })

  it('an old copy in the extras on another device never beats newer games data', async () => {
    server.list = withExtras([C1], { bind: bindOf(12, 100) }, 2026)
    server.games = { bind: bindOf(25, 900, 40) }
    const page = renderHook(() => usePage('u2'))
    await waitFor(() => expect(extrasOf(server.list).bind).toBeUndefined())
    await waitFor(() => expect(page.result.current.room.bind?.s).toBe(900))
    expect(server.games.bind).toEqual(bindOf(25, 900, 40))
    expect(page.result.current.room.bind!.e).toHaveLength(25)
  })

  it('a change in the room goes up merged, 30 editions kept', async () => {
    server.list = withExtras([C1], {}, 2026)
    server.games = {}
    const page = renderHook(() => usePage('u3'))
    await waitFor(() => expect(page.result.current.room.kept).toBe(true))
    act(() => void page.result.current.room.change((r) => ({ ...r, bind: bindOf(30, 1000) })))
    await waitFor(() => expect(server.games!.bind?.e).toHaveLength(30))
    expect(extrasOf(server.list).bind).toBeUndefined()
  })

  it('a server without the field: everything stays in the extras, 12 each, and nothing is written to it', async () => {
    server.list = withExtras([C1], { bind: bindOf(12, 100), post: postOf(12) }, 2026)
    const page = renderHook(() => usePage('u4'))
    await waitFor(() => expect(page.result.current.extras.bind).toBeDefined())
    await act(async () => void (await new Promise((r) => setTimeout(r, 50))))
    expect(page.result.current.room.kept).toBe(false)
    expect(page.result.current.room.caps).toEqual({ bind: 12, post: 12 })
    expect(page.result.current.room.change((r) => r)).toBe(false)
    expect(extrasOf(server.list).bind).toEqual(bindOf(12, 100))
    expect(extrasOf(server.list).post).toEqual(postOf(12))
    expect(server.saves).toBe(0)
  })
})
