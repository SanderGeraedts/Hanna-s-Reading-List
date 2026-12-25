import type { Book } from './library'
import type { ChoiceEvent } from './creatures/choices'
import { LETTERS, alphabetYear } from './alphabet'
import { PILE_CAP, isSomeday, pileBooks, sleepShelfIds, toPilePatch } from './someday'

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
/**
 * 80 more demo books (Hanna, 2 December: "add more demo books to test better"): read books from
 * the last three years, a long pile (most of it resting on Someday by rule), a 6-book series half
 * read, e-books, audiobooks and Storytel listens, a few hardcovers and classics, in every genre.
 * From their own random numbers, so the books before them never change.
 */
/** how many books moreDemoBooks adds, at the end of the demo shelf */
export const MORE_DEMO_BOOKS = 80

function moreDemoBooks(
  make: (over: Partial<Book> & { title: string }) => Book,
  year: string,
  addDays: (day: string, n: number) => string,
  daysAgo: (k: number) => number,
): Book[] {
  const rnd = seeded(20261202)
  const pick = <T>(list: readonly T[]) => list[Math.floor(rnd() * list.length)]
  const name = () => `${pick(['The', 'A', 'Of', 'Under the', 'Beyond the'])} ${pick(WORDS)} ${pick(WORDS)}`
  const format = (): Partial<Book> => {
    const r = rnd()
    if (r < 0.55) return { formats: ['paperback'] }
    if (r < 0.68) return { formats: ['hardcover'] }
    if (r < 0.8) return { formats: ['ebook'] }
    if (r < 0.92) return { formats: ['storytel'], minutes: 240 + Math.floor(rnd() * 900), pages: undefined }
    return { formats: ['audiobook'], minutes: 300 + Math.floor(rnd() * 700), pages: undefined }
  }
  const day = (y: number, i: number) => `${y}-${String(1 + (i % 12)).padStart(2, '0')}-${String(3 + ((i * 7) % 24)).padStart(2, '0')}`
  const out: Book[] = []
  // 36 read books over the last three years
  for (let i = 0; i < 36; i++) {
    const y = +year - 1 - (i % 3)
    const end = day(y, i)
    out.push(
      make({
        title: name(),
        authors: [pick(AUTHORS)],
        genres: [pick(GENRES)],
        pages: 150 + Math.floor(rnd() * 500),
        ...format(),
        ...(i % 9 === 4 && { year: 1850 + i, genres: ['Classics'] }),
        status: 'read',
        readCount: 1,
        progress: 1,
        started: [addDays(end, -(4 + Math.floor(rnd() * 20)))],
        finished: [end],
        rating: 2 + Math.floor(rnd() * 4),
        ratingAsked: end,
        addedAt: daysAgo(900 - i * 10),
      }),
    )
  }
  // a 6-book series: three read, the fourth on the pile, two resting on Someday
  for (let i = 0; i < 6; i++) {
    const end = day(+year - 1, i + 2)
    out.push(
      make({
        title: `The Willow Court ${i + 1}`,
        series: 'The Willow Court',
        seriesIndex: i + 1,
        genres: ['Fantasy'],
        pages: 340 + i * 30,
        addedAt: daysAgo(500),
        ...(i < 3 ? { status: 'read', readCount: 1, progress: 1, started: [addDays(end, -12)], finished: [end], rating: 5, ratingAsked: end } : { status: 'want' }),
        ...(i === 3 && { pileFrom: addDays(`${year}-12-02`, -1) }),
      }),
    )
  }
  // 38 books waiting: old ones rest on Someday by rule, a few kept on the pile
  for (let i = 0; i < 38; i++)
    out.push(
      make({
        title: name(),
        authors: [pick(AUTHORS)],
        genres: [pick(GENRES)],
        pages: 180 + Math.floor(rnd() * 450),
        ...format(),
        status: 'want',
        addedAt: daysAgo(30 + i * 9),
        ...(i % 6 === 0 && { pileFrom: addDays(`${year}-12-02`, -1) }),
      }),
    )
  return out
}

/** a word for every letter, so a title can start with any of them */
const LETTER_WORDS = ['Amber', 'Birch', 'Cinder', 'Dune', 'Echo', 'Fern', 'Garnet', 'Heather', 'Ivy', 'Juniper', 'Kestrel', 'Linden', 'Moss', 'Nettle', 'Opal', 'Pebble', 'Quill', 'Rowan', 'Sorrel', 'Thistle', 'Umber', 'Violet', 'Wren', 'Xenia', 'Yarrow', 'Zephyr']

/**
 * Books for the A–Z scarf (T-0249), so its finished and nearly finished states can be seen on the
 * demo shelf (?view=azplan&year=…): two years ago every title letter gets done (tassels and
 * Finished!), the year before that all but Q (25 of 26). Only the letters still missing get a book,
 * finished through the year in a shuffled order, from their own random numbers.
 */
function scarfDemoBooks(
  books: Book[],
  make: (over: Partial<Book> & { title: string }) => Book,
  year: number,
  today: string,
  addDays: (day: string, n: number) => string,
): Book[] {
  const rnd = seeded(20261219)
  const out: Book[] = []
  for (const [y, skip] of [[year - 2, ''], [year - 3, 'Q']] as const) {
    const done = alphabetYear([...books, ...out], y, today, 'title').done
    const missing = LETTERS.filter((l) => !done.has(l) && l !== skip)
    for (let i = missing.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1))
      ;[missing[i], missing[j]] = [missing[j], missing[i]]
    }
    missing.forEach((l, i) => {
      const end = `${y}-${String(1 + Math.floor((i * 12) / missing.length)).padStart(2, '0')}-${String(2 + ((i * 5) % 26)).padStart(2, '0')}`
      out.push(
        make({
          title: `${LETTER_WORDS[LETTERS.indexOf(l)]} ${WORDS[Math.floor(rnd() * WORDS.length)]}`,
          authors: [AUTHORS[Math.floor(rnd() * AUTHORS.length)]],
          genres: [GENRES[Math.floor(rnd() * GENRES.length)]],
          language: 'en',
          pages: 160 + Math.floor(rnd() * 300),
          status: 'read',
          readCount: 1,
          progress: 1,
          started: [addDays(end, -(5 + Math.floor(rnd() * 15)))],
          finished: [end],
          rating: 3 + Math.floor(rnd() * 3),
          ratingAsked: end,
        }),
      )
    })
  }
  return out
}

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
  // a few pages of it last night and tonight: this week's goodnight postcard in Book post and a
  // growing moonlit bed in the Veg patch (T-0225)
  log(bedtime, addDays(today, -1), 0.05)
  log(bedtime, today, 0.05)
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

  // ---- the Someday shelf (D-0133): everything above waits on Someday by the rule; made last, so the
  // books above stay as they were. Two Storytel saves (one asks "Still want it?"), two books added
  // by hand on the pile, one of them in Up next. Dragon Saga 1, finished and rated today, brings
  // a finish card for its stars.
  const daysAgo = (k: number) => toUtc(addDays(today, -k)) + 10 * 3_600_000
  const someday = [
    make({ title: 'The Saltwater Letters', formats: ['storytel'], storytelId: 'demo-storytel-save-1', minutes: 540, pages: undefined, addedAt: daysAgo(21), editedAt: daysAgo(21), someday: { since: addDays(today, -21), storytel: true } }),
    make({ title: 'A Fox in the Orchard', formats: ['storytel'], storytelId: 'demo-storytel-save-2', minutes: 410, pages: undefined, addedAt: daysAgo(3), editedAt: daysAgo(3), someday: { since: addDays(today, -3), storytel: true } }),
    make({ title: 'The Velvet Harbour', pages: 320, addedAt: daysAgo(2), editedAt: daysAgo(2), upNext: 1 }),
    make({ title: 'Paper Stars', pages: 260, addedAt: daysAgo(1), editedAt: daysAgo(1) }),
  ]

  // ---- more books to test with (Hanna, 2 December): a fuller bookcase ----
  // made last, from their own random numbers, so every demo book above stays as it was
  const more = moreDemoBooks(make, year, addDays, daysAgo)

  const all = [...queue, ...short, ...sleep, thick, crown[2], crown[3], saga[0], saga[1], saga[2], ...before, lent, ...wishes, ...unread, ...someday, ...more].filter((b, i, all) => all.indexOf(b) === i)
  // the A–Z scarf (T-0249) finished two years ago and one letter short the year before: made last
  all.push(...scarfDemoBooks(all, make, +year, today, addDays))
  // two Bedtime Fox books waiting on the moonlit shelf of To read (T-0259): made last, so nothing above changes
  all.push(...[4, 5].map((i) => make({ title: `Bedtime Fox ${i}`, series: 'Bedtime Fox', seriesIndex: i, pages: 90, sleepRead: true, genres: ['Cozy'] })))
  // ✍️ Authors (T-0260): one author spelled three ways, merged into one page, and a co-written book;
  // made last, so nothing above changes. The read one was finished last year, so this year's numbers stay.
  const wrenRead = `${+year - 1}-09-18`
  all.push(
    make({ title: 'The Wren House', authors: ['J. K. Wren'], pages: 310, genres: ['Mystery'] }),
    make({ title: 'A Nest of Letters', authors: ['J. K. Wren'], pages: 280, genres: ['Mystery'] }),
    make({ title: 'Feathers in the Fog', authors: ['J.K. Wren'], pages: 344, genres: ['Mystery'] }),
    make({ title: 'Small Wings', authors: ['jk wren'], pages: 236, genres: ['Mystery'], status: 'read', readCount: 1, finished: [wrenRead], started: [addDays(wrenRead, -8)], progress: 1, rating: 4.5, ratingAsked: wrenRead }),
    make({ title: 'Two Pens, One Harbour', authors: ['Mira Holt', 'Ada Brennan'], pages: 360, genres: ['Literary fiction'] }),
  )
  // drawn covers, so the year poster and taken-out books show something (Hanna, 2 December)
  all.forEach((b, i) => {
    b.coverUrl ??= demoCover(b, i)
  })
  // a few stickers, so the year story's sticker slide shows
  all.filter((b) => b.status === 'read').slice(0, 4).forEach((b, i) => {
    b.reactions = i % 2 ? ['cosy'] : ['cried', 'twist']
  })
  return all
}

/**
 * `?demo=1&pile=full` (T-0259, dev only): Someday books move onto the demo pile until it holds
 * PILE_CAP, so the swap question can be tried. The demo shelf only, in this browser.
 */
export function fillDemoPile(books: Book[], today: string): Book[] {
  const sleep = sleepShelfIds(books)
  let count = pileBooks(books, sleep).length
  return books.map((b) => {
    if (count >= PILE_CAP || !isSomeday(b) || sleep.has(b.id) || b.someday?.letGo) return b
    count++
    return { ...b, ...toPilePatch(today) }
  })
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

/**
 * A drawn cover for a demo book (Hanna, 2 December: "make the demo able to show the poster"):
 * demo books have no real covers, so each gets a small picture of its own, made from its colour,
 * title and author, as an SVG data address. Nothing is fetched.
 */
export function demoCover(b: Pick<Book, 'title' | 'authors' | 'color'>, n: number): string {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  const lines: string[] = []
  for (const word of b.title.split(' ')) {
    const last = lines.at(-1)
    if (last && (last + ' ' + word).length <= 12) lines[lines.length - 1] = `${last} ${word}`
    else lines.push(word)
  }
  const shapes = [
    '<circle cx="200" cy="420" r="120" fill="#fff" fill-opacity="0.18"/>',
    '<path d="M0 470 Q150 380 300 470 V600 H0Z" fill="#fff" fill-opacity="0.2"/>',
    '<rect x="40" y="360" width="220" height="150" rx="16" fill="#fff" fill-opacity="0.16"/>',
    '<path d="M150 340 L230 500 H70Z" fill="#fff" fill-opacity="0.2"/>',
  ]
  const title = lines
    .slice(0, 4)
    .map((l, i) => `<text x="150" y="${120 + i * 46}" font-size="38" font-weight="700" text-anchor="middle" fill="#fff" font-family="Georgia, serif">${esc(l)}</text>`)
    .join('')
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="450" viewBox="0 0 300 450">` +
    `<rect width="300" height="450" fill="${esc(b.color || '#7a6a92')}"/>` +
    `<rect x="14" y="14" width="272" height="422" fill="none" stroke="#fff" stroke-opacity="0.45" stroke-width="3"/>` +
    shapes[n % shapes.length] +
    title +
    `<text x="150" y="410" font-size="20" text-anchor="middle" fill="#fff" fill-opacity="0.9" font-family="Georgia, serif">${esc(b.authors[0] ?? '')}</text>` +
    `</svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}
