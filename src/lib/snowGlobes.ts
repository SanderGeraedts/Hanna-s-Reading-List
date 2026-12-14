import type { Book } from './library'
import type { Season } from './garden/seasons'
import { lookSeason } from './seasonLook'
import { christmasDays } from './christmas'
import { allFinishes } from './stats'
import { sleepReadIds } from './sleepSeries'
import { seriesFinishes } from './garden/path'

/**
 * Seasonal snow globes (Hanna, 14 December 2026, T-0222, D-0141): one globe per garden season
 * (`lookSeason`), from Winter 2026–27 on. Every reading day (sleep reads and kept days count, as
 * the Advent calendar's, D-0113) adds fill and the next small piece; every finished book (not a
 * sleep read; each re-read's finish) the next medium piece; every finished series (the lantern
 * rule, D-0127) the next big piece. Worked out from her books every time: nothing is saved.
 */

/** The first globe's first day: Winter 2026–27 (no globes for seasons before, Hanna said no). */
export const GLOBES_START = '2026-12-01'
/** Reading days until a globe is full (UX design). */
export const FULL_DAYS = 60

/** The order a globe year runs in: winter to autumn. */
export const GLOBE_SEASONS: readonly Season[] = ['winter', 'spring', 'summer', 'autumn']

/** Each season's main scene, there from day one. */
export const MAIN_SCENE: Record<Season, string> = {
  winter: 'a cottage and a skater',
  spring: "a lambs' meadow",
  summer: 'a beach hut',
  autumn: 'a pumpkin patch',
}

/** What fills the globe, as the count line says it ("23 of 60 days of snow"). */
export const FILL_WORD: Record<Season, string> = { winter: 'snow', spring: 'petals', summer: 'fireflies', autumn: 'leaves' }

/** The empty line's tail per season ("Read today and the first petals fall."). */
const FIRST_FILL: Record<Season, string> = {
  winter: 'the first snow falls',
  spring: 'the first petals fall',
  summer: 'the first fireflies come out',
  autumn: 'the first leaves fall',
}

/*
 * Piece lists, version 1. Versioned constants that only grow: a new piece goes at the end, never
 * in between, so a globe that already holds n pieces keeps the same n.
 */
const SMALL_COMMON = [
  'a lantern', 'a bookmark flag', 'a mushroom', 'a little book', 'a pebble', 'a candle', 'a teacup', 'a tiny bench',
  'a fence post', 'a pine cone', 'a star', 'a reading lamp', 'a letter', 'a bird', 'a bush', 'a stool',
  'an apple', 'a lamp post', 'a bucket', 'a basket', 'a mouse', 'a snail', 'a bell', 'a heart',
]
export const SMALL_PIECES: Record<Season, readonly string[]> = {
  winter: ['a robin', 'a snowman', 'a little fir', 'a scarf', 'a mitten', 'a sled tree', 'a snowball', 'an icicle', 'a holly sprig', 'a penguin', 'a gift', 'a hot chocolate', 'a snow drift', 'a star lantern', 'an owl', 'a fox', ...SMALL_COMMON],
  spring: ['a tulip', 'a daffodil', 'a duckling', 'a bunny', 'a nest', 'a butterfly', 'a bee', 'a watering can', 'a daisy', 'a ladybird', 'a chick', 'a seed packet', 'a blossom twig', 'a frog', 'a kite', 'a lamb', ...SMALL_COMMON],
  summer: ['a shell', 'a starfish', 'a sandcastle', 'a bucket and spade', 'a beach ball', 'a flip-flop', 'an ice cream', 'a crab', 'a seagull', 'a palm', 'a sunhat', 'a towel', 'a lemonade', 'a boat', 'a pail', 'a sunflower', ...SMALL_COMMON],
  autumn: ['an acorn', 'a squirrel', 'a hedgehog', 'a toadstool', 'a scarecrow hat', 'a leaf pile', 'a chestnut', 'a rake', 'a crow', 'a gourd', 'a hot cider', 'a wool hat', 'an umbrella', 'a wellington boot', 'a berry branch', 'a candle jar', ...SMALL_COMMON],
}
export const MEDIUM_PIECES: Record<Season, readonly string[]> = {
  winter: ['a reading bench', 'a book stack', 'a sled', 'a snowy fir', 'a reindeer', 'a lamp post', 'an armchair', 'a mailbox', 'a well', 'a bird house'],
  spring: ['a reading bench', 'a book stack', 'a wheelbarrow', 'a blossom tree', 'a bird bath', 'a picnic basket', 'a swing', 'a bicycle', 'a garden gate', 'a beehive'],
  summer: ['a reading bench', 'a book stack', 'a deck chair', 'a parasol', 'a lifebuoy', 'a rowing boat', 'a surfboard', 'a hammock', 'a lighthouse', 'a picnic blanket'],
  autumn: ['a reading bench', 'a book stack', 'a hay bale', 'an apple tree', 'a cart', 'a scarecrow', 'a lantern post', 'an armchair', 'a mailbox', 'a bird house'],
}
export const BIG_PIECES: Record<Season, readonly string[]> = {
  winter: ['a library window', 'a reading nook', 'a book tower', 'a little bookshop'],
  spring: ['a library window', 'a reading nook', 'a book tower', 'a greenhouse'],
  summer: ['a library window', 'a reading nook', 'a book tower', 'a beach library'],
  autumn: ['a library window', 'a reading nook', 'a book tower', 'a little bookshop'],
}

export interface Globe {
  season: Season
  /** the year its winter starts in: Winter 2026–27, Spring 2027, Summer 2027 and Autumn 2027 are globe year 2026 */
  year: number
  /** reading days counted (stops at FULL_DAYS) */
  days: number
  /** 0 (clear water) to 1 (full) */
  fill: number
  small: string[]
  medium: string[]
  big: string[]
  full: boolean
}

/** The globe a day belongs to. December starts a new globe year. */
export function globeOf(day: string): { season: Season; year: number } {
  const y = Number(day.slice(0, 4))
  const m = Number(day.slice(5, 7))
  return { season: lookSeason(day), year: m === 12 ? y : y - 1 }
}

/** "Winter 2026–27", "Spring 2027". */
export function globeLabel(season: Season, year: number): string {
  const [name, when] = globeLabelLines(season, year)
  return `${name} ${when}`
}

/** The two lines of a label on the shelf: "Winter" / "2026–27". */
export function globeLabelLines(season: Season, year: number): [string, string] {
  const name = season[0].toUpperCase() + season.slice(1)
  return season === 'winter' ? [name, `${year}–${String(year + 1).slice(2)}`] : [name, String(year + 1)]
}

const keyOf = (season: Season, year: number) => `${year}-${season}`

const emptyGlobe = (season: Season, year: number): Globe => ({ season, year, days: 0, fill: 0, small: [], medium: [], big: [], full: false })

/**
 * Every globe from Winter 2026–27 up to `today`'s season, oldest first; this season's globe is
 * always there, bare when she hasn't read yet. `kept`: kept days (D-0110).
 */
export function snowGlobes(books: readonly Book[], today: string, kept: Iterable<string> = []): Globe[] {
  const all = books as Book[]
  const inRange = (d: string | undefined): d is string => !!d && d >= GLOBES_START && d <= today
  type Ev = { day: string; size: 'small' | 'medium' | 'big' }
  const events: Ev[] = []
  for (const d of christmasDays(all, kept)) if (inRange(d)) events.push({ day: d, size: 'small' })
  const sleep = sleepReadIds(all)
  for (const f of allFinishes(all)) if (inRange(f.day) && !sleep.has(f.book.id)) events.push({ day: f.day, size: 'medium' })
  for (const s of seriesFinishes(all, today)) if (inRange(s.day)) events.push({ day: s.day, size: 'big' })
  // a day's reading counts first, so a finish on the day that fills the globe still joins it
  const order = { small: 0, medium: 1, big: 2 }
  events.sort((a, b) => a.day.localeCompare(b.day) || order[a.size] - order[b.size])

  const globes = new Map<string, Globe>()
  const at = (day: string) => {
    const { season, year } = globeOf(day)
    const k = keyOf(season, year)
    if (!globes.has(k)) globes.set(k, emptyGlobe(season, year))
    return globes.get(k)!
  }
  // every season from the start up to today, even without reading
  if (today >= GLOBES_START) {
    for (let y = globeOf(GLOBES_START).year; y <= globeOf(today).year; y++)
      for (const s of GLOBE_SEASONS) {
        const g = globeOf(today)
        if (y === g.year && GLOBE_SEASONS.indexOf(s) > GLOBE_SEASONS.indexOf(g.season)) break
        if (!globes.has(keyOf(s, y))) globes.set(keyOf(s, y), emptyGlobe(s, y))
      }
  }
  // the day each globe became full: nothing later in that season joins it
  const fullOn = new Map<Globe, string>()
  for (const e of events) {
    const g = at(e.day)
    const done = fullOn.get(g)
    if (done && e.day > done) continue
    if (e.size === 'small') {
      if (g.days >= FULL_DAYS) continue
      g.days++
      const list = SMALL_PIECES[g.season]
      if (g.small.length < list.length) g.small.push(list[g.small.length])
      if (g.days >= FULL_DAYS) fullOn.set(g, e.day)
    } else {
      const list = (e.size === 'medium' ? MEDIUM_PIECES : BIG_PIECES)[g.season]
      const got = e.size === 'medium' ? g.medium : g.big
      if (got.length < list.length) got.push(list[got.length])
    }
  }
  for (const g of globes.values()) {
    g.fill = Math.min(1, g.days / FULL_DAYS)
    g.full = g.days >= FULL_DAYS
  }
  return [...globes.values()].sort((a, b) => a.year - b.year || GLOBE_SEASONS.indexOf(a.season) - GLOBE_SEASONS.indexOf(b.season))
}

/** This season's globe (bare when she hasn't read yet). */
export function currentGlobe(globes: readonly Globe[], today: string): Globe {
  const { season, year } = globeOf(today)
  return globes.find((g) => g.season === season && g.year === year) ?? emptyGlobe(season, year)
}

/** One shelf in the globe room: a globe year, its four seasons in order, null for a season not reached yet. */
export interface GlobeYear {
  year: number
  globes: Array<Globe | null>
}

/** The globe room's shelves, first year at the top. */
export function globeYears(globes: readonly Globe[]): GlobeYear[] {
  const years = [...new Set(globes.map((g) => g.year))].sort((a, b) => a - b)
  return years.map((year) => ({ year, globes: GLOBE_SEASONS.map((s) => globes.find((g) => g.year === year && g.season === s) ?? null) }))
}

/* ---- words ---------------------------------------------------------------------------- */

/** Under the globe: "23 of 60 days of snow", "Your globe is full!", or the new-globe line. */
export function countLine(g: Globe): string {
  if (g.full) return 'Your globe is full!'
  if (g.days === 0) return `A new globe for ${g.season}! Read today and ${FIRST_FILL[g.season]}.`
  return `${g.days} of ${FULL_DAYS} days of ${FILL_WORD[g.season]}`
}

const listOf = (xs: readonly string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)

/** The screen reader's description of a globe (medium and big pieces by name, small ones as a count). */
export function globeDescription(g: Globe): string {
  const parts = [MAIN_SCENE[g.season], ...g.big, ...g.medium]
  if (g.small.length) parts.push(`${g.small.length} small ${g.small.length === 1 ? 'piece' : 'pieces'}`)
  const count = g.full ? 'Full.' : `${g.days} of ${FULL_DAYS} days of ${FILL_WORD[g.season]}.`
  return `${globeLabel(g.season, g.year)} snow globe: ${listOf(parts)}. ${count}`
}

/** A globe's button in the room: "Winter 2026–27 snow globe, 23 of 60 days of snow. Zoom in". */
export function roomButtonName(g: Globe): string {
  const count = g.full ? 'full' : `${g.days} of ${FULL_DAYS} days of ${FILL_WORD[g.season]}`
  return `${globeLabel(g.season, g.year)} snow globe, ${count}. Zoom in`
}
