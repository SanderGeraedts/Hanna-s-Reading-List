/**
 * The two switches of "Slow books" (T-0294): the hint before a slow kind of book (`h`) and the
 * question when a book lies still (`q`), 0 = off, left out = on. One small `slow` key in the extras
 * entry (D-0107), under 30 bytes, with the moment she changed it (`u`, ms): the newest change wins as
 * a whole. An app from before it drops the key when it saves; the next device that has it puts it
 * back (`slowToSaveBack`), so the key stays once she has used a switch, also with both on.
 *
 * No run-time imports, so `extras.ts` can use it without a cycle.
 */
export interface SlowBooks {
  h?: 0
  q?: 0
  u: number
}

export type SlowSwitch = 'h' | 'q'

export function cleanSlow(raw: unknown): SlowBooks | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const { h, q, u } = raw as Record<string, unknown>
  if (!(typeof u === 'number' && Number.isFinite(u) && u > 0)) return undefined
  return { ...(h === 0 && { h }), ...(q === 0 && { q }), u: Math.round(u) }
}

/** Two devices' copies as one: the newest change wins. */
export function mergeSlow(a: SlowBooks | undefined, b: SlowBooks | undefined): SlowBooks | undefined {
  const x = cleanSlow(a)
  const y = cleanSlow(b)
  if (!x || !y) return x ?? y
  return y.u > x.u ? y : x
}

/** What to save back after loading: the newer copy kept here, when the server's is older or gone. */
export function slowToSaveBack(server: SlowBooks | undefined, here: SlowBooks | undefined): SlowBooks | undefined {
  const merged = mergeSlow(server, here)
  return merged && merged.u !== cleanSlow(server)?.u ? merged : undefined
}

export const slowOn = (s: SlowBooks | undefined, which: SlowSwitch): boolean => s?.[which] !== 0

export function setSlow(s: SlowBooks | undefined, which: SlowSwitch, on: boolean, now = Date.now()): SlowBooks {
  const next: SlowBooks = { ...s, u: Math.max(now, (s?.u ?? 0) + 1) }
  if (on) delete next[which]
  else next[which] = 0
  return next
}
