/**
 * Easy, normal or hard per 501 match (T-0207, Hanna 13 December 2026). Before each match she may
 * choose how strong The Bookworm reads: easy × 0.8, hard × 1.2 (on top of its factor), normal as
 * it always was. Only on the match's first day; after that the choice is locked, and a match she
 * never answered is normal. Matches played before this change have no choice: normal.
 *
 * The 501 is worked out again from her pages every time (D-0116), so every past choice is kept.
 * They live in the account's `games` field under `lv` (D-0136, `gamesRoom.ts`), compactly: one
 * character per match from the first one she answered (`s`), `.` unanswered, `n`, `e` or `h`.
 * A match takes at least 9 legs on 9 days, so that is at most ~41 characters a year.
 *
 * Merging two copies (two devices): every match either copy answered is kept; when both answered
 * the same match differently (only possible on its first day), the copy changed last (`a`) wins.
 */

export type Level = 'e' | 'n' | 'h'

export interface MatchLevels {
  /** when this copy last changed (ms) */
  a: number
  /** the match number of the first character */
  s: number
  /** one character per match from `s`: `.` unanswered, `n` normal, `e` easy, `h` hard */
  x: string
}

/** at most this many matches kept (decades of matches); the oldest go first */
export const LEVELS_MAX = 1200

export const EASY = 0.8
export const HARD = 1.2

/** The Bookworm's day is multiplied by this in a match of `level`. */
export const levelFactor = (level: Level | undefined) => (level === 'e' ? EASY : level === 'h' ? HARD : 1)

export const LEVEL_NAME: Record<Level, string> = { e: 'Easy', n: 'Normal', h: 'Hard' }

/** A saved copy made safe, or undefined. */
export function cleanLevels(raw: unknown): MatchLevels | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const r = raw as Record<string, unknown>
  if (!Number.isSafeInteger(r.a) || (r.a as number) < 0) return undefined
  if (!Number.isSafeInteger(r.s) || (r.s as number) < 1) return undefined
  if (typeof r.x !== 'string' || !/^[.neh]+$/.test(r.x)) return undefined
  return tidy({ a: r.a as number, s: r.s as number, x: r.x })
}

/** no leading or trailing `.`, at most LEVELS_MAX characters; undefined when nothing is answered */
function tidy(l: MatchLevels): MatchLevels | undefined {
  let { s, x } = l
  const lead = x.length - x.replace(/^\.+/, '').length
  s += lead
  x = x.slice(lead).replace(/\.+$/, '')
  if (!x) return undefined
  if (x.length > LEVELS_MAX) {
    const cut = x.length - LEVELS_MAX
    return tidy({ a: l.a, s: s + cut, x: x.slice(cut) })
  }
  return { a: l.a, s, x }
}

/** Her answer for match `n`, or undefined when she didn't answer. */
export function levelOf(l: MatchLevels | undefined, n: number): Level | undefined {
  if (!l) return undefined
  const c = l.x[n - l.s]
  return c === 'e' || c === 'n' || c === 'h' ? c : undefined
}

/** The level that plays: easy or hard, otherwise undefined (normal). */
export const playedLevel = (l: MatchLevels | undefined, n: number): 'e' | 'h' | undefined => {
  const c = levelOf(l, n)
  return c === 'e' || c === 'h' ? c : undefined
}

/** May she still change match `start`'s level today? Only on the match's first day. */
export const canChoose = (start: string, today: string) => start === today

/**
 * Her answer for match `n` (started `start`) saved, at `at` ms. After the match's first day (or
 * before it starts) nothing changes: the copy comes back as it was.
 */
export function setLevel(l: MatchLevels | undefined, n: number, level: Level, o: { start: string; today: string; at: number }): MatchLevels | undefined {
  if (!canChoose(o.start, o.today) || !Number.isSafeInteger(n) || n < 1) return l
  if (levelOf(l, n) === level) return l
  const s = l ? Math.min(l.s, n) : n
  const end = Math.max(l ? l.s + l.x.length - 1 : n, n)
  const chars = Array.from({ length: end - s + 1 }, (_, i) => levelOf(l, s + i) ?? '.')
  chars[n - s] = level
  return tidy({ a: Math.max(o.at, (l?.a ?? 0) + 1), s, x: chars.join('') })
}

/** Two copies merged: every answered match kept; a match both answered differently takes the newer copy's. */
export function mergeLevels(p: MatchLevels | undefined, q: MatchLevels | undefined): MatchLevels | undefined {
  if (!p) return q
  if (!q) return p
  const [older, newer] = p.a > q.a ? [q, p] : [p, q]
  const s = Math.min(p.s, q.s)
  const end = Math.max(p.s + p.x.length, q.s + q.x.length) - 1
  const chars = Array.from({ length: end - s + 1 }, (_, i) => levelOf(newer, s + i) ?? levelOf(older, s + i) ?? '.')
  return tidy({ a: newer.a, s, x: chars.join('') })
}

/** play501's `level` option from the darts settings held in memory (`Darts.x`). */
export const levelsOf = (d: { x?: MatchLevels } | undefined) => (n: number) => playedLevel(d?.x, n)

/** The darts settings with her match levels laid on in memory (never saved in the extras entry). */
export function withLevels<D extends { x?: MatchLevels }>(d: D, l: MatchLevels | undefined): D {
  if (sameLevels(d.x, l)) return d
  const out = { ...d }
  if (l) out.x = l
  else delete out.x
  return out
}

export const sameLevels =(p: MatchLevels | undefined, q: MatchLevels | undefined) => JSON.stringify(p ?? null) === JSON.stringify(q ?? null)
