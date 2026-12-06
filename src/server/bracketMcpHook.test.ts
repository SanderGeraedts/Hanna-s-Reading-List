// @vitest-environment node
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'

/**
 * T-0172 (D-0137): the account server's hook for the bracket MCP server
 * (deploy/nas/pb_hooks/bracket_mcp.pb.js), run in a sandbox with a fake PocketBase: only the
 * right secret, only the one account, only `games.predict`, the other keys kept, 409 on a change.
 */

const SOURCE = readFileSync(new URL('../../deploy/nas/pb_hooks/bracket_mcp.pb.js', import.meta.url), 'utf8')

class NotFoundError extends Error {}
class BadRequestError extends Error {}

interface Shelf {
  id: string
  owner: string
  books: string
  games: string | null
}

function load(env: Record<string, string>, opts: { shelves?: Shelf[]; hasGames?: boolean } = {}) {
  const routes: Record<string, (e: unknown) => unknown> = {}
  const shelves = opts.shelves ?? []
  const saved: Shelf[] = []
  const users = [
    { id: 'hanna1', email: 'hanna@example.com' },
    { id: 'other2', email: 'other@example.com' },
  ]
  const record = (s: Shelf) => ({
    id: s.id,
    getString: (k: keyof Shelf) => (s[k] === null ? '' : String(s[k])),
    set: (k: 'games', v: unknown) => {
      s[k] = JSON.stringify(v)
    },
    collection: () => ({ fields: { getByName: (n: string) => (n === 'games' && opts.hasGames !== false ? {} : null) } }),
    _shelf: s,
  })
  const app = {
    findAuthRecordByEmail: (_c: string, email: string) => {
      const u = users.find((x) => x.email === email)
      if (!u) throw new Error('no user')
      return u
    },
    findRecordById: (_c: string, id: string) => {
      const u = users.find((x) => x.id === id)
      if (!u) throw new Error('no user')
      return u
    },
    findFirstRecordByFilter: (_c: string, _f: string, p: { owner: string }) => {
      const s = shelves.find((x) => x.owner === p.owner)
      if (!s) throw new Error('no shelf')
      return record(s)
    },
    save: (r: { _shelf: Shelf }) => saved.push(r._shelf),
  }
  runInNewContext(SOURCE, {
    routerAdd: (method: string, path: string, fn: (e: unknown) => unknown) => (routes[`${method} ${path}`] = fn),
    $os: { getenv: (k: string) => env[k] ?? '' },
    $security: { equal: (a: string, b: string) => a === b },
    $app: app,
    NotFoundError,
    BadRequestError,
    JSON,
    Object,
    Array,
  })
  const call = (method: string, headers: Record<string, string>, body?: unknown) =>
    routes[`${method} /api/nightly/bracket-mcp`]({
      request: { header: { get: (k: string) => headers[k.toLowerCase()] ?? '' } },
      requestInfo: () => ({ body }),
      json: (status: number, data: unknown) => ({ status, data }),
    }) as { status: number; data: { kept?: boolean; predict?: unknown; message?: string } }
  return { call, saved }
}

const ENV = { BRACKET_MCP_SECRET: 's3', BRACKET_MCP_ACCOUNT: 'hanna@example.com' }
const OK = { 'x-bracket-secret': 's3', 'content-type': 'application/json' }
const predict = (at: number) => ({ at, tick: [], open: [], kept: [] })
const shelves = (): Shelf[] => [
  { id: 'L1', owner: 'hanna1', books: '[{"id":"b"}]', games: JSON.stringify({ predict: predict(1000), garden: { x: 1 } }) },
  { id: 'L2', owner: 'other2', books: '[]', games: JSON.stringify({ predict: predict(5) }) },
]

describe('the bracket MCP hook', () => {
  it('is not there without the secret, the account, or with a wrong secret', () => {
    expect(() => load({ BRACKET_MCP_ACCOUNT: 'hanna@example.com' }, { shelves: shelves() }).call('GET', OK)).toThrow(NotFoundError)
    expect(() => load({ BRACKET_MCP_SECRET: 's3' }, { shelves: shelves() }).call('GET', OK)).toThrow(NotFoundError)
    expect(() => load(ENV, { shelves: shelves() }).call('GET', { 'x-bracket-secret': 'nope' })).toThrow(NotFoundError)
    expect(() => load(ENV, { shelves: shelves() }).call('POST', { ...OK, 'x-bracket-secret': '' }, { base: 1000, predict: predict(2000) })).toThrow(NotFoundError)
  })

  it("reads only the configured account's games.predict", () => {
    expect(load(ENV, { shelves: shelves() }).call('GET', OK)).toEqual({ status: 200, data: { kept: true, predict: predict(1000) } })
    expect(load({ ...ENV, BRACKET_MCP_ACCOUNT: 'other2' }, { shelves: shelves() }).call('GET', OK).data.predict).toEqual(predict(5))
    expect(load(ENV, { shelves: shelves(), hasGames: false }).call('GET', OK).data).toEqual({ kept: false })
    expect(load(ENV, { shelves: [] }).call('GET', OK).data).toEqual({ kept: false })
  })

  it('saves only games.predict, keeping the other keys and the books', () => {
    const list = shelves()
    const h = load(ENV, { shelves: list })
    expect(h.call('POST', OK, { base: 1000, predict: predict(2000) }).status).toBe(200)
    expect(h.saved).toHaveLength(1)
    expect(JSON.parse(list[0].games!)).toEqual({ predict: predict(2000), garden: { x: 1 } })
    expect(list[0].books).toBe('[{"id":"b"}]')
    expect(JSON.parse(list[1].games!)).toEqual({ predict: predict(5) })
  })

  it('409 when she saved since base', () => {
    const h = load(ENV, { shelves: shelves() })
    expect(h.call('POST', OK, { base: 999, predict: predict(2000) }).status).toBe(409)
    expect(h.saved).toHaveLength(0)
  })

  it('refuses anything but a JSON brackets value, an older at, or too large a value', () => {
    const h = load(ENV, { shelves: shelves() })
    expect(() => h.call('POST', { ...OK, 'content-type': 'text/plain' }, { base: 1000, predict: predict(2000) })).toThrow(BadRequestError)
    expect(() => h.call('POST', OK, { base: 1000, predict: [] })).toThrow(BadRequestError)
    expect(() => h.call('POST', OK, { base: 1000, predict: { at: 2000 } })).toThrow(BadRequestError)
    expect(() => h.call('POST', OK, { base: 1000, predict: predict(1000) })).toThrow(BadRequestError)
    expect(() => h.call('POST', OK, { base: 1000, predict: { ...predict(2000), pad: 'x'.repeat(33 * 1024) } })).toThrow(BadRequestError)
    expect(h.saved).toHaveLength(0)
  })
})
