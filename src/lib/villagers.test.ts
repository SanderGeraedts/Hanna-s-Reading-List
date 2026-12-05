import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { PIECES, PIECES_PER_COTTAGE, buildSteps, nextPiece, piecesOf, showsComingSoon, village, villageFrom } from './cottage'
import { BUILDINGS, BUILDING_ORDER, SHARED_PIECES, SURPRISE_FROM, TASTES, comingSoon, surpriseBuilding, surpriseRoll, villagerOf } from './surprise'
import {
  dailySuggestion,
  keepsakes,
  noteSuggestion,
  rankByTaste,
  suggestionCandidates,
  toWelcome,
  todaysSuggestion,
  villageResidents,
  villagersOf,
} from './villagers'
import { MAX_SUGGESTIONS, cleanVillage, packSuggestion, unpackSuggestion } from './villageStore'
import { cleanExtras, extrasEntry } from './extras'

const TODAY = '2026-12-28'

const book = (id: string, extra: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: ['A'],
  color: '#ff0000',
  status: 'want',
  addedAt: 0,
  pileFrom: '2026-12-01',
  ...extra,
})
const done = (id: string, day: string, extra: Partial<Book> = {}) =>
  book(id, { status: 'read', started: [day], finished: [day], readingLog: { [day]: 10 }, ...extra })

/** n pile books finished from `from` (a December day) on, one a day, wrapping inside December */
const finishes = (n: number, from = 5) =>
  Array.from({ length: n }, (_, i) => done(`f${String(i).padStart(3, '0')}`, `2026-12-${String(from + (i % (27 - from))).padStart(2, '0')}`, { addedAt: i }))

/** the first plot that rolls a surprise */
const FIRST = Array.from({ length: 50 }, (_, i) => i).find(surpriseRoll)!

describe('surprise plots', () => {
  it('come up about one in five, fixed per plot number, never the first plot', () => {
    expect(surpriseRoll(0)).toBe(false)
    const rolls = Array.from({ length: 200 }, (_, i) => surpriseRoll(i))
    expect(Array.from({ length: 200 }, (_, i) => surpriseRoll(i))).toEqual(rolls)
    const share = rolls.filter(Boolean).length / rolls.length
    expect(share).toBeGreaterThan(0.12)
    expect(share).toBeLessThan(0.3)
    // a first one comes soon enough to be a nice surprise
    expect(FIRST).toBeLessThanOrEqual(5)
  })

  it('are the same every time for the same books (nothing saved)', () => {
    const books = finishes(PIECES_PER_COTTAGE * (FIRST + 1))
    const a = village(books, TODAY)
    const b = village([...books].reverse(), TODAY)
    expect(a.done.map((c) => c.surprise?.kind ?? 'cottage')).toEqual(b.done.map((c) => c.surprise?.kind ?? 'cottage'))
    expect(a.done[FIRST].surprise).toEqual({ kind: BUILDING_ORDER[0], round: 0 })
  })

  it('never before SURPRISE_FROM: a plot begun earlier stays a cottage', () => {
    // every plot begins before 5 December: all cottages
    const early = Array.from({ length: PIECES_PER_COTTAGE * (FIRST + 1) }, (_, i) => done(`e${i}`, '2026-12-04', { addedAt: i }))
    expect(village(early, TODAY).done.every((c) => !c.surprise)).toBe(true)
    expect(SURPRISE_FROM).toBe('2026-12-05')
    // the plot starts the day the plot before it was finished: on 4 December, still a cottage
    const steps = buildSteps(early, TODAY)
    const v = villageFrom([...steps, { book: done('late', '2026-12-09'), day: '2026-12-09' }], TODAY)
    expect(v.current.index).toBe(FIRST + 1)
    expect(v.done[FIRST].start).toBe('2026-12-04')
    expect(v.done[FIRST].surprise).toBeUndefined()
  })

  it('brings each building once before any comes back, then cousins with another taste', () => {
    const first = Array.from({ length: BUILDING_ORDER.length }, (_, i) => surpriseBuilding(i))
    expect(new Set(first.map((b) => b.kind)).size).toBe(6)
    expect(first.every((b) => b.round === 0)).toBe(true)
    expect(surpriseBuilding(6)).toEqual({ kind: first[0].kind, round: 1 })
    const olive = villagerOf('library', 0)
    const cousin = villagerOf('library', 1)
    expect(olive.name).toBe('Olive the owl')
    expect(cousin.name).not.toBe(olive.name)
    expect(cousin.cousinOf).toBe("Olive's cousin")
    expect(cousin.taste).not.toBe(olive.taste)
    // the four Hanna named
    expect(villagerOf('bakery', 0).name).toBe('Hazel the hedgehog')
    expect(villagerOf('windmill', 0).name).toBe('Milo the mouse')
    expect(villagerOf('lighthouse', 0).name).toBe('Seb the seal')
    // six villagers, six tastes
    expect(new Set(BUILDING_ORDER.map((k) => villagerOf(k, 0).taste)).size).toBe(TASTES.length)
  })

  it('looks like a cottage for 10 pieces, then the sign goes up and its own pieces follow', () => {
    for (const kind of BUILDING_ORDER) {
      const list = piecesOf({ surprise: { kind, round: 0 } })
      expect(list).toHaveLength(PIECES_PER_COTTAGE)
      expect(list.slice(0, SHARED_PIECES).map((p) => p.id)).toEqual(PIECES.slice(0, SHARED_PIECES).map((p) => p.id))
      expect(list.slice(SHARED_PIECES).map((p) => p.id)).toEqual(BUILDINGS[kind].pieces.map((p) => p.id))
      expect(new Set(list.map((p) => p.id)).size).toBe(PIECES_PER_COTTAGE)
    }
    const surprise = { kind: 'windmill' as const, round: 0 }
    expect(showsComingSoon({ surprise, pieces: 9, done: false })).toBe(false)
    expect(showsComingSoon({ surprise, pieces: 10, done: false })).toBe(true)
    expect(showsComingSoon({ surprise, pieces: 19, done: false })).toBe(true)
    expect(showsComingSoon({ surprise, pieces: 20, done: true })).toBe(false)
    expect(showsComingSoon({ pieces: 10, done: false })).toBe(false)
    expect(nextPiece({ surprise, pieces: 10 }).id).toBe('windmill-hub')
    expect(comingSoon('windmill')).toBe('Coming soon: the windmill!')
  })
})

// her village with the first surprise finished (the bookshop, Olive the owl) and a pile
const built = finishes(PIECES_PER_COTTAGE * (FIRST + 1))
const pile = [
  book('p-old', { pileFrom: '2026-11-01' }),
  book('p-new', { pileFrom: '2026-12-10' }),
  // older still, but in Up next: never suggested
  book('p-queued', { pileFrom: '2026-10-01', upNext: 1 }),
  // not on the pile: a wish, a Someday book, one read already
  book('wish', { wish: true, pileFrom: '2026-09-01' }),
  book('someday', { pileFrom: undefined, someday: { since: '2026-09-01' } }),
]
const shelf = [...built, ...pile]

describe('the villagers and their suggestion', () => {
  it('a finished surprise building brings its villager; cottages keep their creatures', () => {
    const vs = villagersOf(village(shelf, TODAY))
    expect(vs.map((v) => v.info.name)).toEqual(['Olive the owl'])
    const homes = villageResidents(shelf, [{ id: 'pet1', hatchDay: '2026-11-01' }], TODAY)
    expect(homes[FIRST]).toMatchObject({ kind: 'library', place: 'the bookshop', villager: { first: 'Olive' } })
    expect(homes.filter((h) => h.kind === 'cottage').every((h) => h.petId === 'pet1')).toBe(true)
  })

  it('suggests only pile books, never one in Up next', () => {
    expect(suggestionCandidates(shelf).map((b) => b.id).sort()).toEqual(['p-new', 'p-old'])
    for (const t of TASTES) {
      const list = rankByTaste(t, shelf, TODAY).map((b) => b.id)
      expect(list.sort()).toEqual(['p-new', 'p-old'])
    }
  })

  it('has nothing to say before the first villager', () => {
    const vs = villagersOf(village([...finishes(5), ...pile], TODAY))
    expect(vs).toEqual([])
    expect(todaysSuggestion(shelf, vs, undefined, TODAY)).toBeUndefined()
  })

  it('suggests one book a day by taste, the same all day; "Another one" is a different book', () => {
    const vs = villagersOf(village(shelf, TODAY))
    const a = dailySuggestion(shelf, vs, TODAY)
    const b = dailySuggestion(shelf, vs, TODAY)
    // Olive loves the book that has waited longest
    expect(a?.book.id).toBe('p-old')
    expect(b?.book.id).toBe(a?.book.id)
    const t = todaysSuggestion(shelf, vs, undefined, TODAY)!
    expect(t.recorded).toBe(false)
    expect(t.book.id).toBe('p-old')
    expect(t.another?.book.id).toBe('p-new')
  })

  it('keeps showing what was noted today, and "Another one" only once a day', () => {
    const vs = villagersOf(village(shelf, TODAY))
    const v = vs[0].building.index
    let note = noteSuggestion(undefined, { day: TODAY, v, id: 'p-old' }, shelf)
    let t = todaysSuggestion(shelf, vs, note, TODAY)!
    expect(t).toMatchObject({ recorded: true, book: { id: 'p-old' } })
    expect(t.another?.book.id).toBe('p-new')
    note = noteSuggestion(note, { day: TODAY, v, id: 'p-new' }, shelf)
    t = todaysSuggestion(shelf, vs, note, TODAY)!
    expect(t.book.id).toBe('p-new')
    expect(t.another).toBeUndefined()
    // adding it to Up next doesn't swap the day's book
    const queued = shelf.map((b) => (b.id === 'p-new' ? { ...b, upNext: 2 } : b))
    expect(todaysSuggestion(queued, vs, note, TODAY)?.book.id).toBe('p-new')
    // a new day: a fresh suggestion
    expect(todaysSuggestion(shelf, vs, note, '2026-12-29')?.recorded).toBe(false)
  })

  it('gives a keepsake when she finishes a suggested book, not for one finished before', () => {
    const vs = villagersOf(village(shelf, TODAY))
    const v = vs[0].building.index
    const note = noteSuggestion(noteSuggestion(undefined, { day: '2026-12-20', v, id: 'p-old' }, shelf), { day: '2026-12-20', v, id: 'p-new' }, shelf)
    expect(keepsakes(shelf, note).size).toBe(0)
    const later = shelf.map((b) =>
      b.id === 'p-old' ? done('p-old', '2026-12-27', { pileFrom: '2026-11-01' }) : b.id === 'p-new' ? done('p-new', '2026-12-19', { pileFrom: '2026-12-10' }) : b,
    )
    const gifts = keepsakes(later, note)
    expect(gifts.get(v)?.map((k) => k.book.id)).toEqual(['p-old'])
  })

  it('welcomes a new villager once per device', () => {
    const vs = villagersOf(village(shelf, TODAY))
    expect(toWelcome(vs, undefined)?.info.first).toBe('Olive')
    expect(toWelcome(vs, 1)).toBeUndefined()
  })
})

describe('the village note', () => {
  it('is tiny, cleaned, capped, and keeps the suggestions that earned a keepsake', () => {
    const entry = packSuggestion({ day: '2026-12-05', v: 3, id: '0123456789abcdef' })
    expect(entry).toBe('261205|3|01234567')
    expect(unpackSuggestion(entry)).toEqual({ day: '2026-12-05', v: 3, id: '01234567' })
    expect(cleanVillage(['bad', entry, entry, 7])).toEqual([entry])
    expect(cleanVillage([])).toBeUndefined()
    const books = [done('kept', '2026-12-02')]
    let note = noteSuggestion(undefined, { day: '2026-12-01', v: 1, id: 'kept' }, books)
    for (let i = 0; i < 40; i++) note = noteSuggestion(note, { day: `2026-12-${String(2 + (i % 26)).padStart(2, '0')}`, v: 1, id: `x${i}` }, books)
    expect(note.length).toBe(MAX_SUGGESTIONS)
    expect(note).toContain('261201|1|kept')
    expect(new TextEncoder().encode(JSON.stringify(note)).length).toBeLessThan(600)
  })

  it('rides in the extras entry and comes back the same', () => {
    const x = { village: ['261205|3|01234567', '261206|3|abcdefgh'] }
    expect(cleanExtras(JSON.parse(JSON.stringify(extrasEntry(x, 2026))), 2026)).toEqual(x)
  })
})
