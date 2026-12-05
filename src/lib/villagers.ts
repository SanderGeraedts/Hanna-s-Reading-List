import type { Book } from './library'
import { localDay, timesRead } from './library'
import { pileBooks, onPileSince } from './someday'
import { bookPages } from './ownChallenges'
import { detectSeries } from './series'
import { seasonOf } from './garden/seasons'
import { matchesSeason } from './seasonChallenge'
import { residentFor, village as villageOf } from './cottage'
import type { Cottage, ResidentPet, Village } from './cottage'
import { BUILDINGS, TASTE_LINE, seededText, villagerOf } from './surprise'
import type { BuildingKind, Taste, VillagerInfo } from './surprise'
import { MAX_SUGGESTIONS, packSuggestion, sameBook, unpackSuggestion } from './villageStore'
import type { Suggested, VillageRecord } from './villageStore'

/**
 * The villagers (Hanna, 5 December 2026): every finished surprise building (surprise.ts) brings a
 * felt animal with a taste in books. Once there is one, a villager peeks out each day with one
 * book from her pile (never one already in Up next), chosen by their taste and the same all day;
 * "Another one" asks once a day for a second. When she finishes a book a villager suggested, that
 * villager leaves a keepsake in their building's window. Everything is worked out from her books and
 * the small `village` note of suggestions (villageStore.ts).
 */

export interface Villager {
  /** the finished building they live in */
  building: Cottage
  info: VillagerInfo
}

/** Her villagers, oldest building first. */
export function villagersOf(v: Pick<Village, 'done'>): Villager[] {
  return v.done.filter((c) => c.surprise).map((c) => ({ building: c, info: villagerOf(c.surprise!.kind, c.surprise!.round) }))
}

/** "Olive loves the book that has waited longest on your pile." */
export const tasteLine = (info: Pick<VillagerInfo, 'first' | 'taste'>) => `${info.first} ${TASTE_LINE[info.taste]}.`

/** What a villager can suggest: books on her pile now, never one already in Up next. */
export function suggestionCandidates(books: readonly Book[]): Book[] {
  return pileBooks(books).filter((b) => typeof b.upNext !== 'number')
}

const lastFinished = (books: readonly Book[]): Book | undefined => {
  let best: Book | undefined
  let bestDay = ''
  for (const b of books)
    for (const d of b.finished ?? [])
      if (typeof d === 'string' && d > bestDay) {
        bestDay = d
        best = b
      }
  return best
}

/**
 * The candidates in the order this taste likes them: the ones that fit first, then the rest in a
 * shuffle that is the same all day (`salt` keeps two villagers' shuffles apart).
 */
export function rankByTaste(taste: Taste, books: readonly Book[], day: string, salt = 0): Book[] {
  const cands = suggestionCandidates(books)
  const shuffled = [...cands].sort((a, b) => seededText(`${day}|${salt}|${a.id}`) - seededText(`${day}|${salt}|${b.id}`) || a.id.localeCompare(b.id))
  let liked: Book[] = []
  switch (taste) {
    case 'oldest':
      liked = [...cands].sort((a, b) => onPileSince(a).localeCompare(onPileSince(b)) || a.addedAt - b.addedAt || a.id.localeCompare(b.id))
      break
    case 'shortest': {
      const len = (b: Book) => bookPages(b) ?? Infinity
      liked = cands.filter((b) => bookPages(b) !== undefined).sort((a, b) => len(a) - len(b) || a.id.localeCompare(b.id))
      break
    }
    case 'series': {
      const series = detectSeries(books as Book[])
      const key = (id: string) => series.get(id)?.name.toLowerCase().trim()
      const started = new Set(books.filter((b) => timesRead(b) > 0 || b.status === 'reading').map((b) => key(b.id)).filter(Boolean))
      liked = cands
        .filter((b) => started.has(key(b.id)))
        .sort((a, b) => (series.get(a.id)?.index ?? 999) - (series.get(b.id)?.index ?? 999) || a.id.localeCompare(b.id))
      break
    }
    case 'seasonal': {
      const season = seasonOf(day)
      liked = season ? shuffled.filter((b) => matchesSeason(b, season)) : []
      break
    }
    case 'author': {
      const last = lastFinished(books)
      const names = new Set((last?.authors ?? []).map((a) => a.toLowerCase().trim()))
      liked = names.size ? shuffled.filter((b) => b.authors.some((a) => names.has(a.toLowerCase().trim()))) : []
      break
    }
    case 'random':
      liked = []
  }
  const ids = new Set(liked.map((b) => b.id))
  return [...liked, ...shuffled.filter((b) => !ids.has(b.id))]
}

export interface Suggestion {
  villager: Villager
  book: Book
}

/**
 * The day's suggestion, the same all day: `attempt` 0 is the first, 1 is "Another one" (the next
 * villager when there are more, else the same villager's second choice), never the book in `not`.
 */
export function dailySuggestion(books: readonly Book[], vs: readonly Villager[], day: string, attempt = 0, not?: string): Suggestion | undefined {
  if (vs.length === 0) return undefined
  const base = Math.floor(seededText(`village|${day}`) * vs.length)
  const villager = vs[(base + attempt) % vs.length]
  const list = rankByTaste(villager.info.taste, books, day, villager.building.index).filter((b) => b.id !== not)
  // with `not` the first book is already out of the list; one villager alone offers their next choice
  const pick = not === undefined && vs.length === 1 ? list[attempt] : list[0]
  return pick ? { villager, book: pick } : undefined
}

export interface TodaySuggestion extends Suggestion {
  /** already in her `village` note */
  recorded: boolean
  /** "Another one" is still there today */
  another?: Suggestion
}

/**
 * What the bubble shows today: the latest suggestion noted today (so adding it to Up next doesn't
 * swap it), else the first one worked out; plus "Another one" while she hasn't asked for it today.
 */
export function todaysSuggestion(books: readonly Book[], vs: readonly Villager[], record: VillageRecord | undefined, day = localDay()): TodaySuggestion | undefined {
  if (vs.length === 0) return undefined
  const today = (record ?? []).map(unpackSuggestion).filter((s): s is Suggested => !!s && s.day === day)
  const noted = today.at(-1)
  if (noted) {
    const villager = vs.find((v) => v.building.index === noted.v)
    const book = books.find((b) => sameBook(b.id, noted.id))
    if (villager && book) {
      const another = today.length < 2 ? dailySuggestion(books, vs, day, 1, book.id) : undefined
      return { villager, book, recorded: true, ...(another && { another }) }
    }
  }
  const first = dailySuggestion(books, vs, day, 0)
  if (!first) return undefined
  const another = dailySuggestion(books, vs, day, 1, first.book.id)
  return { ...first, recorded: false, ...(another && { another }) }
}

/** Did she finish this suggested book on or after the day it was suggested? */
const earned = (s: Suggested, books: readonly Book[]) => {
  const b = books.find((x) => sameBook(x.id, s.id))
  return !!b && (b.finished ?? []).some((d) => typeof d === 'string' && d >= s.day)
}

/**
 * The note with one more suggestion: each book once a day; when it is full, the suggestions that
 * earned a keepsake stay (up to two thirds of the room) and the oldest others go first.
 */
export function noteSuggestion(record: VillageRecord | undefined, s: Suggested, books: readonly Book[]): VillageRecord {
  const entry = packSuggestion(s)
  const list = (record ?? []).filter((e) => e !== entry)
  list.push(entry)
  if (list.length <= MAX_SUGGESTIONS) return list
  const keepEarned = Math.floor((MAX_SUGGESTIONS * 2) / 3)
  const isEarned = list.map((e) => {
    const u = unpackSuggestion(e)
    return !!u && earned(u, books)
  })
  const earnedIdx = isEarned.flatMap((x, i) => (x ? [i] : [])).slice(-keepEarned)
  const restIdx = isEarned.flatMap((x, i) => (x ? [] : [i])).slice(-(MAX_SUGGESTIONS - earnedIdx.length))
  const keep = new Set([...earnedIdx, ...restIdx])
  return list.filter((_, i) => keep.has(i))
}

export interface Keepsake {
  /** the building's plot number */
  v: number
  book: Book
  /** the day it was suggested */
  day: string
}

/** The keepsakes she has, per building: one for each suggested book she finished since. */
export function keepsakes(books: readonly Book[], record: VillageRecord | undefined): Map<number, Keepsake[]> {
  const out = new Map<number, Keepsake[]>()
  const seen = new Set<string>()
  for (const e of record ?? []) {
    const s = unpackSuggestion(e)
    if (!s || !earned(s, books)) continue
    const k = `${s.v}|${s.id}`
    if (seen.has(k)) continue
    seen.add(k)
    const book = books.find((b) => sameBook(b.id, s.id))!
    out.set(s.v, [...(out.get(s.v) ?? []), { v: s.v, book, day: s.day }])
  }
  return out
}

/** "Olive left 2 little books in the window" */
export function keepsakeLine(info: VillagerInfo, count: number): string {
  const k = BUILDINGS[info.kind].keepsake
  return `${info.first} left ${count === 1 ? k.one : `${count} ${k.many}`} in the window`
}

// ---- the one-time welcome card --------------------------------------------------------------------

const WELCOME_KEY = 'village.welcomed'

/** How many villagers this device has welcomed. */
export function readWelcomed(): number | undefined {
  try {
    const raw = localStorage.getItem(WELCOME_KEY)
    if (raw === null) return undefined
    const n = Number(raw)
    return Number.isInteger(n) && n >= 0 ? n : undefined
  } catch {
    return undefined
  }
}

export function writeWelcomed(n: number) {
  try {
    localStorage.setItem(WELCOME_KEY, String(n))
  } catch {
    /* storage blocked: it holds for this visit */
  }
}

/** The villager to welcome on this device (the newest, once), or undefined. */
export function toWelcome(vs: readonly Villager[], welcomed: number | undefined): Villager | undefined {
  return vs.length > (welcomed ?? 0) ? vs.at(-1) : undefined
}

// ---- who lives where (once meant for Tidy up's village rooms; Tidy up was taken out, T-0166) ---------------------------

export interface VillageResident {
  /** the plot number */
  index: number
  /** 'cottage', or the surprise building's kind */
  kind: 'cottage' | BuildingKind
  /** "Cottage 2", "the bookshop" */
  place: string
  finishedOn?: string
  /** a surprise building's villager */
  villager?: VillagerInfo
  /** a cottage's creature (one of her pets, in turn), when she has any */
  petId?: string
}

/**
 * Every finished building with who lives there, oldest first: cottages with the creature whose turn
 * it was, surprise buildings with their villager. Pass her pets to name the creatures.
 */
export function villageResidents(books: readonly Book[], pets: readonly ResidentPet[] = [], today = localDay()): VillageResident[] {
  return villageOf(books, today).done.map((c) => {
    if (c.surprise) {
      const info = villagerOf(c.surprise.kind, c.surprise.round)
      return { index: c.index, kind: c.surprise.kind, place: BUILDINGS[c.surprise.kind].name, finishedOn: c.finishedOn, villager: info }
    }
    const pet = residentFor(c.home ?? c.index, c.finishedOn, pets)
    return { index: c.index, kind: 'cottage' as const, place: `Cottage ${c.index + 1}`, finishedOn: c.finishedOn, ...(pet && { petId: pet.id }) }
  })
}
