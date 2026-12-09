import { createHash, timingSafeEqual } from 'node:crypto'
import { cleanPredict } from '#/lib/darts/predict'
import type { Predict } from '#/lib/darts/predict'
import {
  McpInputError,
  describeBrackets,
  describeRound,
  describeTop,
  currentRound,
  setTopList,
  fillDraw,
  fillMatchDays,
  fillResults,
  findBracket,
  roundIndex,
  setPlayerPicks,
} from '#/lib/darts/predictMcp'
import type { Change } from '#/lib/darts/predictMcp'
import { PocketBaseError, pb, pocketbaseUrl } from './pocketbase'

/**
 * The bracket MCP server (T-0172, D-0137): Claude reads Hanna's running darts prediction brackets
 * and plays along as "Claude". MCP over Streamable HTTP in its simplest form: POST one JSON-RPC
 * 2.0 message, get one JSON answer back; no sessions, no event stream.
 *
 * Needs on Netlify: BRACKET_MCP_TOKEN (the bearer token Claude sends) and BRACKET_MCP_SECRET (the
 * same value as on the account server). Without the token the route isn't there (404). Her
 * brackets are read and saved through `/api/nightly/bracket-mcp` on the account server
 * (deploy/nas/pb_hooks/bracket_mcp.pb.js), which knows the one account it serves; nobody signs in.
 */

export const PROTOCOL_VERSION = '2025-06-18'
export const MAX_BODY = 64 * 1024
const HOOK = '/api/nightly/bracket-mcp'

export const mcpToken = () => process.env.BRACKET_MCP_TOKEN?.trim() || null
export const mcpSecret = () => process.env.BRACKET_MCP_SECRET?.trim() || null

/** Compares in constant time (both sides hashed to the same length). Never logs either. */
export function sameToken(given: string | null, token: string): boolean {
  if (!given) return false
  const a = createHash('sha256').update(given).digest()
  const b = createHash('sha256').update(token).digest()
  return timingSafeEqual(a, b)
}

/** Today in Amsterdam (yyyy-mm-dd): picks close at midnight there. */
export const amsterdamToday = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(now)

// ---------------------------------------------------------------- the account server

interface Stored {
  kept: boolean
  predict?: unknown
}

export async function readStored(secret: string): Promise<Predict> {
  const got = await pb<Stored>(HOOK, { headers: { 'x-bracket-secret': secret } })
  if (!got?.kept) throw new McpInputError('The brackets are not kept on the server yet.')
  return cleanPredict(got.predict ?? null)
}

export async function writeStored(secret: string, base: number, predict: Predict): Promise<void> {
  await pb(HOOK, { method: 'POST', headers: { 'x-bracket-secret': secret }, body: { base, predict } })
}

/** Reads, changes and saves; when she saved in between (409), once more from her newer value. */
async function change(secret: string, fn: (p: Predict) => Change): Promise<Change> {
  for (let attempt = 0; ; attempt++) {
    const before = await readStored(secret)
    const out = fn(before)
    if (!out.changed) return out
    try {
      await writeStored(secret, before.at, out.predict)
      return out
    } catch (e) {
      if (!(e instanceof PocketBaseError && e.status === 409) || attempt >= 1) throw e
    }
  }
}

// ---------------------------------------------------------------- tools

const BRACKET = { type: ['string', 'integer'], description: 'The bracket: its id from list_brackets (like "w:2026-12-11") or its index.' }
const PLAYER = { type: ['string', 'integer'], description: "A player's name as shown, or their draw slot." }

export const TOOLS = [
  {
    name: 'list_brackets',
    description:
      "Hanna's running darts prediction brackets: tournament, id, start, draw size, rounds, the people playing (Hanna first), whether Claude plays, the current round to pick and the empty draw slots.",
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'get_round',
    description:
      "One round of a bracket: per match its number, both players (name, seed, country; null when not known yet), its day, whether picks are closed, the real winner if in and Claude's pick. Round 1 also shows the draw slots, for set_draw.",
    inputSchema: {
      type: 'object',
      properties: { bracket: BRACKET, round: { type: ['string', 'integer'], description: 'Round number (1 = first) or label like "Last 16"; default the current round.' } },
      required: ['bracket'],
      additionalProperties: false,
    },
  },
  {
    name: 'set_picks',
    description:
      "Sets Claude's own picks (adds Claude to the bracket when there is room). Only between the match's two known players, before its day starts (Amsterdam time) and before its result is in. Never changes anyone else's picks. Returns what was set and what was refused.",
    inputSchema: {
      type: 'object',
      properties: {
        bracket: BRACKET,
        picks: { type: 'array', maxItems: 128, items: { type: 'object', properties: { match: { type: 'integer' }, player: PLAYER }, required: ['match', 'player'] } },
      },
      required: ['bracket', 'picks'],
      additionalProperties: false,
    },
  },
  {
    name: 'set_draw',
    description:
      'Fills names into EMPTY draw slots only (never replaces a name). An optional country code (like "nl", "eng") is remembered only for a name that has no country yet. Seeds stay automatic.',
    inputSchema: {
      type: 'object',
      properties: {
        bracket: BRACKET,
        names: {
          type: 'array',
          maxItems: 128,
          items: { type: 'object', properties: { slot: { type: 'integer' }, name: { type: 'string' }, country: { type: 'string' } }, required: ['slot', 'name'] },
        },
      },
      required: ['bracket', 'names'],
      additionalProperties: false,
    },
  },
  {
    name: 'set_match_days',
    description: "Sets match days (yyyy-mm-dd), only for matches whose picks are still open: no result yet and their day hasn't started.",
    inputSchema: {
      type: 'object',
      properties: {
        bracket: BRACKET,
        days: { type: 'array', maxItems: 128, items: { type: 'object', properties: { match: { type: 'integer' }, day: { type: 'string' } }, required: ['match', 'day'] } },
      },
      required: ['bracket', 'days'],
      additionalProperties: false,
    },
  },
  {
    name: 'set_results',
    description: 'Enters real winners, only for matches with both players known, played (their day today or earlier, if set) and no result yet. Never changes or undoes a result.',
    inputSchema: {
      type: 'object',
      properties: {
        bracket: BRACKET,
        results: { type: 'array', maxItems: 128, items: { type: 'object', properties: { match: { type: 'integer' }, winner: PLAYER }, required: ['match', 'winner'] } },
      },
      required: ['bracket', 'results'],
      additionalProperties: false,
    },
  },
  {
    name: 'get_top32',
    description: "The PDC top 32 the app uses for automatic seeds and flags: seed, name, country, the day it is from, and whether it is the built-in list or one saved through set_top32.",
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'set_top32',
    description:
      'Saves a newer PDC Order of Merit top 32: exactly 32 different players, seed 1 first, each with a country code (like "eng", "nl"); updated is the day of the ranking (yyyy-mm-dd), not before the built-in list and not after today. Her typed seeds and chosen flags still win.',
    inputSchema: {
      type: 'object',
      properties: {
        updated: { type: 'string' },
        players: { type: 'array', minItems: 32, maxItems: 32, items: { type: 'object', properties: { name: { type: 'string' }, country: { type: 'string' } }, required: ['name', 'country'] } },
      },
      required: ['updated', 'players'],
      additionalProperties: false,
    },
  },
] as const

const asArgs = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {})

/** Runs a tool; a McpInputError is the caller's mistake and comes back as a tool error. */
export async function runTool(name: string, rawArgs: unknown, secret: string, now = new Date()): Promise<unknown> {
  const args = asArgs(rawArgs)
  const today = amsterdamToday(now)
  const at = now.getTime()
  const report = (c: Change) => ({ changed: c.changed, done: c.done, refused: c.refused })
  switch (name) {
    case 'list_brackets':
      return { today, brackets: describeBrackets(await readStored(secret), today) }
    case 'get_round': {
      const p = await readStored(secret)
      const i = findBracket(p, args.bracket)
      let r = args.round === undefined || args.round === null || args.round === '' ? currentRound(p.open[i], today) : roundIndex(p.open[i].size, args.round)
      if (r < 0) r = 0
      return describeRound(p, i, r, today)
    }
    case 'set_picks':
      return report(await change(secret, (p) => setPlayerPicks(p, args.bracket, args.picks, today, at)))
    case 'set_draw':
      return report(await change(secret, (p) => fillDraw(p, args.bracket, args.names, today, at)))
    case 'set_match_days':
      return report(await change(secret, (p) => fillMatchDays(p, args.bracket, args.days, today, at)))
    case 'set_results':
      return report(await change(secret, (p) => fillResults(p, args.bracket, args.results, today, at)))
    case 'get_top32':
      return describeTop(await readStored(secret))
    case 'set_top32':
      return report(await change(secret, (p) => setTopList(p, args, today, at)))
    default:
      throw new UnknownTool(name)
  }
}

class UnknownTool extends Error {}

// ---------------------------------------------------------------- JSON-RPC over HTTP

type Id = string | number | null
const rpc = (id: Id, body: { result: unknown } | { error: { code: number; message: string } }, status = 200) =>
  Response.json({ jsonrpc: '2.0', id, ...body }, { status })
const rpcError = (id: Id, code: number, message: string, status = 200) => rpc(id, { error: { code, message } }, status)
const text = (value: unknown, isError = false) => ({ content: [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value, null, 2) }], ...(isError && { isError: true }) })

export async function handleMcp(request: Request, now = new Date()): Promise<Response> {
  const token = mcpToken()
  // inert until Sander sets the token
  if (!token) return new Response('Not found', { status: 404 })
  const auth = request.headers.get('authorization') ?? ''
  const given = /^Bearer\s+(.+)$/i.exec(auth)?.[1]?.trim() ?? null
  if (!sameToken(given, token)) return new Response('Unauthorized', { status: 401, headers: { 'www-authenticate': 'Bearer' } })
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: { allow: 'POST' } })
  const secret = mcpSecret()
  if (!secret || !pocketbaseUrl()) return new Response('Not set up', { status: 503 })

  const raw = await request.text()
  if (raw.length > MAX_BODY) return new Response('Too large', { status: 413 })
  let msg: unknown
  try {
    msg = JSON.parse(raw)
  } catch {
    return rpcError(null, -32700, 'Parse error', 400)
  }
  if (!msg || typeof msg !== 'object' || Array.isArray(msg) || (msg as { jsonrpc?: unknown }).jsonrpc !== '2.0') return rpcError(null, -32600, 'Invalid request', 400)
  const { id, method, params } = msg as { id?: Id; method?: unknown; params?: unknown }
  // a notification or an answer from the client: nothing to answer
  if (id === undefined || typeof method !== 'string') return new Response(null, { status: 202 })
  if (!(typeof id === 'string' || typeof id === 'number')) return rpcError(null, -32600, 'Invalid request', 400)

  switch (method) {
    case 'initialize':
      return rpc(id, {
        result: {
          protocolVersion: PROTOCOL_VERSION,
          capabilities: { tools: { listChanged: false } },
          serverInfo: { name: 'hannas-bracket', version: '1.0.0' },
          instructions:
            'Play along in Hanna\'s darts prediction brackets as "Claude": list_brackets, get_round, then set_picks for your own picks. You may also fill what is still empty (draw names, match days, results). Nothing she entered can be changed.',
        },
      })
    case 'ping':
      return rpc(id, { result: {} })
    case 'tools/list':
      return rpc(id, { result: { tools: TOOLS } })
    case 'tools/call': {
      const p = asArgs(params)
      if (typeof p.name !== 'string') return rpcError(id, -32602, 'Give the tool name.')
      try {
        return rpc(id, { result: text(await runTool(p.name, p.arguments, secret, now)) })
      } catch (e) {
        if (e instanceof UnknownTool) return rpcError(id, -32602, `Unknown tool: ${p.name}`)
        if (e instanceof McpInputError) return rpc(id, { result: text(e.message, true) })
        return rpc(id, { result: text("The brackets can't be reached right now.", true) })
      }
    }
    default:
      return rpcError(id, -32601, 'Method not found')
  }
}
