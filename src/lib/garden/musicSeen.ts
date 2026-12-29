import type { Musician, YearMusic } from './music'
import type { Seat } from './musicView'
import { INSTRUMENT_NAMES } from '../music/instruments'

/**
 * What this device has already seen of the garden's music (T-0156 Design A6, B2, D-0127 §6):
 * a year's bandstand rising, and each musician's join concert, once per device. Kept in
 * localStorage like the garden's other seen marks; never saved to the server.
 */

const KEY = 'hrl:music-seen'

interface Seen {
  /** years whose bandstand has risen here */
  b: number[]
  /** musicians (year:id) whose concert has played here */
  m: string[]
}

function read(): Seen {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (raw && Array.isArray(raw.b) && Array.isArray(raw.m))
      return { b: raw.b.filter((x: unknown) => Number.isInteger(x)), m: raw.m.filter((x: unknown) => typeof x === 'string').slice(-500) }
  } catch {
    /* storage blocked */
  }
  return { b: [], m: [] }
}

function write(s: Seen) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    /* storage blocked: it shows again next time, which is fine */
  }
}

const musicianKey = (year: number, m: Pick<Musician, 'id'>) => `${year}:${m.id}`

/** The year's bandstand hasn't risen on this device yet. */
export const bandstandIsNew = (year: number, music: YearMusic | undefined) => !!music?.bandstand && !read().b.includes(year)

/** The year's musicians whose join concert hasn't played on this device yet. */
export const newMusicians = (year: number, music: YearMusic | undefined): Musician[] => {
  if (!music?.musicians.length) return []
  const seen = new Set(read().m)
  return music.musicians.filter((m) => !seen.has(musicianKey(year, m)))
}

/** Remember the bandstand and these musicians as seen here. */
export function markMusicSeen(year: number, bandstand: boolean, musicians: readonly Pick<Musician, 'id'>[]) {
  const s = read()
  if (bandstand && !s.b.includes(year)) s.b.push(year)
  for (const m of musicians) {
    const k = musicianKey(year, m)
    if (!s.m.includes(k)) s.m.push(k)
  }
  write(s)
}

/** The status line after a join concert (Design B2). */
export const joinLine = (joined: readonly Musician[]) =>
  joined.length === 1 ? `A new musician joined: ${INSTRUMENT_NAMES[joined[0].instrument]} 🎵` : `${joined.length} new musicians joined 🎵`

export const BANDSTAND_LINE = 'A bandstand for your music! 🎵'

/** A seat's label (Design B1): "Violin · Pride and Prejudice"; hers "Oboe · your seat"; the oboe beside her clarinet "Oboe · gives the A" (T-0281). */
export const seatLabel = (s: Pick<Seat, 'id' | 'musician' | 'instrument'>) =>
  `${INSTRUMENT_NAMES[s.instrument]} · ${s.musician ? s.musician.series : s.id === 'her' ? 'your seat' : 'gives the A'}`
