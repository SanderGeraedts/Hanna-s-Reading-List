import type { Book } from '../library'
import { localDay } from '../library'
import type { OwnChallenge } from '../ownChallenges'
import { sleepReadIds } from '../sleepSeries'
import { isChoose, isCurrent, isFeed, isHatch, isName, isRelease } from './choices'
import { cookieMark, earnedWithMark } from './cookieMark'
import type { ChoiceEvent, ChooseEvent, DuplicatePick, HatchEvent } from './choices'
import { earnedThrough, readingDays, thisWeek } from './cookies'
import type { ReadingDay, Week } from './cookies'
import { addDays, daysBetween } from './days'
import { earnedEggs, eggSpecies, eggTier, nextEgg } from './eggs'
import type { Egg, NextEgg } from './eggs'
import { seededHash } from './hash'
import { isSeriesEggId, seriesEggSpecies, seriesEggs, seriesFinishDays } from './seriesEggs'
import type { SeriesEgg } from './seriesEggs'
import { isSpeciesId, speciesById } from './species'
import { deriveShop } from './shop'
import { christmasGifts } from '../christmas'
import { memoryBonus } from '../garden/memoryGame'
import { shelfPetId as deriveShelfPetId } from './shelfPet'
import { treeCookies, treeEggGifts, treeGifts } from '../tree/choiceTree'
import type { Tree } from '../tree/store'
import type { ShopState } from './shop'
import {
  CREATURES_START,
  EGG_PRICE,
  FEED_SIZE,
  GROWN_FROM,
  GROWTH_PER_COOKIE,
  GROWTH_PER_READING_DAY,
  MISSING_AFTER_DAYS,
  NAME_MAX,
  POWER_UP_LEVELS,
  SERIES_GROWTH_LEVELS,
  SHINY_DUPLICATE_ONE_IN,
  SHINY_ONE_IN,
  SLEEPY_FROM,
  SLEEPY_UNTIL,
  STAR_FROM,
  SUGGESTED_NAMES,
  WELCOME_CHOICES,
  WELCOME_EGG,
  YOUNG_FROM,
  levelCost,
} from './numbers'
import type { SpeciesId, Tier } from './species'

export { seededHash }

/**
 * Her creatures as they are right now, worked out from her books and her
 * choices (D-0033 §1): nothing here is stored. The same books and the same log
 * give the same pets, levels, eggs and balance on every device.
 */

export type Stage = 'baby' | 'young' | 'grown'
export type Mood = 'missing' | 'sleepy' | 'back' | 'happy'

/** Today's reading minutes (reading + half of sleep listening) for a "happy" mood (T-0032 Design §7). */
export const HAPPY_MINUTES = 30
export function minutesReadToday(days: ReadonlyMap<string, { minutes: number; sleepMinutes: number }>, today: string): number {
  const d = days.get(today)
  if (!d) return 0
  return d.minutes + d.sleepMinutes * 0.5
}

// ---- seeded hashes (D-0033 §7) ----------------------------------------------------------

/**
 * Whether the egg hatches a shiny: 1 in 20, or 1 in 5 for a duplicate, a fixed
 * result of its id (also for the welcome egg, which is never a duplicate).
 * Every 1-in-20 shiny is also a 1-in-5 one.
 */
export function isShinyEgg(egg: string, duplicate = false): boolean {
  return seededHash(`shiny:${egg}`) % (duplicate ? SHINY_DUPLICATE_ONE_IN : SHINY_ONE_IN) === 0
}

/** The name suggested for a creature from this egg, `step` names further on in its list (🎲). */
export function suggestedName(species: SpeciesId, egg: string, step = 0): string {
  const list = SUGGESTED_NAMES[species] ?? ['Buddy']
  return list[(seededHash(`name:${egg}`) + step) % list.length]
}

/** A name as she typed it: trimmed and at most 20 characters, or null when empty. */
export function cleanName(raw: string): string | null {
  const name = [...raw.trim()].slice(0, NAME_MAX).join('').trim()
  return name ? name : null
}

// ---- growing (Design §1, §6) ------------------------------------------------------------

export interface Level {
  level: number
  /** growth into this level */
  into: number
  /** growth this level takes in all */
  need: number
}

/** Level 1 at growth 0; each next level costs levelCost(n). */
export function levelOf(growth: number): Level {
  let level = 1
  let left = Math.max(0, growth)
  while (left >= levelCost(level)) {
    left -= levelCost(level)
    level++
  }
  return { level, into: left, need: levelCost(level) }
}

/** The growth that lifts a pet at this growth exactly `levels` levels (into the level stays the same). */
export function growthForLevels(growth: number, levels: number): number {
  const { level } = levelOf(growth)
  let sum = 0
  for (let i = 0; i < levels; i++) sum += levelCost(level + i)
  return sum
}

export function stageOf(level: number): Stage {
  return level >= GROWN_FROM ? 'grown' : level >= YOUNG_FROM ? 'young' : 'baby'
}

export const STAGE_WORD: Record<Stage, string> = { baby: 'Baby', young: 'Young', grown: 'Grown-up' }

/** The level the next stage starts at, or null for a grown-up. */
export function nextStageLevel(level: number): number | null {
  return level < YOUNG_FROM ? YOUNG_FROM : level < GROWN_FROM ? GROWN_FROM : null
}

export const hasStar = (level: number) => level >= STAR_FROM

// ---- moods (Design §7) ------------------------------------------------------------------

/**
 * The mood right now, first match wins: missing you (the last reading day,
 * or the hatch day when she hasn't read since, is 3 or more days ago), sleepy
 * (22:30 to 06:00 on the device), back (today is a reading day and the one
 * before it was 3 or more days earlier). Never saved, never changes anything.
 */
export function moodOf(readingDayList: readonly string[], hatchDay: string, now: Date, minutesToday = 0): Mood | null {
  const today = localDay(now)
  const past = readingDayList.filter((d) => d <= today).sort()
  const last = past.at(-1)
  const lastRef = last && last > hatchDay ? last : hatchDay
  // order: Happy > Missing > Sleepy > Back > Content (T-0032 Design §7)
  if (minutesToday >= HAPPY_MINUTES) return 'happy'
  if (daysBetween(lastRef, today) >= MISSING_AFTER_DAYS) return 'missing'
  const minutes = now.getHours() * 60 + now.getMinutes()
  if (minutes >= SLEEPY_FROM || minutes < SLEEPY_UNTIL) return 'sleepy'
  if (last === today) {
    const before = past.at(-2)
    const ref = before && before > hatchDay ? before : hatchDay
    if (daysBetween(ref, today) >= MISSING_AFTER_DAYS) return 'back'
  }
  return null
}

// ---- the whole picture -------------------------------------------------------------------

export interface Pet {
  /** the pet's id: its egg's id */
  id: string
  species: SpeciesId
  shiny: boolean
  /** the egg's tier */
  tier: Tier
  name: string
  /** the first suggestion not used by another pet of the species: the name when she hasn't given one */
  suggested: string
  hatchedAt: number
  hatchDay: string
  /** cookies fed in all */
  fed: number
  /** reading days from the hatch day on (each grows it a little by itself) */
  readingDays: number
  /** growth from duplicates used as power-ups */
  powerUps: number
  /** a series creature (T-0136): the series its egg came from, while it can still be found */
  series?: string
  /** a series creature: growth from series she finished after its hatch day (D-0104 §11) */
  seriesGrowth: number
  growth: number
  level: number
  into: number
  need: number
  stage: Stage
  mood: Mood | null
}

/** A hatched egg that is a species she had: what she did with it. */
export interface Duplicate {
  egg: string
  tier: Tier
  species: SpeciesId
  shiny: boolean
  /** null: she hasn't chosen (a shiny is then kept as a pet) */
  pick: DuplicatePick | null
}

export interface Creatures {
  today: string
  /** false before CREATURES_START (a test, or a wrong device clock) */
  started: boolean
  /** the welcome egg waits to be hatched */
  egg: boolean
  /** the current pet: her pick, or the first remaining one */
  pet: Pet | null
  /** every pet she has, in hatch order (welcome first) */
  pets: Pet[]
  /** milestone eggs waiting to be hatched, oldest first */
  eggs: Egg[]
  /** series eggs still growing (not every book read yet, not hatched), oldest first (T-0136) */
  seriesEggs: SeriesEgg[]
  /** every milestone egg earned, in order */
  earnedEggs: Egg[]
  /** duplicates waiting for her choice (not shiny), oldest first */
  waiting: Duplicate[]
  /** every duplicate hatched, in hatch order */
  duplicates: Duplicate[]
  /** species ever hatched (released or traded ones stay found) */
  found: Set<SpeciesId>
  /** species whose shiny she has ever hatched */
  shinyFound: Set<SpeciesId>
  /** the milestone nearest to an egg */
  next: NextEgg | null
  /** cookies from reading */
  earned: number
  /** cookies from duplicates turned into cookies, and from the garden's memory game */
  bonus: number
  spent: number
  /** earned + bonus − spent; earned never goes down (D-0081), so this stays where it was */
  balance: number
  /** the shop (T-0031): what she owns, wears, placed in the den, her habitat and the eggs she bought */
  shop: ShopState
  /** earned today */
  earnedToday: number
  week: Week
  days: Map<string, ReadingDay>
  /** the favourite creature on the shelf (T-0033), or null (none picked or released) */
  shelfPetId: string | null
}

/** The hatch of an egg: the earliest hatch event for it (so two devices that both hatched it agree). */
export function hatchOf(log: readonly ChoiceEvent[], egg: string): HatchEvent | null {
  let best: HatchEvent | null = null
  for (const e of log) {
    if (!isHatch(e) || e.egg !== egg) continue
    // the welcome egg: only the five commons can be picked (D-0033 §3)
    if (egg === WELCOME_EGG && !WELCOME_CHOICES.includes(e.species!)) continue
    if (!best || e.at < best.at || (e.at === best.at && e.id < best.id)) best = e
  }
  return best
}

/** The newest name she gave a pet, or null. */
export function nameOf(log: readonly ChoiceEvent[], pet: string): string | null {
  let best: { at: number; id: string; name: string } | null = null
  for (const e of log) {
    if (!isName(e) || e.key !== pet) continue
    if (!best || e.at > best.at || (e.at === best.at && e.id > best.id)) best = e
  }
  return best ? cleanName(best.name) : null
}

/** Cookies she has given (to any pet) and paid in the shop (the price of each purchase as she paid it, T-0031). */
export const spentOf = (log: readonly ChoiceEvent[], shop: ShopState = deriveShop(log)) =>
  log.reduce((n, e) => (isFeed(e) ? n + e.amount : n), 0) + shop.spent

/** By time; on the same millisecond a hatch comes before the choices about it, then by id. */
const byTime = (a: ChoiceEvent, b: ChoiceEvent) =>
  a.at - b.at || Number(a.kind !== 'hatch') - Number(b.kind !== 'hatch') || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)

export interface Options {
  /** a dev-only switch to see a shiny hatch (never in a build) */
  forceShiny?: boolean
  /** a dev-only switch: every milestone egg is a duplicate of the welcome pet (never in a build) */
  forceDuplicate?: boolean
  sleep?: Set<string>
  /** her own challenges (a challenge done gives an egg) */
  challenges?: readonly OwnChallenge[]
  /** her 🌳 Choice tree picks (T-0190): its cookies and its egg, worked out, never stored (D-0033) */
  tree?: Tree
}

interface Hatched {
  egg: string
  tier: Tier
  species: SpeciesId
  shiny: boolean
  duplicate: boolean
  hatch: HatchEvent
}

interface Living {
  h: Hatched
  powerUps: number
  /** her choice for a duplicate (keep, or nothing yet for a kept shiny) */
  choice: ChooseEvent | null
}

export function deriveCreatures(books: Book[], log: readonly ChoiceEvent[], now: Date, opts: Options = {}): Creatures {
  const today = localDay(now)
  const days = readingDays(books, opts.sleep ?? sleepReadIds(books))
  // cookies she has earned are never taken back (D-0081): a day corrected downwards, a
  // book removed or a slider nudged back must not confiscate cookies she has already spent
  const earned = earnedWithMark(earnedThrough(days, today), cookieMark(log))
  const minutesToday = minutesReadToday(days, today)
  // door 24's Christmas outfit is hers once that door has ever opened (D-0113 §2)
  const shop = deriveShop(log, christmasGifts(days.keys(), today))
  const spent = spentOf(log, shop)
  // a bought egg's tier comes from its purchase (`shop:<purchase id>`), a milestone egg's from its id
  const shopTier = new Map(shop.eggs.map((e) => [e.id, e.tier]))
  // a series egg's creature comes from its series' genre, and its tier from that creature (D-0104 §9);
  // a series that can't be found any more falls back to every creature
  const sEggs = today >= CREATURES_START ? seriesEggs(books, today) : []
  const sEggBy = new Map(sEggs.map((e) => [e.id, e]))
  const seriesSpecies = (egg: string) => sEggBy.get(egg)?.species ?? seriesEggSpecies(egg, null)
  const tierOf = (egg: string): Tier | null =>
    isSeriesEggId(egg) ? speciesById(seriesSpecies(egg)).tier : (eggTier(egg) ?? shopTier.get(egg) ?? null)
  const shopEggs: Egg[] = shop.eggs.map((e) => ({ id: e.id, tier: e.tier, kind: 'shop', day: localDay(new Date(e.at)) }))
  const started = today >= CREATURES_START
  const welcome = hatchOf(log, WELCOME_EGG)
  // the Choice tree (T-0190): its Cookies & creatures steps, worked out from her picks
  const treeGiven = opts.tree ? treeGifts(opts.tree, books, today) : []
  const treeEggs: Egg[] = treeEggGifts(treeGiven)
    .filter((e) => e.day >= CREATURES_START)
    .map((e) => ({ id: e.id, tier: eggTier(e.id)!, kind: 'tree', day: e.day, label: e.id.slice(-4) }))
  const earnedList = started
    ? [...earnedEggs(books, days, today, opts.challenges), ...treeEggs].sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0))
    : []
  const dayList = [...days.keys()]

  // every hatched egg, in the order she hatched them (the welcome egg first)
  const firstHatch = new Map<string, HatchEvent>()
  if (welcome) firstHatch.set(WELCOME_EGG, welcome)
  for (const e of [...log].sort(byTime)) {
    if (!isHatch(e) || firstHatch.has(e.egg) || e.egg === WELCOME_EGG) continue
    if (tierOf(e.egg)) firstHatch.set(e.egg, e)
  }

  // what each egg hatched, and whether it was a duplicate: decided by the eggs she hatched before it
  // (D-0033 §7). Eggs hatch oldest first, so this is the order they were earned; and because it
  // only looks at hatches, a fixed past day that takes a milestone away never changes a hatch she
  // has already seen: its species, shiny, duplicate flag and her choice stay (D-0033 §10). A
  // milestone that goes away only changes eggs that haven't hatched yet.
  // a series egg's hatch carries the creature it gave (T-0136 review), so a renamed series or
  // changed genres never change a hatched pet; only a hatch without one is worked out again
  const speciesOf = (egg: string, tier: Tier, hatch: HatchEvent): SpeciesId => {
    if (egg === WELCOME_EGG) return welcome!.species!
    if (opts.forceDuplicate && welcome) return welcome.species!
    if (isSeriesEggId(egg)) return isSpeciesId(hatch.species) ? hatch.species : seriesSpecies(egg)
    return eggSpecies(egg, tier)
  }
  const seen = new Set<SpeciesId>()
  const hatched: Hatched[] = []
  for (const [egg, hatch] of firstHatch) {
    const species = speciesOf(egg, tierOf(egg)!, hatch)
    // a series egg's tier follows the creature it gave
    const tier = isSeriesEggId(egg) ? speciesById(species).tier : tierOf(egg)!
    const duplicate = seen.has(species)
    seen.add(species)
    hatched.push({ egg, tier, species, shiny: opts.forceShiny || isShinyEgg(egg, duplicate), duplicate, hatch })
  }
  const hatchedBy = new Map(hatched.map((h) => [h.egg, h]))

  // reading days and feeds up to a moment, for a power-up's levels at the time it was used
  const feedsTo = (pet: string, before = Infinity) =>
    log.reduce((n, e) => (isFeed(e) && e.pet === pet && e.at < before ? n + e.amount : n), 0)
  // food from the shop grows the pet it was given to by its own amount (T-0031 Design §2)
  const foodTo = (pet: string, before = Infinity) => shop.food.reduce((n, f) => (f.pet === pet && f.at < before ? n + f.growth : n), 0)
  const readingSince = (hatchDay: string, until: string) => dayList.filter((d) => d >= hatchDay && d <= until).length
  const hatchDayOf = (h: Hatched) => localDay(new Date(h.hatch.at))

  // the choices, in the order she made them
  const living = new Map<string, Living>()
  const pending = new Map<string, Hatched>()
  const decided = new Map<string, DuplicatePick>()
  // the garden's memory game gives a cookie once a day (handover TODO LIST part 2, item 10d)
  // the memory game's cookies, and the Choice tree's (T-0190): never taken back while the pick stands
  let bonus = memoryBonus(log) + treeCookies(treeGiven, today)
  const events = [...log].sort(byTime)
  for (const e of events) {
    if (isHatch(e)) {
      const h = hatchedBy.get(e.egg)
      if (!h || h.hatch !== e) continue
      // a duplicate that isn't shiny waits for her choice; a shiny is kept by default (D-0033 §9)
      if (h.duplicate && !h.shiny) pending.set(h.egg, h)
      else living.set(h.egg, { h, powerUps: 0, choice: null })
    } else if (isChoose(e)) {
      const h = hatchedBy.get(e.egg)
      if (!h || !h.duplicate || decided.has(h.egg)) continue
      if (!pending.has(h.egg) && !(h.shiny && living.has(h.egg))) continue
      if (e.pick === 'keep') {
        decided.set(h.egg, 'keep')
        if (pending.delete(h.egg)) living.set(h.egg, { h, powerUps: 0, choice: e })
        continue
      }
      // shiny safety: cookies or a power-up from a shiny needs the hold (D-0033 §9)
      if (h.shiny && e.hold !== 1) continue
      if (e.pick === 'power') {
        const target = e.pet ? living.get(e.pet) : undefined
        if (!target || target.h.species !== h.species || e.pet === h.egg) continue
        const hatchDay = hatchDayOf(target.h)
        const growth =
          feedsTo(target.h.egg, e.at) * GROWTH_PER_COOKIE +
          foodTo(target.h.egg, e.at) +
          readingSince(hatchDay, localDay(new Date(e.at))) * GROWTH_PER_READING_DAY +
          target.powerUps
        target.powerUps += growthForLevels(growth, POWER_UP_LEVELS)
      } else bonus += EGG_PRICE[h.tier] / 2
      decided.set(h.egg, e.pick)
      pending.delete(h.egg)
      living.delete(h.egg)
    } else if (isRelease(e)) {
      const pet = living.get(e.pet)
      // never her last pet, and a shiny only with the hold (D-0033 §9)
      if (!pet || living.size <= 1 || (pet.h.shiny && e.hold !== 1)) continue
      living.delete(e.pet)
    }
  }

  // every series she finished completely grows each series creature hatched before that day
  const finishedSeriesDays = seriesFinishDays(books).filter((d) => d <= today)

  // the pets, in hatch order, with names that don't repeat within a species
  const pets: Pet[] = []
  for (const h of hatched) {
    const l = living.get(h.egg)
    if (!l) continue
    const hatchDay = hatchDayOf(h)
    const fed = feedsTo(h.egg)
    const reading = readingSince(hatchDay, today)
    const base = fed * GROWTH_PER_COOKIE + foodTo(h.egg) + reading * GROWTH_PER_READING_DAY + l.powerUps
    let growth = base
    if (isSeriesEggId(h.egg))
      for (const d of finishedSeriesDays) if (d > hatchDay) growth += growthForLevels(growth, SERIES_GROWTH_LEVELS)
    const lvl = levelOf(growth)
    const taken = new Set(pets.filter((p) => p.species === h.species).map((p) => p.name))
    const list = SUGGESTED_NAMES[h.species]
    let suggested = suggestedName(h.species, h.egg)
    for (let step = 0; step < list.length && taken.has(suggested); step++) suggested = suggestedName(h.species, h.egg, step + 1)
    pets.push({
      id: h.egg,
      species: h.species,
      shiny: h.shiny,
      tier: h.tier,
      name: nameOf(log, h.egg) ?? suggested,
      suggested,
      hatchedAt: h.hatch.at,
      hatchDay,
      fed,
      readingDays: reading,
      powerUps: l.powerUps,
      series: sEggBy.get(h.egg)?.label,
      seriesGrowth: growth - base,
      growth,
      ...lvl,
      stage: stageOf(lvl.level),
      mood: moodOf(dayList, hatchDay, now, minutesToday),
    })
  }

  // the current pet: her newest pick while it is still hers, else the first remaining one (D-0033 §9)
  let current: { at: number; id: string; pet: string } | null = null
  for (const e of log) if (isCurrent(e) && (!current || e.at > current.at || (e.at === current.at && e.id > current.id))) current = e
  const pet = pets.find((p) => p.id === current?.pet) ?? pets[0] ?? null

  const duplicates: Duplicate[] = hatched
    .filter((h) => h.duplicate)
    .map((h) => ({ egg: h.egg, tier: h.tier, species: h.species, shiny: h.shiny, pick: decided.get(h.egg) ?? null }))

  return {
    today,
    started,
    egg: started && !welcome,
    pet,
    pets,
    // bought eggs wait with the milestone eggs, oldest first (on one day, milestones first)
    eggs: [...earnedList, ...shopEggs].filter((e) => !firstHatch.has(e.id)).sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0)),
    earnedEggs: earnedList,
    seriesEggs: sEggs.filter((e) => !e.ready && !firstHatch.has(e.id)),
    waiting: duplicates.filter((d) => pending.has(d.egg)),
    duplicates,
    found: new Set(hatched.map((h) => h.species)),
    shinyFound: new Set(hatched.filter((h) => h.shiny).map((h) => h.species)),
    next: started ? nextEgg(books, days, today, earnedList) : null,
    earned,
    bonus,
    spent,
    balance: earned + bonus - spent,
    shop,
    earnedToday: earned - earnedThrough(days, addDays(today, -1)),
    week: thisWeek(days, today),
    days,
    shelfPetId: deriveShelfPetId(log, new Set(pets.map((p) => p.id)), pets[0]?.id ?? null),
  }
}

/** What one tap on Feed gives: 5 🍪, or what's left when fewer; 0 at a balance of 0 or below. */
export function feedAmount(balance: number): number {
  return Math.max(0, Math.min(FEED_SIZE, balance))
}

// ---- choices that remove a pet: refused without their confirm steps (D-0033 §9) -------------

export type Refusal = 'unknown' | 'confirm' | 'last' | 'shiny' | 'target'

/**
 * The `choose` event for a duplicate, or why it is refused: cookies or a
 * power-up from a shiny need the hold; a power-up needs a pet of the same species.
 */
export function chooseEvent(
  c: Creatures,
  egg: string,
  pick: DuplicatePick,
  opts: { target?: string; held?: boolean } = {},
): { ok: true; event: Omit<ChooseEvent, 'id' | 'at'> } | { ok: false; why: Refusal } {
  const d = c.duplicates.find((x) => x.egg === egg)
  if (!d || d.pick !== null) return { ok: false, why: 'unknown' }
  if (!d.shiny && !c.waiting.some((w) => w.egg === egg)) return { ok: false, why: 'unknown' }
  if (pick !== 'keep' && d.shiny && !opts.held) return { ok: false, why: 'shiny' }
  if (pick === 'power') {
    const target = c.pets.find((p) => p.id === opts.target)
    if (!target || target.species !== d.species || target.id === egg) return { ok: false, why: 'target' }
  }
  return {
    ok: true,
    event: {
      kind: 'choose',
      egg,
      pick,
      ...(pick === 'power' && { pet: opts.target }),
      ...(pick !== 'keep' && d.shiny && { hold: 1 }),
    },
  }
}

/** The `release` event for a pet, or why it is refused: the confirm, her last pet, a shiny without the hold. */
export function releaseEvent(
  c: Creatures,
  pet: string,
  opts: { confirmed?: boolean; held?: boolean } = {},
): { ok: true; event: { kind: 'release'; pet: string; confirm: 1; hold?: 1 } } | { ok: false; why: Refusal } {
  const p = c.pets.find((x) => x.id === pet)
  if (!p) return { ok: false, why: 'unknown' }
  if (c.pets.length <= 1) return { ok: false, why: 'last' }
  if (!opts.confirmed) return { ok: false, why: 'confirm' }
  if (p.shiny && !opts.held) return { ok: false, why: 'shiny' }
  return { ok: true, event: { kind: 'release', pet, confirm: 1, ...(p.shiny && { hold: 1 as const }) } }
}
