import type { Book } from '../library'
import type { ChoiceEvent } from './choices'

/**
 * The favourite creature on the shelf (T-0033 Design §8). Which pet is chosen
 * comes from the `shelf` setting event (D-0034 §1, newest wins, `pet: ''`
 * means "take off"); when the chosen pet has been released, the shelf is
 * empty — never "her first remaining pet" (release leaves the shelf blank,
 * so she sees her choice).
 */

export const SHELF_SETTING_KEY = 'shelf'

interface ShelfEvent {
  id: string
  at: number
  kind: 'shelf'
  key: string
  pet: string
  [field: string]: string | number
}

const isShelf = (e: ChoiceEvent): e is ShelfEvent =>
  e.kind === 'shelf' && (e as unknown as ShelfEvent).key === SHELF_SETTING_KEY && typeof (e as unknown as ShelfEvent).pet === 'string'

/**
 * The newest shelf choice as a pet id, or null (no choice yet or taken off).
 * If the chosen pet was released, falls back to her first remaining pet
 * (D-0033 §9 / T-0033 Done when 1).
 */
export function shelfPetId(
  log: readonly ChoiceEvent[],
  livingPetIds: ReadonlySet<string>,
  firstPetId: string | null = null,
): string | null {
  let best: ShelfEvent | null = null
  for (const e of log) {
    if (!isShelf(e)) continue
    if (!best || e.at > best.at || (e.at === best.at && e.id > best.id)) best = e
  }
  if (!best || !best.pet) return null
  if (livingPetIds.has(best.pet)) return best.pet
  // released: her first remaining pet
  return firstPetId
}

/** Whether she has finished a book today (used for the once-a-day cheer, §8d). */
export function finishedToday(books: Book[], today: string): boolean {
  return books.some((b) => b.status === 'read' && (b.finished ?? []).includes(today))
}

const CHEER_KEY_PREFIX = 'hrl:shelf-cheer:'
export const cheerKey = (day: string) => `${CHEER_KEY_PREFIX}${day}`

/**
 * Whether the shelf pet should cheer now: there is a finish today AND the
 * flag for today hasn't been set in storage yet. Reading or setting the flag
 * is the caller's job (so tests stay pure).
 */
export function shouldCheer(books: Book[], today: string, alreadyShown: boolean): boolean {
  if (alreadyShown) return false
  return finishedToday(books, today)
}

// ---- the wave (T-0137, D-0105 §7) ---------------------------------------------------------

const WAVE_KEY_PREFIX = 'hrl:shelf-wave:'
/** The day's flag for the welcome wave, set once it has played (like `cheerKey`). */
export const waveKey = (day: string) => `${WAVE_KEY_PREFIX}${day}`

/** How long the wave lasts: three swings in about 1.5 s, or the paw held up for 1 s with reduce motion. */
export const WAVE_SECONDS = 1.5
export const STILL_WAVE_SECONDS = 1

/**
 * The wave at `k` seconds in: the right paw up (`armX`), swinging side to side three times
 * (`armZ`), the head tipped a little (`headZ`), all added to the pose it was built with. With
 * reduce motion the paw comes up and stays up, without swinging. `done` once it has played.
 */
export function wavePose(k: number, still = false): { armX: number; armZ: number; headZ: number; done: boolean } {
  const length = still ? STILL_WAVE_SECONDS : WAVE_SECONDS
  if (k >= length) return { armX: 0, armZ: 0, headZ: 0, done: true }
  const swing = still ? 0 : 0.35 * Math.sin((k / WAVE_SECONDS) * 3 * Math.PI * 2)
  return { armX: -1.3, armZ: swing, headZ: 0.12, done: false }
}

/** Whether the pet should wave now: a welcome day (1 or more days without reading), awake, not yet waved today. */
export function shouldWave(welcome: boolean, night: boolean, alreadyWaved: boolean): boolean {
  return welcome && !night && !alreadyWaved
}
