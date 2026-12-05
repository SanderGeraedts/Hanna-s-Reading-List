import type { Book } from './library'
import { localDay, timesRead } from './library'
import { allFinishes } from './stats'
import { cleanRating } from './ratings'
import { NEXT_SEASON, SEASON_ICON, SEASON_LABEL, previousSeasonSpan, seasonSpan, seasonSpanLabel } from './garden/seasons'
import type { Season, SeasonSpan } from './garden/seasons'
import { CELEBRATIONS, isOn, occurrence } from './celebrations'
import type { CelebrationId, CelebrationSettings } from './celebrations'
import { christmasDays, openDoors } from './christmas'
import { decemberCarols, sinterklaasLiedjes } from './music/seasonMusic'
import { liedjeMornings } from './sinterklaasShoe'
import type { SintRecord } from './sintStore'
import { allSheep } from './garden/sheep'
import { constellationsOf } from './stars/constellations'

/**
 * The season story (Hanna, 5 December 2026: SEASON STARTS AND ENDS): on the first day of a new
 * season, a few slides about the season that just ended, tapped through like the year story
 * (`yearStory.ts`). Books read, the favourite of the season, the finished star sky, the garden
 * picture, the sheep counted, darts highlights and the season's holidays, and it ends with
 * "Welcome to <next season>" and the new season's constellations.
 *
 * Worked out from her books every time; nothing is saved but a "seen" mark on this device.
 * The seasons are the garden's (`seasonOf`): spring 1 March, summer 1 June, autumn 1 September,
 * winter 1 December.
 */

export type SeasonSlideKind = 'open' | 'number' | 'book' | 'sky' | 'garden' | 'sheep' | 'darts' | 'holiday' | 'welcome'

export interface SeasonSlide {
  id: string
  kind: SeasonSlideKind
  title: string
  value?: string
  label?: string
  book?: Book
  stars?: number
  /** two-column lines: darts rows */
  rows?: Array<[string, string]>
  /** the holiday slide's holidays */
  holidays?: SeasonHoliday[]
  /** the welcome slide: the new season's constellations */
  names?: string[]
}

export interface SeasonHoliday {
  id: CelebrationId | 'christmas'
  emoji: string
  name: string
  lines: string[]
}

export interface SeasonStory {
  span: SeasonSpan
  next: Season
  /** "Autumn 2026" */
  label: string
  slides: SeasonSlide[]
}

/** This device's "seen" mark: the id of the last season story she opened (`2026-autumn`). */
export const SEASON_STORY_SEEN = 'hannas-reading-list:season-story-seen'

/**
 * The season whose story waits on `today`: the season just ended, from the new season's first day
 * through its first month, until she has seen it on this device. Null otherwise.
 */
export function seasonStoryDue(today: string, seen: string | null): SeasonSpan | null {
  const now = seasonSpan(today)
  const ended = previousSeasonSpan(today)
  if (!now || !ended) return null
  // the new season's first month only: 1 to 31 December for the autumn story
  if (today.slice(0, 7) !== now.from.slice(0, 7)) return null
  return seen === ended.id ? null : ended
}

/** The line in Waiting for you. */
export const seasonStoryLine = (span: SeasonSpan) => `${SEASON_ICON[span.season]} Your ${SEASON_LABEL[span.season].toLowerCase()} story is ready`

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const inSpan = (day: string | undefined, from: string, to: string) => !!day && day >= from && day <= to

/** The finishes in a span: each book once, with how often it was finished then and its last finish. */
function spanFinishes(books: Book[], from: string, to: string) {
  const by = new Map<string, { book: Book; times: number; last: string }>()
  for (const f of allFinishes(books)) {
    if (!inSpan(f.day, from, to) || f.book.wish) continue
    const was = by.get(f.book.id)
    by.set(f.book.id, { book: f.book, times: (was?.times ?? 0) + 1, last: was && was.last > f.day! ? was.last : f.day! })
  }
  return [...by.values()]
}

/** Reading days of a book in a span: days in its reading log with a share. */
const logDays = (b: Book, from: string, to: string) => Object.entries(b.readingLog ?? {}).filter(([d, share]) => share > 0 && inSpan(d, from, to)).length

/**
 * The favourite of the season: her highest-rated finish; between equal stars (or with none rated)
 * the one she read most (finishes, then reading days), then the latest finish. Without a finish:
 * the book with the most reading days in the season.
 */
export function seasonFavourite(books: Book[], from: string, to: string): Book | undefined {
  const done = spanFinishes(books, from, to)
  if (done.length) {
    const score = (x: (typeof done)[number]) => cleanRating(x.book.rating) ?? 0
    return [...done].sort((a, b) => score(b) - score(a) || b.times - a.times || logDays(b.book, from, to) - logDays(a.book, from, to) || b.last.localeCompare(a.last))[0].book
  }
  const read = books.filter((b) => !b.wish).map((b) => ({ b, n: logDays(b, from, to) })).filter((x) => x.n > 0)
  return read.sort((a, b) => b.n - a.n || a.b.title.localeCompare(b.b.title))[0]?.b
}

/** The holidays the story names first for each season (Hanna's choice); others only when she read on them. */
const MAIN: Record<Season, ReadonlyArray<CelebrationId | 'christmas'>> = {
  winter: ['christmas', 'sinterklaas'],
  spring: ['easter', 'kings-day'],
  summer: ['summer-start', 'summer-holiday'],
  autumn: ['halloween'],
}

/** "3 reading days · 1 book finished", or a gentle line when there was none. */
function readingLine(days: ReadonlySet<string>, books: Book[], from: string, to: string): string {
  let n = 0
  for (const d of days) if (inSpan(d, from, to)) n++
  const fin = allFinishes(books).filter((f) => !f.book.wish && inSpan(f.day, from, to)).length
  if (!n && !fin) return 'A quiet one this time'
  return [n && plural(n, 'reading day'), fin && `${plural(fin, 'book')} finished`].filter(Boolean).join(' · ')
}

/**
 * The season's holidays (celebrations.ts and Christmas): each one that ended in the season and is
 * switched on. Winter has Christmas (Advent doors, carols unlocked, books read in December) and
 * Sinterklaas (songs learned); the others say how many reading days and finishes they had.
 * Birthdays stay out: they are hers, not the season's.
 */
export function seasonHolidays(books: Book[], span: SeasonSpan, today: string, s: CelebrationSettings = {}, sint?: SintRecord): SeasonHoliday[] {
  const days = christmasDays(books)
  const to = span.to < today ? span.to : today
  const main = MAIN[span.season]
  const out: Array<SeasonHoliday & { at: string; main: boolean }> = []
  if (span.season === 'winter') {
    const y = span.year
    const dec = `${y}-12-31` < today ? `${y}-12-31` : today
    const doors = openDoors(days, y, dec)
    const carols = dec >= `${y}-12-01` ? decemberCarols(days, dec).length : 0
    const inDecember = allFinishes(books).filter((f) => !f.book.wish && f.day?.startsWith(`${y}-12-`)).length
    out.push({
      id: 'christmas',
      emoji: '🎄',
      name: 'Christmas',
      lines: [plural(doors, 'Advent door') + ' opened', plural(carols, 'carol') + ' unlocked', `${plural(inDecember, 'book')} read in December`],
      at: `${y}-12-25`,
      main: true,
    })
  }
  for (const c of CELEBRATIONS) {
    if (c.id === 'birthday' || c.id === 'dog-birthday' || !isOn(c.id, s)) continue
    for (const y of [span.year - 1, span.year, span.year + 1]) {
      const o = occurrence(c.id, y, s)
      if (!o || !inSpan(o.to, span.from, to)) continue
      const lines = [readingLine(days, books, o.from, o.to)]
      if (c.id === 'sinterklaas') {
        const songs = sinterklaasLiedjes(liedjeMornings(sint, y), y).length
        if (songs) lines.push(`${plural(songs, 'Sinterklaas song')} learned`)
      }
      const isMain = main.includes(c.id)
      if (isMain || lines[0] !== 'A quiet one this time') out.push({ id: c.id, emoji: c.emoji, name: c.name, lines, at: o.from, main: isMain })
    }
  }
  // her main holidays first, in her order, then the others by date
  const rank = (h: (typeof out)[number]) => (h.main ? main.indexOf(h.id) : main.length)
  return out.sort((a, b) => rank(a) - rank(b) || a.at.localeCompare(b.at)).map(({ at: _at, main: _main, ...h }) => h)
}

export interface SeasonStoryExtras {
  /** the star sky slide: stars lit and constellations finished in that season's sky */
  sky?: { stars: number; finished: number; constellations: number } | null
  /** the garden picture of that season exists */
  garden?: { line: string } | null
  /** darts highlights of the season (`spanInDarts`) */
  darts?: { rows: Array<[string, string]> } | null
  settings?: CelebrationSettings
  /** her Sinterklaas record (sintStore.ts): the songs her shoe brought */
  sint?: SintRecord
}

/** The season story for the season `span` (the one that just ended), as slides. */
export function seasonStory(books: Book[], span: SeasonSpan, today = localDay(), extras: SeasonStoryExtras = {}): SeasonStory {
  const name = SEASON_LABEL[span.season].toLowerCase()
  const next = NEXT_SEASON[span.season]
  const label = seasonSpanLabel(span)
  const to = span.to < today ? span.to : today
  const slides: SeasonSlide[] = [{ id: 'open', kind: 'open', title: label, value: SEASON_ICON[span.season], label: `The story of your ${name}` }]

  const done = spanFinishes(books, span.from, to)
  slides.push(
    done.length
      ? { id: 'books', kind: 'number', title: 'Books read', value: String(done.length), label: `${done.length === 1 ? 'book' : 'books'} finished this ${name}` }
      : { id: 'books', kind: 'number', title: 'Books read', value: '📖', label: `A quiet ${name}: the next book is waiting` },
  )
  const pages = done.reduce((n, x) => n + (x.book.pages ?? 0) * x.times, 0)
  if (pages > 0) slides.push({ id: 'pages', kind: 'number', title: 'Pages', value: pages.toLocaleString('en-GB'), label: 'pages turned' })

  const fav = seasonFavourite(books, span.from, to)
  if (fav) slides.push({ id: 'favourite', kind: 'book', title: `Favourite of the ${name}`, book: fav, stars: cleanRating(fav.rating), label: timesRead(fav) > 1 ? `read ${timesRead(fav)} times` : undefined })

  if (extras.sky && extras.sky.stars > 0)
    slides.push({
      id: 'sky',
      kind: 'sky',
      title: `Your ${name} sky`,
      value: `${extras.sky.stars} ★`,
      label: `${extras.sky.finished} of ${plural(extras.sky.constellations, 'constellation')} finished`,
    })

  if (extras.garden) slides.push({ id: 'garden', kind: 'garden', title: `Your garden this ${name}`, label: extras.garden.line })

  const sheep = allSheep(books, to).filter((x) => inSpan(x.day, span.from, to))
  if (sheep.length) {
    const rare = sheep.filter((x) => x.kind !== 'white').length
    slides.push({ id: 'sheep', kind: 'sheep', title: 'Sheep counted', value: `${sheep.length} 🐑`, label: rare ? `${plural(rare, 'rare sheep', 'rare sheep')} among them` : `${sheep.length === 1 ? 'night' : 'nights'} with a sleep read` })
  }

  if (extras.darts?.rows.length) slides.push({ id: 'darts', kind: 'darts', title: 'Darts', rows: extras.darts.rows })

  const holidays = seasonHolidays(books, span, today, extras.settings, extras.sint)
  if (holidays.length) slides.push({ id: 'holiday', kind: 'holiday', title: `The ${name} holidays`, holidays })

  slides.push({
    id: 'welcome',
    kind: 'welcome',
    title: `Welcome to ${SEASON_LABEL[next].toLowerCase()}`,
    value: SEASON_ICON[next],
    label: `New stars to light this ${SEASON_LABEL[next].toLowerCase()}`,
    names: constellationsOf(next).map((c) => c.name),
  })
  return { span, next, label, slides }
}

/**
 * "Your <season> sky" in Waiting for you (Hanna, 5 December 2026): not on a day the season story
 * is there for, so the first of a season shows only the story (its last slide welcomes the new sky).
 */
export const seasonSkyCardShows = (today: string): boolean => !seasonStoryDue(today, null)
