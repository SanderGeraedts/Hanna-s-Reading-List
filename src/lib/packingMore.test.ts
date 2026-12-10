import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import {
  MAX_SUITCASES,
  allIn,
  atticCount,
  booksIn,
  cleanPack,
  fillerCount,
  fits,
  hintFor,
  makeBox,
  markOf,
  mergePack,
  misfit,
  packMonth,
  packSuitcase,
  packToSaveBack,
  packedMonths,
  progressKey,
  readPack,
  readPackProgress,
  PACK_PROGRESS_KEY,
  setTape,
  sizeOf,
  snapSpot,
  suitcaseLabel,
  writePack,
} from './packing'
import type { BoxPuzzle, Spot } from './packing'
import { suitcaseBooks, suitcaseWaiting } from './packingHoliday'
import { EXTRAS_BUDGET, byteSize, cleanExtras, extrasEntry } from './extras'

/** More Packing (Hanna, 9 Dec 2026, T-0182): suitcases, Tricky boxes, the perfect-pack star and the tapes. */

const book = (id: string, finished: string[], pages?: number): Book => ({ id, title: `Book ${id}`, authors: ['A'], color: '#88aacc', status: 'read', addedAt: 0, finished, ...(pages && { pages }) })
const PAGES = [120, 380, 520, 800, 90, 300, 650]

/** Every free cell covered once by the solution, no piece on a blocked cell, and every piece placed legally one by one. */
function solvable(box: BoxPuzzle) {
  const cells = new Array(box.w * box.h).fill(0)
  for (const c of box.blocked ?? []) cells[c] += 1
  for (const p of box.pieces) {
    const s = box.solution[p.id]
    const { w, h } = sizeOf(p, s.r)
    for (let y = s.y; y < s.y + h; y++) for (let x = s.x; x < s.x + w; x++) cells[y * box.w + x]++
  }
  const placed: Record<string, Spot> = {}
  let legal = true
  for (const p of box.pieces) {
    if (!fits(box, placed, p.id, box.solution[p.id])) legal = false
    placed[p.id] = box.solution[p.id]
  }
  return { exact: cells.every((c) => c === 1), legal, full: allIn(box, placed) }
}

describe('Tricky boxes always have a way to fit (T-0182)', () => {
  const months = ['2026-01', '2026-05', '2026-11', '2027-03']
  for (const n of [1, 2, 3, 4, 5, 7, 9, 12, 16, 20]) {
    for (const month of months) {
      it(`${n} books, ${month}: solvable, odd-shaped, something fragile, fewer fillers`, () => {
        const books = Array.from({ length: n }, (_, i) => book(`${month}-${n}-${i}`, [`${month}-10`], PAGES[(i * 3 + n) % PAGES.length]))
        const cosy = makeBox(books, month)
        const box = makeBox(books, month, { tricky: true })
        expect(box.tricky).toBe(true)
        expect(solvable(box)).toEqual({ exact: true, legal: true, full: true })
        // the same books, all of them
        expect(box.pieces.filter((p) => p.kind === 'book')).toHaveLength(n)
        // an odd shape: the lamp's corner at least
        expect(box.blocked!.length).toBeGreaterThanOrEqual(4)
        expect(box.lamp).toEqual({ x: box.w - 2, y: 0 })
        // fragile things: the teacup under the lamp at least; snow globes stand this way up
        expect(box.pieces.some((p) => p.fragile)).toBe(true)
        for (const p of box.pieces.filter((q) => q.kind === 'globe')) {
          expect(p.upright).toBe(true)
          expect(box.startTurned[p.id]).toBe(false)
        }
        // fewer fillers than the Cosy box whenever the Cosy box has more than one
        if (fillerCount(cosy) > 1) expect(fillerCount(box)).toBeLessThan(fillerCount(cosy))
        else expect(fillerCount(box)).toBeLessThanOrEqual(1)
        // the hint helps all the way to a full box
        const placed: Record<string, Spot> = {}
        for (let i = 0; i < box.pieces.length; i++) {
          const h = hintFor(box, placed)!
          expect(h).not.toBeNull()
          placed[h.id] = h.spot
        }
        expect(allIn(box, placed)).toBe(true)
      })
    }
  }

  it('the same books give the same Tricky box, and the Cosy box is as it was', () => {
    const books = [book('a', ['2026-11-01'], 300), book('b', ['2026-11-02'], 600), book('c', ['2026-11-03'], 120)]
    expect(makeBox(books, '2026-11', { tricky: true })).toEqual(makeBox(books, '2026-11', { tricky: true }))
    const cosy = makeBox(books, '2026-11')
    expect(cosy.blocked).toBeUndefined()
    expect(cosy.pieces.some((p) => p.fragile || p.upright)).toBe(false)
  })

  it('nothing heavy on top of something fragile, a snow globe stays this way up, nothing on the crate', () => {
    const books = Array.from({ length: 6 }, (_, i) => book(`f${i}`, ['2026-11-10'], PAGES[i]))
    const box = makeBox(books, '2026-11', { tricky: true })
    const cup = box.pieces.find((p) => p.fragile)!
    const at = box.solution[cup.id]
    // a book standing (1 wide, 4 high) put right on top of the teacup
    const tall: BoxPuzzle = { ...box, pieces: [...box.pieces, { id: 'b-x', kind: 'book', label: 'x', colour: '#000', w: 1, h: 2 }], blocked: [] }
    const placed = { [cup.id]: { ...at, y: 2 } }
    expect(misfit(tall, placed, 'b-x', { x: at.x, y: 0, r: false })).toBe('heavy')
    // and the teacup can't go right under a book
    expect(misfit(tall, { 'b-x': { x: at.x, y: 0, r: false } }, cup.id, { x: at.x, y: 2, r: false })).toBe('heavy')
    const globe: BoxPuzzle = { ...box, pieces: [{ id: 'g', kind: 'globe', label: 'a snow globe', colour: '', w: 1, h: 2, fragile: true, upright: true }] }
    expect(misfit(globe, {}, 'g', { x: 0, y: 0, r: true })).toBe('upright')
    // the lamp's corner is part of the crate
    expect(misfit(box, {}, cup.id, { x: box.lamp!.x, y: 0, r: false })).toBe('taken')
  })
})

describe('the perfect pack ⭐ (T-0182)', () => {
  it('the lid may close once every book is in; the star only when nothing is left out', () => {
    const books = [book('a', ['2026-11-01'], 300), book('b', ['2026-11-02'], 600)]
    const box = makeBox(books, '2026-11')
    const placed: Record<string, Spot> = {}
    for (const p of box.pieces) if (p.kind === 'book') placed[p.id] = box.solution[p.id]
    expect(booksIn(box, placed)).toBe(true)
    expect(allIn(box, placed)).toBe(fillerCount(box) === 0)
    for (const p of box.pieces) placed[p.id] = box.solution[p.id]
    expect(allIn(box, placed)).toBe(true)
  })
})

describe('a dropped piece snaps (T-0176 item 6)', () => {
  it('about a cell off: the nearest spot where it fits; far off: nothing', () => {
    const box = makeBox([book('a', ['2026-11-01'], 300), book('b', ['2026-11-02'], 600), book('c', ['2026-11-03'])], '2026-11')
    const p = box.pieces[0]
    const s = box.solution[p.id]
    const others: Record<string, Spot> = {}
    for (const q of box.pieces) if (q.id !== p.id) others[q.id] = box.solution[q.id]
    // only its own spot is free: dropped 0.8 of a cell off, it snaps there
    expect(snapSpot(box, others, p.id, s.x + 0.8, s.y - 0.6, s.r)).toEqual(s)
    expect(snapSpot(box, others, p.id, s.x + 3, s.y + 3, s.r)).toBeNull()
  })
})

describe('the holiday suitcase (T-0182)', () => {
  const books = [book('a', ['2027-08-13']), book('b', ['2027-08-19']), book('c', ['2027-08-25']), book('d', ['2027-08-11'])]
  const h = { f: '2027-08-12', t: '2027-08-19' }

  it('waits once the holiday is over, with the books she finished on it', () => {
    expect(suitcaseWaiting(h, books, '2027-08-19', undefined)).toBeNull()
    const s = suitcaseWaiting(h, books, '2027-08-20', undefined)!
    expect(s.f).toBe('2027-08-12')
    expect(s.l).toBe('2027-08-19')
    expect(s.books.map((b) => b.id)).toEqual(['a', 'b'])
    expect(suitcaseLabel(s)).toBe('Holiday, 12–19 Aug 2027')
    expect(suitcaseLabel({ f: '2027-07-28', l: '2027-08-04' })).toBe('Holiday, 28 Jul – 4 Aug 2027')
    expect(suitcaseLabel({ f: '2026-12-28', l: '2027-01-03' })).toBe('Holiday, 28 Dec 2026 – 3 Jan 2027')
  })

  it('no finished books on the holiday, no suitcase; none for a holiday still on or to come', () => {
    expect(suitcaseWaiting(h, [book('z', ['2027-07-01'])], '2027-09-01', undefined)).toBeNull()
    expect(suitcaseWaiting(h, books, '2027-08-15', undefined)).toBeNull()
    expect(suitcaseWaiting(undefined, books, '2027-09-01', undefined)).toBeNull()
  })

  it('ended early: only up to the day before she ended it', () => {
    const s = suitcaseWaiting({ ...h, e: '2027-08-15' }, books, '2027-08-16', undefined)!
    expect(s.l).toBe('2027-08-14')
    expect(s.books.map((b) => b.id)).toEqual(['a'])
  })

  it('packed once: it stands in the attic with its books, and waits no more', () => {
    const pack = packSuitcase(['2027-07'], { f: '2027-08-12', l: '2027-08-19', tricky: true })
    expect(suitcaseWaiting(h, books, '2027-08-20', pack)).toBeNull()
    const c = readPack(pack).cases[0]
    expect(c).toEqual({ f: '2027-08-12', l: '2027-08-19', tricky: true })
    expect(suitcaseBooks(c, books, '2027-09-01').map((b) => b.id)).toEqual(['a', 'b'])
    // suitcases don't count for the attic's things
    expect(atticCount(pack)).toBe(0)
    expect(packedMonths(pack)).toEqual(['2027-07'])
  })

  it('holiday things as fillers', () => {
    const box = makeBox(books.slice(0, 2), 's2027-08-12', { holiday: true })
    expect(box.suitcase).toBe(true)
    const kinds = new Set(box.pieces.filter((p) => p.kind !== 'book').map((p) => p.kind))
    for (const k of kinds) expect(['hat', 'sunglasses', 'passport']).toContain(k)
  })
})

describe('saved with her shelf, old saves still load (T-0182)', () => {
  it('an old list of months reads as before and is written back unchanged', () => {
    const old = ['2026-10', '2026-11']
    expect(cleanPack(old)).toEqual(old)
    expect(readPack(old)).toEqual({ months: old, marks: {}, cases: [] })
    expect(packToSaveBack(old, old)).toBeUndefined()
  })

  it('the marks ride in one `~` entry, a few bytes a box', () => {
    let pack = packMonth(['2026-10'], '2026-11', { tricky: true, star: true })
    pack = setTape(pack, '2026-11', 'dots')
    pack = setTape(pack, '2026-10', 'twine')
    pack = packSuitcase(pack, { f: '2027-08-12', l: '2027-08-19', star: true })
    expect(pack).toEqual(['2026-10', '2026-11', '~2610u2611ls27081207b'])
    expect(markOf(pack, '2026-11')).toEqual({ tape: 'dots', tricky: true, star: true })
    expect(markOf(pack, '2026-10')).toEqual({ tape: 'twine' })
    expect(markOf(pack, 's2027-08-12')).toEqual({ f: '2027-08-12', l: '2027-08-19', star: true })
    expect(cleanPack(pack)).toEqual(pack)
  })

  it("an older app's cleaner (months only) keeps every packed month", () => {
    const pack = packMonth(['2026-10'], '2026-11', { star: true })!
    const oldCleaner = (raw: string[]) => [...new Set(raw.filter((x) => /^\d{4}-(0[1-9]|1[0-2])$/.test(x)))].sort()
    expect(oldCleaner(pack)).toEqual(['2026-10', '2026-11'])
    // and its save, merged with this device's copy, gets the marks back
    expect(packToSaveBack(oldCleaner(pack), pack)).toEqual(pack)
  })

  it('two devices: months and suitcases a union, a knot or star stays, the newer tape wins', () => {
    const phone = setTape(packMonth(['2026-10'], '2026-11', { star: true }), '2026-11', 'brown')
    const laptop = setTape(packMonth(['2026-09'], '2026-11', { tricky: true }), '2026-11', 'stripes')
    const merged = mergePack(phone, laptop)
    expect(packedMonths(merged)).toEqual(['2026-09', '2026-10', '2026-11'])
    expect(markOf(merged, '2026-11')).toEqual({ tape: 'stripes', tricky: true, star: true })
    expect(markOf(mergePack(laptop, phone), '2026-11').tape).toBe('brown')
    // re-taping on one device: the save (before, next) keeps the new tape
    const retaped = setTape(phone, '2026-11', 'twine')
    expect(markOf(mergePack(phone, retaped), '2026-11').tape).toBe('twine')
  })

  it('junk is dropped: marks for months not packed, bad days, unknown letters', () => {
    expect(readPack(['2026-10', '~2611b2610zs99999999b', 5, null]).marks).toEqual({})
    expect(readPack(['~s27023000b']).cases).toEqual([])
    expect(cleanPack(['~'])).toBeUndefined()
    expect(writePack({ months: [], marks: {}, cases: [] })).toBeUndefined()
  })

  it('suitcases are capped at the newest few', () => {
    let pack: string[] | undefined
    for (let i = 0; i < MAX_SUITCASES + 5; i++) pack = packSuitcase(pack, { f: `2030-01-${String(i + 1).padStart(2, '0')}`, l: `2030-02-01` })
    const cases = readPack(pack).cases
    expect(cases).toHaveLength(MAX_SUITCASES)
    expect(cases[0].f).toBe('2030-01-06')
  })

  it('rides in the extras entry; a year of boxes with every mark and two suitcases adds under 100 bytes', () => {
    const months = Array.from({ length: 12 }, (_, i) => `2026-${String(i + 1).padStart(2, '0')}`)
    let pack: string[] | undefined = months
    for (const m of months) pack = setTape(packMonth(pack, m, { tricky: true, star: true }), m, 'checks')
    pack = packSuitcase(pack, { f: '2026-07-01', l: '2026-07-30', tricky: true, star: true })
    pack = packSuitcase(pack, { f: '2026-12-20', l: '2027-01-05', tricky: true, star: true })
    const back = cleanExtras(extrasEntry({ pack }, 2026) as unknown as Record<string, unknown>, 2026)
    expect(back.pack).toEqual(pack)
    const added = byteSize(pack) - byteSize(months)
    console.info(`Packing marks: a year of boxes and two suitcases add ${added} bytes to the extras entry (budget ${EXTRAS_BUDGET} B)`)
    expect(added).toBeLessThan(100)
  })
})

describe('halfway boxes (T-0182)', () => {
  it('a Tricky box and a suitcase keep their own halfway copies; old month keys still load', () => {
    localStorage.setItem(PACK_PROGRESS_KEY, JSON.stringify({ '2026-11': { a: { x: 0, y: 0, r: false } }, [progressKey('2026-11', true)]: { b: { x: 1, y: 0, r: true } }, 's2027-08-12': {}, junk: {} }))
    const all = readPackProgress()
    expect(Object.keys(all).sort()).toEqual(['2026-11', '2026-11+k', 's2027-08-12'])
    localStorage.removeItem(PACK_PROGRESS_KEY)
  })
})
