import { seasonOf } from './garden/seasons'
import type { Season } from './garden/seasons'

/**
 * The season's look (Hanna, 5 December 2026: SEASON STARTS AND ENDS). It switches on the first day
 * of the season, by the garden's `seasonOf` (spring 1 March, summer 1 June, autumn 1 September,
 * winter 1 December), so the book room, the window and the dashboard all change on the same day.
 * Holidays (the Christmas room, its snow) sit on top of it. Only a look: nothing is saved.
 */

/** The season of a `yyyy-mm-dd` day for a look; a day that doesn't exist looks like winter. */
export const lookSeason = (day: string): Season => seasonOf(day) ?? 'winter'

/**
 * The dashboard's soft accent per season: mint spring, butter summer, peach autumn, ice-blue
 * winter. Only a thin line and a glow on the cards, never text, so every theme stays as readable.
 */
export const SEASON_ACCENT: Record<Season, string> = {
  spring: '#b9e8cf',
  summer: '#f7e4a0',
  autumn: '#f8c6a6',
  winter: '#c6e2f7',
}

export type Falling = 'petals' | 'leaves' | 'flakes'

/** What the season puts in the room's window, on top of the real weather. */
export interface WindowSeason {
  /** what falls past the glass: blossom in spring, leaves in autumn, snow in winter */
  falling: Falling | null
  /** its colours, picked in turn */
  colours: readonly string[]
  /** a warm summer sun in the sky (by day, when it isn't raining or foggy) */
  sun: boolean
  /** a few fireflies on a summer night */
  fireflies: boolean
}

const PETALS = { day: ['#f9c9dc', '#ffffff', '#f4b6cf'], night: ['#b48ea4', '#c4b8cc', '#a8839a'] }
const LEAVES = { day: ['#e3925a', '#c9603b', '#e8b04a', '#b5542f'], night: ['#8a5a3c', '#7a4632', '#8c7038', '#6e3f2a'] }

/**
 * The window's season (built from the day's real weather view): blossom falls in spring and leaves
 * in autumn whatever the weather, snow falls in winter unless it is raining, and summer has its sun
 * by day and fireflies at night. The Christmas snow (`windowSnow`) still comes on top.
 */
export function windowSeason(season: Season, view: { sky: string; night: boolean }): WindowSeason {
  const wet = view.sky === 'rain'
  if (season === 'spring') return { falling: 'petals', colours: view.night ? PETALS.night : PETALS.day, sun: false, fireflies: false }
  if (season === 'autumn') return { falling: 'leaves', colours: view.night ? LEAVES.night : LEAVES.day, sun: false, fireflies: false }
  if (season === 'winter') return { falling: wet ? null : 'flakes', colours: ['#ffffff'], sun: false, fireflies: false }
  return { falling: null, colours: [], sun: !view.night && (view.sky === 'clear' || view.sky === 'cloudy'), fireflies: view.night && !wet }
}
