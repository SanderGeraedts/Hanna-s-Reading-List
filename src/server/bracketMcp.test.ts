// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * T-0172 (D-0137): the bracket MCP server. The account server is a fake here (G-0019): `pb` is
 * mocked and holds one stored value, so nothing reaches the network.
 */

class PocketBaseError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
  }
}
const pb = vi.fn()
vi.mock('./pocketbase', () => ({ pb: (...a: unknown[]) => pb(...a), pocketbaseUrl: () => 'http://fake.invalid', PocketBaseError }))

const { handleMcp, sameToken, TOOLS } = await import('./bracketMcp')
const { newBracket, setName, setPeople, setPick, setMatchDay, cleanPredict, EMPTY_PREDICT } = await import('#/lib/darts/predict')
type Bracket = import('#/lib/darts/predict').Bracket

const TOKEN = 'test-token-not-a-secret'
// 12:00 UTC on 12 December 2026 is 13:00 in Amsterdam
const NOW = new Date('2026-12-12T12:00:00Z')
/** an 8-player draw, Hanna and Sander; Hanna picked match 0; match 1 is today (closed) */
function drawn(): Bracket {
  const empty = newBracket('w', '2026-12-11', { size: 8 })
  const named = empty.names.reduce((b: Bracket, _, i) => setName(b, i, `Player ${i + 1}`), empty)
  return setPeople(setPick(setMatchDay(named, 1, '2026-12-12'), 0, 0, 0), ['Sander'])
}

let stored: { kept: boolean; predict?: unknown }
let writes: { base: number; predict: ReturnType<typeof cleanPredict> }[]

beforeEach(() => {
  vi.stubEnv('BRACKET_MCP_TOKEN', TOKEN)
  vi.stubEnv('BRACKET_MCP_SECRET', 'hook-secret')
  stored = { kept: true, predict: cleanPredict({ ...EMPTY_PREDICT, at: 1000, tick: ['w'], open: [drawn()] }) }
  writes = []
  pb.mockImplementation(async (path: string, opts: { method?: string; headers?: Record<string, string>; body?: { base: number; predict: ReturnType<typeof cleanPredict> } }) => {
    expect(path).toBe('/api/nightly/bracket-mcp')
    expect(opts.headers?.['x-bracket-secret']).toBe('hook-secret')
    if (opts.method === 'POST') {
      writes.push(opts.body!)
      stored = { kept: true, predict: opts.body!.predict }
      return { ok: true }
    }
    return structuredClone(stored)
  })
})
afterEach(() => {
  vi.unstubAllEnvs()
  pb.mockReset()
})

const post = (body: unknown, token: string | null = TOKEN, method = 'POST') =>
  handleMcp(
    new Request('http://localhost/api/bracket-mcp', {
      method,
      headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) },
      body: method === 'POST' ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
    }),
    NOW,
  )
const call = async (name: string, args: unknown = {}) => {
  const res = await post({ jsonrpc: '2.0', id: 7, method: 'tools/call', params: { name, arguments: args } })
  const json = (await res.json()) as { result: { content: { text: string }[]; isError?: boolean } }
  const text = json.result.content[0].text
  return { isError: !!json.result.isError, text, data: json.result.isError ? null : JSON.parse(text) }
}

describe('access', () => {
  it('is not there without BRACKET_MCP_TOKEN, and never calls the account server', async () => {
    vi.stubEnv('BRACKET_MCP_TOKEN', '')
    expect((await post({ jsonrpc: '2.0', id: 1, method: 'tools/list' })).status).toBe(404)
    expect(pb).not.toHaveBeenCalled()
  })
  it('refuses no token and a wrong token', async () => {
    expect((await post({ jsonrpc: '2.0', id: 1, method: 'tools/list' }, null)).status).toBe(401)
    const wrong = await post({ jsonrpc: '2.0', id: 1, method: 'tools/list' }, 'nope')
    expect(wrong.status).toBe(401)
    expect(wrong.headers.get('www-authenticate')).toBe('Bearer')
    expect(pb).not.toHaveBeenCalled()
  })
  it('compares tokens exactly', () => {
    expect(sameToken(TOKEN, TOKEN)).toBe(true)
    expect(sameToken(`${TOKEN}x`, TOKEN)).toBe(false)
    expect(sameToken(null, TOKEN)).toBe(false)
  })
  it('503 without the hook secret', async () => {
    vi.stubEnv('BRACKET_MCP_SECRET', '')
    expect((await post({ jsonrpc: '2.0', id: 1, method: 'tools/list' })).status).toBe(503)
  })
  it('GET is 405', async () => {
    const res = await post(null, TOKEN, 'GET')
    expect(res.status).toBe(405)
    expect(res.headers.get('allow')).toBe('POST')
  })
})

describe('JSON-RPC', () => {
  it('initialize answers the protocol version, server info and tools capability', async () => {
    const res = await post({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '1' } } })
    const json = await res.json()
    expect(json).toMatchObject({ jsonrpc: '2.0', id: 1, result: { protocolVersion: '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'hannas-bracket' } } })
  })
  it('a notification gets 202 with no body', async () => {
    const res = await post({ jsonrpc: '2.0', method: 'notifications/initialized' })
    expect(res.status).toBe(202)
    expect(await res.text()).toBe('')
  })
  it('lists the tools', async () => {
    const json = await (await post({ jsonrpc: '2.0', id: 'a', method: 'tools/list' })).json()
    expect(json.result.tools.map((t: { name: string }) => t.name)).toEqual(['list_brackets', 'get_round', 'set_picks', 'set_draw', 'set_round_draw', 'set_group', 'set_match_days', 'set_results', 'set_stats', 'set_records', 'set_doubles', 'set_leg_darts', 'add_nine_darter', 'add_big_fish', 'set_nicknames', 'get_top32', 'set_top32', 'set_tour_events', 'set_tour_results', 'set_tour_race', 'start_tour_event'])
    expect(TOOLS.every((t) => t.inputSchema.type === 'object')).toBe(true)
  })
  it('parse errors, invalid requests, unknown methods and tools', async () => {
    expect(await (await post('{nope')).json()).toMatchObject({ error: { code: -32700 } })
    expect(await (await post([{ jsonrpc: '2.0', id: 1, method: 'ping' }])).json()).toMatchObject({ error: { code: -32600 } })
    expect(await (await post({ jsonrpc: '2.0', id: 1, method: 'resources/list' })).json()).toMatchObject({ id: 1, error: { code: -32601 } })
    expect(await (await post({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'delete_all' } })).json()).toMatchObject({ error: { code: -32602 } })
    expect(await (await post({ jsonrpc: '2.0', id: 1, method: 'ping' })).json()).toEqual({ jsonrpc: '2.0', id: 1, result: {} })
  })
  it('too large a body is refused', async () => {
    expect((await post({ jsonrpc: '2.0', id: 1, method: 'ping', pad: 'x'.repeat(70 * 1024) })).status).toBe(413)
  })
})

describe('the tools', () => {
  it('list_brackets', async () => {
    const r = await call('list_brackets')
    expect(r.data.today).toBe('2026-12-12')
    expect(r.data.brackets[0]).toMatchObject({ id: 'w:2026-12-11', claude_plays: false, people: ['Hanna', 'Sander'], empty_slots: [] })
  })
  it('get_round', async () => {
    const r = await call('get_round', { bracket: 'w:2026-12-11', round: 1 })
    expect(r.data.matches).toHaveLength(4)
    expect(r.data.matches[1].picks_closed).toBe(true)
  })
  it("set_picks writes only Claude's row, with a newer at and the read value as base", async () => {
    const before = structuredClone(stored.predict) as ReturnType<typeof cleanPredict>
    const r = await call('set_picks', { bracket: 0, picks: [{ match: 0, player: 'Player 2' }, { match: 1, player: 'Player 3' }] })
    expect(r.data.done).toEqual([{ match: 0, player: 'Player 2' }])
    expect(r.data.refused).toEqual([{ match: 1, reason: 'picks closed: its session has started' }])
    expect(writes).toHaveLength(1)
    expect(writes[0].base).toBe(1000)
    const after = writes[0].predict
    expect(after.at).toBe(NOW.getTime())
    expect(after.open[0].people).toEqual(['Sander', 'Claude'])
    expect(after.open[0].picks[0]).toEqual(before.open[0].picks[0])
    expect(after.open[0].picks[1]).toEqual(before.open[0].picks[1])
    expect(after.open[0].picks[2][0]).toBe(1)
  })
  it('nothing to change: no write', async () => {
    const r = await call('set_picks', { bracket: 0, picks: [{ match: 1, player: 2 }] })
    expect(r.data.changed).toBe(false)
    expect(writes).toHaveLength(0)
  })
  it('she saved in between (409): read again once and save on her newer value', async () => {
    let first = true
    const inner = pb.getMockImplementation()!
    pb.mockImplementation(async (path: string, opts: { method?: string }) => {
      if (opts.method === 'POST' && first) {
        first = false
        stored = { kept: true, predict: { ...(stored.predict as object), at: 2000 } }
        throw new PocketBaseError(409, 'changed')
      }
      return inner(path, opts)
    })
    const r = await call('set_picks', { bracket: 0, picks: [{ match: 0, player: 1 }] })
    expect(r.isError).toBe(false)
    expect(writes).toHaveLength(1)
    expect(writes[0].base).toBe(2000)
  })
  it('a bracket that is not there, or brackets not kept on the server, are tool errors', async () => {
    expect((await call('get_round', { bracket: 'x:2020-01-01' })).isError).toBe(true)
    stored = { kept: false }
    const r = await call('list_brackets')
    expect(r.isError).toBe(true)
    expect(r.text).toMatch(/not kept/)
  })
  it('an unreachable account server is a tool error without details', async () => {
    pb.mockRejectedValue(new Error('connect ECONNREFUSED 10.0.0.1'))
    const r = await call('list_brackets')
    expect(r.isError).toBe(true)
    expect(r.text).not.toContain('10.0.0.1')
  })
  it('set_draw, set_match_days, set_results go through and write', async () => {
    expect((await call('set_match_days', { bracket: 0, days: [{ match: 2, day: '2026-12-14' }] })).data.done).toEqual([{ match: 2, day: '2026-12-14' }])
    expect((await call('set_results', { bracket: 0, results: [{ match: 0, winner: 'Player 1' }] })).data.done).toEqual([{ match: 0, winner: 'Player 1' }])
    expect((await call('set_draw', { bracket: 0, names: [{ slot: 0, name: 'X' }] })).data.refused).toEqual([{ slot: 0, reason: 'that slot already has a name' }])
    expect(writes).toHaveLength(2)
  })
  it('set_results with stats, set_stats and set_records go through, fill only what is empty, and show in get_round and list_brackets (T-0209)', async () => {
    expect((await call('set_results', { bracket: 0, results: [{ match: 0, winner: 'Player 1', winner_average: 101.2 }] })).data.done).toEqual([{ match: 0, winner: 'Player 1', stats: ['winner_average'] }])
    const s = (await call('set_stats', { bracket: 0, stats: [{ match: 0, winner_average: 99, loser_average: 95.5 }] })).data
    expect(s.done).toEqual([{ match: 0, set: ['loser_average'] }])
    expect(s.refused).toEqual([{ match: 0, reason: 'winner_average: already 101.2, kept' }])
    expect((await call('get_round', { bracket: 0, round: 1 })).data.matches[0].stats.winner.average).toBe(101.2)
    expect((await call('set_records', { records: [{ tournament: 'w', stat: '180s', count: 1000, edition: '2024/25' }] })).data.changed).toBe(true)
    expect((await call('list_brackets')).data.brackets[0].records.most_180s).toEqual({ count: 1000, edition: '2024/25' })
    expect(writes).toHaveLength(3)
  })
  it('set_doubles only raises counts and shows in list_brackets (T-0210)', async () => {
    expect((await call('set_doubles', { bracket: 0, round: 1, counts: { D20: 5, BULL: 1 }, matches_with_data: 2 })).data.done).toEqual([{ round: 'Quarter-finals', raised: ['D20 0 → 5', 'Bull 0 → 1'], legs: 6, matches_with_data: 2 }])
    const lower = (await call('set_doubles', { bracket: 0, round: 1, counts: { D20: 3 }, matches_with_data: 1 })).data
    expect(lower.changed).toBe(false)
    expect(lower.refused).toHaveLength(2)
    expect((await call('list_brackets')).data.brackets[0].doubles).toMatchObject({ counts: { D20: 5, Bull: 1 }, legs: 6, matches_with_data: 2 })
    expect(writes).toHaveLength(1)
  })
  it('set_leg_darts and add_nine_darter only add, and show in list_brackets (T-0211)', async () => {
    expect((await call('set_leg_darts', { bracket: 0, round: 1, counts: { '12': 4 } })).data.changed).toBe(true)
    expect((await call('set_leg_darts', { bracket: 0, round: 1, counts: { '12': 2 } })).data.changed).toBe(false)
    expect((await call('add_nine_darter', { bracket: 0, player: 'Player 1', opponent: 'Player 2', round: 1 })).data.done).toEqual([{ player: 'Player 1', opponent: 'Player 2', round: 'Quarter-finals' }])
    expect((await call('add_nine_darter', { bracket: 0, player: 0, opponent: 1, round: 'Quarter-finals' })).data.changed).toBe(false)
    expect((await call('list_brackets')).data.brackets[0].legs).toEqual({ darts_per_leg: { 'Quarter-finals': { '12': 4 } }, nine_darters: [{ player: 'Player 1', opponent: 'Player 2', round: 'Quarter-finals' }], big_fishes: [] })
    expect(writes).toHaveLength(2)
  })
  it('get_top32 and set_top32', async () => {
    expect((await call('get_top32')).data.source).toBe('built-in')
    const players = Array.from({ length: 32 }, (_, i) => ({ name: `Top Player ${i}`, country: 'nl' }))
    expect((await call('set_top32', { updated: '2026-12-12', players })).data.changed).toBe(true)
    expect((await call('get_top32')).data).toMatchObject({ source: 'saved', updated: '2026-12-12' })
    expect((await call('set_top32', { updated: '2026-12-12', players: players.slice(2) })).isError).toBe(true)
  })
})
