/**
 * The orchestra's instruments (T-0156, D-0127 §3): which instrument a finished series plays, by
 * its genre (`seriesGenre`). The table lives here and only here; it may change on Hanna's word
 * without a new decision. Her own seat is always the oboe.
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

/** Her own seat: a lilac musician with an oboe (D-0127 §2, D-0112 lilac first). */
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
