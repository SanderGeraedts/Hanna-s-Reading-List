import type { Musician, YearMusic } from '../garden/music'
import { musiciansWords } from '../garden/music'
import { practiceDaysLine } from '../practice'
import type { ShareSpec } from '../shareImage'
import { INSTRUMENT_NAMES } from './instruments'
import type { Instrument } from './instruments'
import { oboeChair } from './seat'
import type { HerInstrument } from './seat'

/**
 * The year's concert and its programme in the wrap-up story (T-0156 Design B4, B5, D-0127 §7):
 * the words, worked out from the year's orchestra. Only for a year with at least one musician.
 */

/** "From: The Hobbit, Throne of Glass, Pride and Prejudice"; more than 4: the first 3 and "and 5 more". */
export function concertFrom(musicians: readonly Musician[]): string {
  const names = musicians.filter((m) => !m.standalones).map((m) => m.series)
  if (names.length < musicians.length) names.push('your standalones')
  if (names.length <= 4) return `From: ${names.join(', ')}`
  return `From: ${names.slice(0, 3).join(', ')} and ${names.length - 3} more`
}

/** What a screen reader hears for the concert slide. */
export function concertName(music: YearMusic): string {
  const days = practiceDaysLine(music.practiceDays)
  return [`The year's concert: ${musiciansWords(music.musicians.length)}`, concertFrom(music.musicians).replace(/^From:/, 'from'), days].filter(Boolean).join(', ')
}

/** The pieces: her finished series in finishing order, "1. The Hobbit"; more than 12: the first 11 and "and 4 more". */
export function programmePieces(musicians: readonly Musician[]): string[] {
  return upTo12(musicians.filter((m) => !m.standalones).map((m, i) => `${i + 1}. ${m.series}`))
}

const upTo12 = (all: string[]) => (all.length <= 12 ? all : [...all.slice(0, 11), `and ${all.length - 11} more`])

/** The Interludes after the pieces (Hanna, 3 Dec 2026): the year's finished standalones, in finishing order. */
export const programmeInterludes = (music: Pick<YearMusic, 'interludes'>): string[] => upTo12((music.interludes ?? []).map((t, i) => `${i + 1}. ${t}`))

/** The orchestra: "Oboe · you" first (or "Clarinet · you" and the oboe beside her, T-0281), then each instrument with a count, in the order they joined. */
export function programmeOrchestra(musicians: readonly Musician[], her: HerInstrument = 'oboe'): string[] {
  const count = new Map<Instrument, number>()
  for (const m of musicians) count.set(m.instrument, (count.get(m.instrument) ?? 0) + 1)
  return [`${INSTRUMENT_NAMES[her]} · you`, ...(oboeChair(her, musicians.length) ? [INSTRUMENT_NAMES.oboe] : []), ...[...count].map(([i, n]) => (n > 1 ? `${INSTRUMENT_NAMES[i]} × ${n}` : INSTRUMENT_NAMES[i]))]
}

/** The programme as a picture, drawn by the wrap-up's own share code. */
export function programmeShare(year: number, music: YearMusic): ShareSpec {
  return {
    title: `Concert programme ${year}`,
    subtitle: programmeOrchestra(music.musicians, music.her).join(' · '),
    columns: 2,
    aspect: 0.32,
    tiles: [
      ...programmePieces(music.musicians).map((p) => ({ label: '', caption: p, color: '#f7efe0', on: true })),
      ...programmeInterludes(music).map((p) => ({ label: 'Interlude', caption: p, color: '#efe6f7', on: true })),
    ],
  }
}

/** A note at a finish (Design B3, D-0127 §8): one finish in three, chosen from the book's id so it never changes. */
export const finishWithNotes = (bookId: string): boolean => {
  let h = 0
  for (const c of bookId) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return h % 3 === 0
}
