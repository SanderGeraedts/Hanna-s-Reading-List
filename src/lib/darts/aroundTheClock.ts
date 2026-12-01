import type { Book } from '../library'
import { thicknessPages } from '../listening'

/**
 * Around the clock (T-0151). Each finished book (never a sleep read, from the
 * kick-off day) moves her one number, 1 → 20 → bull; a book of 400+ pages
 * moves her two. The bull needs a series book. Then round again. Worked out
 * from her books, nothing saved (D-0116).
 */

export const BIG_BOOK = 400
/** The 21 stops of a round: 1–20, then the bull (25). */
export const CLOCK_STOPS = [...Array.from({ length: 20 }, (_, i) => i + 1), 25] as const

export interface ClockFinish {
  day: string
  pages: number
  series: boolean
}

export interface Clock {
  round: number
  /** stops hit in this round (0–20; the bull ends the round) */
  hit: number
  /** the next stop: 1–20, or 25 for the bull */
  next: number
  /** the last day a round was completed */
  completedOn?: string
}

/** Where she stands after these finishes (oldest first). */
export function aroundTheClock(finishes: readonly ClockFinish[]): Clock {
  let round = 1
  let hit = 0
  let completedOn: string | undefined
  for (const f of finishes) {
    let moves = f.pages >= BIG_BOOK ? 2 : 1
    while (moves > 0) {
      if (hit === 20) {
        if (!f.series) break
        round += 1
        hit = 0
        completedOn = f.day
        break // a round ends on the bull; a spare move is not carried
      }
      hit += 1
      moves -= 1
    }
  }
  return { round, hit, next: CLOCK_STOPS[hit], completedOn }
}

/** Her finishes for the clock: from `from`, not sleep reads, oldest first. */
export function clockFinishes(books: readonly Book[], sleep: ReadonlySet<string>, inSeries: (b: Book) => boolean, from: string): ClockFinish[] {
  const out: Array<ClockFinish & { key: string }> = []
  for (const b of books) {
    if (sleep.has(b.id)) continue
    for (const day of b.finished ?? []) {
      if (day >= from) out.push({ day, pages: thicknessPages(b) ?? 0, series: inSeries(b), key: `${day}|${b.id}` })
    }
  }
  return out.sort((a, b) => (a.key < b.key ? -1 : 1)).map(({ key: _k, ...f }) => f)
}

/** "Round 2: 1 to 6 hit, next 7" for a screen reader. */
export function clockLabel(c: Clock): string {
  const next = c.next === 25 ? 'the bull' : String(c.next)
  return c.hit === 0 ? `Round ${c.round}: nothing hit yet, next ${next}` : `Round ${c.round}: 1 to ${c.hit} hit, next ${next}`
}
