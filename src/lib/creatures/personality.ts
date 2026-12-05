import type { Book } from '../library'
import { mixedHash } from './hash'

/**
 * Her creatures' little lives (Hanna, grilled 29 November 2026, built 3 December). All worked
 * out from what is already saved (the hatch, its day and her books), so nothing new is stored:
 * - a personality, set at hatching (from the pet's id): shy, playful, sleepy, curious, brave…;
 * - best buddies: two pets hatched one after the other become best buddies once both have lived
 *   together for 30 days (a small heart on their cards);
 * - birthdays: on its hatch day each year, "Pip turns 1 today! 🎉";
 * - one wish a day from one creature, a reading wish ("read 20 pages today", "read a fantasy
 *   book today"), with a happy line when it comes true. Never sad if it doesn't.
 */

export interface PetLike {
  id: string
  name: string
  hatchDay: string
}

export const TRAITS = [
  { id: 'shy', label: 'Shy', line: 'peeks out from behind its friends' },
  { id: 'playful', label: 'Playful', line: 'always ready for a game' },
  { id: 'sleepy', label: 'Sleepy', line: 'naps whenever it can' },
  { id: 'curious', label: 'Curious', line: 'sniffs at every new book' },
  { id: 'brave', label: 'Brave', line: 'the first to try anything' },
  { id: 'cheeky', label: 'Cheeky', line: 'steals the best cushion' },
  { id: 'gentle', label: 'Gentle', line: 'looks after the little ones' },
] as const
export type Trait = (typeof TRAITS)[number]

/** Its personality, the same on every device and forever. */
export const traitOf = (pet: Pick<PetLike, 'id'>): Trait => TRAITS[mixedHash(`trait:${pet.id}`) % TRAITS.length]

const MS_DAY = 86_400_000
const dayNum = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / MS_DAY
export const BUDDY_DAYS = 30

/** Each pet's best buddy (by id), if it has one: pets paired in hatch order, 30 days together. */
export function bestBuddies(pets: readonly PetLike[], today: string): Map<string, string> {
  const order = [...pets].sort((a, b) => a.hatchDay.localeCompare(b.hatchDay) || a.id.localeCompare(b.id))
  const out = new Map<string, string>()
  for (let i = 0; i + 1 < order.length; i += 2) {
    const [a, b] = [order[i], order[i + 1]]
    if (dayNum(today) - dayNum(b.hatchDay) >= BUDDY_DAYS) {
      out.set(a.id, b.id)
      out.set(b.id, a.id)
    }
  }
  return out
}

/** "Pip turns 1 today! 🎉" for every pet whose hatch day it is (from its first birthday). */
export function birthdayLines(pets: readonly PetLike[], today: string): string[] {
  return pets
    .filter((p) => p.hatchDay.slice(5) === today.slice(5) && p.hatchDay.slice(0, 4) < today.slice(0, 4))
    .map((p) => `${p.name} turns ${Number(today.slice(0, 4)) - Number(p.hatchDay.slice(0, 4))} today! 🎉`)
}

export interface Wish {
  pet: PetLike
  text: string
  done: boolean
  /** a wish for a kind of book: its genre, as her books spell it (5 December 2026: the wish shows the books for it) */
  genre?: string
}

const pagesToday = (books: readonly Book[], today: string) =>
  books.reduce((n, b) => n + (b.readingLog?.[today] ?? 0) * (b.pages || b.minutes || 0), 0)

/** Today's one wish from one creature, or null without pets. */
export function wishOfTheDay(pets: readonly PetLike[], books: readonly Book[], today: string): Wish | null {
  if (!pets.length) return null
  const sorted = [...pets].sort((a, b) => a.id.localeCompare(b.id))
  const pet = sorted[mixedHash(`wish-pet:${today}`) % sorted.length]
  const genres = [...new Set(books.filter((b) => b.status === 'reading' || (b.status === 'want' && !b.wish)).flatMap((b) => b.genres ?? []))].sort()
  const kind = mixedHash(`wish:${today}`) % 3
  if (kind === 0 && genres.length) {
    const g = genres[mixedHash(`wish-genre:${today}`) % genres.length]
    const done = books.some((b) => (b.readingLog?.[today] ?? 0) > 0 && (b.genres ?? []).includes(g))
    return { pet, text: `read a little ${g.toLowerCase()} today`, done, genre: g }
  }
  const goal = kind === 1 ? 20 : 40
  return { pet, text: `read ${goal} pages today`, done: pagesToday(books, today) >= goal }
}

/** The wish as one line: "🌟 Pip wishes you'd read 20 pages today" / "Pip's wish came true! 💃". */
export function wishLine(w: Wish): string {
  return w.done ? `${w.pet.name}'s wish came true: you ${w.text.replace(/ today$/, '')}! 💃` : `🌟 ${w.pet.name} wishes you'd ${w.text}`
}
