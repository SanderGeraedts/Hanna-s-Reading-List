import type { Book } from './library'
import { byteSize } from './extras'
import { pagesRead, pileOnDay, pileProgress } from './moreGoals'
import { allSeries, splitCompleted } from './seriesPage'
import { sleepReadIds } from './sleepSeries'

/**
 * 🔮 Predict your year (Hanna, grilled 24 December 2026, T-0253): four guesses made 1–14 January
 * (sleep reads, the month with the most pages, series finished, the pile on 31 December), sealed
 * all year except one sneak peek on 1 July, and revealed next to the real results in the year story
 * on 31 December. Just for fun: no points, no badge.
 *
 * Saved under `guess` in the `games` field (D-0136), also kept on the device; per year the copy with
 * the newer `at` wins.
 */

export const GUESS_KEYS = ['s', 'm', 'f', 'p'] as const
export type GuessKey = (typeof GUESS_KEYS)[number]

export interface YearGuess {
  /** sleep reads finished; null = skipped */
  s?: number | null
  /** the month (1–12) with the most pages; null = skipped */
  m?: number | null
  /** series finished; null = skipped */
  f?: number | null
  /** the pile on 31 December; null = skipped */
  p?: number | null
  /** when she sealed them (ms) */
  sealed?: number
  /** the day she sealed them, yyyy-mm-dd */
  made?: string
  /** when she put the sneak peek back in the envelope (ms) */
  peek?: number
  at: number
}

/** year → that year's guesses */
export type Guesses = Record<string, YearGuess>

/** seven years (ten before T-0258 needed room for the sleep reads of the month) */
export const GUESS_YEARS_KEPT = 7
/** seven years at their very most are about 0.85 kB (the budget is still ten years' 1.4 kB) */
export const GUESS_BUDGET = 1400
export const MAX_GUESS = 999

export const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const
export const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] as const

export const GUESS_LABELS: Record<GuessKey, string> = {
  s: 'Sleep reads',
  m: 'Best month',
  f: 'Series finished',
  p: 'Pile on 31 Dec',
}

const isMs = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x > 0
const isYear = (k: string) => /^\d{4}$/.test(k) && +k > 2000 && +k < 3000

function cleanValue(key: GuessKey, x: unknown): number | null | undefined {
  if (x === null) return null
  if (typeof x !== 'number' || !Number.isInteger(x)) return undefined
  if (key === 'm') return x >= 1 && x <= 12 ? x : undefined
  return x >= 0 && x <= MAX_GUESS ? x : undefined
}

/** One year's guesses made safe, or undefined when nothing usable is left. */
export function cleanYearGuess(raw: unknown): YearGuess | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const r = raw as Record<string, unknown>
  if (!isMs(r.at)) return undefined
  const out: YearGuess = { at: r.at }
  for (const k of GUESS_KEYS) {
    const v = cleanValue(k, r[k])
    if (v !== undefined) out[k] = v
  }
  if (isMs(r.sealed)) out.sealed = r.sealed
  if (typeof r.made === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.made)) out.made = r.made
  if (isMs(r.peek)) out.peek = r.peek
  return out
}

/** Every year's guesses made safe: bad values dropped, the last seven years kept. */
export function cleanGuesses(raw: unknown): Guesses | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const years = Object.keys(raw)
    .filter(isYear)
    .sort()
    .slice(-GUESS_YEARS_KEPT)
  const out: Guesses = {}
  for (const y of years) {
    const g = cleanYearGuess((raw as Record<string, unknown>)[y])
    if (g) out[y] = g
  }
  return Object.keys(out).length ? out : undefined
}

/** Two copies merged: per year the one with the newer `at` wins (a tie: the first). */
export function mergeGuesses(a: Guesses | undefined, b: Guesses | undefined): Guesses | undefined {
  if (!a) return cleanGuesses(b)
  if (!b) return cleanGuesses(a)
  const out: Guesses = { ...a }
  for (const [y, g] of Object.entries(b)) if (!out[y] || g.at > out[y].at) out[y] = g
  return cleanGuesses(out)
}

export const guessBytes = (g: Guesses | undefined) => (g ? byteSize(g) : 0)

/* ---- the card ------------------------------------------------------------------------------- */

/** The January card's year: 1–14 January, until sealed. */
export function guessCardYear(guesses: Guesses | undefined, today: string): number | null {
  const year = Number(today.slice(0, 4))
  if (today.slice(5, 7) !== '01' || Number(today.slice(8, 10)) > 14) return null
  return guesses?.[year]?.sealed ? null : year
}

/** The step she is on: the first guess not yet made or skipped (4 = all done, the check screen). */
export function guessStep(g: YearGuess | undefined): number {
  const i = GUESS_KEYS.findIndex((k) => g?.[k] === undefined)
  return i < 0 ? GUESS_KEYS.length : i
}

/** Whether a sealed year has at least one guess (not all four skipped). */
export const hasGuesses = (g: YearGuess | undefined) => !!g && GUESS_KEYS.some((k) => typeof g[k] === 'number')

/** The 1 July sneak peek: a sealed year with a guess, in July, until she put it back. */
export const peekDue = (g: YearGuess | undefined, year: number, today: string) =>
  !!g?.sealed && !g.peek && hasGuesses(g) && today >= `${year}-07-01` && today <= `${year}-07-31`

/** The reveal in the year story: from 31 December on, for a sealed year with a guess. */
export const revealDue = (g: YearGuess | undefined, year: number, today: string) => !!g?.sealed && hasGuesses(g) && today >= `${year}-12-31`

/* ---- what counts ---------------------------------------------------------------------------- */

export interface YearReal {
  /** sleep reads finished (every finish day, relistens too) */
  s: number
  /** the month(s) with the most pages (a tie: each of them), empty without pages */
  m: number[]
  /** pages in the best month */
  mPages: number
  /** series completed (the last book finished that year) */
  f: number
  /** books on the pile, sleep reads left out */
  p: number
}

/** The year's results up to `today` (the whole year once it is over). */
export function yearReal(books: Book[], year: number, today: string): YearReal {
  const y = String(year)
  const upTo = (d: string) => d.startsWith(`${y}-`) && d <= today
  const sleep = sleepReadIds(books)
  let s = 0
  for (const b of books) if (sleep.has(b.id)) for (const d of b.finished ?? []) if (upTo(d)) s++
  const perMonth = MONTHS_SHORT.map((_, i) => {
    const ym = `${y}-${String(i + 1).padStart(2, '0')}-`
    return pagesRead(books, (d) => d.startsWith(ym) && d <= today)
  })
  const mPages = Math.max(...perMonth)
  const m = mPages > 0 ? perMonth.flatMap((n, i) => (n === mPages ? [i + 1] : [])) : []
  const f = splitCompleted(allSeries(books)).completed.filter((r) => upTo(r.lastRead)).length
  const p = today.startsWith(`${y}-`) ? pileProgress(books, year, today).now : pileOnDay(books, `${year + 1}-01-01`)
  return { s, m, mPages, f, p }
}

/* ---- the verdict ---------------------------------------------------------------------------- */

export type Verdict = 'spot' | 'close' | 'far'

export const VERDICT_WORDS: Record<Verdict, { text: string; emoji: string }> = {
  spot: { text: 'Spot on!', emoji: '🎯' },
  close: { text: 'Close', emoji: '👌' },
  far: { text: 'Not even close', emoji: '🙈' },
}

/**
 * How close a guess came. Numbers: equal is spot on; within max(2, 20 % of the real number,
 * rounded) is close (the pile: max(2, 10 %)). The month: one of the best months is spot on, a month
 * either side close (the same year, so December and January are not neighbours).
 */
export function verdict(key: GuessKey, guess: number, real: number | readonly number[]): Verdict {
  if (key === 'm') {
    const months = typeof real === 'number' ? [real] : real
    if (months.includes(guess)) return 'spot'
    return months.some((m) => Math.abs(m - guess) === 1) ? 'close' : 'far'
  }
  const r = typeof real === 'number' ? real : (real[0] ?? 0)
  if (guess === r) return 'spot'
  const tol = Math.max(2, Math.round(r * (key === 'p' ? 0.1 : 0.2)))
  return Math.abs(guess - r) <= tol ? 'close' : 'far'
}

export const monthNames = (months: readonly number[], long = true) =>
  months.length ? months.map((m) => (long ? MONTHS_LONG : MONTHS_SHORT)[m - 1]).join(' and ') : 'none yet'

export interface RevealRow {
  key: GuessKey
  label: string
  guessed: string
  real: string
  verdict: Verdict
  /** the whole row as one sentence, for a screen reader */
  sentence: string
}

const num = (n: number) => n.toLocaleString('en-GB')

/** One row per guess she made (skipped ones left out). */
export function revealRows(g: YearGuess, real: YearReal): RevealRow[] {
  const rows: RevealRow[] = []
  for (const key of GUESS_KEYS) {
    const v = g[key]
    if (typeof v !== 'number') continue
    const guessed = key === 'm' ? MONTHS_LONG[v - 1] : num(v)
    const realText = key === 'm' ? (real.m.length ? monthNames(real.m) : 'no pages read') : num(real[key])
    const vd = verdict(key, v, key === 'm' ? real.m : real[key])
    const label = GUESS_LABELS[key]
    rows.push({ key, label, guessed, real: realText, verdict: vd, sentence: `${label}: you guessed ${guessed}, it was ${realText}. ${VERDICT_WORDS[vd].text.replace('!', '')}.` })
  }
  return rows
}

/** The line under the rows, by how many were spot on. */
export function revealLine(rows: readonly RevealRow[]): string {
  const spot = rows.filter((r) => r.verdict === 'spot').length
  if (rows.length > 0 && spot === rows.length) return 'You knew all along!'
  return spot > 0 ? 'Good guessing!' : "Next year's a new guess!"
}

/** The sneak peek's rows: the guess next to the year so far, without a verdict. */
export function peekRows(g: YearGuess, real: YearReal): string[] {
  const rows: string[] = []
  for (const key of GUESS_KEYS) {
    const v = g[key]
    if (typeof v !== 'number') continue
    const label = GUESS_LABELS[key]
    if (key === 'm') rows.push(`${label} · you guessed ${MONTHS_LONG[v - 1]} · best so far ${real.m.length ? `${monthNames(real.m)} (${num(real.mPages)} pages)` : 'none yet'}`)
    else if (key === 'p') rows.push(`${label} · you guessed ${num(v)} · pile now ${num(real.p)}`)
    else rows.push(`${label} · you guessed ${num(v)} · so far ${num(real[key])}`)
  }
  return rows
}

/** "Guessed so far: Sleep reads 25 · Best month March" (skipped ones not listed), or null. */
export function guessedSoFar(g: YearGuess | undefined): string | null {
  const parts = GUESS_KEYS.flatMap((k) => {
    const v = g?.[k]
    return typeof v === 'number' ? [`${GUESS_LABELS[k]} ${k === 'm' ? MONTHS_LONG[v - 1] : num(v)}`] : []
  })
  return parts.length ? `Guessed so far: ${parts.join(' · ')}` : null
}

/** The made-up sealed guesses the July and December previews lend (dev server only). */
export const demoGuess = (year: number): YearGuess => ({ s: 25, m: 3, f: 5, p: 40, sealed: Date.UTC(year, 0, 3, 10), made: `${year}-01-03`, at: Date.UTC(year, 0, 3, 10) })
