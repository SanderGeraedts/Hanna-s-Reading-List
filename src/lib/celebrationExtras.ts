import type { Badge } from './badges'
import type { Book } from './library'
import { timesRead } from './library'
import { allFinishes } from './stats'
import { mixedHash } from './creatures/hash'
import { addDays } from './creatures/days'
import type { CelebrationId, CelebrationSettings, Occurrence } from './celebrations'
import { CELEBRATIONS, celebrationOf, daysBetween, isOn, nextOccurrence, occurrence, previousOccurrence } from './celebrations'
import { KEEPSAKES, KEEPSAKES_SINCE } from './celebrationKeepsakes'
import type { Keepsake } from './celebrationKeepsakes'

/**
 * What the celebration days give and say (Hanna, 29 November 2026): keepsakes, the line asking for
 * a new batch, her birthday's reading year and birthday book, the Sinterklaas poem, a gift idea,
 * the cosiest books, the kind line of each day and the four celebration badges. All of it is
 * worked out from her books, the date and her settings; nothing is saved.
 */

type Keepsakes = Readonly<Record<CelebrationId, Readonly<Record<number, Keepsake>>>>

// ---------------------------------------------------------------------------
// Keepsakes
// ---------------------------------------------------------------------------

/** A celebration's keepsake for one year, or undefined when that year's batch has none yet. */
export const keepsakeFor = (id: CelebrationId, year: number, all: Keepsakes = KEEPSAKES): Keepsake | undefined => all[id]?.[year]

/**
 * Whether she has found an occurrence's keepsake by `today`: by reading on one of its days (so
 * nothing new is stored). Her birthday's present needs no reading: it comes with the day.
 */
export function keepsakeFound(o: Occurrence, days: ReadonlySet<string>, today: string): boolean {
  if (o.from > today) return false
  if (o.id === 'birthday') return true
  const last = o.to < today ? o.to : today
  for (let d = o.from; d <= last; d = addDays(d, 1)) if (days.has(d)) return true
  return false
}

export interface CollectionEntry {
  id: CelebrationId
  name: string
  keepsake: Keepsake
  state: 'found' | 'to-find' | 'not-found'
}

export interface CollectionYearGroup {
  year: number
  entries: CollectionEntry[]
}

/**
 * Her Celebrations collection, newest year first: every occurrence since the days started that
 * has begun by today and has a keepsake, found, still to find (it is on now) or not found.
 * A celebration she switched off still shows what she found before.
 */
export function celebrationCollection(days: ReadonlySet<string>, today: string, s: CelebrationSettings = {}, all: Keepsakes = KEEPSAKES): CollectionYearGroup[] {
  const groups = new Map<number, CollectionEntry[]>()
  const thisYear = Number(today.slice(0, 4))
  for (const { id, name } of CELEBRATIONS) {
    for (const yearKey of Object.keys(all[id] ?? {})) {
      const year = Number(yearKey)
      if (year > thisYear) continue
      const o = occurrence(id, year, s)
      if (!o || o.to < KEEPSAKES_SINCE || o.from > today) continue
      const found = keepsakeFound(o, days, today)
      if (!found && !isOn(id, s)) continue
      const state = found ? 'found' : o.to >= today ? 'to-find' : 'not-found'
      const list = groups.get(year) ?? []
      list.push({ id, name, keepsake: all[id][year], state })
      groups.set(year, list)
    }
  }
  return [...groups.entries()].sort((a, b) => b[0] - a[0]).map(([year, entries]) => ({ year, entries }))
}

/** How many keepsakes she has found in all years. */
export const keepsakeCount = (c: readonly CollectionYearGroup[]) => c.reduce((n, g) => n + g.entries.filter((e) => e.state === 'found').length, 0)

/** How long before a celebration the line asking for new keepsakes shows. */
export const ASK_DAYS = 30

/**
 * "Time to ask for new Halloween keepsakes!": the soonest celebration that is switched on, starts
 * within 30 days and has no keepsake for that year yet. Null when every coming one has its keepsake.
 */
export function keepsakeAskLine(today: string, s: CelebrationSettings = {}, all: Keepsakes = KEEPSAKES): { id: CelebrationId; year: number; line: string } | null {
  let best: { id: CelebrationId; year: number; in: number } | null = null
  for (const { id } of CELEBRATIONS) {
    if (!isOn(id, s)) continue
    const o = nextOccurrence(id, today, s)
    if (!o || o.from <= today) continue
    const n = daysBetween(today, o.from)
    if (n > ASK_DAYS || keepsakeFor(id, o.year, all)) continue
    if (!best || n < best.in) best = { id, year: o.year, in: n }
  }
  if (!best) return null
  return { id: best.id, year: best.year, line: `Time to ask for new ${keepsakeName(best.id)} keepsakes!` }
}

const keepsakeName = (id: CelebrationId) => {
  if (id === 'birthday') return 'birthday'
  if (id === 'dog-birthday') return 'dog birthday'
  return celebrationOf(id).name
}

// ---------------------------------------------------------------------------
// Her birthday
// ---------------------------------------------------------------------------

export interface BirthdayYear {
  books: number
  pages: number
  favourite?: Book
  since: string
}

/**
 * Her reading year since her last birthday, up to the day before this one: the books she finished,
 * their pages and her favourite (the highest rating, the latest on a tie). Null without a birthday.
 */
export function birthdayYear(books: readonly Book[], today: string, birthday: string | undefined): BirthdayYear | null {
  if (!birthday) return null
  const before = previousOccurrence('birthday', today, { birthday })
  if (!before) return null
  const finishes = allFinishes(books as Book[]).filter((f) => f.day && f.day >= before.from && f.day < today)
  let favourite: { book: Book; day: string } | undefined
  for (const f of finishes) {
    const r = f.book.rating ?? 0
    if (!r) continue
    if (!favourite || r > (favourite.book.rating ?? 0) || (r === favourite.book.rating && f.day! > favourite.day)) favourite = { book: f.book, day: f.day! }
  }
  return {
    books: finishes.length,
    pages: finishes.reduce((n, f) => n + (f.book.pages ?? 0), 0),
    favourite: favourite?.book,
    since: before.from,
  }
}

/** How many days before her birthday the birthday book is suggested. */
export const BIRTHDAY_BOOK_DAYS = 7

/**
 * In the week before her birthday (and on the day): one book from her want-to-read pile as her
 * birthday book, the same all week, a new pick next year. Undefined outside that week or with an
 * empty pile.
 */
export function birthdayBook(books: readonly Book[], today: string, birthday: string | undefined): { book: Book; inDays: number } | undefined {
  if (!birthday) return undefined
  const o = nextOccurrence('birthday', today, { birthday })
  if (!o) return undefined
  const inDays = daysBetween(today, o.from)
  if (inDays < 0 || inDays > BIRTHDAY_BOOK_DAYS) return undefined
  const pile = books.filter((b) => b.status === 'want' && !b.wish)
  if (!pile.length) return undefined
  const book = [...pile].sort((a, b) => mixedHash(`bday:${o.year}:${a.id}`) - mixedHash(`bday:${o.year}:${b.id}`))[0]
  return { book, inDays }
}

// ---------------------------------------------------------------------------
// Sinterklaas' poem
// ---------------------------------------------------------------------------

/**
 * A funny little Sinterklaas poem about her reading year (5 December), made from her books like a
 * real Sint poem: how many she finished this year, her favourite and her pages. One of two rhymes,
 * a different one each year.
 */
export function sinterklaasPoem(books: readonly Book[], today: string): string[] {
  const year = today.slice(0, 4)
  const finishes = allFinishes(books as Book[]).filter((f) => f.day?.startsWith(`${year}-`) && f.day <= today)
  const n = finishes.length
  const pages = finishes.reduce((s, f) => s + (f.book.pages ?? 0), 0)
  const fav = [...finishes].sort((a, b) => (b.book.rating ?? 0) - (a.book.rating ?? 0) || (b.day ?? '').localeCompare(a.day ?? ''))[0]?.book
  const books1 = n === 1 ? 'one single book' : `${n} books`
  // nothing finished yet this year: a kind rhyme instead of "0 books" (tester)
  if (n === 0)
    return Number(year) % 2 === 0
      ? [
          'Sinterklaas sat down to write',
          'about a reader, late at night.',
          'This year your books could take a rest, my dear,',
          'but a lovely new story is waiting near.',
          'Your lamp is ready, warm and bright:',
          'the Sint is proud, and says goodnight!',
        ]
      : [
          'Dear Hanna, the Sint has heard from Piet',
          'that reading is your favourite treat.',
          'A quiet reading year, but please don’t fret:',
          'the very best book is waiting yet!',
          'The horse and the Sint wish you a cosy rest,',
          'so here is a poem, and you know the rest!',
        ]
  if (Number(year) % 2 === 0)
    return [
      'Sinterklaas sat down to write',
      'about a reader, late at night.',
      `This year you finished ${books1}, my dear,`,
      fav ? `and "${fav.title}" was the best of the year,` : 'and every story brought you cheer,',
      `${pages.toLocaleString('en-GB')} pages turned by lamp and light:`,
      'the Sint is proud, and says goodnight!',
    ]
  return [
    'Dear Hanna, the Sint has heard from Piet',
    'that reading is your favourite treat.',
    `${books1[0].toUpperCase()}${books1.slice(1)} this year, finished and done,`,
    fav ? `and "${fav.title}" was your favourite one,` : 'and every story was loads of fun,',
    `${pages.toLocaleString('en-GB')} pages: the horse is impressed,`,
    'so here is a poem, and you know the rest!',
  ]
}

// ---------------------------------------------------------------------------
// Small suggestions
// ---------------------------------------------------------------------------

/** Mother's or Father's Day: a book she loved (five stars, else her best) to give, a different one each year. */
export function giftIdea(books: readonly Book[], o: Occurrence): Book | undefined {
  const read = books.filter((b) => timesRead(b) > 0 && (b.rating ?? 0) > 0)
  if (!read.length) return undefined
  const top = Math.max(...read.map((b) => b.rating ?? 0))
  const best = read.filter((b) => b.rating === top)
  return [...best].sort((a, b) => mixedHash(`${o.id}:${o.year}:${a.id}`) - mixedHash(`${o.id}:${o.year}:${b.id}`))[0]
}

const COSY = /cos(y|ies)|comfort|found family|small town|slice of life|feel-?good|cottage|tea|christmas|winter/i

/** Autumn cosy week: the cosiest books on her pile (a cosy trope or genre first, then the shortest), at most three. */
export function cosiestBooks(books: readonly Book[]): Book[] {
  const pile = books.filter((b) => b.status === 'want' && !b.wish)
  const cosy = (b: Book) => [...(b.tropes ?? []), ...(b.genres ?? [])].some((t) => COSY.test(t))
  return [...pile].sort((a, b) => Number(cosy(b)) - Number(cosy(a)) || (a.pages ?? 9999) - (b.pages ?? 9999)).slice(0, 3)
}

const WORLD_BOOK_DAY_FACTS = [
  'World Book Day is on 23 April because Miguel de Cervantes and William Shakespeare both died around that day in 1616.',
  'In Catalonia, 23 April is Sant Jordi: people give each other a book and a rose.',
  'UNESCO first held World Book Day in 1995, to celebrate books, authors and reading everywhere.',
]

/** The World Book Day fact for a year (a different one each year, round and round). */
export const worldBookDayFact = (year: number) => WORLD_BOOK_DAY_FACTS[year % WORLD_BOOK_DAY_FACTS.length]

/** The kind line each day says on the dashboard. */
export const CELEBRATION_LINES: Record<CelebrationId, string> = {
  birthday: 'Happy birthday, Hanna! The Bookworm saved you the first slice of cake.',
  'dog-birthday': 'Happy birthday to your dog! A party hat and an extra cuddle today.',
  valentine: 'Happy Valentine’s Day! A little love for the stories that stole your heart.',
  'book-week': 'It’s Boekenweek! Ask at the bookshop for this year’s free Boekenweekgeschenk.',
  easter: 'Happy Easter! Tulips on the bookcase and a little basket of eggs.',
  'world-book-day': 'Happy World Book Day!',
  'kings-day': 'Happy King’s Day! Orange bunting and a crown on the bookcase.',
  'mothers-day': 'Happy Mother’s Day! A book you loved makes a lovely present.',
  'fathers-day': 'Happy Father’s Day! A book you loved makes a lovely present.',
  pride: 'Happy Pride! A little rainbow on your bookcase all month.',
  'summer-start': 'The first day of summer! The sun stays up late in your room.',
  'summer-holiday': 'Summer holiday reading: time for holiday reads in the sun.',
  kinderboekenweek: 'It’s Kinderboekenweek! The perfect time to reread a childhood favourite.',
  'autumn-cosy': 'The clocks went back: autumn cosy week. Candles and blankets ready.',
  halloween: 'A cosy spooky week: pumpkins, a friendly ghost and a spooky story.',
  sinterklaas: 'Sinterklaas is in the country! A bowl of pepernoten on your bookcase.',
  'winter-start': 'The first day of winter: extra candles for the longest night.',
  'new-year': 'Happy New Year’s Eve! Oliebollen on the bookcase.',
}

/** 1 January is New Year itself, not its Eve (UX review): its own name and line. */
export const NEW_YEAR_DAY = { name: 'New Year', line: 'Happy New Year! Fireworks for a fresh reading year.' }

/** The name a celebration goes by on `today` (New Year's Eve is "New Year" on 1 January). */
export const celebrationName = (o: Occurrence, today: string) => (o.id === 'new-year' && today === o.to ? NEW_YEAR_DAY.name : celebrationOf(o.id).name)

/** The kind line on `today`. */
export const celebrationLine = (o: Occurrence, today: string) => (o.id === 'new-year' && today === o.to ? NEW_YEAR_DAY.line : CELEBRATION_LINES[o.id])

/** The reading year in one line, for New Year's Eve: "2026: 42 books and 12,345 pages." */
export function yearInOneLine(books: readonly Book[], year: number): string {
  const finishes = allFinishes(books as Book[]).filter((f) => f.day?.startsWith(`${year}-`))
  const pages = finishes.reduce((s, f) => s + (f.book.pages ?? 0), 0)
  return `${year}: ${finishes.length} ${finishes.length === 1 ? 'book' : 'books'} and ${pages.toLocaleString('en-GB')} pages.`
}

// ---------------------------------------------------------------------------
// The celebration badges (secret, so they are a surprise)
// ---------------------------------------------------------------------------

export const CELEBRATION_RIDDLES: Record<string, string> = {
  'halloween-week': 'When pumpkins grin, a shiver between the pages.',
  'dutch-book-week': 'In the week of the Boekenweekgeschenk, a story in your own language.',
  'diverse-reads': 'All the colours of the rainbow, in June.',
  'childhood-favourite': 'In the children’s book week, an old friend from long ago.',
}

const SPOOKY = /myster|horror|ghost|haunt|gothic|witch|spook|thriller/i
const DIVERSE = /lgbt|queer|gay|lesbian|trans|bisexual|sapphic|achillean|pride|nonbinary|non-binary|diverse/i

/** The four celebration badges: earned by finishing the right book in the right week. */
export function celebrationBadges(books: readonly Book[]): Array<Omit<Badge, 'tier'>> {
  const finishes = allFinishes(books as Book[]).filter((f): f is { book: Book; day: string } => !!f.day)
  const first = (pick: (f: { book: Book; day: string }) => boolean) => finishes.filter(pick).map((f) => f.day).sort()[0]
  const tags = (b: Book) => [...(b.genres ?? []), ...(b.tropes ?? [])]
  const during = (id: CelebrationId, day: string) => {
    const o = occurrence(id, Number(day.slice(0, 4)))
    return !!o && day >= o.from && day <= o.to
  }
  const badge = (id: string, icon: string, name: string, how: string, on: string | undefined): Omit<Badge, 'tier'> => ({
    id,
    icon,
    name,
    how,
    earned: !!on,
    ...(on && { on }),
    secret: true,
    riddle: CELEBRATION_RIDDLES[id],
  })
  return [
    // the week before Halloween: 24 to 31 October
    badge(
      'halloween-week',
      '👻',
      'Halloween week',
      'Finish a mystery, horror or ghost story in the week before Halloween',
      first((f) => f.day.slice(5) >= '10-24' && f.day.slice(5) <= '10-31' && tags(f.book).some((t) => SPOOKY.test(t))),
    ),
    badge('dutch-book-week', '🇳🇱', 'Dutch book week', 'Finish a Dutch book during Boekenweek', first((f) => during('book-week', f.day) && f.book.language === 'nl')),
    badge('diverse-reads', '🌈', 'Diverse reads', 'Finish an LGBTQ+ story during Pride Month', first((f) => during('pride', f.day) && tags(f.book).some((t) => DIVERSE.test(t)))),
    badge(
      'childhood-favourite',
      '🧸',
      'Childhood favourite',
      'Reread a book during Kinderboekenweek',
      first((f) => during('kinderboekenweek', f.day) && (f.book.finished ?? []).filter((d) => d < f.day).length + Math.max(0, (f.book.readCount ?? 0) - (f.book.finished ?? []).length) > 0),
    ),
  ]
}
