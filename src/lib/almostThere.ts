import type { Badge } from './badges'

/**
 * "Almost there" (Hanna, 2 Dec 2026): the three locked badges she is closest to, each with
 * what's left in plain words ("2 more books"). Worked out from the badges, nothing saved.
 * Secret badges never show here (they stay a surprise), and a badge she hasn't started on
 * isn't "almost" anything, so it is left out.
 */

export interface AlmostThere {
  badge: Badge
  /** how many are left */
  left: number
  /** "2 more books", "1 more day in a row" */
  text: string
}

/** What a family counts: [one, many]. A family that isn't here says "N to go". */
const UNITS: Record<string, [string, string]> = {
  books: ['book', 'books'],
  pages: ['page', 'pages'],
  listen: ['hour', 'hours'],
  kinds: ['kind of book', 'kinds of book'],
  library: ['library book', 'library books'],
  ebooks: ['e-book', 'e-books'],
  audiobooks: ['audiobook', 'audiobooks'],
  series: ['series', 'series'],
  genres: ['genre', 'genres'],
  languages: ['language', 'languages'],
  author: ['book by one author', 'books by one author'],
  authors: ['author', 'authors'],
  countries: ['country', 'countries'],
  continents: ['continent', 'continents'],
  lands: ['imaginary land', 'imaginary lands'],
  rated: ['book to rate', 'books to rate'],
  journal: ['journal note', 'journal notes'],
  challenges: ['challenge', 'challenges'],
  summer: ['summer book', 'summer books'],
  streak: ['day in a row', 'days in a row'],
  trope: ['book with that trope', 'books with that trope'],
  tidy: ['book to dust', 'books to dust'],
  bingo: ['bingo card', 'bingo cards'],
  alphabet: ['alphabet', 'alphabets'],
}

const familyOf = (id: string) => id.replace(/-\d+$/, '')

/** "2 more books", "1 more day in a row", "5 to go". */
export function leftText(b: Badge, left: number): string {
  const unit = UNITS[familyOf(b.id)]
  const n = left.toLocaleString('en')
  return unit ? `${n} more ${left === 1 ? unit[0] : unit[1]}` : `${n} to go`
}

/** The `max` locked badges closest to done, closest first (fewer left on a tie). */
export function almostThere(all: readonly Badge[], max = 3): AlmostThere[] {
  return all
    .filter((b) => !b.earned && !b.secret && b.progress && b.progress.done > 0 && b.progress.done < b.progress.goal)
    .map((b) => ({ badge: b, left: b.progress!.goal - b.progress!.done, share: b.progress!.done / b.progress!.goal }))
    .sort((a, b) => b.share - a.share || a.left - b.left || a.badge.id.localeCompare(b.badge.id))
    .slice(0, max)
    .map(({ badge, left }) => ({ badge, left, text: leftText(badge, left) }))
}
