import { describe, expect, it, vi } from 'vitest'
import type { Book } from '../library'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const { cleanPendingSeat, cleanSeat, OBOE_CHAIR, oboeChair, pickSeat, seatIn, seatToSaveBack } = await import('./seat')
const { EXTRAS_BUDGET, byteSize, cleanExtras, extrasEmpty, extrasEntry, extrasOf } = await import('../extras')
const { cleanChallenges } = await import('../ownChallenges')
const { yearMusic, BANDSTAND_SEATS } = await import('../garden/music')
const { deriveGarden } = await import('../garden/garden')
const { givesTheA, musicPlaces, seats3d } = await import('../garden/musicView')
const { yearLayout } = await import('../garden/pathView')
const { seatLabel } = await import('../garden/musicSeen')
const { orchestraYears, piece, pieceLength } = await import('./orchestra')
const { concertStage, HER_SCALE, orchestraWords, STAGE_W } = await import('./concertStage')
const { programmeOrchestra, programmeShare } = await import('./concert')
const { arrange, parseScore, partsOf } = await import('./score')
const { ORCHESTRA_PIECES } = await import('./repertoire')
const { CAROLS, LIEDJES } = await import('./seasonMusic')
const { FAMILY_OF, FAMILY_TINT, HER_TINT, SERIES_POOL } = await import('./instruments')
const { KINDS, MAX_BEDS, RECIPES } = await import('../veg/catalogue')
const { MAX_COOKED, MAX_GOT, MAX_PICKS, MAX_SOWN_AT } = await import('../veg/store')
const { MAX_TREE_YEARS } = await import('../tree/store')
type Extras = import('../extras').Extras
type Musician = import('../garden/music').Musician
type YearMusic = import('../garden/music').YearMusic
type Instrument = import('./instruments').Instrument
type Veg = import('../veg/store').Veg
type Tree = import('../tree/store').Tree
type SdMonth = import('../somedayMonth/store').SdMonth

/** Her seat in the orchestra: oboe or clarinet, per year (T-0281, D-0150). */

const m = (series: string, instrument: Instrument): Musician => ({ id: series, series, day: '2026-03-01', genre: null, instrument, family: FAMILY_OF[instrument] })

/** Ten changes, one a year: the most it can ever hold. */
const FULLEST = '26c27o28c29o30c31o32c33o34c35o'

/** Her other keys a year ahead (4200 B, bookPost/budget.test.ts), with Veg patch, Choice tree and Someday month at their most. */
const FULL_CHAIN = (() => {
  const veg: Veg = {
    b: Array.from({ length: MAX_BEDS }, () => [MAX_SOWN_AT, MAX_PICKS, KINDS.length - 1] as [number, number, number]),
    g: KINDS.map(() => MAX_GOT),
    c: RECIPES.map(() => MAX_COOKED),
    h: 999,
    m: [MAX_SOWN_AT, MAX_PICKS, KINDS.length - 1],
  }
  const tree: Tree = Object.fromEntries(Array.from({ length: MAX_TREE_YEARS }, (_, i) => [String(2026 - i), i < 2 ? 'pcvgpcvgpcvgpcvgpcvg' : '5555']))
  const p = Object.fromEntries(['2028-12', '2028-11', '2028-10'].map((k) => [k, { b: 'abcdefgh', r: 1 as const, u: Date.UTC(2099, 0, 1) }]))
  const sdMonth: SdMonth = { p, y: { '2028': '111111111---', '2027': '111111111111' } }
  const others = (n: number) => ({ concerts: [{ x: 'c'.repeat(n) }] }) as unknown as Extras
  return { ...others(4200 - byteSize(extrasEntry(others(0), 2026))), veg, tree, sdMonth }
})()

describe('the saved seat', () => {
  it('is oboe in every year without a choice', () => {
    for (const y of [2000, 2025, 2026, 2099]) expect(seatIn(undefined, y)).toBe('oboe')
    expect(pickSeat(undefined, 2026, 'oboe')).toBeUndefined()
  })
  it('a pick holds from its year on and never changes an earlier year', () => {
    const a = pickSeat(undefined, 2026, 'clarinet')
    expect(a).toBe('26c')
    expect([2024, 2025, 2026, 2027, 2030].map((y) => seatIn(a, y))).toEqual(['oboe', 'oboe', 'clarinet', 'clarinet', 'clarinet'])
    // the clarinet carries on into 2027; a pick of oboe then leaves 2026 on clarinet
    const b = pickSeat(a, 2027, 'oboe')
    expect(b).toBe('26c27o')
    expect([2025, 2026, 2027, 2028].map((y) => seatIn(b, y))).toEqual(['oboe', 'clarinet', 'oboe', 'oboe'])
    // a first pick in 2027 leaves 2026 oboe
    expect(seatIn(pickSeat(undefined, 2027, 'clarinet'), 2026)).toBe('oboe')
  })
  it('picking back in the same year takes the change away', () => {
    expect(pickSeat('26c', 2026, 'oboe')).toBeUndefined()
    expect(pickSeat('26c27o', 2027, 'clarinet')).toBe('26c')
    expect(pickSeat('26c', 2026, 'clarinet')).toBe('26c')
    // the other way round and back, again and again, never grows
    let s: string | undefined
    for (let i = 0; i < 50; i++) s = pickSeat(s, 2026, i % 2 ? 'oboe' : 'clarinet')
    expect(s).toBeUndefined()
  })
  it('cleans what is wrong to nothing (oboe) and says each thing once', () => {
    for (const bad of [null, 26, {}, ['26c'], '', 'c', '26', '26x', '26c2', '2026c', '26c 27o', '26C']) expect(cleanSeat(bad)).toBeUndefined()
    expect(cleanSeat('26o')).toBeUndefined()
    expect(cleanSeat('26c27c28o29o')).toBe('26c28o')
    expect(cleanSeat('27o26c')).toBe('26c27o')
    expect(cleanSeat('26o26c')).toBe('26c')
    expect(cleanSeat(FULLEST)).toBe(FULLEST)
  })
  it('keeps the newest ten changes, and cleaning again changes nothing', () => {
    const eleven = pickSeat(FULLEST, 2036, 'clarinet')!
    expect(eleven).toBe('28c29o30c31o32c33o34c35o36c')
    expect(cleanSeat(eleven)).toBe(eleven)
    for (let y = 2028; y <= 2035; y++) expect(seatIn(eleven, y)).toBe(seatIn(FULLEST, y))
  })
})

describe('saved in the extras entry', () => {
  it('an entry saved before this stays as it was, without the key', () => {
    const old = extrasEntry({ goals: { m: { k: 'b', n: 4 } }, practice: { '2026': 'A'.repeat(61) + 'g' } } as never, 2026)
    const back = cleanChallenges([old])
    expect(JSON.stringify(back[0])).not.toContain('seat')
    expect(extrasOf(back).goals).toEqual({ m: { k: 'b', n: 4 } })
    expect(extrasOf(back).seat).toBeUndefined()
  })
  it('rides through the cleaner as the server does, next to unknown keys of a newer version, which go', () => {
    const entry = { ...extrasEntry({ goals: { m: { k: 'b', n: 4 } }, seat: '26c' }, 2026), later: 'x' }
    const back = cleanChallenges([entry])
    expect(extrasOf(back)).toEqual({ goals: { m: { k: 'b', n: 4 } }, seat: '26c' })
    expect(JSON.stringify(back)).not.toContain('later')
  })
  it('a seat that can’t be read costs nothing else in the entry', () => {
    const back = cleanChallenges([{ ...extrasEntry({ goals: { m: { k: 'b', n: 4 } } }, 2026), seat: '26flute' }])
    expect(extrasOf(back)).toEqual({ goals: { m: { k: 'b', n: 4 } } })
  })
  it('alone it is worth an entry, so it is saved', () => {
    expect(extrasEmpty({ seat: '26c' })).toBe(false)
    expect(extrasEmpty({})).toBe(true)
  })
  it('budget: 13 bytes at the first pick, at most 40, and the fullest chain (T-0198) with it fits', () => {
    const empty = byteSize(extrasEntry({}, 2026))
    const size = (seat: string) => byteSize(extrasEntry({ seat }, 2026)) - empty
    expect(size('26c')).toBe(13)
    expect(cleanSeat(FULLEST)).toBe(FULLEST)
    expect(size(FULLEST)).toBe(40)
    // the longest worst case the project keeps: her other keys a year ahead (4200 B, T-0168), the
    // Veg patch, the Choice tree and the Someday month at their very most, and now the seat
    const chain = byteSize(extrasEntry({ ...FULL_CHAIN }, 2026))
    const all = byteSize(extrasEntry({ ...FULL_CHAIN, seat: FULLEST }, 2026))
    console.info(`extras: the chain ${chain} B + seat ${all - chain} B = ${all} B of ${EXTRAS_BUDGET} B`)
    expect(all - chain).toBe(40)
    expect(all).toBeLessThan(EXTRAS_BUDGET)
  })
  it('at its most it is kept while only treats are trimmed', () => {
    const treats = Array.from({ length: 10 }, (_, i) => ({ id: `t${Date.UTC(2026, 11, 1).toString(36)}abc${i}`, text: 'x'.repeat(60), on: 'series' as const, value: 'y'.repeat(100) }))
    const big = { ...extrasEntry({ seat: FULLEST }, 2026), treats, concerts: Array.from({ length: 16 }, (_, i) => ({ i: `cconcert${i}`, d: '2027-12-13', t: '20:00', n: 'n'.repeat(60), u: 1764950400000 + i })) }
    expect(cleanExtras({ ...big } as Record<string, unknown>, 2026).seat).toBe(FULLEST)
  })
  it('a pick that never reached the server is laid on the server’s seat', () => {
    expect(seatToSaveBack(undefined, null)).toBeNull()
    expect(seatToSaveBack('26c', { year: 2026, instrument: 'clarinet' })).toBeNull()
    expect(seatToSaveBack('26c', { year: 2027, instrument: 'oboe' })).toEqual({ seat: '26c27o' })
    expect(seatToSaveBack('26c', { year: 2026, instrument: 'oboe' })).toEqual({ seat: undefined })
    expect(cleanPendingSeat({ year: 2026, instrument: 'tuba' })).toBeNull()
    expect(cleanPendingSeat({ year: 2026, instrument: 'oboe' })).toEqual({ year: 2026, instrument: 'oboe' })
  })
})

describe('the year’s orchestra', () => {
  let n = 0
  const series = (name: string, last: string): Book[] =>
    [1, 2].map((i) => ({ id: `s${n++}`, title: `${name} ${i}`, authors: [], color: '#333', addedAt: n, series: name, seriesIndex: i, status: 'read' as const, finished: [i === 2 ? last : last.slice(0, 4) + '-01-02'] }))
  const books = [...series('Dune', '2026-03-01'), ...series('Emma', '2026-04-01'), ...series('Old', '2025-05-01')]
  const none = new Set<string>()

  it('without a choice is exactly what it was: no key more', () => {
    expect(yearMusic(books, 2026, none, none, '2026-12-02', undefined)).not.toHaveProperty('her')
    expect(yearMusic(books, 2026, none, none, '2026-12-02', undefined)).toEqual(yearMusic(books, 2026, none, none, '2026-12-02'))
  })
  it('each year has its own instrument, and the musicians stay the same', () => {
    const years = orchestraYears(books, none, none, '2026-12-02', '26c')
    expect(years.map((y) => [y.year, y.music.her ?? 'oboe', y.music.musicians.length])).toEqual([
      [2026, 'clarinet', 2],
      [2025, 'oboe', 1],
    ])
    expect(years[0].music.musicians).toEqual(yearMusic(books, 2026, none, none, '2026-12-02').musicians)
    const garden = deriveGarden(books, [], { today: '2026-12-02', seat: '26c' })
    expect(garden.years.map((y) => y.music?.her ?? 'oboe')).toEqual(['clarinet', 'oboe'])
  })
  it('the oboe’s chair comes with the first musician', () => {
    expect(oboeChair('clarinet', 0)).toBe(false)
    expect(oboeChair('clarinet', 1)).toBe(true)
    expect(oboeChair('oboe', 5)).toBe(false)
  })
})

describe('the words and the stage', () => {
  const two = [m('Dune', 'glockenspiel'), m('Emma', 'violin')]
  it('programme, picture and screen reader name her clarinet and the oboe beside it', () => {
    expect(programmeOrchestra(two)).toEqual(['Oboe · you', 'Glockenspiel', 'Violin'])
    expect(programmeOrchestra(two, 'clarinet')).toEqual(['Clarinet · you', 'Oboe', 'Glockenspiel', 'Violin'])
    // a series' own clarinet stays
    expect(programmeOrchestra([m('Lore', 'clarinet')], 'clarinet')).toEqual(['Clarinet · you', 'Oboe', 'Clarinet'])
    const music = { bandstand: null, musicians: two, herSeat: true, her: 'clarinet', practiceDays: 0, notes: 0 } as YearMusic
    expect(programmeShare(2026, music).subtitle).toBe('Clarinet · you · Oboe · Glockenspiel · Violin')
    expect(orchestraWords(two, 'clarinet')).toBe('Your orchestra: clarinet (you), oboe (gives the A), glockenspiel (Dune), violin (Emma)')
    expect(orchestraWords([], 'clarinet')).toBe('Your orchestra: clarinet (you)')
  })
  it('the oboe stands directly right of her, mint, at the others’ size; her place, star side and ribbon stay hers', () => {
    const s = concertStage(two, 'clarinet')
    expect(s.places.map((p) => p.id)).toEqual(['Emma', 'her', OBOE_CHAIR, 'Dune'])
    const her = s.places[1]
    const oboe = s.places[2]
    expect(her).toMatchObject({ instrument: 'clarinet', colour: HER_TINT, name: 'You', her: true })
    expect(oboe).toMatchObject({ instrument: 'oboe', colour: FAMILY_TINT.woodwinds, name: 'Oboe', her: false })
    expect(her.scale / oboe.scale).toBeCloseTo(HER_SCALE)
    expect(concertStage([], 'clarinet').places.map((p) => p.instrument)).toEqual(['clarinet'])
  })
  it('stands right in every size of orchestra, everything on the stage and nobody lost', () => {
    for (let count = 1; count <= 30; count++) {
      const list = Array.from({ length: count }, (_, i) => m(`S${i}`, SERIES_POOL[i % SERIES_POOL.length]))
      const s = concertStage(list, 'clarinet')
      expect(s.places).toHaveLength(count + 2)
      const i = s.places.findIndex((p) => p.her)
      expect(s.places[i + 1].id).toBe(OBOE_CHAIR)
      expect(s.places[i + 1].y).toBe(s.places[i].y)
      expect(s.places[i].y).toBe(s.rows[0])
      for (const p of s.places) {
        expect(p.x - p.slot / 2).toBeGreaterThanOrEqual(-0.01)
        expect(p.x + p.slot / 2).toBeLessThanOrEqual(STAGE_W + 0.01)
      }
      expect(s.places.filter((p) => p.instrument === 'clarinet' && !p.her)).toHaveLength(list.filter((x) => x.instrument === 'clarinet').length)
    }
  })
})

describe('the garden drawings (unit test only: no musicians are drawn there now)', () => {
  const layout = yearLayout(2, 1, true, true, true)
  const music = (count: number, bandstand: string | null, her?: 'clarinet'): YearMusic => ({ bandstand, musicians: Array.from({ length: count }, (_, i) => m(`S${i}`, SERIES_POOL[i % SERIES_POOL.length])), herSeat: count > 0, ...(her && { her }), practiceDays: 0, notes: 0 })
  it('with the oboe: no extra chair, and she gives the A', () => {
    const p = musicPlaces(layout, music(3, null))!
    expect(p.seats).toHaveLength(4)
    expect(p.seats.filter(givesTheA).map((s) => s.id)).toEqual(['her'])
    expect(seatLabel(p.seats[0])).toBe('Oboe · your seat')
  })
  for (const stand of [null, '2026-05-01'])
    it(`with the clarinet ${stand ? 'in the bandstand' : 'on the grass'}: the oboe right of her gives the A`, () => {
      const p = musicPlaces(layout, music(3, stand, 'clarinet'))!
      expect(p.seats.map((s) => s.id).slice(0, 2).includes('her')).toBe(true)
      const her = p.seats.find((s) => s.id === 'her')!
      const oboe = p.seats.find((s) => s.id === OBOE_CHAIR)!
      expect(her.instrument).toBe('clarinet')
      expect(oboe.x).toBeGreaterThan(her.x)
      expect(oboe.z).toBeCloseTo(her.z)
      expect(p.seats.filter(givesTheA).map((s) => s.id)).toEqual([OBOE_CHAIR])
      expect([seatLabel(her), seatLabel(oboe)]).toEqual(['Clarinet · your seat', 'Oboe · gives the A'])
    })
  it('keeps the 3D budget with a full bandstand', () => {
    const p = musicPlaces(layout, music(30, '2026-05-01', 'clarinet'))!
    expect(p.seats).toHaveLength(32)
    expect(p.seats.filter((s) => s.inside)).toHaveLength(BANDSTAND_SEATS)
    expect(seats3d(p)).toHaveLength(BANDSTAND_SEATS)
    expect(seats3d(p).some((s) => s.id === OBOE_CHAIR)).toBe(true)
  })
})

describe('what is heard', () => {
  const of = (notes: ReturnType<typeof arrange>, voice: string) => notes.filter((x) => x.voice === voice).map(({ at, f, dur }) => [at, f, dur])
  for (const score of [ORCHESTRA_PIECES[0], CAROLS[0], LIEDJES[0]])
    it(`${score.title}: her tune is the same notes in the clarinet's voice; the oboe takes the soft held notes`, () => {
      const p = parseScore(score)
      const oboe = arrange(p, ['violin', 'cello'])
      const clarinet = arrange(p, ['violin', 'cello'], 'clarinet')
      expect(of(clarinet, 'clarinet')).toEqual(of(oboe, 'oboe'))
      expect(of(clarinet, 'oboe')).toEqual([])
      expect(of(clarinet, 'strings')).toEqual(of(oboe, 'strings'))
      // what a series' clarinet plays now is what the oboe beside her plays
      expect(of(clarinet, 'woodwinds')).toEqual(of(arrange(p, ['violin', 'cello', 'clarinet']), 'woodwinds'))
      expect(of(clarinet, 'woodwinds').length).toBeGreaterThan(0)
      // and a series that plays the clarinet keeps it, once
      expect(of(arrange(p, ['violin', 'clarinet'], 'clarinet'), 'woodwinds')).toEqual(of(arrange(p, ['violin', 'clarinet']), 'woodwinds'))
    })
  it('without a choice every arrangement is note for note as it was', () => {
    const p = parseScore(ORCHESTRA_PIECES[0])
    expect(arrange(p, SERIES_POOL, 'oboe')).toEqual(arrange(p, SERIES_POOL))
    expect(piece(['strings'], 'oboe')).toEqual(piece(['strings']))
  })
  it('alone she plays alone, and her tune stays as loud: the oboe is no part that turns the rest down', () => {
    const p = parseScore(ORCHESTRA_PIECES[0])
    expect(new Set(arrange(p, [], 'clarinet').map((x) => x.voice))).toEqual(new Set(['clarinet']))
    expect(partsOf(['violin'])).toBe(2)
  })
  it('the warm-up: her tune in the clarinet, the oboe among the woodwinds', () => {
    const oboe = piece(['strings'])
    const clarinet = piece(['strings'], 'clarinet')
    expect(of(clarinet, 'clarinet')).toEqual(of(oboe, 'oboe'))
    expect(of(clarinet, 'woodwinds')).toEqual(of(piece(['strings', 'woodwinds']), 'woodwinds'))
    expect(new Set(piece([], 'clarinet').map((x) => x.voice))).toEqual(new Set(['clarinet']))
    expect(pieceLength(clarinet)).toBe(pieceLength(oboe))
  })
})
