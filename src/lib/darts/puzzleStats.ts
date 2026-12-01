import { checkoutOfTheDay } from './checkout'

/**
 * The checkout puzzle's record (Hanna, 29 November): one mark per day she played the daily
 * puzzle. Kept on this device only (practice never counts). A missed day is simply gone: the
 * run restarts quietly, never a "you missed it".
 *
 * n = solved without a hint, h = solved with a hint, x = tried (or gave up) but not solved
 */
export type DayMark = 'n' | 'h' | 'x'
export type PuzzleLog = Record<string, DayMark>

export const logKey = 'hannas-reading-list:checkout-log'

export function readLog(): PuzzleLog {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(logKey) ?? '{}')
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as PuzzleLog) : {}
  } catch {
    return {}
  }
}

export function writeLog(log: PuzzleLog): void {
  try {
    localStorage.setItem(logKey, JSON.stringify(log))
  } catch {
    /* no storage: kept for now only */
  }
}

/** A day's mark with a new one: a solve is never undone, a no-hint solve never becomes "with a hint". */
export function marked(log: PuzzleLog, day: string, mark: DayMark): PuzzleLog {
  const was = log[day]
  if (was === 'n' || (was === 'h' && mark !== 'n') || (was === 'x' && mark === 'x')) return log
  return { ...log, [day]: mark }
}

const nextDay = (d: string) => new Date(Date.parse(`${d}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10)
const solvedMark = (m: DayMark | undefined) => m === 'n' || m === 'h'

export interface PuzzleStats {
  solved: number
  noHint: number
  /** solved days in a row, still going (today, or up to yesterday while today is open) */
  run: number
  bestRun: number
}

/**
 * `repaired`: days she repaired with a skip day (skip days, 30 November 2026). They keep the run
 * going between solved days, but only solved days count in it.
 */
export function puzzleStats(log: PuzzleLog, today: string, repaired?: ReadonlySet<string>): PuzzleStats {
  const days = Object.keys(log).filter((d) => solvedMark(log[d])).sort()
  const solved = new Set(days)
  const chain = [...new Set([...days, ...[...(repaired ?? [])].filter((d) => d <= today)])].sort()
  let bestRun = 0
  let cur = 0
  let prev = ''
  for (const d of chain) {
    if (!(prev && nextDay(prev) === d)) cur = 0
    if (solved.has(d)) cur++
    bestRun = Math.max(bestRun, cur)
    prev = d
  }
  const last = chain.at(-1)
  const alive = last === today || (last !== undefined && nextDay(last) === today)
  return {
    solved: days.length,
    noHint: days.filter((d) => log[d] === 'n').length,
    run: alive ? cur : 0,
    bestRun,
  }
}

const hash = (s: string) => {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

/**
 * The Bookworm plays the daily puzzle too (Hanna, 29 November): it solves it without hints or
 * misses it, a fair chance worked out from the day, harder numbers missed more often (about 9
 * in 10 for small numbers, about 4 in 10 for 170).
 */
export function bookwormOn(day: string): { solved: boolean; route: string } {
  const { score, route } = checkoutOfTheDay(day)
  const chance = 0.92 - (0.52 * (score - 2)) / 168
  return { solved: (hash(`bookworm-${day}`) % 1000) / 1000 < chance, route }
}

/** "Checkouts: you 12 – Bookworm 9": over the days she played the daily puzzle. */
export function headToHead(log: PuzzleLog): { you: number; worm: number } {
  const days = Object.keys(log)
  return { you: days.filter((d) => solvedMark(log[d])).length, worm: days.filter((d) => bookwormOn(d).solved).length }
}

/** The Calendar page's line for a day she played: "Checkout 121 · solved ✓" (null for other days). */
export function puzzleDayLine(log: PuzzleLog, day: string): string | null {
  const m = log[day]
  if (!m) return null
  const { score } = checkoutOfTheDay(day)
  return `Checkout ${score} · ${m === 'n' ? 'solved ✓' : m === 'h' ? 'solved with a hint ✓' : 'not solved'}`
}

/** The puzzle's rows for the year wrap-up's darts page: solved, best run, against The Bookworm. */
export function yearPuzzleRows(log: PuzzleLog, year: number): Array<[string, string]> {
  const y = String(year)
  const inYear: PuzzleLog = Object.fromEntries(Object.entries(log).filter(([d]) => d.startsWith(y)))
  if (!Object.keys(inYear).length) return []
  const s = puzzleStats(inYear, `${y}-12-31`)
  const h = headToHead(inYear)
  const rows: Array<[string, string]> = [['Checkout puzzles solved', String(s.solved)]]
  if (s.bestRun > 1) rows.push(['Best puzzle run', `${s.bestRun} days`])
  rows.push(['Checkouts vs The Bookworm', `${h.you} – ${h.worm}`])
  return rows
}

// ---- hints, step by step -------------------------------------------------------------------

const RING_WORDS: Record<string, string> = { T: 'a treble', D: 'a double', S: 'a single' }

/** One word for a dart label's kind: "a treble", "the bull", "the outer bull (25)". */
function kindOf(label: string): string {
  if (label === 'Bull') return 'the bull'
  if (label === '25') return 'the outer bull (25)'
  return RING_WORDS[/^[TD]/.test(label) ? label[0] : 'S']
}

/** "double 16", "the bull". */
function finishWords(label: string): string {
  return label === 'Bull' ? 'the bull' : `double ${label.slice(1)}`
}

/**
 * The hints for a way ("T20, T11, D14"): 1) "Start with a treble", 2) "Finish on double 14",
 * 3) the whole way. A one-dart finish has two steps.
 */
export function hintsFor(way: string): string[] {
  const darts = way.split(', ')
  const last = darts[darts.length - 1]
  if (darts.length === 1) return ['One dart does it.', `Finish on ${finishWords(last)}.`, `One way: ${way}`]
  return [`Start with ${kindOf(darts[0])}.`, `Finish on ${finishWords(last)}.`, `One way: ${way}`]
}

// ---- badges --------------------------------------------------------------------------------

export interface PuzzleBadge {
  id: string
  name: string
  /** what earns it */
  hint: string
  earned: (s: PuzzleStats) => boolean
}

/** The puzzle's badges (darts only, no coins). The 30-solved flight is in `rewards.ts`. */
export const PUZZLE_BADGES: readonly PuzzleBadge[] = [
  { id: 'first', name: 'First checkout', hint: 'Solve a puzzle', earned: (s) => s.solved >= 1 },
  { id: 'week', name: 'A week of checkouts', hint: 'Solve 7 days in a row', earned: (s) => s.bestRun >= 7 },
  { id: 'clean', name: 'No hints needed', hint: 'Solve 25 without a hint', earned: (s) => s.noHint >= 25 },
  { id: 'king', name: 'Checkout king', hint: 'Solve 100 puzzles', earned: (s) => s.solved >= 100 },
]

/** How many puzzles she has solved on this device (0 when there is no storage, or on the server). */
export function solvedCount(): number {
  if (typeof window === 'undefined') return 0
  return Object.values(readLog()).filter(solvedMark).length
}
