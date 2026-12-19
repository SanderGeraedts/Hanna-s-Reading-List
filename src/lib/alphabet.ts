import type { Book } from './library'
import { localDay } from './library'
import { readNextChoices } from './readNext'
import { sleepReadIds } from './sleepSeries'
import { notOutYet } from './upcoming'

/**
 * The A–Z challenges: in one year (1 January to 31 December), finish a book
 * for every letter of the alphabet.
 *
 * - **Titles** (#143, D-0144): the first letter of the title, except that a
 *   title starting with an article (The, A, An, Der, Die, Das, Ein, Eine, De,
 *   Het, Een, 't) counts for the next word's letter, or for the article's
 *   letter when Hanna said so (`titleLetter`). Finishes before 2026 keep the
 *   #143 rule: the first letter exactly as it is.
 * - **Authors** (#151): the first letter of an author's first name and of
 *   their surname (the last part of the name) both count, so one book by
 *   Sarah J. Maas lights up S and M. Every author of the book counts.
 *
 * Only what isn't a letter is skipped (a quote mark at the start); accents
 * count as the plain letter (Ä is A); a name or title starting with a number
 * counts for no letter. Sleep reads don't count, not even their first read.
 *
 * A letter shows the first book finished for it that year, unless Hanna
 * picked another book that also counts for it (#152). The pick is kept on
 * the book (`alphabetPicks`, "title:2026:T"), so it's the same on every device.
 */

export const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')

export type AlphabetKind = 'title' | 'author'

/** The letter a title (or a name) counts for, or undefined. */
export function letterOf(title: string): string | undefined {
  const first = title.trim().match(/[\p{L}\p{N}]/u)?.[0]
  if (!first) return undefined
  const plain = first.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase()
  return LETTERS.includes(plain) ? plain : undefined
}

/** The letters an author's name counts for: first name and surname (#151). */
export function authorLetters(name: string): string[] {
  const parts = name.trim().split(/\s+/).filter((p) => letterOf(p))
  if (parts.length === 0) return []
  const out = [letterOf(parts[0])!, letterOf(parts[parts.length - 1])!]
  return [...new Set(out)]
}

/** The leading articles of D-0144: English, German and Dutch ('t with any apostrophe). */
const ARTICLES = new Set(['the', 'a', 'an', 'der', 'die', 'das', 'ein', 'eine', 'de', 'het', 'een', "'t"])
/** The first year the article rule counts in (D-0144 §3): earlier years keep #143. */
export const ARTICLE_RULE_FROM = 2026

/**
 * An article title's two letters (D-0144 §1): the article's and the next word's, or undefined
 * when the title doesn't start with an article followed by a word with a letter.
 */
export function articleLetters(title: string): { article: string; next: string } | undefined {
  const words = title.trim().split(/\s+/)
  if (words.length < 2) return undefined
  const first = words[0].toLowerCase().replace(/[’‘`´ʼ]/g, "'").replace(/[.,:;!?]+$/, '')
  if (!ARTICLES.has(first)) return undefined
  const article = letterOf(words[0])
  const next = letterOf(words.slice(1).join(' '))
  return article && next ? { article, next } : undefined
}

/** The letters a title can count for: both of an article title's, else its first letter. */
export function titleChoices(title: string): string[] {
  const a = articleLetters(title)
  if (a) return [...new Set([a.article, a.next])]
  const l = letterOf(title)
  return l ? [l] : []
}

/**
 * The one letter a book's title counts for (D-0144): her answer (`titleLetter`) while it is one of
 * the title's letters, else the next word's letter for an article title, else the first letter.
 * A year before 2026 keeps the first letter exactly as it is (#143).
 */
export function titleLetterOf(book: Pick<Book, 'title' | 'titleLetter'>, year?: number): string | undefined {
  if (year !== undefined && year < ARTICLE_RULE_FROM) return letterOf(book.title)
  const a = articleLetters(book.title)
  if (!a) return letterOf(book.title)
  const said = typeof book.titleLetter === 'string' ? book.titleLetter.toUpperCase() : undefined
  return said === a.article || said === a.next ? said : a.next
}

/** The letters a book counts for in a challenge (in `year`: before 2026 a title keeps #143). */
export function lettersOf(book: Book, kind: AlphabetKind, year?: number): string[] {
  if (kind === 'title') {
    const l = titleLetterOf(book, year)
    return l ? [l] : []
  }
  return [...new Set(book.authors.flatMap(authorLetters))].sort()
}

/** A pick's key: round 1 keeps the old form ("title:2026:T"), a later round adds its number ("title:2026-2:T"). */
const pickKey = (kind: AlphabetKind, year: number, letter: string, round = 1) =>
  `${kind}:${year}${round > 1 ? `-${round}` : ''}:${letter}`

export interface AlphabetYear {
  kind: AlphabetKind
  year: number
  /** 1 for the year's first alphabet; a fresh round starts when all 26 are done (Hanna, 29 Nov 2026) */
  round: number
  /** the day this round's last letter was done, once all 26 are */
  completedOn?: string
  /** letter → the book that stands for it this year (picked, or the first finished) */
  done: Map<string, { book: Book; day: string; picked: boolean }>
  /** letter → every book finished this year that counts for it, first finished first */
  options: Map<string, Book[]>
  /** "18 of 26 · on track", "behind: 2 letters a month to go", or done */
  pace: string
  onTrack: boolean
  /** missing letters with a book from her pile that would count */
  tips: Array<{ letter: string; book: Book }>
}

const dayOfYear = (day: string) => {
  const d = new Date(`${day}T12:00:00Z`)
  return Math.floor((d.getTime() - Date.UTC(d.getUTCFullYear(), 0, 1)) / 86_400_000) + 1
}

type Finish = { book: Book; day: string; letters: string[] }

/**
 * The year's finishes split into rounds (Hanna, 29 Nov 2026): a round ends
 * with the finish that does its last letter, and the next round counts only
 * the books finished after it. A book counts once a year, on its first finish
 * that year, so no finish counts in two rounds.
 */
function roundsOf(books: Book[], year: number, kind: AlphabetKind): Finish[][] {
  const sleep = sleepReadIds(books)
  const finishes: Finish[] = []
  for (const b of books) {
    if (sleep.has(b.id)) continue
    const letters = lettersOf(b, kind, year)
    if (letters.length === 0) continue
    const first = (b.finished ?? []).filter((d) => d.startsWith(`${year}-`)).sort()[0]
    if (first) finishes.push({ book: b, day: first, letters })
  }
  finishes.sort(
    (a, b) => a.day.localeCompare(b.day) || a.book.title.localeCompare(b.book.title) || a.book.id.localeCompare(b.book.id),
  )
  const rounds: Finish[][] = [[]]
  let seen = new Set<string>()
  for (const f of finishes) {
    rounds[rounds.length - 1].push(f)
    for (const l of f.letters) seen.add(l)
    if (seen.size === LETTERS.length) {
      rounds.push([])
      seen = new Set()
    }
  }
  return rounds
}

/**
 * Every alphabet of a year: the rounds she finished, kept to look back on,
 * and the one being played now (a fresh one once all 26 are done).
 */
export function alphabetRounds(
  books: Book[],
  year: number,
  today = localDay(),
  kind: AlphabetKind = 'title',
): { finished: AlphabetYear[]; current: AlphabetYear } {
  const n = roundsOf(books, year, kind).length
  const all = Array.from({ length: n }, (_, i) => alphabetYear(books, year, today, kind, i + 1))
  return { finished: all.slice(0, -1), current: all[n - 1] }
}

export function alphabetYear(
  books: Book[],
  year: number,
  today = localDay(),
  kind: AlphabetKind = 'title',
  /** which alphabet of the year: round 2 starts after round 1's last letter */
  round = 1,
): AlphabetYear {
  const sleep = sleepReadIds(books)
  const finishes = (roundsOf(books, year, kind)[round - 1] ?? []).flatMap((f) =>
    f.letters.map((letter) => ({ book: f.book, day: f.day, letter })),
  )

  const options = new Map<string, Book[]>()
  const firstDay = new Map<string, string>()
  for (const f of finishes) {
    options.set(f.letter, [...(options.get(f.letter) ?? []), f.book])
    firstDay.set(f.book.id, f.day)
  }
  const done: AlphabetYear['done'] = new Map()
  for (const letter of LETTERS) {
    const books = options.get(letter)
    if (!books) continue
    const picked = books.find((b) => b.alphabetPicks?.includes(pickKey(kind, year, letter, round)))
    const book = picked ?? books[0]
    done.set(letter, { book, day: firstDay.get(book.id)!, picked: !!picked })
  }

  // how far the year is, against how far the alphabet is
  const daysInYear = dayOfYear(`${year}-12-31`)
  const elapsed = today < `${year}-01-01` ? 0 : today > `${year}-12-31` ? daysInYear : dayOfYear(today)
  const expected = (LETTERS.length * elapsed) / daysInYear
  const n = done.size
  const left = LETTERS.length - n
  const monthsLeft = Math.max(1, 12 - Number(today.slice(5, 7)) + 1)
  // a later round is a bonus: no pace against the year
  const onTrack = round > 1 || n >= Math.floor(expected)
  const pace =
    left === 0
      ? 'All 26 letters! 🎉'
      : round > 1
        ? `Round ${round} · ${n} of 26`
        : onTrack
        ? `${n} of 26 · on track`
        : `${n} of 26 · behind: ${perMonth(left / monthsLeft)} a month to go`

  // a book from her pile for each missing letter: being read first, then wanted; a wanted
  // book only when she could start it next (series in order, D-0025)
  const rank = { reading: 0, paused: 1, want: 2, read: 3, dnf: 4 } as const
  const startable = new Set(readNextChoices(books, today).map((b) => b.id))
  const pile = books
    .filter((b) => b.status !== 'read' && !sleep.has(b.id) && !notOutYet(b, today))
    .filter((b) => b.status !== 'want' || startable.has(b.id))
    .sort((a, b) => rank[a.status] - rank[b.status] || a.title.localeCompare(b.title))
  const tips: AlphabetYear['tips'] = []
  for (const letter of LETTERS) {
    if (done.has(letter)) continue
    const book = pile.find((b) => lettersOf(b, kind, year).includes(letter))
    if (book) tips.push({ letter, book })
  }
  const completedOn = left === 0 ? finishes.at(-1)?.day : undefined
  return { kind, year, round, ...(completedOn && { completedOn }), done, options, pace, onTrack, tips }
}

/**
 * The changes that make `bookId` stand for `letter` (#152): book id → its new
 * `alphabetPicks`. Any other book picked for that letter lets go of it.
 */
export function pickLetter(
  books: Book[],
  kind: AlphabetKind,
  year: number,
  letter: string,
  bookId: string,
  /** the round the letter is in (a later alphabet of the same year) */
  round = 1,
): Map<string, Partial<Book>> {
  const key = pickKey(kind, year, letter, round)
  const out = new Map<string, Partial<Book>>()
  for (const b of books) {
    const had = b.alphabetPicks ?? []
    if (b.id === bookId) {
      if (!had.includes(key)) out.set(b.id, { alphabetPicks: [...had, key] })
    } else if (had.includes(key)) {
      const rest = had.filter((k) => k !== key)
      out.set(b.id, { alphabetPicks: rest.length ? rest : undefined })
    }
  }
  return out
}

const perMonth = (n: number) => {
  const r = Math.ceil(n * 10) / 10
  const text = Number.isInteger(r) ? String(r) : r.toFixed(1)
  return `${text} ${r === 1 ? 'letter' : 'letters'}`
}
