import { isNight, seasonOf } from './roomExtras'

/**
 * Calm reading sounds (T-0156 Design C1, C2, D-0128): soft woodwinds made in the browser and one
 * quiet mood loop chosen by the room's season and day or night. Kept per device in the room
 * settings, off by default. Only words and choices here; the sound itself is in `CalmSounds.tsx`.
 */

export type SoundMix = 'both' | 'woodwinds' | 'nature'

export const SOUND_MIXES: Array<{ id: SoundMix; label: string }> = [
  { id: 'both', label: 'Both' },
  { id: 'woodwinds', label: 'Woodwinds' },
  { id: 'nature', label: 'Nature' },
]

export const DEFAULT_VOLUME = 0.25
export const SOUNDS_HINT = 'On an iPhone in silent mode it may stay quiet.'

/** A mood: a bundled CC0 recording (D-0128 §5), or the soft wind the app makes itself in winter. */
export type Mood = 'spring-birds' | 'summer-evening' | 'autumn-rain' | 'winter-wind'

/** The bundled recordings and where they are; every one is listed in `public/sounds/CREDITS.md`. */
export const MOOD_FILES: Partial<Record<Mood, string>> = {
  'spring-birds': '/sounds/spring-birds.wav',
  'summer-evening': '/sounds/summer-evening.wav',
  'autumn-rain': '/sounds/autumn-rain.wav',
}

/**
 * The room's mood (Design C2): spring birds by day, summer birds by day and crickets in the
 * evening and at night, autumn soft rain, winter soft wind. Season and evening follow the room
 * (D-0045: its decorations' seasons, evening from 19:00 to 07:00).
 */
export function moodOf(now: Date = new Date()): Mood {
  const season = seasonOf(now)
  if (season === 'pumpkins') return 'autumn-rain'
  if (season === 'tree') return 'winter-wind'
  if (season === 'sunflowers') return isNight(now) ? 'summer-evening' : 'spring-birds'
  return 'spring-birds'
}

/**
 * The woodwinds' notes (D-0128 §3): a calm pentatonic scale around the oboe's A, slow and sparse,
 * never a tune. `seed` picks the next note from the last one, by small steps.
 */
export const WOODWIND_SCALE = [293.66, 329.63, 392.0, 440.0, 493.88, 587.33] // D E G A B D

export function nextNote(last: number, roll: number): number {
  const step = roll < 0.4 ? -1 : roll < 0.8 ? 1 : roll < 0.9 ? 2 : -2
  return Math.max(0, Math.min(WOODWIND_SCALE.length - 1, last + step))
}

/** Seconds until the next woodwind note: slow and sparse, 2.5 to 6 s. */
export const noteGap = (roll: number) => 2.5 + roll * 3.5

export const clampVolume = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : DEFAULT_VOLUME)
