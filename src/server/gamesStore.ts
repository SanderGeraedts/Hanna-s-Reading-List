import { cleanPredict } from '#/lib/darts/predict'
import type { Predict } from '#/lib/darts/predict'
import { cleanRoom, mergeRoom, sameRoom } from '#/lib/gamesRoom'
import type { Room } from '#/lib/gamesRoom'
import { cleanWalled, mergeWalled, sameWalled } from '#/lib/walledAreas'
import type { Walled } from '#/lib/walledAreas'
import { extrasOf } from '#/lib/extras'
import { cleanChallenges } from '#/lib/ownChallenges'
import type { Garden } from '#/lib/walledGarden'
import { PocketBaseError, pb, tokenUserId } from './pocketbase'

/**
 * The `games` field on the account's `libraries` record (D-0136): game data with a key per game,
 * the darts prediction brackets under `predict` first. Server only: the server functions in
 * games.ts call these. A save only ever PATCHes `games`, keeping the keys it doesn't know, so it
 * can't change the books.
 */

/** `kept: false`: no shelf on the server yet, or the server doesn't have the `games` field (yet). */
export type AccountPredict = { kept: true; predict: Predict | null } | { kept: false }

const NOT_KEPT: AccountPredict = { kept: false }

interface Row {
  id: string
  games?: unknown
  challenges?: unknown
}

async function findRow(token: string, more = ''): Promise<Row | null> {
  // only the games, not the whole shelf
  const list = await pb<{ items: Row[] }>(`/api/collections/libraries/records?perPage=1&skipTotal=1&fields=id,games${more}`, { token })
  return list.items[0] ?? null
}

/** A server older than the field leaves it out of the answer (a field never set comes back as null). */
const keepsGames = (row: Row) => Object.hasOwn(row, 'games')
const asObject = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {})

export async function readPredict(token: string): Promise<AccountPredict> {
  const row = await findRow(token)
  if (!row || !keepsGames(row)) return NOT_KEPT
  const raw = asObject(row.games).predict
  return { kept: true, predict: raw === undefined ? null : cleanPredict(raw) }
}

/** Bookbinding and Book post (T-0171): `kept: false` like the brackets. */
export type AccountRoom = { kept: true; room: Room } | { kept: false }

/** Bookbinding (`bind`) and Book post (`post`) in `games`, each cleaned with the room's caps (30). */
export async function readRoom(token: string): Promise<AccountRoom> {
  const row = await findRow(token)
  if (!row || !keepsGames(row)) return { kept: false }
  return { kept: true, room: cleanRoom(asObject(row.games)) }
}

/**
 * Lays `room` on what `games` holds now with the games' own merge (an old copy can't overwrite newer
 * games data, two devices don't lose each other's), and saves `bind` and `post`; the other keys
 * (the brackets) stay as they are. Never writes when the server doesn't keep the field.
 */
export async function writeRoom(token: string, room: Room): Promise<AccountRoom> {
  const row = await findRow(token)
  if (!row || !keepsGames(row)) return { kept: false }
  const games = asObject(row.games)
  const before = cleanRoom(games)
  const merged = mergeRoom(before, room)
  if (!sameRoom(merged, before)) {
    const next: Record<string, unknown> = { ...games }
    delete next.bind
    delete next.post
    await pb(`/api/collections/libraries/records/${row.id}`, { method: 'PATCH', token, body: { games: { ...next, ...merged } } })
  }
  return { kept: true, room: merged }
}

/** Saves the brackets under `predict`; the other keys in `games` stay as they are. */
export async function writePredict(token: string, predict: Predict): Promise<AccountPredict> {
  const row = await findRow(token)
  // never make a shelf record here, and never write a field the server doesn't have
  if (!row || !keepsGames(row)) return NOT_KEPT
  const clean = cleanPredict(predict)
  await pb(`/api/collections/libraries/records/${row.id}`, { method: 'PATCH', token, body: { games: { ...asObject(row.games), predict: clean } } })
  return { kept: true, predict: clean }
}

/**
 * The walled garden with areas (T-0301, D-0173): `kept: false` like the brackets; null when it was never saved. `garden`:
 * the same account's old garden, when it was asked for. `other`: someone else is signed in by now (another window of
 * this browser), so nothing was read or written.
 */
export type AccountWalled = { kept: true; walled: Walled | null; garden?: Garden } | { kept: false } | { other: true }
const OTHER: AccountWalled = { other: true }

const walledIn = (row: Row) => cleanWalled(asObject(row.games).wg)

/** `account`: whose garden is asked for. The browser's session is one for all its windows; an open one may be of someone else. */
export async function readWalled(token: string, account: string, old = false): Promise<AccountWalled> {
  if (tokenUserId(token) !== account) return OTHER
  const row = await findRow(token, old ? ',challenges' : '')
  if (!row || !keepsGames(row)) return { kept: false }
  const garden = old ? extrasOf(cleanChallenges(row.challenges)).garden : undefined
  return { kept: true, walled: walledIn(row) ?? null, ...(garden && { garden }) }
}

/**
 * Adds the garden to what `games` holds under `wg` (nothing is overruled, D-0173 point 3); the other games, and keys
 * inside `wg` this version doesn't know, stay as they are. Another save may have started from the field as it was before
 * this one and put that back: so it is read back, and written once more when something of ours is missing. When it still
 * isn't there at all, or the server refuses it (too large, not allowed), it doesn't keep the garden, and the answer says so.
 */
export async function writeWalled(token: string, account: string, walled: Walled): Promise<AccountWalled> {
  if (tokenUserId(token) !== account) return OTHER
  let mine = walled
  for (let written = 0; ; written++) {
    const row = await findRow(token)
    if (!row || !keepsGames(row)) return { kept: false }
    const before = walledIn(row)
    if (before) mine = mergeWalled(before, mine)
    if (before && sameWalled(mine, before)) return { kept: true, walled: mine }
    if (written === 2) return before ? { kept: true, walled: mine } : { kept: false }
    const games = asObject(row.games)
    try {
      await pb(`/api/collections/libraries/records/${row.id}`, { method: 'PATCH', token, body: { games: { ...games, wg: { ...asObject(games.wg), ...mine } } } })
    } catch (e) {
      // not signed in, or too busy: that passes, and is no answer about the garden
      if (e instanceof PocketBaseError && e.status !== 401 && e.status !== 429) return { kept: false }
      throw e
    }
  }
}
