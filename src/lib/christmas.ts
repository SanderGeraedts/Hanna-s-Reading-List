import type { Book } from './library'
import { allFinishes } from './stats'
import { addDays } from './creatures/days'
import { mixedHash } from './creatures/hash'
import { BATCHES } from './christmasBatches'
import type { ChristmasBatch, ChristmasDecoration } from './christmasBatches'

/**
 * Christmas (D-0113): the Advent calendar's doors, the Advent wreath's candles, the Christmas
 * room's tree lights, the new-batch line and the collection, all worked out again from her
 * reading days and the date every time. Nothing here is saved, and no event is written.
 * Days are yyyy-mm-dd strings on the device's own clock.
 */

/** Doors in the calendar, 1 to 24 December. */
export const DOORS = 24
/** Cookies behind every door (D-0113 §2). */
export const DOOR_TREAT = 5
/** Older years' decorations shown in the room on a December day (D-0113 §7). */
export const OLDER_PICK = 6
/** At most this many decorations drawn in the room (D-0113 §5). */
export const MAX_ROOM_DECOR = DOORS + OLDER_PICK

const yearOf = (day: string) => Number(day.slice(0, 4))
const monthOf = (day: string) => Number(day.slice(5, 7))
const dateOf = (day: string) => Number(day.slice(8, 10))

/**
 * Her reading days: every day with a reading share in any book's `readingLog` or a finish (sleep
 * reads count, they are books like any other). `kept` takes the kept days of removed books once
 * T-0143 (D-0110) is in.
 */
export function christmasDays(books: readonly Book[], kept: Iterable<string> = []): Set<string> {
  const out = new Set<string>(kept)
  for (const b of books) for (const [day, share] of Object.entries(b.readingLog ?? {})) if (share > 0) out.add(day)
  for (const f of allFinishes(books as Book[])) if (f.day) out.add(f.day)
  return out
}

/**
 * How many doors are open in `year`'s calendar on `today`: reading on day d of December opens
 * door d and every door before it, so the open doors are always 1 to n. A door never opens
 * before its date and is never lost; a later year starts closed again.
 */
export function openDoors(days: Iterable<string>, year: number, today: string): number {
  let n = 0
  const from = `${year}-12-01`
  for (const day of days) {
    if (day < from || day > today || yearOf(day) !== year) continue
    n = Math.max(n, Math.min(DOORS, dateOf(day)))
  }
  return n
}

/** Cookies from opened doors through `day`, in every December up to it (counted in `earnedThrough`). */
export function doorTreatsThrough(days: Iterable<string>, day: string): number {
  const list = [...days]
  const years = new Set(list.filter((d) => monthOf(d) === 12 && d <= day).map(yearOf))
  let n = 0
  for (const y of years) n += openDoors(list, y, day)
  return n * DOOR_TREAT
}

/** The batch a year uses: the latest one whose year is that year or earlier; none before the first. */
export function batchFor(year: number, batches: readonly ChristmasBatch[] = BATCHES): ChristmasBatch | undefined {
  let out: ChristmasBatch | undefined
  for (const b of batches) if (b.year <= year && (!out || b.year > out.year)) out = b
  return out
}

/** Whether today is in December: the calendar card and the Christmas room show. */
export const isDecember = (today: string) => monthOf(today) === 12

/**
 * Advent (Hanna, 29 November 2026): from the first Advent Sunday when that comes before 1 December
 * (29 November 2026), else from 1 December, to 31 December. The calendar card shows then; the
 * doors still open only 1 to 24 December.
 */
export function adventSeason(today: string): boolean {
  const year = yearOf(today)
  const first = adventSundays(year)[0]
  const dec1 = `${year}-12-01`
  const start = first < dec1 ? first : dec1
  return today >= start && today <= `${year}-12-31`
}

/** 1 to 6 January: Christmas lasts until Three Kings (Hanna, 4 December 2026). */
export const twelfthDays = (today: string) => today.slice(5, 7) === '01' && today.slice(8, 10) <= '06'

/** The December a Christmas day belongs to: 1 to 6 January still count for the year before. */
export const christmasYear = (today: string) => (twelfthDays(today) ? yearOf(today) - 1 : yearOf(today))

/**
 * The Christmas season: Advent, and on until 6 January (Three Kings, Hanna, 4 December 2026). The
 * Christmas room, the tree, the wreath and the decorations show then.
 */
export function christmasSeason(today: string): boolean {
  return adventSeason(today) || twelfthDays(today)
}

const dayOf = (now: Date) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`

/** The Christmas room shows in the Christmas season; the rest of the year D-0045's seasons. */
export const christmasRoom = (now: Date) => christmasSeason(dayOf(now))

/** The tree's lights: one bulb per open door, the star only once door 24 is open. */
export function treeLights(doorsOpen: number): { bulbs: number; star: boolean } {
  const bulbs = Math.max(0, Math.min(DOORS, doorsOpen))
  return { bulbs, star: bulbs >= DOORS }
}

// ---------------------------------------------------------------------------
// The Advent wreath (D-0113 §4)
// ---------------------------------------------------------------------------

/** The four Advent Sundays: the last Sunday on or before 24 December, and 7, 14 and 21 days before it. */
export function adventSundays(year: number): string[] {
  const eve = `${year}-12-24`
  const weekday = new Date(Date.UTC(year, 11, 24)).getUTCDay()
  const fourth = addDays(eve, -weekday)
  return [21, 14, 7, 0].map((n) => addDays(fourth, -n))
}

/** How many candles are lit on `today`, or null when the wreath isn't shown (before the first Sunday, or from 1 January). */
export function litCandles(today: string): number | null {
  // until Three Kings all four stay lit
  if (twelfthDays(today)) return 4
  const sundays = adventSundays(yearOf(today))
  if (today < sundays[0] || today > `${yearOf(today)}-12-31`) return null
  return sundays.filter((s) => s <= today).length
}

// ---------------------------------------------------------------------------
// The calendar card
// ---------------------------------------------------------------------------

export type DoorState = 'open' | 'waiting' | 'later'

/** A door's look: open; its date has come but it is still closed; or its date hasn't come. */
export function doorState(door: number, doorsOpen: number, today: string): DoorState {
  if (door <= doorsOpen) return 'open'
  if (!isDecember(today)) return 'later'
  return door <= Math.min(DOORS, dateOf(today)) ? 'waiting' : 'later'
}

const doorRange = (a: number, b: number) => (a === b ? `door ${a}` : `doors ${a} to ${b}`)

/** The card's status line (T-0146 Design), or null outside December. */
export function calendarStatus(days: ReadonlySet<string>, today: string): string | null {
  if (!adventSeason(today)) return null
  if (!isDecember(today)) return 'Door 1 opens on 1 December.'
  const year = yearOf(today)
  const n = openDoors(days, year, today)
  const before = openDoors(days, year, addDays(today, -1))
  const date = dateOf(today)
  if (date > DOORS) return n >= DOORS ? "You've opened every door!" : `Read today to open ${doorRange(n + 1, DOORS)}.`
  if (days.has(today)) {
    const opened = n - before
    if (opened > 1) return `Doors ${before + 1} to ${n} are open! +${opened * DOOR_TREAT} 🍪`
    if (opened === 1) return `Door ${n} is open! +${DOOR_TREAT} 🍪`
    return date === DOORS ? `Door ${DOORS} is open.` : `Door ${date} is open. A new door tomorrow.`
  }
  if (n === 0 && date === 1) return 'Read today to open your first door.'
  return `Read today to open ${doorRange(n + 1, date)}.`
}

/** The doors that opened today (for the soft swing and the confetti), or null. */
export function openedToday(days: ReadonlySet<string>, today: string): { from: number; to: number } | null {
  if (!isDecember(today) || !days.has(today)) return null
  const year = yearOf(today)
  const n = openDoors(days, year, today)
  const before = openDoors(days, year, addDays(today, -1))
  return n > before ? { from: before + 1, to: n } : null
}

/** "Opens on 6 December" for a door's date. */
export const doorDate = (door: number) => `${door} December`

// ---------------------------------------------------------------------------
// The new-batch line (D-0113 §6)
// ---------------------------------------------------------------------------

export const BATCH_DONE_LINE = "You've opened every door! Ask for a new Christmas batch for next year."
export const BATCH_TIME_LINE = 'Time to ask for a new Christmas batch!'

/**
 * The line asking for a new batch: in the batch's own year once door 24 is open; from 1 November
 * of any later year while the batch is still the old one. Null otherwise.
 */
export function batchLine(today: string, doorsOpen: number, batches: readonly ChristmasBatch[] = BATCHES): string | null {
  const year = yearOf(today)
  const batch = batchFor(year, batches)
  if (!batch) return null
  if (batch.year === year) return doorsOpen >= DOORS ? BATCH_DONE_LINE : null
  return monthOf(today) >= 11 ? BATCH_TIME_LINE : null
}

// ---------------------------------------------------------------------------
// The outfit (D-0113 §2)
// ---------------------------------------------------------------------------

/** The outfits door 24 has given, in any year up to today: owned at price 0, no `buy` event. */
export function christmasGifts(days: Iterable<string>, today: string, batches: readonly ChristmasBatch[] = BATCHES): Set<string> {
  const out = new Set<string>()
  for (const day of days) {
    if (day > today || monthOf(day) !== 12 || dateOf(day) < DOORS) continue
    const b = batchFor(yearOf(day), batches)
    if (b) out.add(b.outfit)
  }
  return out
}

/** Every outfit any batch gives (the shop lists them). */
export const christmasOutfits = (batches: readonly ChristmasBatch[] = BATCHES) => [...new Set(batches.map((b) => b.outfit))]

// ---------------------------------------------------------------------------
// The collection (D-0113 §7)
// ---------------------------------------------------------------------------

export type TileState = 'found' | 'to-find' | 'not-found'

export interface CollectionYear {
  batch: ChristmasBatch
  /** doors opened in the batch's own year */
  found: number
  tiles: Array<{ door: number; decoration: ChristmasDecoration; fact: string; state: TileState }>
}

/**
 * Every batch that has started, newest first, with the doors she opened in its own year. A year
 * that reuses an older batch unlocks nothing new, so it has no group of its own.
 */
export function christmasCollection(days: Iterable<string>, today: string, batches: readonly ChristmasBatch[] = BATCHES): CollectionYear[] {
  const list = [...days]
  const out: CollectionYear[] = []
  for (const batch of [...batches].sort((a, b) => b.year - a.year)) {
    if (today < `${batch.year}-12-01`) continue
    const found = openDoors(list, batch.year, today)
    const thisDecember = yearOf(today) === batch.year
    out.push({
      batch,
      found,
      tiles: batch.decorations.map((decoration, i) => ({
        door: i + 1,
        decoration,
        fact: batch.facts[i],
        state: i < found ? 'found' : thisDecember ? 'to-find' : 'not-found',
      })),
    })
  }
  return out
}

/** How many decorations she has in all years. */
export const collectionCount = (c: readonly CollectionYear[]) => c.reduce((n, y) => n + y.found, 0)

/**
 * The decorations in the room on a December day: all of this year's opened ones in door order,
 * then at most 6 older ones from her collection, a pick that stays the same all day and changes
 * from day to day. None outside December.
 */
export function roomDecorations(days: Iterable<string>, today: string, batches: readonly ChristmasBatch[] = BATCHES): ChristmasDecoration[] {
  if (!christmasSeason(today)) return []
  const list = [...days]
  const year = christmasYear(today)
  const batch = batchFor(year, batches)
  if (!batch) return []
  const mine = batch.decorations.slice(0, openDoors(list, year, today))
  const shown = new Set(mine.map((x) => x.id))
  const older = christmasCollection(list, today, batches)
    .filter((y) => y.batch.year < year)
    .flatMap((y) => y.tiles.filter((t) => t.state === 'found' && !shown.has(t.decoration.id)).map((t) => t.decoration))
  const pick = older
    .map((x) => ({ x, k: mixedHash(`${today}:${x.id}`) }))
    .sort((a, b) => a.k - b.k)
    .slice(0, OLDER_PICK)
    .map((p) => p.x)
  return [...mine, ...pick].slice(0, MAX_ROOM_DECOR)
}

/** The decoration and fact behind a door this year. */
export function doorContent(today: string, door: number, batches: readonly ChristmasBatch[] = BATCHES) {
  const batch = batchFor(yearOf(today), batches)
  if (!batch) return null
  return { decoration: batch.decorations[door - 1], fact: batch.facts[door - 1], outfit: door === DOORS ? batch.outfit : undefined }
}

/**
 * Snow at the weather window in the Christmas room (D-0113 §3): on the sill always, falling when
 * the weather is cloudy, rain or snow, or there is no town (or no fresh weather).
 */
export function windowSnow(view: { sky: string; live: boolean }, christmas: boolean): { sill: boolean; flakes: boolean } {
  const snowing = view.sky === 'snow'
  if (!christmas) return { sill: snowing, flakes: snowing }
  return { sill: true, flakes: !view.live || snowing || view.sky === 'cloudy' || view.sky === 'rain' }
}
