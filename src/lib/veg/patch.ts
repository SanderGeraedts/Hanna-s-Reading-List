import type { Book } from '../library'
import { amountUnit } from '../readingLog'
import { BIG_DAY_PAGES, KINDS, MAX_BEDS, MOON_FIRST, MOON_KINDS, MOON_PACE, RARE_CHANCE, RARE_CHANCE_BIG_DAY, RECIPES, RECIPES_PER_BED, SEASON_LEAN, START_BEDS, STARTER_KINDS } from './catalogue'
import type { Recipe, Season, VegKind } from './catalogue'
import { MAX_COOKED, MAX_GOT, MAX_PICKS, MAX_SOWN_AT, cleanVeg } from './store'
import type { Veg } from './store'
import type { VegBonus } from '../tree/choiceTree'

/** No Choice tree steps on the Veg patch branch (T-0190). */
const NONE: VegBonus = { pages: 0, rare: 0, kinds: 0, harvest: 0, beds: 0 }

/**
 * The 🥕 Veg patch (Hanna, 10 December 2026, T-0189): pages read grow surprise vegetables in her
 * beds; she picks the ripe ones into a pantry and cooks recipes that use them up into felt cards
 * in her cookbook. Every rule lives here, the page only draws it.
 *
 * Growth is pages read: what the reading log notes for each day (its share × the book's pages; a
 * book she listens to by its minutes, 1 minute ≈ 1 page; a book with only a percentage as a book of
 * GUESS_PAGES). A bed grows with the pages read since it was sown.
 */

/** A book noted only as a percentage counts as this many pages. */
export const GUESS_PAGES = 300

/** Pages one whole book is worth: its pages, its minutes when she listens to it, else a guess. */
export function bookPagesWorth(book: Book): number {
  switch (amountUnit(book)) {
    case 'time':
      return book.minutes ?? GUESS_PAGES
    case 'pages':
      return book.pages ?? GUESS_PAGES
    default:
      return GUESS_PAGES
  }
}

/** Pages read in all, every day of the reading log together (whole pages). */
export function pagesReadInAll(books: readonly Book[]): number {
  let n = 0
  for (const b of books) {
    const worth = bookPagesWorth(b)
    for (const share of Object.values(b.readingLog ?? {})) if (share > 0) n += share * worth
  }
  return Math.min(MAX_SOWN_AT, Math.round(n))
}

/** Pages of her sleep reads in all (T-0225): what the moonlit bed grows from. `sleep`: the ids of her sleep reads. */
export function sleepPagesInAll(books: readonly Book[], sleep: ReadonlySet<string>): number {
  return pagesReadInAll(books.filter((b) => sleep.has(b.id)))
}

/** Pages read on one day. */
export function pagesReadOn(books: readonly Book[], day: string): number {
  let n = 0
  for (const b of books) {
    const share = b.readingLog?.[day] ?? 0
    if (share > 0) n += share * bookPagesWorth(b)
  }
  return Math.round(n)
}

/** The season of a day (yyyy-mm-dd), by its month. */
export function seasonOfDay(day: string): Season {
  const m = Number(day.slice(5, 7))
  if (m >= 3 && m <= 5) return 'spring'
  if (m >= 6 && m <= 8) return 'summer'
  if (m >= 9 && m <= 11) return 'autumn'
  return 'winter'
}

/** A small, steady number from text: the same bed and pick always give the same seed. */
export function hashOf(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  // a final mix, so neighbouring texts spread well
  h ^= h >>> 15
  h = Math.imul(h, 0x2c1b3c6d)
  h ^= h >>> 12
  return h >>> 0
}
/** A steady fraction 0..1 from text. */
const fraction = (text: string) => hashOf(text) / 4294967296

// ---- what she has --------------------------------------------------------------------------

const cookedTimes = (v: Veg | undefined, recipe: number) => v?.c?.[recipe] ?? 0

/** The recipes she cooked at least once, by their place in RECIPES. */
export const cookedRecipes = (v: Veg | undefined): number[] => RECIPES.map((_, i) => i).filter((i) => cookedTimes(v, i) > 0)

/** Beds she has: 3, one more for every 3 recipes cooked and for a Choice tree bonus bed (T-0190), at most 9. */
export const bedsOpen = (v: Veg | undefined, bonus: VegBonus = NONE): number =>
  Math.min(MAX_BEDS, START_BEDS + Math.floor(cookedRecipes(v).length / RECIPES_PER_BED) + bonus.beds)

/** Recipes still to cook before the next bed, or null with all 9. */
export function recipesToNextBed(v: Veg | undefined, bonus: VegBonus = NONE): number | null {
  if (bedsOpen(v, bonus) >= MAX_BEDS) return null
  return RECIPES_PER_BED - (cookedRecipes(v).length % RECIPES_PER_BED)
}

/**
 * The seed kinds in her box (places in KINDS, catalogue order): the starters, what her recipes
 * added and, for each Choice tree bonus seed kind (T-0190), the first kind not in it yet.
 */
export function seedBox(v: Veg | undefined, bonus: VegBonus = NONE): number[] {
  const box = new Set<number>(STARTER_KINDS)
  for (const i of cookedRecipes(v)) for (const k of RECIPES[i].unlocks) box.add(k)
  for (let n = 0; n < bonus.kinds; n++) {
    const next = KINDS.findIndex((k, i) => !k.rare && !k.night && !box.has(i))
    if (next < 0) break
    box.add(next)
  }
  return [...box].sort((a, b) => a - b)
}

/** Rare seeds only after her first recipe. */
export const raresPossible = (v: Veg | undefined) => cookedRecipes(v).length > 0

/** Her pantry: picked (and a Choice tree giant harvest, T-0190) minus what cooking used up, per vegetable (never below nothing). */
export function pantry(v: Veg | undefined, bonus: VegBonus = NONE): number[] {
  const out = KINDS.map((_, i) => (v?.g?.[i] ?? 0) + (STARTER_KINDS.includes(i) ? bonus.harvest : 0))
  RECIPES.forEach((r, i) => {
    const times = cookedTimes(v, i)
    if (times > 0) for (const [k, n] of r.needs) out[k] -= n * times
  })
  return out.map((n) => Math.max(0, n))
}

/** A recipe can be cooked now: the pantry has everything it needs. */
export function canCook(v: Veg | undefined, recipe: number, bonus: VegBonus = NONE): boolean {
  const r = RECIPES[recipe]
  if (!r) return false
  const have = pantry(v, bonus)
  return r.needs.every(([k, n]) => have[k] >= n)
}

/** Every recipe in the cookbook cooked at least once (compared with the catalogue, so a new recipe clears it). */
export const allCooked = (v: Veg | undefined) => RECIPES.every((_, i) => cookedTimes(v, i) > 0)

/** The one-time "You cooked every recipe!" is still to be seen. */
export const celebrationDue = (v: Veg | undefined) => allCooked(v) && (v?.h ?? 0) < RECIPES.length

// ---- the beds ------------------------------------------------------------------------------

export type Stage = 'bare' | 'sprout' | 'growing' | 'ripe'

export interface Bed {
  index: number
  kind: VegKind
  kindIndex: number
  /** pages read since it was sown */
  grown: number
  /** pages it needs */
  needs: number
  stage: Stage
  picks: number
  /** the moonlit bed (T-0225): grown by sleep-read pages only */
  moon?: true
}

/** First seeds in bed order: the quick starters first, so her first salad comes soon. */
const FIRST_SEEDS = ['radish', 'lettuce', 'basil', 'strawberry', 'peas', 'carrot'].map((id) => KINDS.findIndex((k) => k.id === id))

/** A bed's first seed (before it was ever picked): one of the starter kinds, the same on every device. */
export const firstSeed = (bed: number): number => FIRST_SEEDS[bed % FIRST_SEEDS.length]

function stageOf(grown: number, needs: number): Stage {
  if (grown >= needs) return 'ripe'
  if (grown <= 0) return 'bare'
  return grown * 3 < needs ? 'sprout' : 'growing'
}

/**
 * Her open beds as they are now. A bed never sown yet holds its first seed, sown at nothing: her
 * reading so far grows it (so a new bed is a little welcome present).
 */
export function bedsOf(v: Veg | undefined, total: number, bonus: VegBonus = NONE): Bed[] {
  return Array.from({ length: bedsOpen(v, bonus) }, (_, index) => {
    const saved = v?.b?.[index] ?? null
    const [at, picks, kindIndex] = saved ?? [0, 0, firstSeed(index)]
    const kind = KINDS[kindIndex]
    const grown = Math.max(0, total - at)
    return { index, kind, kindIndex, grown: Math.min(grown, kind.pages), needs: kind.pages, stage: stageOf(grown, kind.pages), picks }
  })
}

export interface SeedContext {
  /** the day of the pick (its season) */
  day: string
  /** pages read on the pick day and the day before (a long reading day makes rare more likely) */
  pagesToday: number
  pagesYesterday: number
}

/** The rare kinds a special recipe still needs (not yet cooked, not yet in the pantry), else every rare one. */
function raresWanted(v: Veg | undefined, bonus: VegBonus): number[] {
  const have = pantry(v, bonus)
  const want = new Set<number>()
  RECIPES.forEach((r, i) => {
    if (!r.special || cookedTimes(v, i) > 0) return
    for (const [k, n] of r.needs) if (KINDS[k].rare && have[k] < n) want.add(k)
  })
  const all = KINDS.map((k, i) => (k.rare ? i : -1)).filter((i) => i >= 0)
  return want.size ? [...want].sort((a, b) => a - b) : all
}

/**
 * The surprise seed sown in a bed after a pick: the same for the same bed and pick count, so every
 * device agrees. Now and then a rare one (after her first recipe; more likely after a 100-page
 * day, and with the Choice tree's rare-seed chance, T-0190), else mostly something from her seed
 * box that suits the season.
 */
export function surpriseSeed(v: Veg | undefined, bed: number, picks: number, ctx: SeedContext, bonus: VegBonus = NONE): number {
  const key = `veg:${bed}:${picks}`
  const big = Math.max(ctx.pagesToday, ctx.pagesYesterday) >= BIG_DAY_PAGES
  if (raresPossible(v) && fraction(`${key}:rare`) < (big ? RARE_CHANCE_BIG_DAY : RARE_CHANCE) + bonus.rare) {
    const rares = raresWanted(v, bonus)
    return rares[hashOf(`${key}:which-rare`) % rares.length]
  }
  const box = seedBox(v, bonus)
  const season = seasonOfDay(ctx.day)
  const inSeason = box.filter((k) => KINDS[k].seasons.includes(season))
  const pool = inSeason.length && fraction(`${key}:season`) < SEASON_LEAN ? inSeason : box
  return pool[hashOf(`${key}:kind`) % pool.length]
}

const yesterdayOf = (day: string) => {
  const d = new Date(`${day}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() - 1)
  return d.toISOString().slice(0, 10)
}

/** The context for a pick on `day`, from her books. */
export const seedContext = (books: readonly Book[], day: string): SeedContext => ({
  day,
  pagesToday: pagesReadOn(books, day),
  pagesYesterday: pagesReadOn(books, yesterdayOf(day)),
})

const bump = (list: readonly number[] | undefined, i: number, by: number, cap: number): number[] => {
  const out = [...(list ?? [])]
  while (out.length <= i) out.push(0)
  out[i] = Math.min(cap, out[i] + by)
  return out
}

/**
 * Picking a ripe bed: its vegetables go into the pantry and a surprise seed is sown, growing from
 * the pages read from now on. Nothing changes for a bed that isn't open or isn't ripe.
 */
export function pick(v: Veg | undefined, bed: number, total: number, ctx: SeedContext, bonus: VegBonus = NONE): Veg | undefined {
  const b = bedsOf(v, total, bonus)[bed]
  if (!b || b.stage !== 'ripe') return v
  const picks = Math.min(MAX_PICKS, b.picks + 1)
  const beds: Array<[number, number, number] | null> = [...(v?.b ?? [])]
  while (beds.length <= bed) beds.push(null)
  beds[bed] = [Math.min(MAX_SOWN_AT, total), picks, surpriseSeed(v, bed, picks, ctx, bonus)]
  return cleanVeg({ ...v, b: beds, g: bump(v?.g, b.kindIndex, b.kind.yield, MAX_GOT) })
}

/** Cooking a recipe: it uses up what it needs and adds (or adds to) its card. Nothing without enough. */
export function cook(v: Veg | undefined, recipe: number, bonus: VegBonus = NONE): Veg | undefined {
  if (!canCook(v, recipe, bonus)) return v
  return cleanVeg({ ...v, c: bump(v?.c, recipe, 1, MAX_COOKED) })
}

// ---- the moonlit bed (T-0225) ----------------------------------------------------------------

/** The moonlit bed's place after the other beds (it is always open). */
export const MOON_BED = MAX_BEDS

/** Sleep-read pages the moonlit bed needs for a kind: a third of its pages. */
export const moonPages = (kind: VegKind) => Math.max(1, Math.ceil(kind.pages / MOON_PACE))

/** The moonlit bed as it is now, grown by `sleepTotal` (sleep-read pages in all). Never sown: a sprig of lavender, sown at nothing. */
export function moonBedOf(v: Veg | undefined, sleepTotal: number): Bed {
  const [at, picks, kindIndex] = v?.m ?? [0, 0, MOON_FIRST]
  const kind = KINDS[kindIndex]
  const needs = moonPages(kind)
  const grown = Math.max(0, sleepTotal - at)
  return { index: MOON_BED, kind, kindIndex, grown: Math.min(grown, needs), needs, stage: stageOf(grown, needs), picks, moon: true }
}

/** The night seed sown in the moonlit bed after a pick: the same for the same pick count on every device. */
export const moonSeed = (picks: number): number => MOON_KINDS[hashOf(`moon:${picks}`) % MOON_KINDS.length]

/** Picking the ripe moonlit bed: into the pantry, and a night seed sown at the sleep-read pages so far. */
export function pickMoon(v: Veg | undefined, sleepTotal: number): Veg | undefined {
  const b = moonBedOf(v, sleepTotal)
  if (b.stage !== 'ripe') return v
  const picks = Math.min(MAX_PICKS, b.picks + 1)
  return cleanVeg({ ...v, m: [Math.min(MAX_SOWN_AT, sleepTotal), picks, moonSeed(picks)], g: bump(v?.g, b.kindIndex, b.kind.yield, MAX_GOT) })
}

/** She saw "You cooked every recipe!" for this cookbook. */
export const sawCelebration = (v: Veg | undefined): Veg | undefined => cleanVeg({ ...v, h: RECIPES.length })

// ---- words ---------------------------------------------------------------------------------

/** "3 carrots", "1 pumpkin". */
export const countText = (kind: VegKind, n: number) => `${n} ${n === 1 ? kind.one : kind.many}`

/** What a recipe needs, in words: "2 lettuces and 3 radishes". */
export function needsText(r: Recipe): string {
  const parts = r.needs.map(([k, n]) => countText(KINDS[k], n))
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0]
}

/** The line under a bed. */
export function bedLine(b: Bed): string {
  if (b.stage === 'ripe') return `${capital(b.kind.many)}: ripe, tap to pick`
  if (b.stage === 'bare') return b.moon ? 'A night seed: sleep reads grow it' : 'A surprise seed'
  // the name shows once it is halfway
  const name = b.grown * 2 >= b.needs ? capital(b.kind.many) : b.moon ? 'A night surprise' : 'A surprise'
  return `${name}: ${b.grown} of ${b.needs} ${b.moon ? 'sleep-read pages' : 'pages'}`
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
