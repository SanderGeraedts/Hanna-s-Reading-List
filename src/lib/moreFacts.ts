import type { Book } from './library'
import { shelfBooks } from './wishlist'

/**
 * "Tap it to see another" (Hanna, 29 November 2026; built 2 December): besides the fact of the
 * day, which stays one a day with its own rules (facts.ts: a new one each reading day, darts days,
 * "You’ve seen every … fact!"), tapping the fact shows more, all four kinds mixed:
 *
 * - about her reading ("A year ago today you finished …"), worked out from her shelf;
 * - about her books and their authors: from her books themselves, and from Open Library (free,
 *   no key; fetched only when she taps, and left out quietly when it doesn't answer);
 * - book-world trivia, from the app's own list of book facts;
 * - darts facts, on darts days only, from the ones she has already unlocked.
 *
 * Tapping never moves her facts on: what she has unlocked, and the "seen every" lines, stay as they are.
 */

export type MoreFactKind = 'reading' | 'books' | 'trivia' | 'darts'

export interface MoreFact {
  kind: MoreFactKind
  text: string
}

/** The small label above a tapped fact. */
export const MORE_FACT_LABEL: Record<MoreFactKind, { icon: string; label: string }> = {
  reading: { icon: '📖', label: 'About your reading' },
  books: { icon: '✍️', label: 'About your books' },
  trivia: { icon: '📚', label: 'Book world' },
  darts: { icon: '🎯', label: 'Darts fact' },
}

/** A number that goes up by one every day (yyyy-mm-dd): where the day's taps start. */
export function daySeed(day: string): number {
  const ms = Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10)))
  return Number.isFinite(ms) ? Math.floor(ms / 86_400_000) : 0
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const yearsAgo = (n: number) => (n === 1 ? 'A year ago today' : `${n} years ago today`)
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const finishes = (b: Book) => b.finished ?? []
const authorOf = (b: Book) => b.authors?.[0]?.trim() ?? ''

/** "A year ago today you finished …": what she finished or started on this day in an earlier year. */
export function onThisDayFacts(library: Book[] | null | undefined, today: string): string[] {
  const md = today.slice(5)
  const year = Number(today.slice(0, 4))
  const out: string[] = []
  for (const b of shelfBooks(library ?? [])) {
    for (const d of finishes(b)) if (d.slice(5) === md && d < today) out.push(`${yearsAgo(year - Number(d.slice(0, 4)))} you finished ${b.title}.`)
    for (const d of b.started ?? []) if (d.slice(5) === md && d < today) out.push(`${yearsAgo(year - Number(d.slice(0, 4)))} you started ${b.title}.`)
  }
  return [...new Set(out)]
}

/** Other facts about her own reading, up to `today` (yyyy-mm-dd). */
export function readingFacts(library: Book[] | null | undefined, today: string): string[] {
  const books = shelfBooks(library ?? [])
  const year = Number(today.slice(0, 4))
  const out: string[] = []

  const finishedThisYear = books.filter((b) => finishes(b).some((d) => d.startsWith(`${year}-`) && d <= today)).length
  if (finishedThisYear > 0) out.push(`So far in ${year} you have finished ${plural(finishedThisYear, 'book')}.`)

  const finishedThisMonth = books.filter((b) => finishes(b).some((d) => d.slice(0, 7) === today.slice(0, 7) && d <= today)).length
  if (finishedThisMonth > 0) out.push(`This ${MONTHS[Number(today.slice(5, 7)) - 1]} you have finished ${plural(finishedThisMonth, 'book')} already.`)

  const read = books.filter((b) => finishes(b).length > 0)
  const longest = read.filter((b) => (b.pages ?? 0) > 0).sort((x, y) => (y.pages ?? 0) - (x.pages ?? 0) || x.title.localeCompare(y.title))[0]
  if (longest) out.push(`The longest book you have finished is ${longest.title}, at ${longest.pages} pages.`)

  const byAuthor = new Map<string, number>()
  for (const b of read) if (authorOf(b)) byAuthor.set(authorOf(b), (byAuthor.get(authorOf(b)) ?? 0) + 1)
  const ranked = [...byAuthor].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]))
  if (ranked[0] && ranked[0][1] >= 2 && (ranked[1]?.[1] ?? 0) < ranked[0][1])
    out.push(`You have finished ${ranked[0][1]} books by ${ranked[0][0]}, more than by any other author.`)
  if (byAuthor.size >= 2) out.push(`You have finished books by ${byAuthor.size} different authors.`)

  const again = read.filter((b) => finishes(b).length >= 2).sort((x, y) => finishes(y).length - finishes(x).length || x.title.localeCompare(y.title))[0]
  if (again) out.push(`You have read ${again.title} ${finishes(again).length === 2 ? 'twice' : `${finishes(again).length} times`}.`)

  const days = new Set<string>()
  for (const b of books) for (const [d, amount] of Object.entries(b.readingLog ?? {})) if (amount > 0 && d <= today) days.add(d)
  if (days.size > 0) out.push(`You have read on ${plural(days.size, 'day')} so far, and every one of them counts.`)

  return [...new Set(out)]
}

/** Facts about her books themselves (no internet needed): how old they are, where they are set. */
export function shelfBookFacts(library: Book[] | null | undefined, today: string): string[] {
  const books = shelfBooks(library ?? [])
  const year = Number(today.slice(0, 4))
  const out: string[] = []
  const dated = books.filter((b) => b.year && b.year > 0 && b.year <= year)
  const oldest = [...dated].sort((x, y) => x.year! - y.year! || x.title.localeCompare(y.title))[0]
  if (oldest && year - oldest.year! >= 2) out.push(`The oldest book on your shelf is ${oldest.title}, first published in ${oldest.year}: ${year - oldest.year!} years ago.`)
  for (const b of [...dated].sort((x, y) => x.title.localeCompare(y.title))) {
    if (b === oldest) continue
    const age = year - b.year!
    if (age >= 2 && b.status !== 'want') out.push(`${b.title} first came out in ${b.year}, ${age} years ago.`)
  }
  for (const b of books) {
    const place = b.places?.[0]?.replace(/\s*\(.*\)\s*$/, '').trim()
    if (place) out.push(`${b.title} is set in ${place}.`)
  }
  return [...new Set(out)]
}

/** What Open Library says about one author: the server function's answer (src/server/openLibrary.ts). */
export interface AuthorInfo {
  name: string
  birthDate?: string
  deathDate?: string
  topWork?: string
  workCount?: number
}

const when = (date: string) => (/^\d{3,4}$/.test(date.trim()) ? `in ${date.trim()}` : `on ${date.trim()}`)

/** Facts about one of her authors from Open Library. Nothing when there is nothing sure to say. */
export function authorFacts(info: AuthorInfo | null | undefined, library: Book[] | null | undefined): string[] {
  const name = info?.name?.trim()
  if (!info || !name) return []
  const out: string[] = []
  if (info.birthDate && info.deathDate) out.push(`${name} was born ${when(info.birthDate)} and died ${when(info.deathDate)}.`)
  else if (info.birthDate) out.push(`${name} was born ${when(info.birthDate)}.`)
  if (info.workCount && info.workCount > 1) out.push(`Open Library knows ${info.workCount} works by ${name}.`)
  const top = info.topWork?.trim()
  if (top) {
    const hers = shelfBooks(library ?? []).some((b) => b.title.trim().toLowerCase() === top.toLowerCase())
    out.push(hers ? `${top}, on your shelf, is ${name}’s best-known book on Open Library.` : `${name}’s best-known book on Open Library is ${top}.`)
  }
  return out
}

/** Her authors, the ones she has read most first; the author to ask Open Library about changes with the day. */
export function authorOfTheDay(library: Book[] | null | undefined, seed: number): string | null {
  const count = new Map<string, number>()
  for (const b of shelfBooks(library ?? [])) if (authorOf(b) && b.status !== 'want') count.set(authorOf(b), (count.get(authorOf(b)) ?? 0) + 1)
  const names = [...count].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])).map(([n]) => n)
  return names.length ? names[((seed % names.length) + names.length) % names.length] : null
}

/** Open Library's answer to an author search (search/authors.json), as much as we read of it. */
export interface AuthorSearch {
  docs?: Array<{ name?: unknown; birth_date?: unknown; death_date?: unknown; top_work?: unknown; work_count?: unknown }>
}

/** Open Library's answer, kept only when it is the same author and only the fields we trust. */
export function toAuthorInfo(name: string, json: AuthorSearch | null | undefined): AuthorInfo | null {
  const doc = json?.docs?.[0]
  if (!doc || typeof doc.name !== 'string' || !sameAuthor(name, doc.name)) return null
  const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 80) : undefined)
  return {
    name,
    birthDate: text(doc.birth_date),
    deathDate: text(doc.death_date),
    topWork: text(doc.top_work),
    workCount: typeof doc.work_count === 'number' && doc.work_count > 0 ? doc.work_count : undefined,
  }
}

/** Open Library's name for an author is the same person when every part of her name is in it. */
export function sameAuthor(hers: string, theirs: string): boolean {
  const words = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z]+/).filter((w) => w.length > 1)
  const t = new Set(words(theirs))
  const h = words(hers)
  return h.length > 0 && h.every((w) => t.has(w))
}

/**
 * The facts to tap through: the kinds take turns (reading, books, trivia, darts on darts days),
 * each starting at a place that changes with the day, so tomorrow's taps start somewhere new. A
 * kind with nothing to say is skipped; the day's fact itself is never repeated.
 */
export function moreFacts(
  lists: { today?: readonly string[]; reading?: readonly string[]; books?: readonly string[]; trivia?: readonly string[]; darts?: readonly string[] },
  seed: number,
  skip: readonly string[] = [],
): MoreFact[] {
  const skipped = new Set(skip)
  const kinds: MoreFactKind[] = ['reading', 'books', 'trivia', 'darts']
  const queues = kinds
    .map((kind) => {
      const list = [...new Set(lists[kind] ?? [])].filter((t) => t && !skipped.has(t))
      const at = list.length ? ((seed % list.length) + list.length) % list.length : 0
      const turned = [...list.slice(at), ...list.slice(0, at)]
      // what happened on this very day comes first
      const first = kind === 'reading' ? (lists.today ?? []).filter((t) => t && !skipped.has(t)) : []
      return { kind, list: [...new Set([...first, ...turned])] }
    })
    .filter((q) => q.list.length > 0)
  const out: MoreFact[] = []
  const seen = new Set<string>()
  for (let i = 0; queues.some((q) => i < q.list.length); i++)
    for (const q of queues) {
      const text = q.list[i]
      if (text !== undefined && !seen.has(text)) {
        seen.add(text)
        out.push({ kind: q.kind, text })
      }
    }
  return out
}

/** Book-world trivia for the taps: book facts she hasn't unlocked, from the far end of the list (years away as facts of the day). */
export function triviaForTaps(all: readonly string[], unlocked: readonly string[], max = 40): string[] {
  const had = new Set(unlocked)
  return [...all].reverse().filter((f) => !had.has(f)).slice(0, max)
}
