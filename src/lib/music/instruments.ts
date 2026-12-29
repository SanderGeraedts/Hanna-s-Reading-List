/**
 * The orchestra's instruments (T-0156, D-0127 §3): which instrument a finished series plays, by
 * its genre (`seriesGenre`). The table lives here and only here; it may change on Hanna's word
 * without a new decision. Her own seat is hers to choose, oboe or clarinet (`seat.ts`, D-0150).
 */

export type Instrument =
  | 'harp'
  | 'violin'
  | 'glockenspiel'
  | 'trumpet'
  | 'bassoon'
  | 'timpani'
  | 'doubleBass'
  | 'cello'
  | 'frenchHorn'
  | 'flute'
  | 'tuba'
  | 'clarinet'
  | 'oboe'

export type Family = 'strings' | 'woodwinds' | 'brass' | 'percussion'

export const INSTRUMENT_NAMES: Record<Instrument, string> = {
  harp: 'Harp',
  violin: 'Violin',
  glockenspiel: 'Glockenspiel',
  trumpet: 'Trumpet',
  bassoon: 'Bassoon',
  timpani: 'Timpani',
  doubleBass: 'Double bass',
  cello: 'Cello',
  frenchHorn: 'French horn',
  flute: 'Flute',
  tuba: 'Tuba',
  clarinet: 'Clarinet',
  oboe: 'Oboe',
}

export const FAMILY_OF: Record<Instrument, Family> = {
  harp: 'strings',
  violin: 'strings',
  cello: 'strings',
  doubleBass: 'strings',
  flute: 'woodwinds',
  clarinet: 'woodwinds',
  oboe: 'woodwinds',
  bassoon: 'woodwinds',
  trumpet: 'brass',
  frenchHorn: 'brass',
  tuba: 'brass',
  glockenspiel: 'percussion',
  timpani: 'percussion',
}

/** Tinted by family (Design B1): strings rose, woodwinds mint, brass butter yellow, percussion sky blue. */
export const FAMILY_TINT: Record<Family, string> = {
  strings: '#f2b8c6',
  woodwinds: '#a8dcc4',
  brass: '#f6e3a1',
  percussion: '#a9cdea',
}

/** Her own seat is lilac, whatever she plays in it (D-0150 §1, D-0112 lilac first). */
export const HER_TINT = '#b9a3d8'

/** D-0127 §3, chosen by the team; Hanna checks them on the preview. */
export const GENRE_INSTRUMENT: Record<string, Instrument> = {
  Fantasy: 'harp',
  Romance: 'violin',
  'Science fiction': 'glockenspiel',
  Dystopian: 'trumpet',
  Mystery: 'bassoon',
  Thriller: 'timpani',
  Crime: 'doubleBass',
  Horror: 'cello',
  Mythology: 'frenchHorn',
  'Historical fiction': 'cello',
  Adventure: 'trumpet',
  'Young adult': 'flute',
  "Children's": 'glockenspiel',
  Classics: 'violin',
  Humour: 'tuba',
  'Graphic novel': 'tuba',
  Poetry: 'flute',
  Biography: 'cello',
  'Self-help': 'clarinet',
  'Non-fiction': 'clarinet',
}

/** A series without a genre plays the violin. */
export const NO_GENRE_INSTRUMENT: Instrument = 'violin'

export const instrumentFor = (genre: string | null | undefined): Instrument => (genre && GENRE_INSTRUMENT[genre]) || NO_GENRE_INSTRUMENT

/** Every instrument a series can play: all but the oboe, which is her seat or the chair beside it (D-0150). */
export const SERIES_POOL: Instrument[] = (Object.keys(INSTRUMENT_NAMES) as Instrument[]).filter((i) => i !== 'oboe')

const hash = (s: string) => {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

/**
 * Hanna, 3 December 2026: a series gets a random instrument, not one by its genre (so a shelf of
 * fantasy isn't a hundred harps). Random but fixed: worked out from the series' key, so it never
 * changes. `taken` (the instruments already in that year's orchestra) is skipped while there is
 * still a new one, so a year's orchestra stays as mixed as it can be.
 */
export function instrumentForSeries(key: string, taken: ReadonlySet<Instrument> = new Set()): Instrument {
  const start = hash(key.toLowerCase()) % SERIES_POOL.length
  for (let i = 0; i < SERIES_POOL.length; i++) {
    const pick = SERIES_POOL[(start + i) % SERIES_POOL.length]
    if (!taken.has(pick)) return pick
  }
  return SERIES_POOL[start]
}
