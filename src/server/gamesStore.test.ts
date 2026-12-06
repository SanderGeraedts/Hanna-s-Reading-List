// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * Bookbinding and Book post in the `games` field (T-0171): never written when the server doesn't
 * keep the field, merged with what is there (an old copy can't overwrite newer data), and the
 * brackets under `predict` left as they are. The server is a stand-in for PocketBase's answers.
 */

const calls: { path: string; method?: string; body?: unknown }[] = []
let row: Record<string, unknown> | null = null
vi.mock('./pocketbase', () => ({
  pb: async (path: string, init: { method?: string; body?: unknown } = {}) => {
    calls.push({ path, method: init.method, body: init.body })
    if (init.method === 'PATCH') {
      row = { ...row!, ...(init.body as object) }
      return row
    }
    return { items: row ? [row] : [] }
  },
}))

const { readRoom, writeRoom, writePredict } = await import('./gamesStore')
const { cleanBind } = await import('#/lib/bookbinding')

const code = (i: number) => `k${String(i).padStart(5, '0')}.000000`
const bindOf = (n: number, s: number) => ({ s, n, u: 0, e: Array.from({ length: n }, (_, i) => code(i)) })
const patches = () => calls.filter((c) => c.method === 'PATCH')

beforeEach(() => {
  calls.length = 0
  row = null
})

describe('the games room on the server (T-0171)', () => {
  it('a server without the field: kept false, and nothing is written', async () => {
    row = { id: 'r1' }
    expect(await readRoom('t')).toEqual({ kept: false })
    expect(await writeRoom('t', { bind: bindOf(3, 1) })).toEqual({ kept: false })
    row = null
    expect(await writeRoom('t', { bind: bindOf(3, 1) })).toEqual({ kept: false })
    expect(patches()).toHaveLength(0)
  })

  it('saves 30 special editions next to the brackets, keeping the brackets', async () => {
    row = { id: 'r1', games: { predict: { at: 5, keep: 'me' } } }
    const a = await writeRoom('t', { bind: bindOf(30, 10) })
    expect(a.kept && a.room.bind!.e).toHaveLength(30)
    expect(patches()).toHaveLength(1)
    expect((row!.games as Record<string, unknown>).predict).toEqual({ at: 5, keep: 'me' })
    expect(await readRoom('t')).toEqual({ kept: true, room: { bind: cleanBind(bindOf(30, 10), 30) } })
    // and a brackets save keeps the room
    row = { ...row!, games: { ...(row!.games as object) } }
    await writePredict('t', { at: 9 } as never)
    expect((row!.games as Record<string, unknown>).bind).toEqual(cleanBind(bindOf(30, 10), 30))
  })

  it('an old copy from another device is not written over newer games data', async () => {
    row = { id: 'r1', games: { bind: bindOf(20, 500) } }
    const a = await writeRoom('t', { bind: bindOf(12, 100) })
    expect(a).toEqual({ kept: true, room: { bind: cleanBind(bindOf(20, 500), 30) } })
    expect(patches()).toHaveLength(0)
  })
})
