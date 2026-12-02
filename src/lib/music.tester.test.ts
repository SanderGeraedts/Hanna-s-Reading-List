import { describe, expect, it, vi } from 'vitest'
import type { Book } from './library'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const { addDays } = await import('./creatures/days')
const { cleanPractice, practiceDays, practised, setPractised, practiceWeekLine, practiceDaysLine } = await import('./practice')
const { cleanChallenges } = await import('./ownChallenges')
const { cleanExtras, extrasFrom, listToSave, MAX_TREATS } = await import('./extras')
const { KEPT_BYTES, toBase64 } = await import('./keptDays')
const { deriveGarden } = await import('./garden/garden')
const { bandstandDay, comboDays, orchestra, yearMusic, BANDSTAND_SEATS } = await import('./garden/music')
const { hasMark, markOf, pathStones } = await import('./garden/path')
const { yearLayout } = await import('./garden/pathView')
const { musicPlaces, seats3d } = await import('./garden/musicView')
const { concertFrom, concertName, programmeOrchestra, programmePieces, programmeShare } = await import('./music/concert')

/**
 * The tester's own checks for T-0156 (music): trying to break the practice tick, golden notes,
 * the bandstand, the orchestra and the concert, with pure functions only.
 */

const TODAY = '2026-11-29'
let next = 0
const book = (over: Partial<Book> = {}): Book => ({ id: `t${next++}`, title: `Book ${next}`, authors: [], color: '#333', status: 'reading', addedAt: next, ...over })
const readOn = (days: string[], over: Partial<Book> = {}): Book => book({ readingLog: Object.fromEntries(days.map((d) => [d, 0.2])), ...over })
const run = (from: string, n: number) => Array.from({ length: n }, (_, i) => addDays(from, i))
const series = (name: string, n: number, last: string, over: Partial<Book> = {}) =>
  Array.from({ length: n }, (_, i) =>
    book({ title: `${name} ${i + 1}`, series: name, seriesIndex: i + 1, status: 'read', finished: [i === n - 1 ? last : addDays(last, -(n - i))], ...over }),
  )
/** a small seeded random, so a failure can be repeated */
const rng = (seed: number) => () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff)

describe('only today is ever written (D-0125 §3)', () => {
  it('a tick or untick on any day changes that one bit and nothing else, over random five-year bitmaps', () => {
    const r = rng(7)
    for (let n = 0; n < 200; n++) {
      let p: Record<string, string> | undefined = {}
      for (const y of [2022, 2023, 2024, 2025, 2026]) {
        const bytes = new Uint8Array(KEPT_BYTES).map(() => Math.floor(r() * 256))
        bytes[KEPT_BYTES - 1] &= 0x3f
        p[String(y)] = toBase64(bytes)
      }
      p = cleanPractice(p)
      const day = addDays('2026-01-01', Math.floor(r() * 365))
      const on = r() < 0.5
      const before = practiceDays(p)
      const after = practiceDays(setPractised(p, day, on))
      const diff = [...before].filter((d) => !after.has(d)).concat([...after].filter((d) => !before.has(d)))
      expect(diff.every((d) => d === day), `${day} ${on}`).toBe(true)
      expect(practised(setPractised(p, day, on), day)).toBe(on)
    }
  })
  it('ticking twice in a row is the same as once; unticking twice is the same as once', () => {
    const once = setPractised(undefined, TODAY, true)
    expect(setPractised(once, TODAY, true)).toEqual(once)
    expect(setPractised(setPractised(once, TODAY, false), TODAY, false)).toBeUndefined()
  })
  it('the last day of a leap year and New Year are their own bits, never each other', () => {
    const p = setPractised(setPractised(undefined, '2028-12-31', true), '2029-01-01', true)
    expect([...practiceDays(p)].sort()).toEqual(['2028-12-31', '2029-01-01'])
    // a stray bit 365 in a year of 365 days is not read as next New Year
    const bytes = new Uint8Array(KEPT_BYTES)
    bytes[365 >> 3] |= 1 << (365 & 7)
    expect([...practiceDays({ '2025': toBase64(bytes) })]).toEqual([])
  })
  it('a sixth year pushes out the oldest, never the current year', () => {
    let p: Record<string, string> | undefined
    for (const y of [2021, 2022, 2023, 2024, 2025, 2026]) p = setPractised(p, `${y}-03-01`, true)
    expect(Object.keys(p!)).toEqual(['2022', '2023', '2024', '2025', '2026'])
    expect(practised(p, '2026-03-01')).toBe(true)
  })
})

describe('practice survives a reload (D-0107 save path)', () => {
  const challenge = (i: number) => ({ id: `c${i}`, name: `Challenge ${i}`, target: 3, year: 2026, rule: 'any' })
  it('a tick saved with her challenges comes back after JSON and cleaning', () => {
    const x = { practice: setPractised(undefined, TODAY, true) }
    const saved = listToSave([challenge(1)] as never, x, 2026, 50)
    const loaded = cleanChallenges(JSON.parse(JSON.stringify(saved)))
    expect(practised(extrasFrom(loaded, {}, 50).practice, TODAY)).toBe(true)
  })
  it('with 50 challenges and no room, the device copy keeps it', () => {
    const list = Array.from({ length: 50 }, (_, i) => challenge(i))
    const x = { practice: setPractised(undefined, TODAY, true) }
    const saved = cleanChallenges(JSON.parse(JSON.stringify(listToSave(list as never, x, 2026, 50))))
    const device = cleanExtras(JSON.parse(JSON.stringify(x)), 2026)
    expect(practised(extrasFrom(saved, device, 50).practice, TODAY)).toBe(true)
  })
  it('an untick of the only day also survives: nothing comes back ticked', () => {
    const x = { practice: setPractised(setPractised(undefined, TODAY, true), TODAY, false) }
    const saved = cleanChallenges(JSON.parse(JSON.stringify(listToSave([challenge(1)] as never, x, 2026, 50))))
    expect(practised(extrasFrom(saved, {}, 50).practice, TODAY)).toBe(false)
  })
  it('a full practice key next to more than 10 long treats is never trimmed for the treats', () => {
    let p: Record<string, string> = {}
    for (const y of [2022, 2023, 2024, 2025, 2026]) p = { ...p, [y]: toBase64(new Uint8Array(KEPT_BYTES).fill(255)) }
    const treats = Array.from({ length: MAX_TREATS + 5 }, (_, i) => ({ id: `treat-${i}`, text: '🎁'.repeat(60), at: 1000 + i }))
    const clean = cleanExtras({ practice: p, treats }, 2026)
    expect(Object.keys(clean.practice!)).toHaveLength(5)
  })
})

describe('golden notes need a real book read that day (D-0126 §1, §2)', () => {
  const noteDays = (books: Book[], practice: string[], kept: string[] = []) => {
    const g = deriveGarden(books, [], { today: TODAY, practice: new Set(practice), kept: new Set(kept) })
    return g.years.flatMap((y) => (y.path?.stones ?? []).filter((s) => hasMark(s, 'note')).map((s) => s.day))
  }
  it('practice and a shelf book read that day: a note', () => {
    expect(noteDays([readOn(['2026-05-01'])], ['2026-05-01'])).toEqual(['2026-05-01'])
  })
  it('practice and only a sleep read that day: no note, even with real reading on other days', () => {
    expect(noteDays([readOn(['2026-05-02'], { sleepRead: true }), readOn(['2026-05-03'])], ['2026-05-02'])).toEqual([])
  })
  it('a sleep read and a real read the same day: the real one makes it a note', () => {
    expect(noteDays([readOn(['2026-05-04'], { sleepRead: true }), readOn(['2026-05-04'])], ['2026-05-04'])).toEqual(['2026-05-04'])
  })
  it('practice on a kept day alone: a grey stone, no note', () => {
    expect(noteDays([readOn(['2026-05-10'])], ['2026-05-05'], ['2026-05-05'])).toEqual([])
  })
  it('a book removed from the shelf earns no note for its days', () => {
    expect(noteDays([], ['2026-05-06'], ['2026-05-06'])).toEqual([])
  })
  it('a zero amount, a wish, a future day or practice without reading: no note', () => {
    const zero = book({ readingLog: { '2026-05-07': 0 } })
    const wish = readOn(['2026-05-08'], { wish: true })
    const future = readOn(['2026-12-05'])
    expect(noteDays([zero, wish, future, readOn(['2026-05-11'])], ['2026-05-07', '2026-05-08', '2026-12-05', '2026-05-09'])).toEqual([])
  })
  it('a finish of a sleep book with practice that day: no note', () => {
    const sleepDone = book({ status: 'read', finished: ['2026-05-12'], sleepRead: true })
    expect(noteDays([sleepDone, readOn(['2026-05-13'])], ['2026-05-12'])).toEqual([])
  })
  it('the note never replaces the stone’s gold mark', () => {
    const b = book({ status: 'read', finished: ['2026-05-14'], readingLog: { '2026-05-14': 1 } })
    const stone = pathStones([b], TODAY, undefined, comboDays([b], new Set(['2026-05-14']), TODAY)).find((s) => s.day === '2026-05-14')!
    expect(hasMark(stone, 'gold')).toBe(true)
    expect(hasMark(stone, 'note')).toBe(true)
  })
})

describe('the bandstand (D-0126 §3)', () => {
  const bandOf = (books: Book[], practice: string[], year = 2026, today = TODAY) =>
    deriveGarden(books, [], { today, practice: new Set(practice) }).years.find((y) => y.year === year)?.music?.bandstand ?? null
  const days = run('2026-06-01', 7)
  it('on the 7th combo day in a row, dated that day; not after 6', () => {
    expect(bandOf([readOn(days)], days)).toBe('2026-06-07')
    expect(bandOf([readOn(days)], days.slice(0, 6))).toBeNull()
  })
  it('stays after missed days and after a later run, still dated by the first run', () => {
    const later = run('2026-08-01', 10)
    expect(bandOf([readOn([...days, ...later])], [...days, ...later])).toBe('2026-06-07')
    expect(bandOf([readOn(days)], days, 2026, '2026-12-31')).toBe('2026-06-07')
  })
  it('a sleep-only day in the middle breaks the run', () => {
    const books = [readOn(days.filter((d) => d !== '2026-06-04')), readOn(['2026-06-04'], { sleepRead: true })]
    expect(bandOf(books, days)).toBeNull()
  })
  it('a kept day in the middle breaks the run', () => {
    const g = deriveGarden([readOn(days.filter((d) => d !== '2026-06-04'))], [], { today: TODAY, practice: new Set(days), kept: new Set(['2026-06-04']) })
    expect(g.years[0].music?.bandstand ?? null).toBeNull()
  })
  it('is per year: earned in 2026, none in 2027 until 2027 has its own run', () => {
    const y27 = run('2027-02-01', 7)
    const books = [readOn([...days, ...y27.slice(0, 3)])]
    expect(bandOf(books, [...days, ...y27.slice(0, 3)], 2027, '2027-03-01')).toBeNull()
    expect(bandOf(books, [...days, ...y27.slice(0, 3)], 2026, '2027-03-01')).toBe('2026-06-07')
    expect(bandOf([readOn([...days, ...y27])], [...days, ...y27], 2027, '2027-03-01')).toBe('2027-02-07')
  })
  it('comes with the 7th tick when that day is today, and goes again if today is unticked', () => {
    const books = [readOn(days)]
    expect(bandOf(books, days, 2026, '2026-06-07')).toBe('2026-06-07')
    expect(bandOf(books, days.slice(0, 6), 2026, '2026-06-07')).toBeNull()
  })
  it('6 days, a gap, 6 days is none', () => {
    expect(bandstandDay(new Set([...run('2026-03-01', 6), ...run('2026-03-08', 6)]), 2026)).toBeNull()
  })
})

describe('the orchestra uses the lantern rule (D-0127 §1)', () => {
  it('per year, the musicians are exactly the series with a lantern, over random shelves', () => {
    const r = rng(42)
    for (let n = 0; n < 40; n++) {
      next = 0
      const books: Book[] = []
      const count = 1 + Math.floor(r() * 12)
      for (let s = 0; s < count; s++) {
        const size = 1 + Math.floor(r() * 4)
        const last = addDays('2025-01-10', Math.floor(r() * 680))
        const kind = r()
        const over: Partial<Book> =
          kind < 0.15 ? { sleepSeries: `sleep-${s}` } : kind < 0.25 ? {} : { genres: [['Fantasy', 'Romance', 'Thriller', 'Classics'][s % 4]] }
        const row = series(`Series ${s}`, size, last, over)
        if (r() < 0.2) row.push(book({ series: `Series ${s}`, seriesIndex: size + 1, status: 'want' }))
        books.push(...row)
      }
      books.push(readOn([addDays('2025-03-03', Math.floor(r() * 600))]))
      for (const year of [2025, 2026]) {
        const lanterns = pathStones(books, TODAY)
          .filter((s) => s.day.startsWith(`${year}-`))
          .flatMap((s) => markOf(s, 'lantern')?.series ?? [])
          .sort()
        const players = orchestra(books, year, TODAY).map((m) => m.series).sort()
        expect(players, `shelf ${n} year ${year}`).toEqual(lanterns)
      }
    }
  })
  it('a series of one book, a sleep series and a series finished after today have no musician', () => {
    const books = [...series('Solo', 1, '2026-04-01'), ...series('Night', 2, '2026-04-02', { sleepSeries: 'night' }), ...series('Soon', 2, '2026-12-20')]
    expect(orchestra(books, 2026, TODAY)).toEqual([])
  })
  it('at most 16 are drawn in 3D, with or without a bandstand, however many there are', () => {
    const books = Array.from({ length: 40 }, (_, i) => series(`S${i}`, 2, addDays('2026-01-05', i * 7), { genres: ['Fantasy'] })).flat()
    const m = yearMusic(books, 2026, new Set(), new Set(), TODAY)
    expect(m.musicians).toHaveLength(40)
    const layout = yearLayout(10, 2, true, true, true)
    for (const bandstand of [null, '2026-06-07']) {
      const places = musicPlaces(layout, { ...m, bandstand })!
      expect(places.seats).toHaveLength(41)
      expect(seats3d(places).length).toBeLessThanOrEqual(BANDSTAND_SEATS)
      expect(seats3d(places)[0].id).toBe('her')
    }
  })
})

describe('the year-end concert and its programme (D-0127 §7)', () => {
  const books = [
    ...series('The Hobbit', 2, '2026-02-01', { genres: ['Fantasy'] }),
    ...series('Pride and Prejudice', 2, '2026-03-01', { genres: ['Classics'] }),
    ...series('Throne of Glass', 3, '2026-04-01', { genres: ['Fantasy'] }),
    ...series('Old Year', 2, '2025-06-01', { genres: ['Romance'] }),
  ]
  const practice = new Set(['2025-12-31', '2026-01-01', '2026-02-01', '2026-11-29', '2026-12-01'])
  const music = yearMusic(books, 2026, practice, comboDays(books, practice, TODAY), TODAY)
  it('names only this year’s series, in finishing order, and counts only this year’s practice up to today', () => {
    expect(concertFrom(music.musicians)).toBe('From: The Hobbit, Pride and Prejudice, Throne of Glass')
    expect(music.practiceDays).toBe(3)
    expect(practiceDaysLine(music.practiceDays)).toBe('3 practice days')
    expect(concertName(music)).toBe("The year's concert: 3 musicians, from The Hobbit, Pride and Prejudice, Throne of Glass, 3 practice days")
  })
  it('the programme: pieces numbered in order, her oboe first, a repeated instrument counted', () => {
    expect(programmePieces(music.musicians)).toEqual(['1. The Hobbit', '2. Pride and Prejudice', '3. Throne of Glass'])
    const orch = programmeOrchestra(music.musicians)
    expect(orch[0]).toBe('Oboe · you')
    // three series, three different instruments (Hanna, 3 December 2026); a repeat is still counted
    expect(orch.some((o) => o.endsWith('× 2'))).toBe(false)
    expect(programmeOrchestra([...music.musicians, music.musicians[0]]).some((o) => o.endsWith('× 2'))).toBe(true)
    const share = programmeShare(2026, music)
    expect(share.title).toBe('Concert programme 2026')
    expect(share.tiles.map((t) => t.caption)).toEqual(programmePieces(music.musicians))
    expect(share.subtitle!.startsWith('Oboe · you')).toBe(true)
  })
  it('no practice leaves the practice line out; exactly 4 series are all named, 5 are cut', () => {
    const quiet = yearMusic(books, 2026, new Set(), new Set(), TODAY)
    expect(concertName(quiet)).toBe("The year's concert: 3 musicians, from The Hobbit, Pride and Prejudice, Throne of Glass")
    const m = (k: number) => Array.from({ length: k }, (_, i) => ({ ...music.musicians[0], id: `x${i}`, series: `S${i}` }))
    expect(concertFrom(m(4))).toBe('From: S0, S1, S2, S3')
    expect(concertFrom(m(5))).toBe('From: S0, S1, S2 and 2 more')
    expect(programmePieces(m(12))).toHaveLength(12)
    expect(programmePieces(m(13))).toEqual([...programmePieces(m(13)).slice(0, 11), 'and 2 more'])
  })
  it('a very long series name is kept whole on the programme (it wraps, never cut)', () => {
    const long = 'A'.repeat(200)
    expect(programmePieces([{ ...music.musicians[0], series: long }])).toEqual([`1. ${long}`])
  })
})

describe('no word about a missed practice day', () => {
  it('Your week and the concert say nothing for 0, and never use telling-off words', () => {
    expect(practiceWeekLine(0)).toBeNull()
    expect(practiceDaysLine(0)).toBeNull()
    for (let n = 1; n <= 7; n++) expect(practiceWeekLine(n)).not.toMatch(/miss|forgot|only|streak|again|didn/i)
  })
})
