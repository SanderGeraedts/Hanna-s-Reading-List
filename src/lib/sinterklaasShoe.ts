import type { Book } from './library'
import { timesRead } from './library'
import { addDays } from './creatures/days'
import { mixedHash } from './creatures/hash'
import { daysBetween, intocht } from './celebrations'
import type { RoomTouch } from './celebrations'
import { isSomeday, sleepShelfIds } from './someday'
import { PEPERNOTEN_A_DAY, pepernootCollected, pepernotenIn, shoeOffsets, shoeOutOn, sintFor } from './sintStore'
import type { SintRecord } from './sintStore'

/**
 * Sinterklaas extras (Hanna, 5 December 2026), worked out from the date, her reading days and her
 * small `sint` record in the extras (sintStore.ts):
 *
 * 1. Shoe evenings: from the intocht to 5 December, after 18:00 on a day she read, "Put your shoe
 *    out?". The next morning a small surprise is in it: a pepernoot, a chocolate coin, a sticker, a
 *    bookmark or a new Sinterklaas liedje. Which one is fixed per morning by the year's BATCH
 *    (`SHOE_BATCHES`), like the keepsakes and the music; a month before the intocht of a year
 *    without its own batch a line asks for a new one (it uses the last batch until then).
 * 3. Pepernoten on the shelf: on her reading days in the Sinterklaas weeks one to three pepernoten
 *    hide between the books; a tap collects one; the tally keeps growing year after year.
 * 4. The surprise book on 5 December: Sinterklaas picks a book from her pile, wrapped, with a rhyme.
 *
 * Days are yyyy-mm-dd strings on the device's own clock.
 */

const yearOf = (day: string) => Number(day.slice(0, 4))
const pad = (n: number) => String(n).padStart(2, '0')
const dayOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

/** The evenings her shoe can go out start at this hour. */
export const SHOE_HOUR = 18
/** The shoe's surprise stays in the room until this hour the next morning. */
export const MORNING_UNTIL = 12

/** Day `day` counted from the intocht of its year (0 = the intocht), or null outside the Sinterklaas weeks (to 6 December). */
export function sintOffset(day: string): number | null {
  const year = yearOf(day)
  const from = intocht(year)
  if (day < from || day > `${year}-12-06`) return null
  return daysBetween(from, day)
}

/** The day `offset` days after `year`'s intocht. */
export const sintDay = (year: number, offset: number) => addDays(intocht(year), offset)

/** The evenings a shoe may go out: from the intocht up to 5 December. */
export const shoeEveningDay = (day: string) => sintOffset(day) !== null && day <= `${yearOf(day)}-12-05`

/** The evenings her shoe was out in `year`, oldest first. */
export const shoeEvenings = (rec: SintRecord | undefined, year: number): string[] => shoeOffsets(rec, year).map((o) => sintDay(year, o))

/** The mornings after those evenings (the surprise mornings), oldest first. */
export const shoeMornings = (rec: SintRecord | undefined, year: number): string[] => shoeEvenings(rec, year).map((d) => addDays(d, 1))

/** Her shoe is out on the evening of `day`. */
export function shoeOutOnEvening(rec: SintRecord | undefined, day: string): boolean {
  const o = sintOffset(day)
  return o !== null && shoeOutOn(rec, yearOf(day), o)
}

/** "Put your shoe out?" shows: a shoe evening, from 18:00, she read today and the shoe isn't out yet. */
export function canPutShoeOut(now: Date, readToday: boolean, rec: SintRecord | undefined): boolean {
  const day = dayOf(now)
  return readToday && now.getHours() >= SHOE_HOUR && shoeEveningDay(day) && !shoeOutOnEvening(rec, day)
}

/**
 * Her shoe in the room now: 'evening' from the moment she put it out until midnight, 'morning'
 * (with its surprise) the next morning until 12:00. Null otherwise.
 */
export function shoeInRoom(now: Date, rec: SintRecord | undefined): 'evening' | 'morning' | null {
  const day = dayOf(now)
  if (shoeOutOnEvening(rec, day)) return 'evening'
  if (now.getHours() < MORNING_UNTIL && shoeOutOnEvening(rec, addDays(day, -1))) return 'morning'
  return null
}

// ---- the shoe's surprises: a yearly batch ---------------------------------------------------------

export type ShoeSurpriseKind = 'pepernoot' | 'coin' | 'sticker' | 'bookmark' | 'liedje'
export interface ShoeSurprise {
  kind: ShoeSurpriseKind
  emoji: string
  name: string
}

/**
 * The surprises, one batch a year (Sander or Hanna adds the next year here; never change an old
 * one). A morning's surprise is the batch's entry at its day from the intocht (going round).
 */
export const SHOE_BATCHES: Readonly<Record<number, readonly ShoeSurprise[]>> = {
  2026: [
    { kind: 'liedje', emoji: '🎵', name: 'A new Sinterklaas liedje' },
    { kind: 'pepernoot', emoji: '🍪', name: 'A handful of pepernoten' },
    { kind: 'sticker', emoji: '🐴', name: "A sticker of the Sint's white horse" },
    { kind: 'liedje', emoji: '🎵', name: 'A new Sinterklaas liedje' },
    { kind: 'coin', emoji: '🪙', name: 'A chocolate coin' },
    { kind: 'bookmark', emoji: '🔖', name: 'A bookmark with a little steamboat' },
    { kind: 'liedje', emoji: '🎵', name: 'A new Sinterklaas liedje' },
    { kind: 'sticker', emoji: '🎨', name: 'A sticker of a Piet with a feather cap' },
    { kind: 'coin', emoji: '🪙', name: 'A chocolate coin with a mitre on it' },
    { kind: 'bookmark', emoji: '🔖', name: 'A red-and-gold bookmark from the Sint' },
  ],
}

/** The batch a year uses: its own, else the latest before it (none before the first). */
export function shoeBatchFor(year: number, batches: Readonly<Record<number, readonly ShoeSurprise[]>> = SHOE_BATCHES): readonly ShoeSurprise[] {
  let best: number | null = null
  for (const y of Object.keys(batches).map(Number)) if (y <= year && (best === null || y > best)) best = y
  return best === null ? [] : batches[best]
}

/** The surprise in her shoe on `morning` (the day after a shoe evening), or null outside the weeks. */
export function shoeSurprise(morning: string, batches: Readonly<Record<number, readonly ShoeSurprise[]>> = SHOE_BATCHES): ShoeSurprise | null {
  const o = sintOffset(morning)
  const list = shoeBatchFor(yearOf(morning), batches)
  if (o === null || o < 1 || !list.length) return null
  return list[(o - 1) % list.length]
}

/** The shoe mornings that brought a liedje: what `sinterklaasLiedjes` learns from. */
export const liedjeMornings = (rec: SintRecord | undefined, year: number, batches: Readonly<Record<number, readonly ShoeSurprise[]>> = SHOE_BATCHES): string[] =>
  shoeMornings(rec, year).filter((m) => shoeSurprise(m, batches)?.kind === 'liedje')

/** How long before the intocht the line asking for a new batch of shoe surprises shows. */
export const SHOE_ASK_DAYS = 30
export const SHOE_ASK_LINE = 'Time to ask for a new batch of shoe surprises for Sinterklaas!'

/** In the month before the intocht of a year without its own batch: the ask line. Null otherwise. */
export function shoeAskLine(today: string, batches: Readonly<Record<number, readonly ShoeSurprise[]>> = SHOE_BATCHES): { year: number; line: string } | null {
  const year = yearOf(today)
  if (batches[year]) return null
  const start = intocht(year)
  if (today >= start || today < addDays(start, -SHOE_ASK_DAYS)) return null
  return { year, line: SHOE_ASK_LINE }
}

// ---- pepernoten on the shelf ----------------------------------------------------------------------

export interface Pepernoot {
  /** 0 to 2: which of the day's pepernoten */
  i: number
  /** where it hides: a number to pick its book with (`pepernootBook`) */
  seed: number
}

/** Today's pepernoten still on the shelf: one to three on a reading day in the Sinterklaas weeks, less the ones she collected. */
export function pepernotenToday(day: string, readToday: boolean, rec: SintRecord | undefined): Pepernoot[] {
  const o = sintOffset(day)
  if (o === null || !readToday) return []
  const n = 1 + (mixedHash(`pepernoten:${day}`) % PEPERNOTEN_A_DAY)
  const out: Pepernoot[] = []
  for (let i = 0; i < n; i++) if (!pepernootCollected(rec, yearOf(day), o, i)) out.push({ i, seed: mixedHash(`pepernoot:${day}:${i}`) })
  return out
}

/** The book a pepernoot hides next to, from the books on the shelf now (in shelf order); two never share one while there are enough. */
export function pepernootBooks(list: readonly Pepernoot[], ids: readonly string[]): Map<number, string> {
  const out = new Map<number, string>()
  if (!ids.length) return out
  const used = new Set<number>()
  for (const p of list) {
    let k = p.seed % ids.length
    for (let tries = 0; used.has(k) && tries < ids.length; tries++) k = (k + 1) % ids.length
    used.add(k)
    out.set(p.i, ids[k])
  }
  return out
}

/** How far above a row's board the view must still reach for a pepernoot there to count as in view (it, and a bit of the books above it). */
export const PEPERNOOT_ROOM_ABOVE = 0.12
/** …and how far below the board the view must reach. */
export const PEPERNOOT_ROOM_BELOW = 0.02
/** On a computer the pepernoten keep off a board lower than this: the floor's pieces stand in front of it. */
export const PEPERNOOT_FLOOR_CLEAR = 0.25

/**
 * The rows (0 = top) whose board shows in the first view, from the part of the case the first view
 * takes in (`lo` to `hi`, world heights, the header and the phone's page bar already left out):
 * the bottom rows of the tall computer case, the top rows on an upright phone (Hanna, 5 December
 * 2026: she should find them without scrolling). `minFloor`: a board lower than this is left out
 * (on a computer the floor's pieces, her dog, the shoe, the pumpkins or the tree, stand in front of
 * the bottom shelf). None in view: every row, so they still show.
 */
export function rowsInView(rows: number, lo: number, hi: number, floorY: (row: number) => number, minFloor = -Infinity): number[] {
  const all = Array.from({ length: rows }, (_, r) => r)
  if (!(hi > lo)) return all
  const seen = all.filter((r) => floorY(r) >= minFloor && floorY(r) - PEPERNOOT_ROOM_BELOW >= lo && floorY(r) + PEPERNOOT_ROOM_ABOVE <= hi)
  return seen.length ? seen : all
}

/**
 * The books a pepernoot may hide by: those on a row in view (`rows`) and not where something covers
 * them in the first view (`hidden`, stretches from x to x: the rolling ladder on a computer, the
 * buttons along a phone's edges); none there, those on a row in view; none there either, all of them.
 */
export function pepernootCandidates<T extends { row: number; x: number }>(books: readonly T[], rows: readonly number[], hidden: ReadonlyArray<readonly [number, number]> = []): T[] {
  const onRows = books.filter((b) => rows.includes(b.row))
  const seen = onRows.filter((b) => !hidden.some(([l, r]) => b.x >= l && b.x <= r))
  return seen.length ? seen : onRows.length ? onRows : [...books]
}

/** "Pepernoten: 23": every pepernoot she has collected, this year and before. */
export function pepernotenTally(rec: SintRecord | undefined, year: number): number {
  const r = sintFor(rec, year)
  return (r.t ?? 0) + pepernotenIn(r)
}

// ---- the surprise book on 5 December -------------------------------------------------------------

/** Her pile: unread books she wants to read (no wishes, no sleep reads, nothing on Someday). */
function pileOf(books: readonly Book[]): Book[] {
  const sleep = sleepShelfIds(books)
  return books.filter((b) => b.status === 'want' && !b.wish && timesRead(b) === 0 && !isSomeday(b) && !sleep.has(b.id))
}

/**
 * The book Sinterklaas picks from her pile for `year`'s 5 December: the same all day, on every
 * device. Each book draws its own number for the year and the lowest wins, so a book she adds to
 * her pile that day doesn't swap the present for another (bug hunt, 5 December 2026); and a book
 * she starts on 5 December still counts, so starting the present keeps it hers.
 */
export function surpriseBook(books: readonly Book[], year: number): Book | null {
  const day = `${year}-12-05`
  const sleep = sleepShelfIds(books)
  const startedToday = books.filter((b) => !b.wish && b.status === 'reading' && !sleep.has(b.id) && (b.started ?? []).includes(day))
  let best: { b: Book; h: number } | null = null
  for (const b of [...pileOf(books), ...startedToday]) {
    const h = mixedHash(`sint-book:${year}:${b.id}`)
    if (!best || h < best.h || (h === best.h && b.id < best.b.id)) best = { b, h }
  }
  return best?.b ?? null
}

/** Shows on 5 December (all day). */
export const surpriseBookDay = (day: string) => day.slice(5) === '12-05'

/** The little rhyme that comes with it. */
export function surpriseRhyme(book: Pick<Book, 'title' | 'authors'>, year: number): string[] {
  const by = book.authors?.[0] ? ` by ${book.authors[0]}` : ''
  return year % 2 === 0
    ? ['Sinterklaas looked through your pile with care,', 'and found this book just waiting there.', `“${book.title}”${by}, wrapped up tight:`, 'a cosy read for a winter night!']
    : ['Piet climbed up the shelf today', 'and took one book from where it lay.', `“${book.title}”${by} is yours to start:`, 'the Sint picked it with all his heart!']
}

// ---- the room ----------------------------------------------------------------------------------

/**
 * What her Sinterklaas weeks add to the room now (on top of `roomTouches`): the Pieten from the
 * intocht to the morning of 6 December, and her shoe on a shoe evening and, with its small
 * surprise, the morning after. Nothing while Sinterklaas is switched off.
 */
export function sintRoomTouches(now: Date, rec: SintRecord | undefined, on = true): RoomTouch[] {
  if (!on) return []
  const day = dayOf(now)
  const out: RoomTouch[] = []
  if (sintOffset(day) !== null && (day < `${yearOf(day)}-12-06` || now.getHours() < MORNING_UNTIL)) out.push('sint-pieten')
  const shoe = shoeInRoom(now, rec)
  if (shoe) out.push('sint-shoe')
  if (shoe === 'morning') out.push('sint-gift')
  return out
}
