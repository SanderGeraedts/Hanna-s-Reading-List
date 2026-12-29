/**
 * Her own seat in the orchestra (T-0281, D-0150): oboe or clarinet, one choice per year. Kept as
 * `seat` in the extras entry (D-0107): a string of changes, each a two-digit year and a letter,
 * "26c27o" (clarinet from 2026, oboe again from 2027). A year plays the newest change at or before
 * it, else the oboe, so an earlier year never changes by a later pick. 40 bytes at the very most
 * with its key (the budget test in seat.test.ts). Imports nothing, so extras.ts can clean it.
 */

export type HerInstrument = 'oboe' | 'clarinet'

/** The newest changes kept (one a year at most). */
export const MAX_SEAT_CHANGES = 10

interface Change {
  year: number
  letter: string
}

const letterOf = (i: HerInstrument) => (i === 'clarinet' ? 'c' : 'o')

function parse(raw: unknown): Change[] {
  if (typeof raw !== 'string' || !/^(?:\d\d[oc])+$/.test(raw)) return []
  // one change a year: the last one written counts
  const byYear = new Map<number, string>()
  for (let i = 0; i < raw.length; i += 3) byYear.set(2000 + Number(raw.slice(i, i + 2)), raw[i + 2])
  return [...byYear].map(([year, letter]) => ({ year, letter })).sort((a, b) => a.year - b.year)
}

/** Only real changes stay: one that says what the year before already played is dropped (oboe before the first). */
function real(list: readonly Change[]): Change[] {
  const out: Change[] = []
  for (const c of list) if (c.letter !== (out.at(-1)?.letter ?? 'o')) out.push(c)
  return out
}

function write(list: readonly Change[]): string | undefined {
  // cutting the oldest can leave an "oboe" first, which says nothing: dropped again
  const kept = real(real(list).slice(-MAX_SEAT_CHANGES))
  return kept.map((c) => `${String(c.year - 2000).padStart(2, '0')}${c.letter}`).join('') || undefined
}

/** The saved seat made safe; anything unreadable is no choice (oboe). */
export const cleanSeat = (raw: unknown): string | undefined => write(parse(raw))

/** What she plays in a year. */
export function seatIn(seat: string | undefined, year: number): HerInstrument {
  let letter = 'o'
  for (const c of parse(seat)) if (c.year <= year) letter = c.letter
  return letter === 'c' ? 'clarinet' : 'oboe'
}

/** The seat with this year's instrument picked; every earlier year plays what it played. */
export function pickSeat(seat: string | undefined, year: number, instrument: HerInstrument): string | undefined {
  if (!Number.isInteger(year) || year < 2000 || year > 2099) return cleanSeat(seat)
  const rest = parse(seat).filter((c) => c.year !== year)
  return write([...rest, { year, letter: letterOf(instrument) }].sort((a, b) => a.year - b.year))
}

/**
 * The oboe always gives the tuning A (D-0150 §3): when she plays the clarinet it does so from the
 * chair right of her, which comes with the year's first musician. It is no musician of hers.
 */
export const oboeChair = (her: HerInstrument, musicians: number): boolean => her === 'clarinet' && musicians > 0

/** The id of that chair, in the drawings (never a series' key). */
export const OBOE_CHAIR = 'oboe:a'

/** A pick on this device that may not have reached the server yet, like a practice tick (T-0156). */
export interface PendingSeat {
  year: number
  instrument: HerInstrument
}

export function cleanPendingSeat(raw: unknown): PendingSeat | null {
  if (!raw || typeof raw !== 'object') return null
  const { year, instrument } = raw as Record<string, unknown>
  return Number.isInteger(year) && (instrument === 'oboe' || instrument === 'clarinet') ? { year: year as number, instrument } : null
}

/** The server's seat with a pending pick laid on it, or null when it already says the same. */
export function seatToSaveBack(server: string | undefined, pending: PendingSeat | null): { seat: string | undefined } | null {
  if (!pending || seatIn(server, pending.year) === pending.instrument) return null
  return { seat: pickSeat(server, pending.year, pending.instrument) }
}
