import { createServerFn } from '@tanstack/react-start'
import { PREDICT_BUDGET, cleanPredict, predictBytes } from '#/lib/darts/predict'
import type { Predict } from '#/lib/darts/predict'
import { ROOM_BUDGET, cleanRoom, roomBytes } from '#/lib/gamesRoom'
import type { Room } from '#/lib/gamesRoom'
import { WALLED_BUDGET, cleanWalled, walledBytes } from '#/lib/walledAreas'
import type { Walled } from '#/lib/walledAreas'
import { readPredict, readRoom, readWalled, writePredict, writeRoom, writeWalled } from './gamesStore'
import type { AccountPredict, AccountRoom, AccountWalled } from './gamesStore'
import { asUser } from './pocketbase'

/**
 * The darts prediction brackets on the server at Sander's home (T-0170, D-0136), in the `games`
 * field under `predict`, read and written on their own like the favourites: a save only ever
 * sends `games`, and a shelf save never sends it. Without the field the answer is `kept: false`
 * and the device keeps its own.
 */

export type { AccountPredict }

export const loadPredict = createServerFn({ method: 'GET' }).handler((): Promise<AccountPredict> => asUser((token) => readPredict(token)))

export const savePredict = createServerFn({ method: 'POST' })
  .validator((input: unknown): Predict => {
    const clean = cleanPredict(input)
    if (predictBytes(clean) > PREDICT_BUDGET) throw new Error('Invalid brackets.')
    return clean
  })
  .handler(({ data }): Promise<AccountPredict> => asUser((token) => writePredict(token, data)))

/**
 * Bookbinding and Book post in the same `games` field (T-0171), under `bind` and `post` with room
 * for 30 each. A save is merged on the server with what is there (gamesStore.writeRoom), so an old
 * copy never overwrites newer games data; the answer is what the field holds afterwards.
 */
export type { AccountRoom }

export const loadRoom = createServerFn({ method: 'GET' }).handler((): Promise<AccountRoom> => asUser((token) => readRoom(token)))

export const saveRoom = createServerFn({ method: 'POST' })
  .validator((input: unknown): Room => {
    const clean = cleanRoom(input)
    if (roomBytes(clean) > ROOM_BUDGET) throw new Error('Invalid games.')
    return clean
  })
  .handler(({ data }): Promise<AccountRoom> => asUser((token) => writeRoom(token, data)))

/**
 * The walled garden with areas (T-0301, D-0173), under `wg` in the same field: a save is added to what is there, thing by
 * thing. The answer is what the field holds afterwards.
 */
export type { AccountWalled }

const accountIn = (input: unknown): string => {
  const id = (input as { account?: unknown } | null)?.account
  if (typeof id !== 'string' || !id || id.length > 50) throw new Error('Invalid account.')
  return id
}

/** `account`: whose garden the page shows; `old`: with that account's old garden, for the first time on a device. */
export const loadWalled = createServerFn({ method: 'GET' })
  .validator((input: { account: string; old?: boolean }) => ({ account: accountIn(input), old: input.old === true }))
  .handler(({ data }): Promise<AccountWalled> => asUser((token) => readWalled(token, data.account, data.old)))

export const saveWalled = createServerFn({ method: 'POST' })
  .validator((input: { account: string; walled: Walled }) => {
    const account = accountIn(input)
    const clean = cleanWalled(input.walled)
    if (!clean || walledBytes(clean) > WALLED_BUDGET) throw new Error('Invalid garden.')
    return { account, walled: clean }
  })
  .handler(({ data }): Promise<AccountWalled> => asUser((token) => writeWalled(token, data.account, data.walled)))
