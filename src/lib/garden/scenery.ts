/**
 * The scenery that arrives with her reading (D-0083 §2): garden
 * stones in the grass, a fence on the hill, a brook, a potting shed, a birdhouse, a beehive. She does not buy them and she does not
 * put them anywhere — **they arrive on their own** when her reading reaches a
 * milestone, and then they stay for good.
 *
 * It is worked out from her shelf exactly as the plants are (D-0050 §1):
 * finished books and reading days in, scenery out. **Nothing is saved** — not
 * on the device and not on the server — so her phone and the computer show the
 * same garden with no sync and nothing waiting for Sander (D-0052 §6).
 *
 * The garden **items** (`numbers.ts`) come the same way since D-0156, counted in books alone. Each has its
 * own place on the map (`mapThings.ts`). The hedge round the map is always there.
 */

export type SceneryId = 'stones' | 'fence' | 'brook' | 'birdhouse' | 'shed' | 'beehive'

export interface ScenerySpec {
  readonly id: SceneryId
  /** what she sees it called */
  readonly name: string
  /** finished books it waits for (0: it doesn't wait for books) */
  readonly books: number
  /** days she has read on that it waits for (0: it doesn't wait for days) */
  readonly days: number
  /** the quiet line that says it has arrived */
  readonly line: string
}

/**
 * In the order they arrive for a reader who reads most days. Some pieces come
 * from finishing books and some from the days she reads at all, so a long slow
 * book still brings something.
 */
export const SCENERY: readonly ScenerySpec[] = [
  { id: 'stones', name: 'Garden stones', books: 0, days: 25, line: 'Round garden stones have been laid in the grass.' },
  { id: 'fence', name: 'Fence', books: 12, days: 0, line: 'A low fence has gone up on the hill.' },
  { id: 'brook', name: 'Brook', books: 0, days: 60, line: 'A little brook runs down to the pond now.' },
  { id: 'birdhouse', name: 'Birdhouse', books: 30, days: 0, line: 'Someone has put up a birdhouse.' },
  { id: 'shed', name: 'Potting shed', books: 0, days: 120, line: 'There is a potting shed beside the greenhouse.' },
  { id: 'beehive', name: 'Beehive', books: 60, days: 0, line: 'A beehive stands at the edge of the garden.' },
]

export const SCENERY_IDS: readonly SceneryId[] = SCENERY.map((s) => s.id)

export const scenerySpec = (id: SceneryId): ScenerySpec => SCENERY.find((s) => s.id === id) ?? SCENERY[0]

export const isSceneryId = (x: unknown): x is SceneryId => typeof x === 'string' && (SCENERY_IDS as readonly string[]).includes(x)

/** How far along her reading is, as the scenery measures it. */
export interface ReadingSoFar {
  /** books finished, all time (the same count the garden items unlock on) */
  finished: number
  /** days she has read something on, all time */
  readingDays: number
}

/** Her reading so far, from the two counts the garden already works out. */
export const readingSoFar = (finished: number, readingDays: number): ReadingSoFar => ({ finished, readingDays })

/** Whether one piece has arrived yet. */
export const hasArrived = (spec: ScenerySpec, so: ReadingSoFar) => so.finished >= spec.books && so.readingDays >= spec.days

/** Everything standing in the garden now, in the order it arrived. */
export const sceneryFor = (so: ReadingSoFar): SceneryId[] => SCENERY.filter((s) => hasArrived(s, so)).map((s) => s.id)

/** "Someone has put up a birdhouse." — the line for a piece that has just arrived. */
export const arrivalLine = (id: SceneryId) => scenerySpec(id).line

/**
 * The lines for everything that arrived while she wasn't looking, one after
 * another. More than two at once is said as a count instead, so a first visit
 * with a full shelf doesn't read like a list.
 */
export function arrivalLines(ids: readonly SceneryId[]): string {
  if (!ids.length) return ''
  if (ids.length <= 2) return ids.map(arrivalLine).join(' ')
  return `${ids.length} new things have arrived in the garden.`
}
