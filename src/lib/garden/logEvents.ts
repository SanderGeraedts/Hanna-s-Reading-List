import type { ChoiceEvent } from '../creatures/choices'
import { isDay } from '../creatures/days'

/**
 * Reading the garden's "more to do" (handover TODO LIST part 2, item 10) out of the creatures
 * choice log. Everything here rides as a `place` event, the way the small kindnesses do
 * (`kindness.ts`, D-0052, D-0067): the route that is already live, so it follows her to every
 * device with no change on the server and nothing waiting for Sander.
 *
 * Keys (never shared with `g:k:`, `g:i:`, `g:p:`, `b:`, `home:` or `c:earned`):
 * - `g:t`          the daily garden job: `day` last done, `n` days done in all
 * - `g:h:<item>`   a hidden find: `day` it was last found
 * - `g:s:<bookId>` a seed planted: `day` it went in
 * - `g:mc`         the memory game's cookie: `day` last given, `n` given in all
 *
 * `place` is a setting kind, so a merge keeps only the newest event per key: the log holds one
 * event per key for ever.
 */

export interface PlaceRead {
  key: string
  day: string
  n: number
  at: number
}

const newer = (a: PlaceRead, b: PlaceRead) => a.at > b.at

/** The newest `place` event per key starting with `prefix` (day checked; `n` 0 when missing). */
export function placesByKey(log: readonly ChoiceEvent[], prefix: string): Map<string, PlaceRead> {
  const out = new Map<string, PlaceRead>()
  for (const e of log) {
    if (!e || typeof e !== 'object' || e.kind !== 'place') continue
    const key = (e as { key?: unknown }).key
    if (typeof key !== 'string' || !key.startsWith(prefix)) continue
    const day = (e as { day?: unknown }).day
    if (!isDay(day)) continue
    const raw = (e as { n?: unknown }).n
    const n = typeof raw === 'number' && Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 0
    const at = typeof e.at === 'number' ? e.at : 0
    const read = { key, day, n, at }
    const had = out.get(key)
    if (!had || newer(read, had)) out.set(key, read)
  }
  return out
}

/**
 * A counter kept in one key (`g:t`, `g:mc`): the highest `n` in the log (so two devices that
 * have not met yet never pull it back) and the latest day it was bumped.
 */
export function counterOf(log: readonly ChoiceEvent[], key: string): { n: number; last: string } {
  let n = 0
  let last = ''
  for (const e of log) {
    if (!e || typeof e !== 'object' || e.kind !== 'place' || (e as { key?: unknown }).key !== key) continue
    const day = (e as { day?: unknown }).day
    if (!isDay(day)) continue
    const raw = (e as { n?: unknown }).n
    if (typeof raw === 'number' && Number.isFinite(raw) && raw > n) n = Math.floor(raw)
    if (day > last) last = day
  }
  return { n, last }
}
