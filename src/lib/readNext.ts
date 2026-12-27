import type { Book } from './library'
import { localDay, sortBooks, timesRead } from './library'
import { detectSeries } from './series'
import { sleepReadIds } from './sleepSeries'
import { notOutYet } from './upcoming'
import { isSomeday } from './someday'

/**
 * The books Hanna could read next (#58): ones she wants to read and has never
 * finished (no re-reads), that are out already, and that are either a
 * standalone or have every book before them in their series read: never
 * book 3 before book 2. Strict (her rule for Make a wish): a book that isn't
 * on the shelf counts as not read, by the series number, so a lone "Book 3"
 * isn't offered either. A series she is in the middle of (the next book is
 * being read or paused) has nothing to offer. Sleep reads are never offered
 * (D-0025): every suggestion from her pile comes from this list. Books on Someday are never
 * offered (D-0133): they wait on their own shelf.
 */
export function readNextChoices(books: Book[], today = localDay()): Book[] {
  return startable(books, today).filter((b) => !isSomeday(b))
}

/**
 * The Someday books she could start, by the same rules (never book 3 before book 2), without
 * the ones she let go: the Someday tournament picks from these (D-0133).
 */
export function somedayChoices(books: Book[], today = localDay()): Book[] {
  return startable(books, today).filter((b) => isSomeday(b) && !b.someday?.letGo)
}

function startable(books: Book[], today: string): Book[] {
  const series = detectSeries(books)
  const keyOf = (name: string) => name.toLowerCase().replace(/[\s…]+/g, ' ').trim()
  const bySeries = new Map<string, Book[]>()
  for (const b of books) {
    const info = series.get(b.id)
    if (info) bySeries.set(keyOf(info.name), [...(bySeries.get(keyOf(info.name)) ?? []), b])
  }
  const blocked = (b: Book) => {
    const info = series.get(b.id)
    if (!info) return false // a standalone
    const siblings = bySeries.get(keyOf(info.name))!.filter((s) => s.id !== b.id)
    const index = info.index
    if (index !== undefined) {
      const at = (s: Book) => series.get(s.id)?.index
      // every whole number before it must be read; one that isn't on the shelf counts as unread
      for (let k = 1; k < Math.ceil(index); k++) {
        if (!siblings.some((s) => at(s) === k && read(s))) return true
      }
      // and every book on the shelf numbered before it (a 1.5 novella too)
      return siblings.some((s) => at(s) !== undefined && at(s)! < index && !read(s))
    }
    // no number: the books of the series before it (by year) must be read
    for (const s of sortBooks([b, ...siblings], 'series')) {
      if (s.id === b.id) return false
      if (!read(s)) return true
    }
    return false
  }
  // never a sleep read, ticked itself or through its series (D-0025)
  const sleep = sleepReadIds(books)
  return books.filter((b) => b.status === 'want' && !read(b) && !sleep.has(b.id) && !notOutYet(b, today) && !blocked(b))
}

const read = (b: Book) => b.status === 'read' || timesRead(b) > 0

/** One of the choices at random, not the one just shown when there are others. */
export function pickReadNext(choices: Book[], lastId?: string | null, random = Math.random): Book | undefined {
  const pool = choices.length > 1 ? choices.filter((b) => b.id !== lastId) : choices
  return pool[Math.floor(random() * pool.length)]
}

// ---- the smarter 🎲 (Hanna, 27 December 2026) ------------------------------------------------

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const DAY_MS = 86_400_000
const norm = (s: string) => s.toLowerCase().replace(/[\s…]+/g, ' ').trim()

export interface NextChance {
  /** 1 for every book, more for the ones that fit her better */
  weight: number
  /** the one short line that says why, for the strongest reason; none when nothing stands out */
  why?: string
}

/**
 * How likely each choice is to come up on 🎲 (Hanna, 27 December 2026): every book keeps a
 * chance, and a book gets a bigger one when it is the next in a series she has started, is by the
 * author of (or shares genres and tropes with) a book she gave 4 stars or more, is in her Up next
 * (the biggest push, she chose those herself), or has waited half a year or longer. The line under
 * the pick names the strongest reason.
 */
export function nextChances(books: Book[], choices: Book[], today = localDay()): Map<string, NextChance> {
  const series = detectSeries(books)
  const startedSeries = new Set<string>()
  for (const b of books) {
    const info = series.get(b.id)
    if (info && (read(b) || b.status === 'reading')) startedSeries.add(norm(info.name))
  }
  const loved = books.filter((b) => read(b) && (b.rating ?? 0) >= 4).sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || a.title.localeCompare(b.title))
  const todayMs = Date.UTC(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1, Number(today.slice(8, 10)))
  const stars = (b: Book) => `${b.rating} ${b.rating === 1 ? 'star' : 'stars'}`
  const out = new Map<string, NextChance>()
  for (const b of choices) {
    // [push, line], strongest first on a tie: the series, a loved book, Up next, the wait
    const reasons: Array<[number, string]> = []
    const info = series.get(b.id)
    if (info && startedSeries.has(norm(info.name))) reasons.push([2, `Next in ${info.name}`])
    const authors = new Set(b.authors.map(norm))
    const sameAuthor = loved.find((l) => l.authors.some((a) => authors.has(norm(a))))
    if (sameAuthor) reasons.push([1.5, `By ${sameAuthor.authors[0]}, like ${sameAuthor.title}, which you gave ${stars(sameAuthor)}`])
    else {
      const tags = new Set([...(b.genres ?? []), ...(b.tropes ?? [])].map(norm))
      const alike = tags.size ? loved.find((l) => [...(l.genres ?? []), ...(l.tropes ?? [])].filter((t) => tags.has(norm(t))).length >= 2) : undefined
      if (alike) reasons.push([1, `Like ${alike.title}, which you gave ${stars(alike)}`])
    }
    if (typeof b.upNext === 'number') reasons.push([2, 'In your Up next'])
    const months = b.addedAt > 0 ? (todayMs - b.addedAt) / (30 * DAY_MS) : 0
    if (months >= 6) {
      const d = new Date(b.addedAt)
      const when = d.getUTCFullYear() === Number(today.slice(0, 4)) ? MONTH_NAMES[d.getUTCMonth()] : `${MONTH_NAMES[d.getUTCMonth()]} ${d.getUTCFullYear()}`
      reasons.push([Math.min(2, months / 6), `Waiting since ${when}`])
    }
    const weight = 1 + reasons.reduce((s, [w]) => s + w, 0)
    const top = reasons.reduce<[number, string] | undefined>((best, r) => (!best || r[0] > best[0] ? r : best), undefined)
    out.set(b.id, { weight, ...(top && { why: top[1] }) })
  }
  return out
}

/** One of the choices by those chances, not the one just shown when there are others. */
export function pickReadNextSmart(
  choices: Book[],
  chances: Map<string, NextChance>,
  lastId?: string | null,
  random = Math.random,
): Book | undefined {
  const pool = choices.length > 1 ? choices.filter((b) => b.id !== lastId) : choices
  const total = pool.reduce((s, b) => s + (chances.get(b.id)?.weight ?? 1), 0)
  let at = random() * total
  for (const b of pool) {
    at -= chances.get(b.id)?.weight ?? 1
    if (at < 0) return b
  }
  return pool.at(-1)
}
