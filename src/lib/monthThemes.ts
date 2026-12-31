import type { Book } from './library'
import { localDay } from './library'
import type { Season } from './garden/seasons'
import { monthKey, thisMonth } from './monthChallenge'
import type { MonthKey, PicksOf } from './monthChallenge'
import { holdsWord, seasonsOf } from './seasonChallenge'
import { sleepReadIds } from './sleepSeries'
import { tropesOf } from './tropes'

/**
 * The month's theme (Hanna, 29 November 2026): every month has a theme that follows the season
 * (cosy mystery in November, wintry reads in December, a beach read in July…), which takes the
 * place of the old separate Seasonal challenge. Finishing THEME_TARGET books that fit the theme
 * in that month earns the month's stamp in the "year of months" card; so does finishing her own
 * book for that month (the Monthly challenge's pick, or a pick of one of her own book-a-month
 * challenges), her own instead of or next to the theme. Twelve stamps in a year: a badge.
 *
 * Worked out from her books and their finish days only: nothing is saved. Sleep reads never
 * count.
 */

export interface MonthTheme {
  name: string
  icon: string
  /** what counts, as a short phrase */
  what: string
  /** the season it belongs to: a book she gave this season herself always fits */
  season: Season
  /** genres and tropes that fit, matched as whole words */
  words: readonly string[]
}

/** January … December. */
export const MONTH_THEMES: readonly MonthTheme[] = [
  { name: 'Snowed in', icon: '❄️', what: 'a fantasy, classic or historical book', season: 'winter', words: ['fantasy', 'classic', 'classics', 'historical', 'quest'] },
  { name: 'Love letters', icon: '💌', what: 'a romance', season: 'winter', words: ['romance', 'romantasy', 'friends to lovers', 'second chance', 'slow burn', 'enemies to lovers', 'fake dating'] },
  { name: 'First blooms', icon: '🌷', what: 'a coming-of-age or contemporary book', season: 'spring', words: ['coming of age', 'contemporary', 'young adult', 'found family'] },
  { name: 'Feel-good spring', icon: '🌦️', what: 'a funny or feel-good read', season: 'spring', words: ['humor', 'humour', 'comedy', 'cosy', 'cozy', 'feel good', 'romcom', 'rom com'] },
  { name: 'In bloom', icon: '🌸', what: 'a romance or a fairy tale', season: 'spring', words: ['romance', 'fairy tale', 'fairy tales', 'retelling', 'magical realism'] },
  { name: 'Midsummer magic', icon: '🧚', what: 'a fantasy or fae story', season: 'summer', words: ['fantasy', 'romantasy', 'fae', 'fairies', 'magic', 'witches'] },
  { name: 'Beach read', icon: '🏖️', what: 'a beach read', season: 'summer', words: ['beach', 'holiday', 'summer', 'romance', 'fake dating', 'one bed', 'forced proximity', 'romcom'] },
  { name: 'Summer adventure', icon: '🧭', what: 'an adventure or travel story', season: 'summer', words: ['adventure', 'travel', 'quest', 'road trip', 'action'] },
  { name: 'Back to school', icon: '📚', what: 'a school or academia story', season: 'autumn', words: ['dark academia', 'academic rivals', 'school', 'boarding school', 'academy', 'young adult'] },
  { name: 'Spooky season', icon: '🎃', what: 'a spooky or gothic read', season: 'autumn', words: ['horror', 'thriller', 'paranormal', 'gothic', 'ghost', 'ghosts', 'witches', 'vampires'] },
  { name: 'Cosy mystery', icon: '🕯️', what: 'a mystery or crime story', season: 'autumn', words: ['mystery', 'crime', 'detective', 'whodunit', 'locked room', 'cosy', 'cozy'] },
  { name: 'Wintry reads', icon: '⛄', what: 'a wintry or Christmas book', season: 'winter', words: ['christmas', 'winter', 'holiday', 'snow', 'found family', 'fantasy'] },
]

/** How many fitting books earn the month's stamp. */
export const THEME_TARGET = 2

/** The theme of a month, 1 … 12. */
export const themeOf = (month: number): MonthTheme => MONTH_THEMES[(((month - 1) % 12) + 12) % 12]

/** Whether a book fits a theme: she gave it the theme's season herself, or a genre or trope fits. */
export function fitsTheme(book: Book, theme: MonthTheme): boolean {
  if (seasonsOf(book).includes(theme.season)) return true
  const texts = [...(book.genres ?? []), ...tropesOf(book)]
  return texts.some((t) => theme.words.some((w) => holdsWord(t, w)))
}

export interface MonthStamp {
  month: MonthKey
  theme: MonthTheme
  /** the fitting books finished in that month, in the order she finished them */
  books: Book[]
  /** fitting books, at most the target */
  done: number
  target: number
  /** one of her own books for that month was finished by its end */
  ownDone: boolean
  stamped: boolean
  /** the day the stamp was earned */
  on?: string
  current: boolean
  /** the month has ended */
  past: boolean
  future: boolean
}

const lastDayOf = (month: MonthKey) => {
  const y = Number(month.slice(0, 4))
  const m = Number(month.slice(5, 7))
  return `${month}-${String(new Date(y, m, 0).getDate()).padStart(2, '0')}`
}

/** One month's theme and stamp. `picks` are her own monthly challenges (the Monthly challenge first). */
export function monthStamp(
  books: Book[],
  month: MonthKey,
  picks: readonly PicksOf[] = [],
  today = localDay(),
  sleep: ReadonlySet<string> = sleepReadIds(books),
): MonthStamp {
  const theme = themeOf(Number(month.slice(5, 7)))
  const now = thisMonth(today)
  const year = Number(month.slice(0, 4))
  const end = lastDayOf(month)
  // the fitting books finished in this month, each once, on its first finish that month
  const first = new Map<string, { book: Book; day: string }>()
  for (const b of books) {
    // the days first: whether it fits compares many words, and few books were finished in this month (T-0312)
    if (sleep.has(b.id) || !b.finished?.some((day) => day.startsWith(`${month}-`)) || !fitsTheme(b, theme)) continue
    for (const day of b.finished ?? []) {
      if (!day.startsWith(`${month}-`) || day > today) continue
      const had = first.get(b.id)
      if (!had || day < had.day) first.set(b.id, { book: b, day })
    }
  }
  const rows = [...first.values()].sort((a, b) => a.day.localeCompare(b.day) || a.book.id.localeCompare(b.book.id))
  const themeDay = rows.length >= THEME_TARGET ? rows[THEME_TARGET - 1].day : undefined
  // her own book for the month: finished this year, by the end of the month (early counts, on day one)
  let ownDay: string | undefined
  for (const picksOf of picks) {
    const b = picksOf(year).get(month)
    if (!b || sleep.has(b.id)) continue
    const day = (b.finished ?? []).filter((d) => d >= `${year}-01-01` && d <= end && d <= today).sort()[0]
    if (!day) continue
    const counted = day < `${month}-01` ? `${month}-01` : day
    if (!ownDay || counted < ownDay) ownDay = counted
  }
  const on = [themeDay, ownDay].filter((d): d is string => !!d && d <= today).sort()[0]
  return {
    month,
    theme,
    books: rows.map((r) => r.book),
    done: Math.min(rows.length, THEME_TARGET),
    target: THEME_TARGET,
    ownDone: !!ownDay,
    stamped: !!on,
    ...(on && { on }),
    current: month === now,
    past: month < now,
    future: month > now,
  }
}

/** The year of months: twelve stamps. */
export function yearOfMonths(books: Book[], year: number, picks: readonly PicksOf[] = [], today = localDay()): MonthStamp[] {
  const sleep = sleepReadIds(books)
  return Array.from({ length: 12 }, (_, i) => monthStamp(books, monthKey(year, i + 1), picks, today, sleep))
}

/** Stamps earned out of twelve. */
export const stampsDone = (months: readonly MonthStamp[]) => months.filter((m) => m.stamped).length
