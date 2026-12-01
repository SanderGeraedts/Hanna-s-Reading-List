import type { Book } from './library'
import type { ChoiceEvent } from './creatures/choices'

/**
 * A rich demo shelf for local testing only (T-0153): about 70 made-up books with a year of
 * reading, for the signed-out shelf of the dev server. It is loaded by `?demo=1` only while
 * `import.meta.env.DEV` is true (see `devDemoLoader.ts`); a production build never contains it.
 * Nothing here talks to a server: it only fills this browser's own signed-out storage.
 */

/** Marker the build check looks for: it must never appear in a production build. */
export const DEV_DEMO_MARKER = 'hrl-dev-demo-shelf'

const DAY = 86_400_000
const toUtc = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10))
const addDays = (d: string, n: number) => new Date(toUtc(d) + n * DAY).toISOString().slice(0, 10)
const daysBetween = (a: string, b: string) => Math.round((toUtc(b) - toUtc(a)) / DAY)

/** A small seeded random number generator, so the demo is the same every time. */
function seeded(seed: number) {
  let h = seed >>> 0
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    h ^= h >>> 16
    h = (h + 0x9e3779b9) >>> 0
    return h / 4294967296
  }
}

const COLOURS = ['#7b2d26', '#1f4e5f', '#2f5d3a', '#c9a227', '#5a3d80', '#b85c38', '#2d4a7a', '#8a3b5c', '#4e6b3c', '#a3485a', '#3b6e6e', '#d08a4a', '#6c4a8c', '#9b7b2f', '#2c3e50', '#b07aa1']
const GENRES = ['Fantasy', 'Romance', 'Mystery', 'Literary fiction', 'Science fiction', 'Historical fiction', 'Thriller', 'Cozy', 'Non-fiction', 'Young adult']
const LANGS = ['en', 'en', 'en', 'nl', 'nl', 'de']
const WORDS = ['Salt', 'Glass', 'Winter', 'Letters', 'Night', 'Garden', 'Ember', 'Harbour', 'Willow', 'Paper', 'Star', 'River', 'Silver', 'Orchard', 'Fox', 'Lantern', 'Velvet', 'Tide', 'Ash', 'Meadow', 'Clock', 'Raven', 'Honey', 'Stone']
const AUTHORS = ['Mira Holt', 'Jonas Veld', 'Ada Brennan', 'Lotte de Wit', 'Elias Fern', 'Noor Bakker', 'Clara Stein', 'Theo Marsh', 'Isa Lindqvist', 'Ruben Hale']

interface Plan {
  book: Book
  /** pages (or page-equivalents) left to read in the year's timeline */
  left: number
}

/**
 * The demo books for `today` (yyyy-mm-dd, at least 1 December of the year before is fine):
 * reading on most days of the year, finishes spread through it, series in every state.
 */
export function demoShelf(today: string): Book[] {
  const rnd = seeded(20261129)
  const pick = <T>(list: readonly T[]) => list[Math.floor(rnd() * list.length)]
  const year = today.slice(0, 4)
  const yearStart = `${year}-01-01`
  const at = toUtc(`${+year - 1}-12-01`)
  let n = 0
  const make = (over: Partial<Book> & { title: string }): Book => {
    n++
    return {
      id: `demo-${n}`,
      authors: [pick(AUTHORS)],
      color: COLOURS[n % COLOURS.length],
      status: 'want',
      addedAt: at + n * 60_000,
      editedAt: at + n * 60_000,
      genres: [pick(GENRES)],
      language: pick(LANGS),
      formats: ['paperback'],
      ...over,
    }
  }
  const title = () => `The ${pick(WORDS)} ${pick(WORDS)}`

  // ---- the year's queue of books she reads through, in order -------------------------------
  const queue: Book[] = []
  const series = (name: string, count: number, pages: number, genre: string) =>
    Array.from({ length: count }, (_, i) => make({ title: `${name} ${i + 1}`, series: name, seriesIndex: i + 1, pages: pages + i * 40, genres: [genre], language: 'en' }))
  const lantern = series('The Lantern Isles', 4, 330, 'Fantasy') // finished: a lantern on the path
  const moonfall = series('Moonfall Academy', 3, 300, 'Young adult') // all caught up
  const crown = series('The Hollow Crown', 4, 420, 'Fantasy') // 1–2 read, 3 near the end, 4 waiting
  const saga = series('Dragon Saga', 3, 280, 'Fantasy') // a series egg today

  const standalone = (over: Partial<Book> = {}) => make({ title: title(), pages: 180 + Math.floor(rnd() * 380), ...over })
  const early = Array.from({ length: 14 }, () => standalone())
  const mid = Array.from({ length: 12 }, () => standalone())
  const storytel = make({ title: 'The Whispering Orchard', formats: ['storytel'], storytelId: 'demo-storytel-1', minutes: 620, pages: undefined, genres: ['Mystery'] })
  // short books for the last week, so five finishes since the creatures began bring an egg
  const short = Array.from({ length: 6 }, (_, i) => make({ title: `Little ${pick(WORDS)} Tales ${i + 1}`, pages: 110 + i * 6, genres: ['Cozy'] }))
  queue.push(...early.slice(0, 5), lantern[0], lantern[1], ...early.slice(5, 9), lantern[2], lantern[3], storytel, ...early.slice(9), moonfall[0], moonfall[1], moonfall[2], ...mid.slice(0, 6), crown[0], crown[1], ...mid.slice(6))

  // a sleep-read series: a little every night on some days, the only reading on a few
  const sleep = Array.from({ length: 3 }, (_, i) => make({ title: `Bedtime Fox ${i + 1}`, series: 'Bedtime Fox', seriesIndex: i + 1, pages: 90, sleepRead: true, genres: ['Cozy'] }))

  const size = (b: Book) => b.pages ?? Math.round((b.minutes ?? 300) / 1.5)
  let q = 0
  const plans: Plan[] = queue.map((book) => ({ book, left: size(book) }))
  const shortPlans: Plan[] = short.map((book) => ({ book, left: size(book) }))
  // a steady pace that reaches the end of the queue the day before the last week
  const totalLeft = () => plans.slice(q).reduce((t, p) => t + p.left, 0)
  const log = (b: Book, day: string, share: number) => {
    b.readingLog = { ...(b.readingLog ?? {}), [day]: Math.round(((b.readingLog?.[day] ?? 0) + share) * 1000) / 1000 }
  }

  // ---- walk the year: a few gaps, a few sleep-only days, the last ten days all read ---------
  const lastWeek = addDays(today, -6)
  let sleepAt = 0
  for (let day = yearStart; day < lastWeek; day = addDays(day, 1)) {
    const recent = daysBetween(day, today) <= 10
    const r = rnd()
    if (!recent && r < 0.07) continue // a day without reading
    if (!recent && r < 0.11) {
      const s = sleep[sleepAt % sleep.length]
      log(s, day, 0.08)
      continue
    }
    const daysLeft = Math.max(1, daysBetween(day, lastWeek))
    let pages = Math.max(10, Math.round((totalLeft() / (daysLeft * 0.9)) * (0.7 + rnd() * 0.6)))
    while (pages > 0 && q < plans.length) {
      const p = plans[q]
      if (p.book.status === 'want') {
        p.book.status = 'reading'
        p.book.started = [day]
      }
      const take = Math.min(pages, p.left)
      log(p.book, day, take / size(p.book))
      p.left -= take
      pages -= take
      if (p.left <= 0) finish(p.book, day)
      if (p.left <= 0) q++
    }
    if (rnd() < 0.3) log(sleep[sleepAt % sleep.length], day, 0.05)
    if (rnd() < 0.02) sleepAt++
  }
  function finish(b: Book, day: string) {
    b.status = 'read'
    b.finished = [...(b.finished ?? []), day]
    b.readCount = (b.readCount ?? 0) + 1
    b.progress = 1
    b.rating = 3 + Math.floor(rnd() * 3)
    b.ratingAsked = day
  }

  // the last week: the short books, quickly, one after another (an egg, the shop's stock)
  let k = 0
  for (let day = lastWeek; day < today; day = addDays(day, 1)) {
    let pages = 120
    while (pages > 0 && k < shortPlans.length) {
      const p = shortPlans[k]
      if (p.book.status === 'want') {
        p.book.status = 'reading'
        p.book.started = [day]
      }
      const take = Math.min(pages, p.left)
      log(p.book, day, take / size(p.book))
      p.left -= take
      pages -= take
      if (p.left <= 0) {
        finish(p.book, day)
        k++
      }
    }
  }
  // anything the walk didn't reach stays unread
  for (const p of [...plans.slice(q), ...shortPlans.slice(k)]) if (p.book.status === 'reading') p.book.progress = Math.min(0.95, 1 - p.left / size(p.book))

  // ---- what she is reading now ------------------------------------------------------------
  const recentDays = (from: number, share: number) => Array.from({ length: from }, (_, i) => [addDays(today, -from + i + 1), share] as const)
  // The Hollow Crown 3: near the end (about 93%)
  const crown3 = crown[2]
  crown3.status = 'reading'
  crown3.started = [addDays(today, -12)]
  crown3.readingLog = Object.fromEntries(recentDays(12, 0.0775))
  crown3.progress = 0.93
  // a thick one, a little a day
  const thick = make({ title: 'The Long Winter Archive', pages: 940, status: 'reading', genres: ['Historical fiction'], formats: ['hardcover'] })
  thick.started = [addDays(today, -20)]
  thick.readingLog = Object.fromEntries(recentDays(20, 0.012))
  thick.progress = 0.24
  // Dragon Saga 1 started and finished today (a series egg), 2 just begun
  Object.assign(saga[0], { status: 'read', started: [today], finished: [today], readCount: 1, progress: 1, rating: 5, ratingAsked: today, readingLog: { [today]: 1 } })
  Object.assign(saga[1], { status: 'reading', started: [today], progress: 0.04, readingLog: { [today]: 0.04 } })
  // the sleep read she is in the middle of
  const bedtime = sleep[sleepAt % sleep.length]
  if (bedtime.status !== 'read') Object.assign(bedtime, { status: 'reading', progress: 0.4 })
  // the sleep reads before it are finished (no rating asked: D-0102), the ones after it waiting
  for (const [i, s] of sleep.entries()) {
    if (s === bedtime) continue
    const days = Object.keys(s.readingLog ?? {}).sort()
    if (i < sleep.indexOf(bedtime) && days.length) Object.assign(s, { status: 'read', readCount: 1, progress: 1, started: [days[0]], finished: [days.at(-1)!] })
  }

  // ---- re-reads, last year's books, wishes, a lent book --------------------------------------
  const lastYear = (i: number) => `${+year - 1}-${String(3 + i).padStart(2, '0')}-14`
  const before = Array.from({ length: 6 }, (_, i) =>
    standalone({ status: 'read', readCount: 1, finished: [lastYear(i)], progress: 1, rating: 4, ratingAsked: lastYear(i), started: [addDays(lastYear(i), -9)] }),
  )
  // two of this year's books were re-reads: read once last year too
  const rereads = queue.filter((b) => b.status === 'read' && !b.series).slice(2, 4)
  for (const [i, b] of rereads.entries()) {
    b.finished = [lastYear(i + 6), ...(b.finished ?? [])]
    b.readCount = (b.readCount ?? 1) + 1
  }
  const lent = standalone({ status: 'read', readCount: 1, finished: [`${year}-02-20`], progress: 1, rating: 5, ratingAsked: `${year}-02-20`, lent: { to: 'Sanne', since: addDays(today, -45) } })
  const wishes = Array.from({ length: 5 }, (_, i) => standalone({ wish: true, price: 12.5 + i * 3.25, status: 'want' }))
  const unread = Array.from({ length: 4 }, () => standalone())

  // ---- how the books look (BOOKS A): hardcovers, a classic, e-readers, CD cases, a library book ----
  // set after the walk, without the random numbers, so every other demo book stays as it was
  for (const b of [before[0], mid[2], early[3], unread[2]]) b.formats = ['hardcover']
  Object.assign(before[1], { year: 1847, genres: ['Classics'] })
  Object.assign(before[2], { formats: ['ebook'] })
  Object.assign(mid[5], { formats: ['ebook'] })
  Object.assign(unread[0], { formats: ['audiobook'], minutes: 380 })
  Object.assign(unread[1], { formats: ['library'] })
  Object.assign(early[6], { year: 1978 })
  // ---- life on the shelf (BOOKS B): a paper book she also has on Storytel, and one she didn't finish ----
  Object.assign(early[0], { formats: ['paperback', 'storytel'] })
  Object.assign(unread[3], { status: 'dnf', progress: 0.4 })

  return [...queue, ...short, ...sleep, thick, crown[2], crown[3], saga[0], saga[1], saga[2], ...before, lent, ...wishes, ...unread].filter((b, i, all) => all.indexOf(b) === i)
}

/**
 * Her creatures for the demo: the welcome egg hatched as a red fox named Pip and put on the
 * shelf, and the first milestone egg hatched too, so the den and the shelf pet show.
 */
export function demoCreatureLog(today: string): ChoiceEvent[] {
  const at = toUtc(addDays(today, -5)) + 10 * 3_600_000
  return [
    { id: 'demo-hatch-welcome', at, kind: 'hatch', egg: 'welcome', species: 'red-fox' },
    { id: 'demo-name-welcome', at: at + 1000, kind: 'name', key: 'welcome', name: 'Pip' },
    { id: 'demo-shelf', at: at + 2000, kind: 'shelf', key: 'shelf', pet: 'welcome' } as unknown as ChoiceEvent,
    { id: 'demo-current', at: at + 3000, kind: 'current', key: 'pet', pet: 'welcome' },
    { id: 'demo-hatch-books-5', at: toUtc(today) + 9 * 3_600_000, kind: 'hatch', egg: 'm:books-5' },
  ]
}
