import { FULLEST_POST } from './bookPost/budget.test'
import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import {
  COLLECTIONS,
  EMBLEMS,
  FOILS,
  LOOKS,
  MAX_EDITIONS,
  OWN,
  PALETTE,
  PLATE,
  UNLOCKS,
  available,
  backToOld,
  bindBook,
  bindToSaveBack,
  bookKey,
  canUse,
  cleanBind,
  colourOnShelf,
  completeLines,
  defaultDesign,
  editionCode,
  editions,
  finishedBooks,
  gotIt,
  mergeBind,
  parcelOffer,
  parcelsWaiting,
  pickParcel,
  readEdition,
  stillLocked,
  suggest,
} from './bookbinding'
import type { Bind, Design } from './bookbinding'
import { EXTRAS_BUDGET, byteSize, cleanExtras, extrasEntry } from './extras'
import { KEPT_BYTES, toBase64 } from './keptDays'
import { WORST_DOG } from './dog/worstDog'
import { CELLS } from './walledGarden'

const uuid = (i: number) => `${String(i).padStart(8, '0')}-d9cb-469f-a165-70867728950e`
const book = (id: string, extra: Partial<Book> = {}): Book => ({ id, title: `Book ${id}`, authors: ['A'], color: '#88aacc', status: 'read', addedAt: 0, finished: ['2026-11-02'], ...extra })
const T = Date.UTC(2026, 11, 5)
const design = (patch: Partial<Design> = {}): Design => ({ ...defaultDesign(), ...patch })

/** Bind `n` books (ids uuid(0..n-1)) and pick the first parcel on offer each time one waits. */
function play(n: number, pick = true): Bind | undefined {
  let b: Bind | undefined
  for (let i = 0; i < n; i++) {
    b = bindBook(b, uuid(i), design(), T + i)
    while (pick && parcelsWaiting(b) > 0) b = pickParcel(b, parcelOffer(b)[0], T + i)
  }
  return b
}

describe('the start (Hanna, T-0167)', () => {
  it('8 of the 16 colours, linen, gold foil, plain corners, a star and a heart', () => {
    expect(PALETTE).toHaveLength(16)
    expect(available(undefined, 'colour')).toEqual([0, 1, 2, 3, 4, 5, 6, 7])
    expect(available(undefined, 'look').map((i) => LOOKS[i])).toEqual(['Linen'])
    expect(available(undefined, 'foil').map((i) => FOILS[i].name)).toEqual(['Gold'])
    expect(available(undefined, 'corner')).toEqual([0])
    expect(available(undefined, 'emblem').map((i) => EMBLEMS[i])).toEqual(['Star', 'Heart'])
  })
  it('19 things to unlock: 8 colours, 3 cloths, 3 foils, metal corners, 4 emblems', () => {
    expect(UNLOCKS).toHaveLength(19)
    const count = (k: string) => UNLOCKS.filter((x) => x.kind === k).length
    expect([count('colour'), count('look'), count('foil'), count('corner'), count('emblem')]).toEqual([8, 3, 3, 1, 4])
  })
  it('the book’s own colour is always there; a locked choice is not', () => {
    expect(canUse(undefined, design({ colour: OWN }))).toBe(true)
    expect(canUse(undefined, design({ colour: 12 }))).toBe(false)
    expect(canUse(undefined, design({ foil: 2 }))).toBe(false)
    expect(canUse(undefined, design({ ribbon: 7 }))).toBe(true)
  })
})

describe('the binder suggests a random finished book', () => {
  const books = [book('a'), book('b', { status: 'reading', finished: [] }), book('c', { status: 'want', finished: ['2025-01-01'] }), book('d', { wish: true, status: 'want', finished: [] })]
  it('only finished books (read, or a finish day), never a wish', () => {
    expect(finishedBooks(books).map((b) => b.id)).toEqual(['a', 'c'])
  })
  it('Another one is a different one when there is another', () => {
    expect(suggest(books, 'a', () => 0)?.id).toBe('c')
    expect(suggest(books, 'c', () => 0.99)?.id).toBe('a')
    expect(suggest([book('a')], 'a')?.id).toBe('a')
    expect(suggest([], null)).toBeNull()
  })
})

describe('unlocks: every second book, pick 1 of 3', () => {
  it('a parcel after the 2nd and 4th book, not after the 1st or 3rd', () => {
    expect(parcelsWaiting(play(1))).toBe(0)
    expect(parcelsWaiting(play(2, false))).toBe(1)
    expect(parcelsWaiting(play(3, false))).toBe(1)
    expect(parcelsWaiting(play(4, false))).toBe(2)
  })
  it('three parcels to pick from, the same on every device; the other two come back', () => {
    const b = play(2, false)
    const offer = parcelOffer(b)
    expect(offer).toHaveLength(3)
    expect(new Set(offer.map((k) => UNLOCKS[k].kind)).size).toBe(3)
    expect(parcelOffer(cleanBind(JSON.parse(JSON.stringify(b))))).toEqual(offer)
    const after = pickParcel(b, offer[1], T + 10)!
    expect(after.u).toBe(1 << offer[1])
    expect(parcelsWaiting(after)).toBe(0)
    // the two she left are still locked, so they can come again
    expect(UNLOCKS.filter((_, k) => !((after.u >> k) & 1)).length).toBe(18)
  })
  it('picking something not on offer changes nothing', () => {
    const b = play(2, false)
    const notOffered = UNLOCKS.map((_, k) => k).find((k) => !parcelOffer(b).includes(k))!
    expect(pickParcel(b, notOffered, T)).toBe(b)
  })
  it('about 38 books for all 19, then no more parcels', () => {
    const b = play(38)!
    expect(b.u).toBe((1 << 19) - 1)
    expect(parcelsWaiting(b)).toBe(0)
    expect(parcelOffer(b)).toEqual([])
    expect(parcelsWaiting(bindBook(bindBook(b, uuid(50), design(), T), uuid(51), design(), T))).toBe(0)
    for (const k of ['colour', 'look', 'foil', 'corner', 'emblem'] as const) expect(stillLocked(b, k)).toBe(0)
  })
  it('counts rebinds on their own: past 12 books the count goes on', () => {
    const b = play(40)!
    expect(b.n).toBe(40)
    expect(b.e).toHaveLength(MAX_EDITIONS)
  })
})

describe('the special shelf', () => {
  it('the newest 12 stay; the oldest quietly goes when a 13th comes', () => {
    const b = play(13)!
    expect(b.e).toHaveLength(12)
    expect(readEdition(b.e[0])!.key).toBe(bookKey(uuid(1)))
    expect(readEdition(b.e.at(-1)!)!.key).toBe(bookKey(uuid(12)))
  })
  it('rebinding a book replaces its old special edition, at the newest end', () => {
    let b = bindBook(undefined, 'a1', design({ colour: 2 }), T)
    b = bindBook(b, 'b2', design(), T + 1)
    b = bindBook(b, 'a1', design({ colour: 3, emblem: 1 }), T + 2)
    expect(b.e.map((c) => readEdition(c)!.key)).toEqual([bookKey('b2'), bookKey('a1')])
    expect(readEdition(b.e[1])).toMatchObject({ colour: 3, emblem: 1 })
    expect(b.n).toBe(3)
  })
  it('each edition with its book; one whose book is gone is left out', () => {
    const b = bindBook(bindBook(undefined, uuid(1), design(), T), uuid(2), design(), T)
    expect(editions(b, [book(uuid(2))]).map((x) => x.book.id)).toEqual([uuid(2)])
  })
  it('an edition is a short code that reads back the same', () => {
    const x = { key: 'a1b2c3', colour: OWN, look: 3, foil: 2, ribbon: 7, corner: 1, emblem: 5, old: '#cc4466' }
    expect(editionCode(x)).toBe('a1b2c3.g32715cc4466')
    expect(readEdition(editionCode(x))).toEqual(x)
    expect(readEdition(editionCode({ ...x, colour: 15, old: undefined }))).toEqual({ key: 'a1b2c3', colour: 15, look: 3, foil: 2, ribbon: 7, corner: 1, emblem: 5 })
  })
})

describe('Use this colour on my shelf, and back', () => {
  const b0 = bindBook(undefined, 'abcdef-1', design({ colour: 1 }), T)
  it('gives the cloth colour and remembers the old one', () => {
    const r = colourOnShelf(b0, { id: 'abcdef-1', color: '#C46' }, T + 1)!
    expect(r.color).toBe(PALETTE[1].hex)
    expect(readEdition(r.bind.e[0])!.old).toBe('#cc4466')
    // already that colour: nothing to do
    expect(colourOnShelf(r.bind, { id: 'abcdef-1', color: PALETTE[1].hex }, T + 2)).toBeNull()
  })
  it('Back to old colour puts it back and forgets it', () => {
    const used = colourOnShelf(b0, { id: 'abcdef-1', color: '#cc4466' }, T + 1)!.bind
    const back = backToOld(used, 'abcdef-1', T + 2)!
    expect(back.color).toBe('#cc4466')
    expect(readEdition(back.bind.e[0])!.old).toBeUndefined()
    expect(backToOld(back.bind, 'abcdef-1', T + 3)).toBeNull()
  })
  it('rebinding keeps the old colour, so it can still go back', () => {
    const used = colourOnShelf(b0, { id: 'abcdef-1', color: '#cc4466' }, T + 1)!.bind
    const again = bindBook(used, 'abcdef-1', design({ colour: 4 }), T + 2)
    expect(readEdition(again.e[0])).toMatchObject({ colour: 4, old: '#cc4466' })
    // using the new cloth keeps the first old colour, not the one in between
    const r = colourOnShelf(again, { id: 'abcdef-1', color: PALETTE[1].hex }, T + 3)!
    expect(readEdition(r.bind.e[0])!.old).toBe('#cc4466')
  })
})

describe('collections complete (only on the dashboard)', () => {
  it('a line once every foil is unlocked, until Got it', () => {
    const foils = UNLOCKS.map((x, k) => (x.kind === 'foil' ? 1 << k : 0)).reduce((a, c) => a | c, 0)
    const b: Bind = { s: T, n: 6, u: foils, e: [] }
    const k = COLLECTIONS.findIndex((c) => c.kind === 'foil')
    expect(completeLines(b)).toEqual([k])
    expect(COLLECTIONS[k].line).toBe('Every foil in Bookbinding unlocked, time to ask for a new batch')
    const seen = gotIt(b, k, T + 1)!
    expect(completeLines(seen)).toEqual([])
    expect(cleanBind(JSON.parse(JSON.stringify(seen)))!.g).toBe(1 << k)
  })
  it('nothing complete at the start', () => {
    expect(completeLines(undefined)).toEqual([])
    expect(completeLines(play(2))).toEqual([])
  })
  it('all five once everything is unlocked', () => {
    expect(completeLines(play(38))).toEqual([0, 1, 2, 3, 4])
  })
})

describe('saved with her shelf', () => {
  it('cleaning: numbers in range, broken editions dropped, each book once (the newest), the newest 12', () => {
    const raw = { s: T, n: 5, u: 2 ** 25 + 3, g: 99, e: ['a.000000', 'nope', 7, 'b.100000', 'a.200000', ...Array.from({ length: 40 }, (_, i) => `k${i}.300000`)] }
    const b = cleanBind(raw)!
    expect(b.u).toBe((2 ** 25 + 3) & ((1 << 19) - 1))
    expect(b.g).toBe(99 & 31)
    expect(b.e).toHaveLength(12)
    expect(b.e.some((c) => c.startsWith('a.'))).toBe(false)
    expect(cleanBind({ e: ['a.200000', 'a.000000'] })!.e).toEqual(['a.000000'])
    expect(cleanBind({ s: 1 })).toBeUndefined()
    expect(cleanBind('x')).toBeUndefined()
  })
  it('round-trips through the extras entry', () => {
    const b = play(5)!
    const x = cleanExtras(JSON.parse(JSON.stringify(extrasEntry({ bind: b }, 2026))), 2026)
    expect(x.bind).toEqual(b)
  })
  it('phone and computer: the newest wins; the newer is saved back', () => {
    const older = play(2)!
    const newer = bindBook(older, 'zz', design(), T + 100)
    expect(mergeBind(older, newer)).toEqual(newer)
    expect(mergeBind(newer, older)).toEqual(newer)
    expect(bindToSaveBack(older, newer)).toEqual(newer)
    expect(bindToSaveBack(newer, older)).toBeUndefined()
  })
})

/* ---- readable: every foil on its plate (WCAG 4.5:1) ------------------------------------- */

const lum = (hex: string) => {
  const n = parseInt(hex.slice(1), 16)
  const ch = (v: number) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * ch((n >> 16) & 255) + 0.7152 * ch((n >> 8) & 255) + 0.0722 * ch(n & 255)
}
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

describe('the title reads on every cloth', () => {
  it('every foil on the dark title plate is at least 4.5:1', () => {
    for (const f of FOILS) expect(ratio(f.hex, PLATE)).toBeGreaterThanOrEqual(4.5)
  })
})

/* ---- the extras budget, with Bookbinding and Book post (T-0168) full -------------------- */

describe('the extras entry stays under its 5 kB budget', () => {
  const full = toBase64(new Uint8Array(KEPT_BYTES).fill(255))
  /** Bookbinding at its fullest: 12 editions in their longest form, all 19 unlocked, every Got it, a big count. */
  const fullBind = (): Bind => {
    let b: Bind | undefined = play(38)
    for (let i = 0; i < 12; i++) {
      b = bindBook(b, uuid(100 + i), design({ colour: OWN, look: 3, foil: 3, ribbon: 7, corner: 1, emblem: 5 }), T + 200 + i)
      b = colourOnShelf(b, { id: uuid(100 + i), color: '#123456' }, T + 300 + i)?.bind ?? b
    }
    for (let k = 0; k < COLLECTIONS.length; k++) b = gotIt(b, k, T + 400)
    return { ...b!, n: 99_999 }
  }
  /** Her other keys at realistic sizes for the coming year (her treats trimmed only if needed). */
  const others = {
    treatEvery: 10,
    treatsFrom: Date.UTC(2026, 0, 2),
    treats: Array.from({ length: 3 }, (_, i) => ({ id: `t${(Date.UTC(2026, 10, 1) + i).toString(36)}ab${String(i).padStart(2, '0')}`, text: 'A new book from the wishlist', on: 'book', value: uuid(900 + i) })),
    keptDays: { '2025': full, '2026': full },
    darts: { n: 'Hanna', k: '2026-11-01', d: { '2026': full }, b: { '2026': '0123456789abcdefghijk' }, w: { '2025': uuid(1) } },
    dog: WORST_DOG,
    practice: { '2026': full },
    repaired: { '2026': full },
    holiday: { f: '2026-12-20', t: '2026-12-31', g: 3, p: [uuid(2), uuid(3), uuid(4)], w: ['2026-07-01'] },
    goals: { m: { k: 'b', n: 4 }, p: { '2026': 12000 }, pile: { '2026': 20 } },
    awards: {
      '2025': { w: { best: uuid(10), twist: uuid(11), char: uuid(12), cry: uuid(13), cover: uuid(14) } },
      '2026': { n: { best: [uuid(20), uuid(21), uuid(22)], twist: [uuid(23)], cover: [uuid(24), uuid(25)] } },
    },
    sint: { y: 2026, e: 31, t: 2 },
    concerts: Array.from({ length: 3 }, (_, i) => ({ i: `cabcd${i}x`, d: `2026-12-${String(10 + i)}`, t: '20:00', n: 'An evening at the concert hall', u: T + i })),
    arrange: { p: Array.from({ length: 4 }, (_, i) => [`keepsake:sword:${i}`, uuid(30 + i)]), h: ['keepsake:shield:1'], u: T },
    podcasts: [
      { i: 'pabcd1', n: 'A history podcast', a: 1234567890, h: 1800, t: ['g1', 'g2', 'g3', 'g4', 'g5'] },
      { i: 'pabcd2', n: 'A books podcast', a: 2234567890, t: ['h1', 'h2'] },
    ],
    treehouse: { n: 12, k: ['rope', 'roof'], f: ['2026-11-02'] },
    listen: { s: '2026-01-01', d: '1e'.repeat(365) },
    village: ['ab12cd34:1', 'ef56gh78:2', 'ij90kl12:3'],
    garden: { s: T, o: 20, g: 'f1'.repeat(CELLS), p: Array.from({ length: 10 }, (_, i) => `f5@${10 + i},40`) },
    pack: Array.from({ length: 12 }, (_, i) => `2026-${String(i + 1).padStart(2, '0')}`),
  }

  it('with Bookbinding and Book post full and the other keys at realistic sizes', () => {
    const bind = fullBind()
    expect(bind.e).toHaveLength(12)
    expect(bind.u).toBe((1 << 19) - 1)
    // Book post at its fullest too (T-0168, 12 postcards): the two games together
    const x = cleanExtras({ ...others, bind, post: FULLEST_POST } as Record<string, unknown>, 2026)
    expect(x.bind).toEqual(bind)
    expect(x.post).toEqual(FULLEST_POST)
    const entry = extrasEntry(x, 2026)
    const bindBytes = byteSize(bind)
    const rest = byteSize(extrasEntry({ ...x, bind: undefined }, 2026))
    const withPost = byteSize(entry)
    // the numbers, for the task file
    console.info(Object.entries(x).map(([k, v]) => `${k} ${byteSize(v) + k.length + 4}`).join(', '))
    console.info(`bind ${bindBytes} B, other keys ${rest} B, entry ${byteSize(entry)} B, with Book post ${withPost} B of ${EXTRAS_BUDGET} B; treats kept ${x.treats?.length ?? 0} of 3`)
    expect(bindBytes).toBeLessThan(400)
    expect(x.treats).toHaveLength(3)
    expect(withPost).toBeLessThan(EXTRAS_BUDGET)
  })
})
