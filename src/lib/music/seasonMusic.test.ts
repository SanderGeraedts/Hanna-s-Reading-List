import { describe, expect, it } from 'vitest'
import { addDays } from '../creatures/days'
import { intocht } from '../celebrations'
import { ORCHESTRA_PIECES, freshPiece, learnedLine, learnedPieces, nextPiece, nextPieceLine, seenMark } from './repertoire'
import { NIGHT_LULLABIES, lullabySeconds, nightLullabies } from './lullabies'
import { lullaby } from './nightStage'
import {
  CAROLS,
  LIEDJES,
  MUSIC_ASK_LINE,
  MUSIC_BATCHES,
  decemberCarols,
  musicAskLine,
  musicBatchFor,
  pieceOfTheDay,
  playToday,
  sinterklaasLiedjes,
  sinterklaasSeason,
  musicLists,
} from './seasonMusic'

const range = (from: string, n: number) => Array.from({ length: n }, (_, i) => addDays(from, i))

describe('the main orchestra’s repertoire (Hanna, 5 December 2026)', () => {
  it('has the nineteen pieces in her order, Ode to Joy first and William Tell last', () => {
    expect(ORCHESTRA_PIECES.map((p) => p.title)).toEqual([
      'Ode to Joy',
      'Minuet in G',
      'Für Elise',
      'Canon in D',
      'Air on the G String',
      'Morning Mood',
      'Spring Song',
      'Eine kleine Nachtmusik',
      'Spring',
      "Salut d'Amour",
      'The Swan',
      'Swan Lake',
      'Largo, From the New World',
      'Habanera',
      'Waltz of the Flowers',
      'The Blue Danube',
      'Radetzky March',
      'In the Hall of the Mountain King',
      'William Tell Overture, finale',
    ])
  })
  it('learns one new piece for every two instruments of the year', () => {
    expect(learnedPieces(0)).toEqual([])
    expect(learnedPieces(1)).toEqual([])
    expect(learnedPieces(2).map((p) => p.id)).toEqual(['ode-to-joy'])
    expect(learnedPieces(5).map((p) => p.id)).toEqual(['ode-to-joy', 'minuet-in-g'])
    expect(learnedPieces(60).length).toBe(19)
    expect(nextPiece(3)).toEqual({ piece: ORCHESTRA_PIECES[1], more: 1 })
    expect(nextPieceLine(2)).toBe('2 more musicians and the orchestra learns Minuet in G.')
    expect(nextPieceLine(3)).toBe('1 more musician and the orchestra learns Minuet in G.')
    expect(nextPieceLine(38)).toBe('The orchestra knows every piece this year.')
  })
  it('says once, per device, that the orchestra learned a new piece', () => {
    expect(freshPiece(2026, 1, null)).toBeNull()
    expect(freshPiece(2026, 12, null)?.title).toBe('Morning Mood')
    expect(learnedLine(ORCHESTRA_PIECES[5])).toBe('Your orchestra learned Morning Mood!')
    expect(seenMark(2026, 12)).toBe('2026:6')
    expect(freshPiece(2026, 12, '2026:6')).toBeNull()
    expect(freshPiece(2026, 14, '2026:6')?.title).toBe('Spring Song')
    // a new year earns them again: last year's mark doesn't count
    expect(freshPiece(2027, 2, '2026:6')?.title).toBe('Ode to Joy')
  })
})

describe('the night stage’s lullabies', () => {
  it("starts with Brahms' and adds one with each night instrument, nine in all", () => {
    expect(NIGHT_LULLABIES.map((l) => l.id)).toEqual([
      'brahms',
      'twinkle',
      'mozart-wiegenlied',
      'hush-little-baby',
      'schubert-wiegenlied',
      'all-through-the-night',
      'golden-slumbers',
      'gymnopedie',
      'clair-de-lune',
    ])
    expect(nightLullabies(0).map((l) => l.id)).toEqual(['brahms'])
    expect(nightLullabies(2).map((l) => l.id)).toEqual(['brahms', 'twinkle', 'mozart-wiegenlied'])
    expect(nightLullabies(12).length).toBe(9)
  })
  it('plays any of them on the night stage, each instrument a part, and Brahms as before', () => {
    expect(lullaby(3, NIGHT_LULLABIES[0].parsed)).toEqual(lullaby(3))
    for (const l of NIGHT_LULLABIES) {
      const notes = lullaby(6, l.parsed)
      expect(new Set(notes.map((n) => n.part))).toEqual(new Set([0, 1, 2, 3, 4, 5]))
      expect(Math.max(...notes.map((n) => n.at))).toBeLessThanOrEqual(lullabySeconds(l))
    }
  })
})

describe('🎄 December: a Christmas piece behind every Advent door', () => {
  const batch = MUSIC_BATCHES[0]
  it('has 24 different pieces in the 2026 batch, the Sugar Plum Fairy behind door 24', () => {
    expect(batch.carols.length).toBe(24)
    expect(new Set(batch.carols).size).toBe(24)
    expect(batch.carols[23]).toBe('sugar-plum-fairy')
    for (const id of batch.carols) expect(CAROLS.some((c) => c.id === id)).toBe(true)
    expect(batch.liedjes.length).toBe(11)
    for (const id of batch.liedjes) expect(LIEDJES.some((c) => c.id === id)).toBe(true)
  })
  it('gives each opened door its piece, doors already open at once', () => {
    expect(decemberCarols([], '2026-12-05')).toEqual([])
    // reading on 5 December opens doors 1 to 5
    expect(decemberCarols(['2026-12-05'], '2026-12-05').map((c) => c.id)).toEqual(batch.carols.slice(0, 5))
    expect(decemberCarols(['2026-12-24'], '2026-12-24').at(-1)?.id).toBe('sugar-plum-fairy')
  })
  it('lasts until Three Kings, then the list is empty until next December', () => {
    expect(decemberCarols(['2026-12-24'], '2027-01-06').length).toBe(24)
    expect(decemberCarols(['2026-12-24'], '2027-01-07')).toEqual([])
    expect(decemberCarols(['2026-12-24'], '2027-11-30')).toEqual([])
    expect(decemberCarols(['2026-12-24', '2027-12-02'], '2027-12-02').length).toBe(2)
  })
  it('plays last year’s batch again in a year without its own', () => {
    expect(musicBatchFor(2025)).toBeUndefined()
    expect(musicBatchFor(2028)).toBe(batch)
    const other = { year: 2027, carols: [...batch.carols].reverse(), liedjes: batch.liedjes }
    expect(decemberCarols(['2027-12-01'], '2027-12-01', [batch, other])[0].id).toBe('sugar-plum-fairy')
  })
  it('picks a different opened piece each day, the same all day', () => {
    const all = CAROLS
    const days = range('2026-12-01', 37)
    const picks = days.map((d) => pieceOfTheDay(all, d, '2026-12-01'))
    for (let i = 1; i < picks.length; i++) expect(picks[i]).not.toBe(picks[i - 1])
    expect(pieceOfTheDay([], '2026-12-03', '2026-12-01')).toBeNull()
    expect(pieceOfTheDay(all, '2026-12-03', '2026-12-01')).toBe(pieceOfTheDay(all, '2026-12-03', '2026-12-01'))
  })
})

describe('🎁 Sinterklaas: a liedje each morning after a shoe evening', () => {
  const start = intocht(2026) // 14 November 2026
  it('runs from the intocht to the morning of 6 December', () => {
    expect(start).toBe('2026-11-14')
    expect(sinterklaasSeason('2026-11-13')).toBe(false)
    expect(sinterklaasSeason('2026-11-14')).toBe(true)
    expect(sinterklaasSeason('2026-12-06')).toBe(true)
    expect(sinterklaasSeason('2026-12-07')).toBe(false)
  })
  it('learns one liedje per shoe morning in the weeks, each morning once (pure, for the shoe evenings)', () => {
    expect(sinterklaasLiedjes([], 2026)).toEqual([])
    expect(sinterklaasLiedjes(['2026-11-20', '2026-11-20', '2026-11-25'], 2026).map((l) => l.id)).toEqual(['zie-ginds', 'kapoentje'])
    expect(sinterklaasLiedjes(['2026-11-10', '2026-12-07'], 2026)).toEqual([])
    expect(sinterklaasLiedjes(range('2026-11-14', 23), 2026).length).toBe(11)
  })
})

describe('what ▶ plays today', () => {
  const pieces = ORCHESTRA_PIECES.slice(0, 3)
  const carols = CAROLS.slice(0, 4)
  const liedjes = LIEDJES.slice(0, 3)
  it('plays the newest piece of the year’s repertoire outside the seasons', () => {
    expect(playToday('2026-06-01', { liedjes: [], carols: [], pieces })).toEqual({ score: pieces[2], kind: 'piece' })
    expect(playToday('2026-06-01', { liedjes: [], carols: [], pieces: [] })).toBeNull()
  })
  it('plays a liedje in the Sinterklaas weeks; from 1 to 5 December liedjes win over carols', () => {
    expect(playToday('2026-11-20', { liedjes, carols: [], pieces })?.kind).toBe('liedje')
    expect(playToday('2026-12-03', { liedjes, carols, pieces })?.kind).toBe('liedje')
    expect(playToday('2026-12-06', { liedjes, carols, pieces })?.kind).toBe('carol')
    expect(playToday('2026-12-06', { liedjes, carols: [], pieces })?.kind).toBe('liedje')
    expect(playToday('2026-12-03', { liedjes: [], carols, pieces })?.kind).toBe('carol')
  })
  it('plays a different liedje each day', () => {
    const a = playToday('2026-11-20', { liedjes, carols: [], pieces })!.score
    const b = playToday('2026-11-21', { liedjes, carols: [], pieces })!.score
    expect(a).not.toBe(b)
  })
  it('plays a carol in the Christmas season until Three Kings', () => {
    expect(playToday('2026-12-20', { liedjes: [], carols, pieces })?.kind).toBe('carol')
    expect(playToday('2027-01-05', { liedjes: [], carols, pieces })?.kind).toBe('carol')
  })
})

describe('the new-batch line, like the Christmas decorations’', () => {
  it('asks in the month before the intocht of a year without its own batch', () => {
    expect(musicAskLine('2026-11-01')).toBeNull()
    const start = intocht(2027)
    expect(musicAskLine(addDays(start, -31))).toBeNull()
    expect(musicAskLine(addDays(start, -30))).toEqual({ year: 2027, line: MUSIC_ASK_LINE })
    expect(musicAskLine(addDays(start, -1))?.year).toBe(2027)
    expect(musicAskLine(start)).toBeNull()
    expect(musicAskLine(addDays(start, -10), [...MUSIC_BATCHES, { ...MUSIC_BATCHES[0], year: 2027 }])).toBeNull()
  })
})

describe('musicLists: everything the orchestra can play today', () => {
  it('puts the year’s pieces, the opened doors’ carols and the liedje mornings’ liedjes together', () => {
    const days = ['2026-11-15', '2026-11-16', '2026-12-03']
    // a liedje morning after today doesn't count yet
    const now = musicLists(days, 5, '2026-12-03', ['2026-11-15', '2026-11-18', '2026-12-03', '2026-12-04'])
    expect(now.pieces.length).toBe(2)
    expect(now.carols.length).toBe(3)
    expect(now.liedjes.map((l) => l.id)).toEqual(['zie-ginds', 'kapoentje', 'hoor-de-wind'])
    expect(now.sinterklaas && now.december).toBe(true)
    const nov = musicLists(days, 5, '2026-11-30')
    expect(nov.december).toBe(false)
    expect(nov.carols).toEqual([])
    const jan = musicLists(['2026-12-24'], 5, '2027-01-07')
    expect(jan).toMatchObject({ carols: [], liedjes: [], december: false, sinterklaas: false })
    expect(musicLists(['2026-12-24'], 5, '2027-01-06').december).toBe(true)
  })
})
