import { createServerFn } from '@tanstack/react-start'
import { PREDICT_BUDGET, cleanPredict, predictBytes } from '#/lib/darts/predict'
import type { Predict } from '#/lib/darts/predict'
import { readPredict, writePredict } from './gamesStore'
import type { AccountPredict } from './gamesStore'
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
