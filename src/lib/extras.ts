import type { OwnChallenge } from './ownChallenges'
import { cleanKeptDays } from './keptDays'
import type { KeptDays } from './keptDays'
import { cleanDarts } from './darts/store'
import type { Darts } from './darts/store'
import { cleanDog } from './dog/store'
import type { Dog } from './dog/store'
import { cleanPractice } from './practice'
import type { Practice } from './practice'
import { cleanRepaired } from './repair'
import type { Repaired } from './repair'
import { cleanHoliday } from './holidayStore'
import { cleanMoreGoals } from './moreGoalsStore'
import type { MoreGoals } from './moreGoalsStore'
import { cleanAwards } from './awardsStore'
import type { Awards } from './awardsStore'
import type { Holiday } from './holidayStore'
import { cleanCheckout } from './darts/checkoutStore'
import type { CheckoutRecord } from './darts/checkoutStore'
import { cleanPodcasts } from './podcasts/store'
import type { Podcast } from './podcasts/store'
import { cleanTreehouse } from './podcasts/treehouse'
import type { Treehouse } from './podcasts/treehouse'
import { cleanListening } from './podcasts/listening'
import type { Listening } from './podcasts/listening'
import { cleanVillage } from './villageStore'
import type { VillageRecord } from './villageStore'
import { cleanGarden } from './walledGarden'
import type { Garden } from './walledGarden'
import { cleanPack } from './packing'
import { cleanBind } from './bookbinding'
import type { Bind } from './bookbinding'
import { cleanPost } from './bookPost/store'
import type { Post } from './bookPost/store'
import { cleanSint } from './sintStore'
import type { SintRecord } from './sintStore'
import { cleanConcerts } from './concerts'
import type { Concert } from './concerts'
import { cleanArrangement } from './arrangeStore'
import type { Arrangement } from './arrangeStore'
import { cleanVeg } from './veg/store'
import type { Veg } from './veg/store'
import { cleanTree } from './tree/store'
import type { Tree } from './tree/store'
import { cleanSdMonth } from './somedayMonth/store'
import type { SdMonth } from './somedayMonth/store'
import { cleanSeat } from './music/seat'
import { cleanSlow } from './slowBooksStore'
import type { SlowBooks } from './slowBooksStore'

/**
 * The extras entry (D-0107): small settings that ride in her own challenges, so the server at
 * Sander's home never changes. It is one entry of `kind: 'extras'` and `id: 'extras'`, an
 * `OwnChallenge` with filler fields (so `src/server/shelf.ts` builds unchanged), which
 * `cleanChallenges` keeps and every challenge view skips.
 *
 * Today it holds "Treat yourself" (T-0139): a wishlist book every N first reads, and her own
 * treats in her own words. A later setting is one more optional key with its own cleaner, cap
 * and round-trip test.
 *
 * It also keeps her kept days (T-0143, D-0110): reading days of books she removed.
 *
 * And her Veg patch (T-0189, 10 December 2026): one `veg` key, beds, vegetables picked and
 * recipes cooked, about 400 bytes at most (veg/store.ts, which imports only its catalogue).
 *
 * And her 🌳 Choice tree (T-0190, 10 December 2026): one `tree` key, her bonus picks per year,
 * about 190 bytes at most (tree/store.ts, no imports). Every bonus is worked out from it.
 *
 * And her Someday book of the month (T-0198, 11 December 2026): one `sdMonth` key, the newest
 * three months' picks and two years of stars, under 250 bytes at most (somedayMonth/store.ts, no imports).
 *
 * And her seat in the orchestra (T-0281, D-0150): one `seat` key, the years she changed between
 * oboe and clarinet, 40 bytes at most (music/seat.ts, no imports).
 *
 * And the two switches of Slow books (T-0294): one `slow` key, under 35 bytes (slowBooksStore.ts, no imports).
 *
 * And her real concerts (5 December 2026): one `concerts` key, at most 16 entries (concerts.ts).
 * And her podcasts (5 December 2026): one `podcasts` key, a bookmark per podcast, at most 6 and
 * under 2.5 kB (podcasts/store.ts, no imports).
 *
 * And her own arrangement of the shelf treasures (5 December 2026): one `arrange` key, at most 12
 * placed and 24 moved back (arrangeStore.ts), usually a few hundred bytes.
 *
 * And her darts settings (T-0150, D-0117): one compact `darts` key, under 800 bytes.
 *
 * And her dog (T-0154, D-0120): one compact `dog` key, under 600 bytes (About her added 3 Dec 2026); and her music practice
 * (T-0156, D-0125): one `practice` key, a bitmap per year, under 400 bytes. Her own treats are
 * capped at 10 to make room.
 *
 * And her repaired days (skip days, 30 November 2026): `repaired`, a bitmap per year like kept
 * days, the newest 3; and holiday mode: `holiday`, under 900 bytes.
 *
 * Its only run-time imports are `keptDays.ts`, `darts/store.ts`, `practice.ts` and `repair.ts`
 * (all import only `keptDays.ts`) and `dog/store.ts` and `holidayStore.ts` (no imports), none
 * importing anything else at run time, so
 * `ownChallenges.ts` can use it without a cycle.
 */

export const EXTRAS_ID = 'extras'
/** What earns a treat. */
export type TreatOn = 'series' | 'streak' | 'book' | 'challenge' | 'goal'
export const TREAT_KINDS: readonly TreatOn[] = ['series', 'streak', 'book', 'challenge', 'goal']

export interface Treat {
  /** `t` + the moment it was made + 4 random characters (`newTreatId`) */
  id: string
  /** her words, at most 60 characters */
  text: string
  on: TreatOn
  /** series key (left out: any series), days in a row, book id, challenge id or year */
  value?: string | number
  /** how many times she ticked "I had it"; left out = 0 */
  had?: number
  /** a challenge treat: the challenge's name when she made it, so it still reads right after she removes the challenge */
  label?: string
}

export interface Extras {
  /** a wishlist book every N first reads (2–100); left out = off */
  treatEvery?: number
  /** the moment she turned it on; counting starts here */
  treatsFrom?: number
  treats?: Treat[]
  /** reading days of books she removed, one bitmap per year (D-0110); bits are only added */
  keptDays?: KeptDays
  /** her darts settings (D-0117), at most 800 bytes */
  darts?: Darts
  /** her dog (D-0120), at most 600 bytes (with About her, 3 December 2026) */
  dog?: Dog
  /** her music practice ticks, one bitmap per year, newest 5 (D-0125) */
  practice?: Practice
  /** days she repaired with a skip day, one bitmap per year, newest 3; bits are only added (Skip days, 30 Nov 2026) */
  repaired?: Repaired
  /** holiday mode: dates, goal, packed books, beach badges (Holiday mode, 30 Nov 2026), under 900 bytes */
  holiday?: Holiday
  /** more goals: monthly, pages for the year, pile (Goals & stats, 1 Dec 2026), a few dozen bytes */
  goals?: MoreGoals
  /** her year awards: nominations and winners (Year awards, 2 Dec 2026), well under 3 kB */
  awards?: Awards
  /** the checkout puzzle's record, synced across her devices (3 Dec 2026), under 1.2 kB */
  checkout?: CheckoutRecord
  /** her Sinterklaas weeks: shoe evenings, pepernoten, the surprise book (5 Dec 2026), under 100 bytes */
  sint?: SintRecord
  /** her real concerts: date, time and name, to change or delete (5 Dec 2026), under 2 kB */
  concerts?: Concert[]
  /** her own arrangement of the shelf treasures (Arrange treasures, 5 Dec 2026), under 3 kB */
  arrange?: Arrangement
  /** her podcasts: a bookmark per podcast (Podcasts, 5 Dec 2026), under 2.5 kB */
  podcasts?: Podcast[]
  /** her podcast treehouse: pieces built, what earned the latest, finish days (5 Dec 2026), under 800 bytes */
  treehouse?: Treehouse
  /** her podcast minutes per day, for darts (5 Dec 2026), about 730 bytes a year */
  listen?: Listening
  /** her villagers' suggestions, for their keepsakes (Surprise buildings, 5 Dec 2026), under 600 bytes */
  village?: VillageRecord
  /** her walled garden: a stamp, packets opened, the board, placed things (Games, 5 Dec 2026), under 1 kB */
  garden?: Garden
  /** her packed months, '2026-11' (Packing, 5 Dec 2026), about 100 bytes a year */
  pack?: string[]
  /** she tapped Got it on the full-attic line (Packing's attic, 5 Dec 2026): 1 */
  attic?: 1
  /** her bindery: books rebound, unlocks, her newest 12 special editions (Bookbinding, T-0167), under 400 bytes */
  bind?: Bind
  /** her Book post: parcels, friends' names, wish cards, postcards (Book post, 5 Dec 2026, T-0168), about 1 kB at most */
  post?: Post
  /** her Veg patch: beds, vegetables picked, recipes cooked (T-0189, 10 Dec 2026), the moonlit bed (T-0225), about 440 bytes at most */
  veg?: Veg
  /** her Choice tree: her bonus picks per reading year (T-0190, 10 Dec 2026), about 190 bytes at most */
  tree?: Tree
  /** her Someday book of the month: the picks and stars (T-0198, 11 Dec 2026), under 250 bytes at most */
  sdMonth?: SdMonth
  /** her seat in the orchestra: '26c27o', the years she changed instrument (T-0281, D-0150), 40 bytes at most */
  seat?: string
  /** Slow books: the hint and the question, off or on (T-0294), under 35 bytes */
  slow?: SlowBooks
}

/** at most 10 treats waiting at once (Hanna's cap, D-0120 §1; 7 from 19 to 24 Dec 2026 for 🐨 Home, D-0143, back to 10 when Home went, D-0145) */
export const MAX_TREATS = 10
/** treats she already has are never cut by the cap (D-0143): the cleaner still keeps up to 10, as before */
export const TREATS_KEPT = 10
export const MAX_TREAT_TEXT = 60
export const TREAT_EVERY_MIN = 2
export const TREAT_EVERY_MAX = 100
export const STREAK_MIN = 2
export const STREAK_MAX = 365
/** the extras entry, serialised, stays under this (D-0107 §6) */
export const EXTRAS_BUDGET = 5 * 1024

export const isExtras = (c: Pick<OwnChallenge, 'kind'>): boolean => c.kind === 'extras'

/** Her challenges without the extras entry: what every challenge view gets. */
export const withoutExtras = <T extends Pick<OwnChallenge, 'kind'>>(list: readonly T[]): T[] => list.filter((c) => !isExtras(c))

/** The extras kept in a (cleaned) list, or nothing set. */
export function extrasOf(list: readonly OwnChallenge[]): Extras {
  const e = list.find(isExtras)
  if (!e) return {}
  return {
    ...(e.treatEvery !== undefined && { treatEvery: e.treatEvery }),
    ...(e.treatsFrom !== undefined && { treatsFrom: e.treatsFrom }),
    ...(e.treats !== undefined && { treats: e.treats }),
    ...(e.keptDays !== undefined && { keptDays: e.keptDays }),
    ...(e.darts !== undefined && { darts: e.darts }),
    ...(e.dog !== undefined && { dog: e.dog }),
    ...(e.practice !== undefined && { practice: e.practice }),
    ...(e.repaired !== undefined && { repaired: e.repaired }),
    ...(e.holiday !== undefined && { holiday: e.holiday }),
    ...(e.goals !== undefined && { goals: e.goals }),
    ...(e.awards !== undefined && { awards: e.awards }),
    ...(e.checkout !== undefined && { checkout: e.checkout }),
    ...(e.sint !== undefined && { sint: e.sint }),
    ...(e.concerts !== undefined && { concerts: e.concerts }),
    ...(e.arrange !== undefined && { arrange: e.arrange }),
    ...(e.podcasts !== undefined && { podcasts: e.podcasts }),
    ...(e.treehouse !== undefined && { treehouse: e.treehouse }),
    ...(e.listen !== undefined && { listen: e.listen }),
    ...(e.village !== undefined && { village: e.village }),
    ...(e.garden !== undefined && { garden: e.garden }),
    ...(e.pack !== undefined && { pack: e.pack }),
    ...(e.attic !== undefined && { attic: e.attic }),
    ...(e.bind !== undefined && { bind: e.bind }),
    ...(e.post !== undefined && { post: e.post }),
    ...(e.veg !== undefined && { veg: e.veg }),
    ...(e.tree !== undefined && { tree: e.tree }),
    ...(e.sdMonth !== undefined && { sdMonth: e.sdMonth }),
    ...(e.seat !== undefined && { seat: e.seat }),
    ...(e.slow !== undefined && { slow: e.slow }),
  }
}

export const extrasEmpty = (x: Extras) =>
  x.treatEvery === undefined && !x.treats?.length && !Object.keys(x.keptDays ?? {}).length && !Object.keys(x.darts ?? {}).length &&
  !Object.keys(x.dog ?? {}).length && !Object.keys(x.practice ?? {}).length && !Object.keys(x.repaired ?? {}).length &&
  !Object.keys(x.holiday ?? {}).length && !Object.keys(x.goals ?? {}).length && !Object.keys(x.awards ?? {}).length &&
  !Object.keys(x.checkout ?? {}).length && !x.sint && !x.concerts?.length && !x.arrange && !x.podcasts?.length && !x.treehouse && !x.listen && !x.village?.length && !x.garden && !x.pack?.length && !x.attic && !x.bind && !x.post && !x.veg && !x.tree && !x.sdMonth && !x.seat && !x.slow

/** The entry that carries the extras, with its filler fields (D-0107 §1). */
export function extrasEntry(x: Extras, year: number): OwnChallenge {
  return {
    id: EXTRAS_ID,
    name: 'Extras',
    target: 1,
    year,
    rule: 'any',
    kind: 'extras',
    ...(x.treatEvery !== undefined && x.treatsFrom !== undefined && { treatEvery: x.treatEvery, treatsFrom: x.treatsFrom }),
    ...(x.treats?.length && { treats: x.treats }),
    ...(x.keptDays && Object.keys(x.keptDays).length && { keptDays: x.keptDays }),
    ...(x.darts && Object.keys(x.darts).length && { darts: x.darts }),
    ...(x.dog && Object.keys(x.dog).length && { dog: x.dog }),
    ...(x.practice && Object.keys(x.practice).length && { practice: x.practice }),
    ...(x.repaired && Object.keys(x.repaired).length && { repaired: x.repaired }),
    ...(x.holiday && Object.keys(x.holiday).length && { holiday: x.holiday }),
    ...(x.goals && Object.keys(x.goals).length && { goals: x.goals }),
    ...(x.awards && Object.keys(x.awards).length && { awards: x.awards }),
    ...(x.checkout && Object.keys(x.checkout).length && { checkout: x.checkout }),
    ...(x.sint && { sint: x.sint }),
    ...(x.concerts?.length && { concerts: x.concerts }),
    ...(x.arrange && { arrange: x.arrange }),
    ...(x.podcasts?.length && { podcasts: x.podcasts }),
    ...(x.treehouse && { treehouse: x.treehouse }),
    ...(x.listen && { listen: x.listen }),
    ...(x.village?.length && { village: x.village }),
    ...(x.garden && { garden: x.garden }),
    ...(x.pack?.length && { pack: x.pack }),
    ...(x.attic && { attic: x.attic }),
    ...(x.bind && { bind: x.bind }),
    ...(x.post && { post: x.post }),
    ...(x.veg && { veg: x.veg }),
    ...(x.tree && { tree: x.tree }),
    ...(x.sdMonth && { sdMonth: x.sdMonth }),
    ...(x.seat && { seat: x.seat }),
    ...(x.slow && { slow: x.slow }),
  }
}

/** Her challenges with these extras first (so the 50-entry cap never cuts them off), or none when nothing is set. */
export function withExtras(challenges: readonly OwnChallenge[], x: Extras, year: number): OwnChallenge[] {
  const rest = withoutExtras(challenges)
  return extrasEmpty(x) ? rest : [extrasEntry(x, year), ...rest]
}

export const byteSize = (x: unknown) => new TextEncoder().encode(JSON.stringify(x)).length

const isInt = (x: unknown, min: number, max: number): x is number => Number.isInteger(x) && (x as number) >= min && (x as number) <= max
const isId = (x: unknown): x is string => typeof x === 'string' && /^[\w-]{1,40}$/.test(x)
/** at most `n` characters, counting an emoji as one, so one is never cut in half */
const upTo = (s: string, n: number) => Array.from(s).slice(0, n).join('')

/** One treat made safe, or null. */
export function cleanTreat(raw: unknown): Treat | null {
  if (!raw || typeof raw !== 'object') return null
  const { id, text, on, value, had, label } = raw as Record<string, unknown>
  if (!isId(id) || typeof text !== 'string' || !text.trim()) return null
  if (!TREAT_KINDS.includes(on as TreatOn)) return null
  let v: string | number | undefined
  switch (on as TreatOn) {
    case 'series':
      // left out: any series
      if (typeof value === 'string' && value && value.length <= 100) v = value
      else if (value !== undefined) return null
      break
    case 'streak':
      if (!isInt(value, STREAK_MIN, STREAK_MAX)) return null
      v = value
      break
    case 'book':
      if (typeof value !== 'string' || !value || value.length > 100) return null
      v = value
      break
    case 'challenge':
      if (!isId(value)) return null
      v = value
      break
    case 'goal':
      if (!isInt(value, 1900, 3000)) return null
      v = value
      break
  }
  return {
    id,
    text: upTo(text.trim(), MAX_TREAT_TEXT),
    on: on as TreatOn,
    ...(v !== undefined && { value: v }),
    ...(isInt(had, 1, 10_000) && { had }),
    ...(on === 'challenge' && typeof label === 'string' && label.trim() && { label: upTo(label.trim(), MAX_TREAT_TEXT) }),
  }
}

/**
 * The extras keys of a saved entry made safe (D-0107 §3-6): the setting only with both its
 * keys, at most 10 treats kept (a new one only while fewer than 7 wait, D-0143), each once, unknown keys dropped, and the whole entry under 5 kB
 * (the oldest treats go first).
 */
export function cleanExtras(raw: Record<string, unknown>, year: number): Extras {
  const out: Extras = {}
  const { treatEvery, treatsFrom, treats, keptDays, darts, dog, practice, repaired, holiday, goals, awards, checkout, sint, concerts, arrange, podcasts, treehouse, listen, village, garden, pack, bind, post, veg, tree, sdMonth, seat, slow } = raw
  if (
    isInt(treatEvery, TREAT_EVERY_MIN, TREAT_EVERY_MAX) &&
    typeof treatsFrom === 'number' &&
    Number.isFinite(treatsFrom) &&
    treatsFrom > Date.UTC(2020, 0, 1)
  ) {
    out.treatEvery = treatEvery
    out.treatsFrom = Math.round(treatsFrom)
  }
  // kept days before the treats, so the treats are what is trimmed to fit the budget (D-0110 §7)
  const keptClean = cleanKeptDays(keptDays)
  if (keptClean) out.keptDays = keptClean
  // darts settings too (D-0117 §3): at most 800 bytes of their own, kept before the treats
  const dartsClean = cleanDarts(darts)
  if (dartsClean) out.darts = dartsClean
  // her dog too (D-0120): at most 600 bytes, kept before the treats
  const dogClean = cleanDog(dog)
  if (dogClean) out.dog = dogClean
  // music practice too (D-0125 §2): at most 400 bytes, kept before the treats
  const practiceClean = cleanPractice(practice)
  if (practiceClean) out.practice = practiceClean
  // repaired days (skip days): at most 3 years of 62 characters, kept before the treats
  const repairedClean = cleanRepaired(repaired)
  if (repairedClean) out.repaired = repairedClean
  // holiday mode: at most 900 bytes, kept before the treats
  const holidayClean = cleanHoliday(holiday)
  if (holidayClean) out.holiday = holidayClean
  // more goals: a few dozen bytes, kept before the treats
  const goalsClean = cleanMoreGoals(goals)
  if (goalsClean) out.goals = goalsClean
  // year awards: kept before the treats
  const awardsClean = cleanAwards(awards)
  if (awardsClean) out.awards = awardsClean
  // the checkout puzzle's record (3 Dec 2026): under 1.2 kB, kept before the treats
  const checkoutClean = cleanCheckout(checkout)
  if (checkoutClean) out.checkout = checkoutClean
  // her Sinterklaas weeks (5 Dec 2026): under 100 bytes, kept before the treats
  const sintClean = cleanSint(sint)
  if (sintClean) out.sint = sintClean
  // her concerts (5 Dec 2026): under 2 kB, kept before the treats
  const concertsClean = cleanConcerts(concerts)
  if (concertsClean) out.concerts = concertsClean
  // her own arrangement of the shelf treasures (5 Dec 2026): under 3 kB, kept before the treats
  const arrangeClean = cleanArrangement(arrange)
  if (arrangeClean) out.arrange = arrangeClean
  // her podcasts (5 Dec 2026): under 2.5 kB, kept before the treats
  const podcastsClean = cleanPodcasts(podcasts)
  if (podcastsClean) out.podcasts = podcastsClean
  // her podcast treehouse (5 Dec 2026): under 800 bytes, kept before the treats
  const treehouseClean = cleanTreehouse(treehouse)
  if (treehouseClean) out.treehouse = treehouseClean
  // her podcast listening for darts (5 Dec 2026): two characters a day, kept before the treats
  const listenClean = cleanListening(listen)
  if (listenClean) out.listen = listenClean
  // her villagers' suggestions (5 Dec 2026): under 600 bytes, kept before the treats
  const villageClean = cleanVillage(village)
  if (villageClean) out.village = villageClean
  // Tidy up's rooms and the Kitchen's bakes (`tidy`, `bakes`) are unknown keys since 5 Dec 2026
  // (Hanna, T-0166): dropped here like any other, so the next save erases them
  // her games (5 Dec 2026): the walled garden and packed months, kept before the treats
  const gardenClean = cleanGarden(garden)
  if (gardenClean) out.garden = gardenClean
  const packClean = cleanPack(pack)
  if (packClean) out.pack = packClean
  if (raw.attic === 1) out.attic = 1
  // Bookbinding (T-0167): under 800 bytes, kept before the treats
  const bindClean = cleanBind(bind)
  if (bindClean) out.bind = bindClean
  // Book post (5 Dec 2026, T-0168): about 1 kB at most, kept before the treats
  const postClean = cleanPost(post)
  if (postClean) out.post = postClean
  // the Veg patch (T-0189): about 400 bytes at most, kept before the treats
  const vegClean = cleanVeg(veg)
  if (vegClean) out.veg = vegClean
  // the Choice tree (T-0190): about 190 bytes at most, kept before the treats
  const treeClean = cleanTree(tree, year)
  if (treeClean) out.tree = treeClean
  // the Someday book of the month (T-0198): under 250 bytes at most, kept before the treats
  const sdClean = cleanSdMonth(sdMonth)
  if (sdClean) out.sdMonth = sdClean
  // her seat in the orchestra (T-0281): 40 bytes at most, kept before the treats
  const seatClean = cleanSeat(seat)
  if (seatClean) out.seat = seatClean
  // the switches of Slow books (T-0294): under 35 bytes, kept before the treats
  const slowClean = cleanSlow(slow)
  if (slowClean) out.slow = slowClean
  if (Array.isArray(treats)) {
    const seen = new Set<string>()
    const list: Treat[] = []
    for (const t of treats) {
      const clean = cleanTreat(t)
      if (!clean || seen.has(clean.id)) continue
      seen.add(clean.id)
      list.push(clean)
    }
    // the newest 10 (the ones she has are kept, D-0143); then the oldest go until the entry fits its budget
    const kept = list.slice(-TREATS_KEPT)
    while (kept.length && byteSize(extrasEntry({ ...out, treats: kept }, year)) > EXTRAS_BUDGET) kept.shift()
    if (kept.length) out.treats = kept
  }
  return out
}

export const newTreatId = () => `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6).padEnd(4, '0')}`

/** When a treat was made, from its id; an id that doesn't carry it counts nothing (Infinity). */
export function treatStart(t: Pick<Treat, 'id'>): number {
  const m = /^t([0-9a-z]+)[0-9a-z]{4}$/.exec(t.id)
  const at = m ? parseInt(m[1], 36) : NaN
  if (Number.isFinite(at) && at > Date.UTC(2020, 0, 1) && at <= Date.now() + 86_400_000) return at
  return Infinity
}

/**
 * What to save (T-0139): her challenges always whole, the extras entry first only while it fits
 * under the server's cap (`MAX_CHALLENGES`, passed in to keep this file free of imports). With
 * `cap` challenges of her own the extras are left out of the saved list, never a challenge.
 */
export function listToSave(challenges: readonly OwnChallenge[], x: Extras, year: number, cap: number): OwnChallenge[] {
  const rest = withoutExtras(challenges)
  return !extrasEmpty(x) && rest.length < cap ? [extrasEntry(x, year), ...rest] : rest
}

/**
 * Her extras: the saved entry, or, when her challenges fill the list and there is no room for it,
 * the copy kept on this device (so treats keep working there).
 */
export function extrasFrom(list: readonly OwnChallenge[], device: Extras, cap: number): Extras {
  if (list.some(isExtras)) return extrasOf(list)
  return withoutExtras(list).length >= cap ? device : {}
}

/** The treats are kept on this device only: her challenges leave no room in the saved list. */
export const extrasOnDeviceOnly = (list: readonly OwnChallenge[], device: Extras, cap: number) =>
  !list.some(isExtras) && withoutExtras(list).length >= cap && !extrasEmpty(device)

/** Why a new challenge can't be added, or undefined while there is room (T-0139). */
export function challengesFullLine(own: number, x: Extras, cap: number): string | undefined {
  if (own >= cap) return `${cap} challenges is the most.`
  if (own < cap - 1 || extrasEmpty(x)) return undefined
  // only kept days (D-0110) in the place: she never made a treat, so don't name one
  const treats = x.treatEvery !== undefined || !!x.treats?.length
  return `${cap - 1} challenges is the most: ${treats ? 'your treats use' : 'your saved extras use'} one place.`
}
