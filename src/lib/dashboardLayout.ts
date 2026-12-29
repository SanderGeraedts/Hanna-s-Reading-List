/**
 * The dashboard layout (#85, #87): two sections since T-0272 (Today, the daily
 * blocks, and Fun & extras, folded at first), each with two columns of blocks
 * stacked tightly, in the order Hanna dragged them into. She can drag a block within its section and
 * to another one, fold a section shut, and hide blocks; what a block shows
 * comes from the shelf, so nothing is lost while one is hidden.
 *
 * On a narrow screen each section's two columns are shown as one, taking turns.
 * The layout is remembered per device; signed in, the favourites follow the
 * account (#182, see favourites.ts).
 */

export const BLOCKS = {
  waiting: 'Waiting for you',
  challenge: 'Monthly challenge',
  myyear: 'My year',
  next: 'What next?',
  newforyou: 'New for you',
  reading: 'Currently reading',
  series: 'Series',
  calendar: 'Calendar',
  pile: 'Want-to-read pile',
  onthisday: 'On this day',
  lent: 'Lent out',
  top: 'My ratings',
  fact: 'Fact of the day',
  pace: 'Finish by',
  authors: 'Favourite authors',
  wrapped: 'Year in review',
  bingo: 'Book bingo',
  recent: 'Added today',
  alphabet: 'A–Z challenge',
  badges: 'Badges',
  tropes: 'Tropes & characters',
  covers: 'Cover wall',
  world: 'Where your books are set',
  again: 'Give it another try',
  creatures: 'Creatures',
  garden: 'Valley garden',
  bookshop: 'Bookshop',
  // the today dashboard (T-0124, D-0093)
  readingtoday: 'Reading today',
  yourworld: 'Today in your world',
  pick: 'Pick of the day',
  // Sundays only (T-0137, D-0105)
  yourweek: 'Your week',
  // December only (T-0146, D-0113)
  advent: 'Advent calendar',
  // celebration days only (Hanna, 29 November 2026)
  celebration: 'Celebration days',
  // her queue of up to five books (Hanna, 29 November 2026)
  upnext: 'Up next',
  // the monthly goal's ring (1 Dec 2026)
  monthgoal: 'Goal this month',
  // her podcasts' Up next (Hanna, 5 December 2026)
  podcasts: 'Podcasts',
  // her podcast treehouse: a piece per episode heard (Hanna, 5 December 2026)
  treehouse: 'Treehouse',
  // her sleep reads in numbers, the short version of Stats' Night card (Hanna, 6 December 2026)
  night: 'Night',
  // the matches of the day in her running darts bracket (Hanna, 6 December 2026): only on match days
  todaysgames: "Today's games",
  // her village: the building plot, surprise buildings and the villagers' suggestion, right below the pile (Hanna, 5 December 2026)
  village: 'Village',
} as const

export type BlockId = keyof typeof BLOCKS

/**
 * Two sections (T-0272, Hanna 28 Dec 2026): the daily blocks, and the fun extras in one
 * section that starts folded. Challenges, My stats and Fun & memories are gone; a layout
 * saved with them still loads (cleanLayout).
 */
export const SECTIONS = {
  today: 'Today',
  fun: 'Fun & extras',
} as const

export type SectionId = keyof typeof SECTIONS
export const SECTION_IDS = Object.keys(SECTIONS) as SectionId[]

export type Columns = [BlockId[], BlockId[]]

/** What can be folded shut: Fun & extras, or the Favourites on top. */
export type FoldId = 'fun' | 'favourites'

/** The layout's shape: 2 since the two sections (T-0272); a layout without it is older. */
export const LAYOUT_VERSION = 2

export interface DashboardLayout {
  sections: Record<SectionId, Columns>
  hidden: BlockId[]
  /** sections folded shut */
  folded: FoldId[]
  /** blocks starred as favourites, in the order she starred them: shown on top as well */
  favourites: BlockId[]
  /** LAYOUT_VERSION: an older layout is mapped onto the two sections once (cleanLayout) */
  v: number
}

/** The fun extras: they live in Fun & extras (and come back there when shown again). */
export const FUN_BLOCKS: readonly BlockId[] = ['village', 'podcasts', 'treehouse', 'celebration', 'advent', 'fact', 'onthisday', 'lent', 'bingo', 'alphabet']

/**
 * Back on the dashboard since T-0275 (Hanna, 28 Dec 2026): their rings left the greeting card, and
 * they are two small blocks in Fun & extras. A layout from when they were off it may still name them
 * from before T-0121: that old place is dropped, so nobody's dashboard counts as arranged by it.
 */
const RETURNED: readonly BlockId[] = ['bingo', 'alphabet']

/**
 * The dashboard is about today (T-0121): what is waiting, what she is reading, this week,
 * the month's challenge, the fact of the day and a peek at the creatures, the garden and the
 * bookshop. Everything else lives in one place only: the stats and memories on the Stats
 * page, the full bingo card and A–Z on the Challenges page.
 */
export const OFF_DASHBOARD: readonly BlockId[] = [
  // left the dashboard for good, to make it calmer (T-0141, D-0109)
  'recent',
  'pick',
  'yourworld',
  // folded into Reading today, Today in your world and Pick of the day (T-0124, D-0093)
  'reading',
  'pace',
  'calendar',
  'creatures',
  'garden',
  'bookshop',
  'next',
  'newforyou',
  'again',
  'myyear',
  'authors',
  'series',
  // 'pile' came back on 2 December 2026 (Hanna): it holds the cottage builder (the pile monster until 4 December), the balance scale and the pile meter (D-0138)
  'top',
  'badges',
  'tropes',
  'covers',
  'world',
  'wrapped',
]
const isOff = (id: BlockId) => OFF_DASHBOARD.includes(id)

export const DEFAULT_LAYOUT: DashboardLayout = {
  sections: {
    // on a phone the two columns take turns (T-0272): Reading today, Up next, Goal this month,
    // Waiting for you, Your week, Today's games, Want-to-read pile, Monthly challenge, Night
    today: [
      ['readingtoday', 'monthgoal', 'yourweek', 'pile', 'night'],
      ['upnext', 'waiting', 'todaysgames', 'challenge'],
    ],
    // and below, folded: Village, Podcasts, Treehouse, Celebration days, Advent calendar,
    // Fact of the day, On this day, Lent out, Book bingo, A–Z challenge
    fun: [
      ['village', 'treehouse', 'advent', 'onthisday', 'bingo'],
      ['podcasts', 'celebration', 'fact', 'lent', 'alphabet'],
    ],
  },
  hidden: [],
  folded: ['fun'],
  favourites: [],
  v: LAYOUT_VERSION,
}

/**
 * The default Today before the two sections (T-0272): every block in Today. A layout still
 * in this order was never arranged, and becomes the new default.
 */
const OLD_DEFAULT_TODAY: Columns = [
  ['readingtoday', 'todaysgames', 'upnext', 'podcasts', 'treehouse', 'night', 'yourweek', 'challenge', 'onthisday'],
  ['waiting', 'monthgoal', 'pile', 'village', 'celebration', 'advent', 'fact', 'lent'],
]

/** The section each block starts in (and comes back to when shown again): the fun extras in Fun & extras, the rest in Today. */
const HOME = Object.fromEntries(
  (Object.keys(BLOCKS) as BlockId[]).map((id) => [id, FUN_BLOCKS.includes(id) ? 'fun' : 'today']),
) as Record<BlockId, SectionId>

/**
 * Blocks that became another block (T-0080, D-0060). A saved layout or a
 * starred favourite that names one of these keeps working: it reads as the
 * block that took its place, and the duplicates fold into one.
 *
 * `count` (Books read), `goal` (Reading goal) and the six big charts moved to
 * the Stats page; what is left of them on the dashboard is `myyear`, with
 * "Open ›" to that page.
 */
export const MERGED_INTO: Readonly<Record<string, BlockId>> = {
  count: 'myyear',
  goal: 'myyear',
  heatmap: 'myyear',
  months: 'myyear',
  flower: 'myyear',
  rhythm: 'myyear',
  breakdown: 'myyear',
  records: 'myyear',
}

/** A saved id as it is read today: itself, or the block it became. */
export const asBlock = (id: unknown): unknown => (typeof id === 'string' && MERGED_INTO[id] ? MERGED_INTO[id] : id)

/** The ids a block used to be saved under, newest first; empty for a block that never moved. */
export const oldNamesOf = (id: BlockId): string[] =>
  Object.entries(MERGED_INTO)
    .filter(([, to]) => to === id)
    .map(([from]) => from)

const isBlock = (id: unknown): id is BlockId => typeof id === 'string' && Object.hasOwn(BLOCKS, id)
const isFold = (id: unknown): id is FoldId => id === 'favourites' || id === 'fun'
const emptySections = (): Record<SectionId, Columns> =>
  Object.fromEntries(SECTION_IDS.map((s) => [s, [[], []]])) as unknown as Record<SectionId, Columns>
const sameColumns = (a: Columns, b: Columns) => [0, 1].every((c) => a[c].length === b[c].length && a[c].every((id, i) => id === b[c][i]))

/**
 * Blocks added to the app later go where they are in `defaults`: after the block they follow
 * there when she has it in that column, else at the end. Blocks in `seen` stay where they are.
 */
function addMissing(cols: Columns, defaults: Columns, seen: Set<BlockId>) {
  for (const [c, list] of defaults.entries())
    list.forEach((id, i) => {
      if (seen.has(id)) return
      const col = cols[c]
      const after = list.slice(0, i).reverse().find((prev) => col.includes(prev))
      col.splice(after ? col.indexOf(after) + 1 : col.length, 0, id)
      seen.add(id)
    })
}

/** The sections of a layout saved before T-0272, in the order they were shown. */
const OLD_SECTIONS = ['today', 'challenges', 'stats', 'fun'] as const

/**
 * A saved layout made safe: unknown blocks dropped, blocks that became another
 * block read as that one (`MERGED_INTO`, so her arrangement and her stars
 * survive a move), each block once, new blocks added in their section.
 *
 * A layout saved before the two sections (no `v`, T-0272) is mapped once: everything on the
 * dashboard was in Today then (Challenges, My stats and Fun & memories were emptied, T-0121).
 * The untouched old default becomes the new default; one she arranged keeps her order, with
 * the fun blocks lifted out into Fun & extras, each keeping its column and order. It
 * opens with Fun & extras folded; old folds of the gone sections are dropped. After that it is
 * saved with `v`, so a fun block she drags into Today stays there. A layout saved before the
 * sections had two long columns reads the same way.
 */
export function cleanLayout(raw: unknown): DashboardLayout {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const seen = new Set<BlockId>()
  const current = !!r.sections && typeof r.sections === 'object' && r.v === LAYOUT_VERSION
  const gone = (id: BlockId) => isOff(id) || (!current && RETURNED.includes(id))
  const take = (list: unknown): BlockId[] =>
    (Array.isArray(list) ? list : [])
      .map(asBlock)
      // a block that moved off the dashboard (T-0121) is dropped, wherever it was saved
      .filter((id): id is BlockId => isBlock(id) && !gone(id) && !seen.has(id) && !!seen.add(id))
  const hasSections = !!r.sections && typeof r.sections === 'object'
  if (!hasSections && !Array.isArray(r.columns)) return structuredClone(DEFAULT_LAYOUT)
  const saved = (hasSections ? r.sections : {}) as Record<string, unknown>
  const colsOf = (s: string) => (Array.isArray(saved[s]) ? (saved[s] as unknown[]) : [])
  const savedFolds = Array.isArray(r.folded) ? r.folded : []
  let sections = emptySections()
  let hidden: BlockId[]
  let folded: FoldId[]

  // the sections come first, so a block that is both somewhere and "hidden"
  // (two merged blocks, one of each) stays where she can see it
  if (current) {
    for (const s of SECTION_IDS) sections[s] = [take(colsOf(s)[0]), take(colsOf(s)[1])]
    hidden = take(r.hidden)
    folded = savedFolds.filter(isFold)
  } else {
    // before the two sections: what is still on the dashboard was all in Today, same column
    const today: Columns = [[], []]
    if (hasSections)
      for (const s of OLD_SECTIONS) for (const c of [0, 1] as const) today[c].push(...take(colsOf(s)[c]))
    else for (const c of [0, 1] as const) today[c].push(...take((r.columns as unknown[])[c]))
    hidden = take(r.hidden)
    // "Waiting for you" goes first, also on a dashboard arranged before it existed
    if (!seen.has('waiting')) today[0].unshift('waiting'), seen.add('waiting')
    // and Reading today before everything, on a dashboard arranged before the today dashboard (T-0124)
    if (!seen.has('readingtoday')) today[0].unshift('readingtoday'), seen.add('readingtoday')
    addMissing(today, OLD_DEFAULT_TODAY, seen)
    if (sameColumns(today, OLD_DEFAULT_TODAY)) {
      sections = structuredClone(DEFAULT_LAYOUT.sections)
      for (const id of RETURNED) seen.add(id)
    } else
      sections = {
        today: [today[0].filter((id) => !FUN_BLOCKS.includes(id)), today[1].filter((id) => !FUN_BLOCKS.includes(id))],
        fun: [today[0].filter((id) => FUN_BLOCKS.includes(id)), today[1].filter((id) => FUN_BLOCKS.includes(id))],
      }
    // her folded Favourites stay folded; Fun & extras starts folded, once
    folded = [...savedFolds.filter((f): f is FoldId => f === 'favourites'), 'fun']
  }
  for (const s of SECTION_IDS) addMissing(sections[s], DEFAULT_LAYOUT.sections[s], seen)

  // favourites: known blocks, each once, not hidden
  const favourites = [
    ...new Set((Array.isArray(r.favourites) ? r.favourites : []).map(asBlock).filter(isBlock)),
  ].filter((id) => !hidden.includes(id) && !gone(id))
  return { sections, hidden, folded: [...new Set(folded)], favourites, v: LAYOUT_VERSION }
}

const without = (layout: DashboardLayout, id: BlockId): DashboardLayout => ({
  ...layout,
  sections: Object.fromEntries(
    SECTION_IDS.map((s) => [s, layout.sections[s].map((col) => col.filter((x) => x !== id))]),
  ) as unknown as Record<SectionId, Columns>,
  hidden: layout.hidden.filter((x) => x !== id),
})

/** Moves a block to `index` in a section's column (an index among the other blocks there). */
export function moveBlock(
  layout: DashboardLayout,
  id: BlockId,
  section: SectionId,
  column: 0 | 1,
  index: number,
): DashboardLayout {
  const next = without(layout, id)
  const list = [...next.sections[section][column]]
  list.splice(Math.max(0, Math.min(index, list.length)), 0, id)
  next.sections[section][column] = list
  return next
}

/** Where a block is: its section, column and place, or null when hidden. */
export function placeOf(
  layout: DashboardLayout,
  id: BlockId,
): { section: SectionId; column: 0 | 1; index: number } | null {
  for (const section of SECTION_IDS)
    for (const column of [0, 1] as const) {
      const index = layout.sections[section][column].indexOf(id)
      if (index >= 0) return { section, column, index }
    }
  return null
}

/** Hiding a block also takes it out of the favourites. */
export function hideBlock(layout: DashboardLayout, id: BlockId): DashboardLayout {
  const next = without(layout, id)
  return { ...next, hidden: [...next.hidden, id], favourites: next.favourites.filter((x) => x !== id) }
}

/** Stars a block as a favourite (at the end), or takes the star off. */
export function toggleFavourite(layout: DashboardLayout, id: BlockId): DashboardLayout {
  const favourites = layout.favourites.includes(id)
    ? layout.favourites.filter((x) => x !== id)
    : [...layout.favourites, id]
  return { ...layout, favourites }
}

/** The favourites in two columns, taking turns: first left, second right, … */
export function favouriteColumns(layout: DashboardLayout): Columns {
  return [layout.favourites.filter((_, i) => i % 2 === 0), layout.favourites.filter((_, i) => i % 2 === 1)]
}

/**
 * Moving within Favourites (T-0020, D-0028). The order of Favourites is the
 * order of `layout.favourites`, apart from each block's place in its own
 * section: these only ever change that order, never the sections, hidden or
 * folded, and never add or remove a favourite.
 *
 * `columns` is how many columns the grid shows: 2 (dealt left, right, left…
 * by favouriteColumns) or 1 on a narrow screen (the list itself).
 */

/** A favourite moved to list place `index` among the other favourites (the end when past it). */
export function moveFavouriteTo(layout: DashboardLayout, id: BlockId, index: number): DashboardLayout {
  if (!layout.favourites.includes(id)) return layout
  const others = layout.favourites.filter((x) => x !== id)
  others.splice(Math.max(0, Math.min(index, others.length)), 0, id)
  return { ...layout, favourites: others }
}

/**
 * A favourite dropped in column `column` before the block at row `row` of that
 * column (rows counted without the dragged block): list place `2 × row + column`
 * of the others with two columns, `row` with one, or the end when past it.
 */
export function moveFavourite(
  layout: DashboardLayout,
  id: BlockId,
  column: 0 | 1,
  row: number,
  columns: 1 | 2 = 2,
): DashboardLayout {
  return moveFavouriteTo(layout, id, columns === 2 ? 2 * row + column : row)
}

/** Where a favourite shows: its list place, and its column and row in the grid; null when it isn't one. */
export function favouritePlace(
  layout: DashboardLayout,
  id: BlockId,
  columns: 1 | 2 = 2,
): { index: number; column: 0 | 1; row: number } | null {
  const index = layout.favourites.indexOf(id)
  if (index < 0) return null
  return columns === 2 ? { index, column: (index % 2) as 0 | 1, row: Math.floor(index / 2) } : { index, column: 0, row: index }
}

export type ArrowKey = 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight'

/**
 * An arrow key on a favourite's handle. Two columns: Up/Down a row (−2/+2),
 * Left from the right column (−1), Right from the left one (+1). One column:
 * Up/Down one place, Left/Right nothing. At an edge the same layout comes back.
 */
export function stepFavourite(layout: DashboardLayout, id: BlockId, key: ArrowKey, columns: 1 | 2 = 2): DashboardLayout {
  const place = favouritePlace(layout, id, columns)
  if (!place) return layout
  const { index } = place
  const step =
    columns === 2
      ? { ArrowUp: -2, ArrowDown: 2, ArrowLeft: place.column === 1 ? -1 : 0, ArrowRight: place.column === 0 ? 1 : 0 }[key]
      : { ArrowUp: -1, ArrowDown: 1, ArrowLeft: 0, ArrowRight: 0 }[key]
  const to = index + step
  if (step === 0 || to < 0 || to > layout.favourites.length - 1) return layout
  return moveFavouriteTo(layout, id, to)
}

/** Adds a hidden block back in its own section, at the top of the shorter column, where she sees it straight away. */
export function showBlock(layout: DashboardLayout, id: BlockId): DashboardLayout {
  const next = without(layout, id)
  const section = HOME[id]
  const [a, b] = next.sections[section]
  const column = a.length <= b.length ? 0 : 1
  return { ...moveBlock(next, id, section, column, 0), folded: next.folded.filter((s) => s !== section) }
}

/**
 * "Reset" while arranging: the default order, nothing hidden, only Fun & extras folded. The
 * favourites stay as they are: they follow the account, on every device (#182).
 */
export function resetLayout(layout: DashboardLayout): DashboardLayout {
  return { ...structuredClone(DEFAULT_LAYOUT), favourites: [...layout.favourites] }
}

/** Folds a section shut, or opens it. */
export function toggleFold(layout: DashboardLayout, section: FoldId): DashboardLayout {
  const folded = layout.folded.includes(section)
    ? layout.folded.filter((s) => s !== section)
    : [...layout.folded, section]
  return { ...layout, folded }
}

/** A section's two columns as one list for a narrow screen, taking turns: left, right, left… */
export function singleColumn([a, b]: Columns): BlockId[] {
  const out: BlockId[] = []
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (a[i]) out.push(a[i])
    if (b[i]) out.push(b[i])
  }
  return out
}
