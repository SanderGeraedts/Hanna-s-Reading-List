import type { Book } from './library'
import { localDay } from './library'
import { finishAnswered } from './finishCard'
import { lastFinish } from './ratingAsk'
import { somedayChoices } from './readNext'
import { isSleepRead } from './sleepSeries'
import { SOMEDAY_FROM } from './someday'
import { nextInSeries } from './upNext'

/**
 * The mini tournament after a finish (Hanna, 2 December 2026, D-0133): once she has rated (or
 * skipped) her latest finish, Waiting for you offers four Someday books in the calm pile
 * tournament; the winner joins the pile (free; a full pile asks which book makes room, D-0138). "Not now" skips it, and it asks again at
 * her next finish. When the finish moved the next book of its series from Someday to the pile, it
 * isn't offered for that finish. This device remembers which finish it was answered for.
 */

/** How many books play. */
export const MINI_SIZE = 4
/** A finish older than this many days doesn't bring a tournament any more. */
export const MINI_WITHIN_DAYS = 14
/** This device's answer: the finish (`partyKey`-like "id:day") the tournament was played or skipped for. */
export const MINI_KEY = 'hannas-reading-list:someday-mini'

const dayNumber = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 86_400_000

export interface MiniFinish {
  /** "id:day", what the answer is remembered by */
  key: string
  book: Book
  day: string
}

/** Her latest finish since the Someday shelf began (not a sleep read), once its rating is answered. */
export function latestFinish(books: Book[], today = localDay()): MiniFinish | undefined {
  let best: MiniFinish | undefined
  for (const book of books) {
    if (book.wish || book.status !== 'read') continue
    const day = lastFinish(book)
    if (!day || day < SOMEDAY_FROM || day > today || dayNumber(today) - dayNumber(day) > MINI_WITHIN_DAYS) continue
    if (!best || day > best.day || (day === best.day && (book.editedAt ?? 0) > (best.book.editedAt ?? 0))) best = { key: `${book.id}:${day}`, book, day }
  }
  if (!best) return undefined
  // its finish card is answered: saved, skipped, or nothing left to ask
  if (!finishAnswered(best.book)) return undefined
  if (isSleepRead(best.book, books)) return undefined
  return best
}

/** The finish moved the next book of its series from Someday to the pile: no tournament for it. */
export function seriesMoved(books: Book[], finish: MiniFinish): boolean {
  const next = nextInSeries(books, finish.book)
  return !!next && next.pileFrom === finish.day
}

/** The finish a mini tournament is waiting for, or undefined (answered, none, too few books). */
export function miniTournamentDue(books: Book[], answered: string | null, today = localDay()): MiniFinish | undefined {
  const finish = latestFinish(books, today)
  if (!finish || finish.key === answered) return undefined
  if (seriesMoved(books, finish)) return undefined
  if (somedayChoices(books, today).length < 2) return undefined
  return finish
}

/** This device's answer, read safely. */
export function readMiniAnswer(): string | null {
  try {
    return localStorage.getItem(MINI_KEY)
  } catch {
    return null
  }
}

export function writeMiniAnswer(key: string) {
  try {
    localStorage.setItem(MINI_KEY, key)
  } catch {
    /* storage blocked: it holds for this visit */
  }
}
