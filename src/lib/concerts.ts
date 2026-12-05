import type { PieceNote } from './music/orchestra'

/**
 * Her real concerts (Hanna, 5 December 2026): she plays the oboe in an orchestra, and adds each
 * concert on the 🎻 Orchestra page (a date, a time and a name, like "Winter concert", 13 December
 * 2026, 20:00), to change or delete later. They ride in one small `concerts` key in the extras
 * entry (D-0107), so the server at Sander's home never changes. Never her orchestra's name or a
 * place: only what she types, on her own account.
 *
 * Before the day a 🎼 on the Calendar, a countdown in the morning strip from two weeks before and a
 * "Next concert" card; on the day a gala on the Orchestra page, "Good luck tonight!" and a bow tie
 * for her dog; the next morning a concert ticket in her Celebrations album and "How did it go?".
 * All worked out from the list and the date.
 *
 * Each concert: `i` its id, `d` the day (yyyy-mm-dd), `t` the time (hh:mm, left out: no time),
 * `n` the name, `u` when it was last changed (ms) and `x: 1` once deleted. A deleted one is kept
 * for a while (without its name) so a delete on one device is not undone by another: two devices'
 * lists merge concert by concert, the newest change winning. No run-time imports, so `extras.ts`
 * can use it without a cycle.
 */
export interface Concert {
  i: string
  d: string
  t?: string
  n: string
  u: number
  x?: 1
}

/** At most this many entries (deleted ones too) are kept: the newest changes. Under 2 kB with every name at its longest. */
export const MAX_CONCERTS = 16
/** A concert's name, at most this many characters. */
export const MAX_CONCERT_NAME = 40
/** The countdown in the morning strip starts this many days before. */
export const COUNTDOWN_DAYS = 14

const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/
const ID = /^c[0-9a-z]{4,20}$/
/** at most `n` characters, counting an emoji as one */
const upTo = (s: string, n: number) => Array.from(s).slice(0, n).join('')

export const isConcertDay = (d: unknown): d is string => typeof d === 'string' && DAY.test(d)
export const isConcertTime = (t: unknown): t is string => typeof t === 'string' && TIME.test(t)

/** One concert made safe, or null. */
export function cleanConcert(raw: unknown): Concert | null {
  if (!raw || typeof raw !== 'object') return null
  const { i, d, t, n, u, x } = raw as Record<string, unknown>
  if (typeof i !== 'string' || !ID.test(i) || !isConcertDay(d)) return null
  if (!(typeof u === 'number' && Number.isFinite(u) && u > 0)) return null
  if (x === 1) return { i, d, n: '', u: Math.round(u), x: 1 }
  const name = typeof n === 'string' ? upTo(n.trim(), MAX_CONCERT_NAME) : ''
  if (!name) return null
  return { i, d, ...(isConcertTime(t) && { t }), n: name, u: Math.round(u) }
}

/** Her list made safe: each id once (the newest change), at most `MAX_CONCERTS` (her concerts first, then the newest deletes); undefined when empty. */
export function cleanConcerts(raw: unknown): Concert[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const by = new Map<string, Concert>()
  for (const r of raw) {
    const c = cleanConcert(r)
    if (!c) continue
    const had = by.get(c.i)
    if (!had || c.u > had.u || (c.u === had.u && c.x)) by.set(c.i, c)
  }
  // her concerts before the notes of deleted ones, so deleting one never pushes out another (bug hunt, 5 Dec 2026)
  const list = [...by.values()].sort((a, b) => (a.x ?? 0) - (b.x ?? 0) || b.u - a.u).slice(0, MAX_CONCERTS)
  list.sort((a, b) => a.d.localeCompare(b.d) || (a.t ?? '').localeCompare(b.t ?? '') || a.i.localeCompare(b.i))
  return list.length ? list : undefined
}

/** Two devices' lists as one: concert by concert, the newest change wins (a delete too). */
export function mergeConcerts(a: readonly Concert[] | undefined, b: readonly Concert[] | undefined): Concert[] | undefined {
  return cleanConcerts([...(a ?? []), ...(b ?? [])])
}

/** What to save back after loading: the merge, when it holds something the server's copy lacks. */
export function concertsToSaveBack(server: readonly Concert[] | undefined, here: readonly Concert[] | undefined): Concert[] | undefined {
  const merged = mergeConcerts(here, server)
  const before = cleanConcerts(server)
  return JSON.stringify(merged ?? []) === JSON.stringify(before ?? []) ? undefined : merged
}

export const newConcertId = (now = Date.now()) => `c${now.toString(36)}${Math.random().toString(36).slice(2, 5).padEnd(3, '0')}`

/** The list with a concert added, or changed when `id` is one of hers. */
export function withConcert(list: readonly Concert[] | undefined, c: { id?: string; day: string; time?: string; name: string }, now = Date.now()): Concert[] | undefined {
  const fresh = cleanConcert({ i: c.id ?? newConcertId(now), d: c.day, ...(c.time && { t: c.time }), n: c.name, u: now })
  if (!fresh) return cleanConcerts(list)
  // a change always wins over what this device had
  const rest = (list ?? []).filter((x) => x.i !== fresh.i)
  return cleanConcerts([...rest, fresh])
}

/** The list with concert `id` deleted (kept as a short note that it was, so other devices delete it too). */
export function withoutConcert(list: readonly Concert[] | undefined, id: string, now = Date.now()): Concert[] | undefined {
  const had = (list ?? []).find((x) => x.i === id)
  if (!had) return cleanConcerts(list)
  return cleanConcerts([...(list ?? []).filter((x) => x.i !== id), { i: id, d: had.d, n: '', u: Math.max(now, had.u + 1), x: 1 }])
}

/** Her concerts (not the deleted ones), by date and time. */
export const concertsOf = (list: readonly Concert[] | undefined): Concert[] => (list ?? []).filter((c) => !c.x)

/** Her concerts on `day`. */
export const concertsOn = (list: readonly Concert[] | undefined, day: string): Concert[] => concertsOf(list).filter((c) => c.d === day)

/** The next concert: today's or the first one after it; null when none is planned. */
export const nextConcert = (list: readonly Concert[] | undefined, today: string): Concert | null => concertsOf(list).find((c) => c.d >= today) ?? null

/** Whole days from `a` to `b` (yyyy-mm-dd). */
export function daysUntil(a: string, b: string): number {
  const t = (s: string) => Date.UTC(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10)))
  return Math.round((t(b) - t(a)) / 86_400_000)
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
/** "13 December 2026". */
export const concertDate = (day: string) => `${Number(day.slice(8, 10))} ${MONTHS[Number(day.slice(5, 7)) - 1]} ${day.slice(0, 4)}`
/** "13 December 2026, 20:00". */
export const concertWhen = (c: Pick<Concert, 'd' | 't'>) => `${concertDate(c.d)}${c.t ? `, ${c.t}` : ''}`

/** "in 9 days", "tomorrow", "today". */
export function concertIn(c: Pick<Concert, 'd'>, today: string): string {
  const n = daysUntil(today, c.d)
  return n <= 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`
}

/** The morning line on the day itself. */
export const GOOD_LUCK_LINE = 'Good luck tonight! 🎼'
/** The morning line the day after. */
export const HOW_DID_IT_GO_LINE = 'How did it go? 🎼'

/**
 * The morning strip's concert lines: on the day "Good luck tonight! 🎼 Winter concert at 20:00.",
 * from two weeks before "🎼 Winter concert in 9 days", and the morning after "How did it go? 🎼".
 * At most one line about the next concert and one about yesterday's.
 */
export function concertLines(list: readonly Concert[] | undefined, today: string): string[] {
  const out: string[] = []
  const all = concertsOf(list)
  const yesterday = all.filter((c) => daysUntil(c.d, today) === 1)
  if (yesterday.length) out.push(`${HOW_DID_IT_GO_LINE} Your ticket for ${yesterday[yesterday.length - 1].n} is in your Celebrations album.`)
  const next = nextConcert(list, today)
  if (next) {
    const n = daysUntil(today, next.d)
    if (n === 0) out.push(`${GOOD_LUCK_LINE} ${next.n}${next.t ? ` at ${next.t}` : ''}.`)
    else if (n <= COUNTDOWN_DAYS) out.push(`🎼 ${next.n} ${concertIn(next, today)}`)
  }
  return out
}

/** Concert day: a concert of hers is today. */
export const concertToday = (list: readonly Concert[] | undefined, today: string) => concertsOn(list, today).length > 0

/** Her concert tickets, a keepsake from the morning after each concert: newest first. */
export const concertTickets = (list: readonly Concert[] | undefined, today: string): Concert[] =>
  concertsOf(list)
    .filter((c) => c.d < today)
    .sort((a, b) => b.d.localeCompare(a.d) || (b.t ?? '').localeCompare(a.t ?? ''))

/** The Calendar's mark on a concert day, and what its day panel says. */
export const CONCERT_EMOJI = '🎼'
export function concertMarks(list: readonly Concert[] | undefined, prefix: string): Map<string, Array<{ emoji: string; name: string }>> {
  const out = new Map<string, Array<{ emoji: string; name: string }>>()
  for (const c of concertsOf(list)) if (c.d.startsWith(prefix)) out.set(c.d, [...(out.get(c.d) ?? []), { emoji: CONCERT_EMOJI, name: c.n }])
  return out
}
/** What the Calendar's day panel says under the concert's name: "In 9 days, at 20:00", "Tonight at 20:00: good luck!", or where its ticket is. */
export function concertDayLine(c: Concert, today: string): string {
  if (c.d < today) return 'Your ticket is in your Celebrations album'
  if (c.d === today) return `Tonight${c.t ? ` at ${c.t}` : ''}: good luck!`
  const when = concertIn(c, today)
  return `${when[0].toUpperCase()}${when.slice(1)}${c.t ? `, at ${c.t}` : ''}`
}

// ---- the gala's medley -------------------------------------------------------------------------

/** Each piece in the gala's medley plays this long at most (seconds), with a short breath between. */
export const MEDLEY_EACH = 14
export const MEDLEY_GAP = 0.8
/** At most this many pieces in the medley. */
export const MEDLEY_PIECES = 3

/**
 * The gala's medley: the opening of each piece (the newest `MEDLEY_PIECES` she unlocked, oldest
 * first), one after the other. A note that runs past a piece's cut ends there.
 */
export function medley(pieces: ReadonlyArray<readonly PieceNote[]>, each = MEDLEY_EACH, gap = MEDLEY_GAP): PieceNote[] {
  const out: PieceNote[] = []
  let start = 0
  for (const notes of pieces.slice(-MEDLEY_PIECES)) {
    let end = 0
    for (const n of notes) {
      if (n.at >= each) continue
      const dur = Math.min(n.dur, each - n.at)
      out.push({ ...n, at: start + n.at, dur })
      end = Math.max(end, n.at + dur)
    }
    if (end > 0) start += end + gap
  }
  return out
}

/** The Calendar's marks with her concerts added on their days (in the month or week `prefix` starts). */
export function withConcertMarks<M extends { emoji: string; name: string }>(marks: ReadonlyMap<string, readonly M[]>, list: readonly Concert[] | undefined, prefix = ''): Map<string, Array<M | { emoji: string; name: string }>> {
  const out = new Map<string, Array<M | { emoji: string; name: string }>>([...marks].map(([d, l]) => [d, [...l]]))
  for (const [d, l] of concertMarks(list, prefix)) out.set(d, [...(out.get(d) ?? []), ...l])
  return out
}

/** What the Calendar's day panel lists for her concerts on `day`: "🎼 Winter concert · In 9 days, at 20:00". */
export const concertDayEntries = (list: readonly Concert[] | undefined, day: string, today: string) =>
  concertsOn(list, day).map((c) => ({ emoji: CONCERT_EMOJI, name: c.n, keepsake: concertDayLine(c, today) }))
