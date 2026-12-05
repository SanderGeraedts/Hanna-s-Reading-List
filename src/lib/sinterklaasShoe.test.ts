import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import {
  SHOE_ASK_LINE,
  SHOE_BATCHES,
  canPutShoeOut,
  liedjeMornings,
  pepernootBooks,
  PEPERNOOT_FLOOR_CLEAR,
  pepernootCandidates,
  rowsInView,
  pepernotenTally,
  pepernotenToday,
  shoeAskLine,
  shoeBatchFor,
  shoeEveningDay,
  shoeEvenings,
  shoeInRoom,
  shoeMornings,
  shoeSurprise,
  sintOffset,
  sintRoomTouches,
  surpriseBook,
  surpriseRhyme,
} from './sinterklaasShoe'
import { withPepernoot, withShoeOut } from './sintStore'
import { sinterklaasLiedjes, musicLists } from './music/seasonMusic'
import { intocht } from './celebrations'
import { addDays } from './creatures/days'

/** Sinterklaas extras (Hanna, 5 December 2026). The 2026 intocht is Saturday 14 November. */

const at = (day: string, hour: number) => new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), hour, 0)
const book = (b: Partial<Book> & { id: string }): Book => ({ title: b.id, authors: ['A. Writer'], status: 'want', color: '#000', addedAt: Date.UTC(2026, 11, 10), ...b }) as Book

describe('shoe evenings', () => {
  it('counts the days from the intocht to the morning of 6 December', () => {
    expect(intocht(2026)).toBe('2026-11-14')
    expect(sintOffset('2026-11-13')).toBeNull()
    expect(sintOffset('2026-11-14')).toBe(0)
    expect(sintOffset('2026-12-05')).toBe(21)
    expect(sintOffset('2026-12-06')).toBe(22)
    expect(sintOffset('2026-12-07')).toBeNull()
    // a shoe goes out up to 5 December
    expect(shoeEveningDay('2026-12-05')).toBe(true)
    expect(shoeEveningDay('2026-12-06')).toBe(false)
  })

  it('asks "Put your shoe out?" from 18:00 on a day she read, until it is out', () => {
    expect(canPutShoeOut(at('2026-11-20', 18), true, undefined)).toBe(true)
    expect(canPutShoeOut(at('2026-11-20', 17), true, undefined)).toBe(false)
    expect(canPutShoeOut(at('2026-11-20', 20), false, undefined)).toBe(false)
    expect(canPutShoeOut(at('2026-11-10', 20), true, undefined)).toBe(false)
    expect(canPutShoeOut(at('2026-12-06', 20), true, undefined)).toBe(false)
    const out = withShoeOut(undefined, 2026, sintOffset('2026-11-20')!)
    expect(canPutShoeOut(at('2026-11-20', 21), true, out)).toBe(false)
    expect(canPutShoeOut(at('2026-11-21', 18), true, out)).toBe(true)
  })

  it('shows the shoe that evening and, with its surprise, the next morning until 12:00', () => {
    const out = withShoeOut(undefined, 2026, sintOffset('2026-11-20')!)
    expect(shoeInRoom(at('2026-11-20', 19), out)).toBe('evening')
    expect(shoeInRoom(at('2026-11-21', 8), out)).toBe('morning')
    expect(shoeInRoom(at('2026-11-21', 12), out)).toBeNull()
    expect(shoeInRoom(at('2026-11-20', 19), undefined)).toBeNull()
    expect(shoeEvenings(out, 2026)).toEqual(['2026-11-20'])
    expect(shoeMornings(out, 2026)).toEqual(['2026-11-21'])
  })

  it('adds the Pieten in the weeks (to noon on 6 December) and the shoe to the room', () => {
    const out = withShoeOut(undefined, 2026, sintOffset('2026-11-20')!)
    expect(sintRoomTouches(at('2026-11-20', 19), out)).toEqual(['sint-pieten', 'sint-shoe'])
    expect(sintRoomTouches(at('2026-11-21', 9), out)).toEqual(['sint-pieten', 'sint-shoe', 'sint-gift'])
    expect(sintRoomTouches(at('2026-12-06', 11), undefined)).toEqual(['sint-pieten'])
    expect(sintRoomTouches(at('2026-12-06', 13), undefined)).toEqual([])
    expect(sintRoomTouches(at('2026-11-01', 13), undefined)).toEqual([])
    // Sinterklaas switched off: nothing
    expect(sintRoomTouches(at('2026-11-20', 19), out, false)).toEqual([])
  })
})

describe('the shoe’s surprises: a yearly batch', () => {
  it('gives each morning its own surprise, the same on every device', () => {
    const first = shoeSurprise('2026-11-15')!
    expect(first).toEqual(SHOE_BATCHES[2026][0])
    expect(shoeSurprise('2026-11-15')).toEqual(first)
    expect(shoeSurprise('2026-11-14')).toBeNull()
    expect(shoeSurprise('2026-12-07')).toBeNull()
    const kinds = new Set(Array.from({ length: 22 }, (_, i) => shoeSurprise(addDays('2026-11-15', i))!.kind))
    expect(kinds).toEqual(new Set(['pepernoot', 'coin', 'sticker', 'bookmark', 'liedje']))
  })

  it('a liedje morning teaches the orchestra a new liedje; the other mornings don’t', () => {
    // evenings 14, 15 and 17 November: mornings 15 (liedje), 16 (pepernoten) and 18 (liedje)
    let r = withShoeOut(undefined, 2026, 0)
    r = withShoeOut(r, 2026, 1)
    r = withShoeOut(r, 2026, 3)
    expect(liedjeMornings(r, 2026)).toEqual(['2026-11-15', '2026-11-18'])
    expect(sinterklaasLiedjes(liedjeMornings(r, 2026), 2026).map((l) => l.id)).toEqual(['zie-ginds', 'kapoentje'])
    // in the orchestra, a morning still to come doesn't count
    expect(musicLists([], 3, '2026-11-16', liedjeMornings(r, 2026)).liedjes.map((l) => l.id)).toEqual(['zie-ginds'])
  })

  it('uses the last batch for a year without one, and asks for a new batch a month before its intocht', () => {
    expect(shoeBatchFor(2031)).toBe(SHOE_BATCHES[2026])
    expect(shoeBatchFor(2020)).toEqual([])
    const start = intocht(2027)
    expect(shoeAskLine(addDays(start, -31))).toBeNull()
    expect(shoeAskLine(addDays(start, -30))).toEqual({ year: 2027, line: SHOE_ASK_LINE })
    expect(shoeAskLine(start)).toBeNull()
    expect(shoeAskLine(addDays(start, -10), { ...SHOE_BATCHES, 2027: SHOE_BATCHES[2026] })).toBeNull()
    expect(shoeAskLine('2026-11-01')).toBeNull()
  })
})

describe('pepernoten on the shelf', () => {
  it('hides one to three on a reading day in the weeks, less the ones she collected', () => {
    expect(pepernotenToday('2026-11-20', false, undefined)).toEqual([])
    expect(pepernotenToday('2026-11-01', true, undefined)).toEqual([])
    const all = pepernotenToday('2026-11-20', true, undefined)
    expect(all.length).toBeGreaterThanOrEqual(1)
    expect(all.length).toBeLessThanOrEqual(3)
    expect(pepernotenToday('2026-11-20', true, undefined)).toEqual(all)
    const r = withPepernoot(undefined, 2026, sintOffset('2026-11-20')!, all[0].i)
    expect(pepernotenToday('2026-11-20', true, r).map((p) => p.i)).toEqual(all.slice(1).map((p) => p.i))
  })

  it('puts each next to its own book while there are enough', () => {
    const list = [
      { i: 0, seed: 4 },
      { i: 1, seed: 4 },
      { i: 2, seed: 7 },
    ]
    const where = pepernootBooks(list, ['a', 'b', 'c'])
    expect(new Set(where.values()).size).toBe(3)
    expect(pepernootBooks(list, []).size).toBe(0)
    expect(pepernootBooks(list.slice(0, 2), ['a']).get(1)).toBe('a')
  })

  it('keeps a tally over the years', () => {
    let r = withPepernoot(undefined, 2026, 2, 0)
    r = withPepernoot(r, 2026, 3, 1)
    expect(pepernotenTally(r, 2026)).toBe(2)
    expect(pepernotenTally(withPepernoot(r, 2027, 0, 0), 2027)).toBe(3)
    expect(pepernotenTally(undefined, 2026)).toBe(0)
  })
})

describe('the surprise book on 5 December', () => {
  it('picks one book from her pile, the same all day; never a read book, a wish or a Someday book', () => {
    const old = book({ id: 'p0-someday', addedAt: 0 })
    const books = [
      book({ id: 'p1' }),
      book({ id: 'p2' }),
      book({ id: 'p3' }),
      book({ id: 'read', status: 'read', readCount: 1 }),
      book({ id: 'wish', wish: true }),
      book({ id: 'now', status: 'reading' }),
    ]
    const pick = surpriseBook(books, 2026)!
    expect(['p1', 'p2', 'p3']).toContain(pick.id)
    expect(surpriseBook([...books].reverse(), 2026)!.id).toBe(pick.id)
    expect(surpriseBook([books[3], books[4], old], 2026)).toBeNull()
  })

  it('keeps the same present when she adds books to her pile or starts it that day (bug hunt, 5 December 2026)', () => {
    const pile = Array.from({ length: 8 }, (_, i) => book({ id: `p${i}` }))
    const pick = surpriseBook(pile, 2026)!
    // she adds books to her pile on 5 December: the present stays, unless a new one would have won anyway
    let more = [...pile]
    for (let i = 0; i < 20; i++) {
      more = [...more, book({ id: `new${i}` })]
      const now = surpriseBook(more, 2026)!
      expect(now.id === pick.id || now.id.startsWith('new')).toBe(true)
    }
    // the present only changes for a new book, never for another of the old ones
    const changes = new Set<string>()
    more = [...pile]
    for (let i = 0; i < 20; i++) {
      more = [...more, book({ id: `x${i}` })]
      changes.add(surpriseBook(more, 2026)!.id)
    }
    expect([...changes].filter((id) => id.startsWith('p'))).toEqual(changes.has(pick.id) ? [pick.id] : [])
    // she starts reading the present that day: it is still the present
    const started = pile.map((b) => (b.id === pick.id ? { ...b, status: 'reading' as const, started: ['2026-12-05'] } : b))
    expect(surpriseBook(started, 2026)!.id).toBe(pick.id)
    // a book started another day is not her pile
    const before = pile.map((b) => (b.id === pick.id ? { ...b, status: 'reading' as const, started: ['2026-12-01'] } : b))
    expect(surpriseBook(before, 2026)!.id).not.toBe(pick.id)
  })

  it('comes with a little rhyme that names the book', () => {
    const lines = surpriseRhyme({ title: 'Circe', authors: ['Madeline Miller'] }, 2026)
    expect(lines).toHaveLength(4)
    expect(lines.join(' ')).toContain('“Circe” by Madeline Miller')
    expect(surpriseRhyme({ title: 'Circe', authors: [] }, 2027).join(' ')).toContain('“Circe” is yours')
  })
})

describe('pepernoten only in the first view (Hanna, 5 December 2026)', () => {
  // six rows of 0.44 m, row 0 at the top: boards at 2.23, 1.79, 1.35, 0.91, 0.47, 0.03
  const floor = (r: number) => (6 - 1 - r) * 0.44 + 0.03

  it('takes the bottom rows the tall computer case starts at, not the ones above the screen', () => {
    expect(rowsInView(6, -0.2, 1.2, floor)).toEqual([3, 4, 5])
    // and not on the bottom one, where the floor's pieces stand in front of it
    expect(rowsInView(6, -0.2, 1.2, floor, PEPERNOOT_FLOOR_CLEAR)).toEqual([3, 4])
  })

  it('takes the top rows an upright phone starts at', () => {
    expect(rowsInView(6, 1.4, 2.6, floor)).toEqual([0, 1])
  })

  it('gives every row back when none is in view, so they still show', () => {
    expect(rowsInView(6, 5, 6, floor)).toEqual([0, 1, 2, 3, 4, 5])
    expect(rowsInView(3, 0, 0, floor)).toEqual([0, 1, 2])
  })

  it('hides them only by the books on those rows, or by any book when none stands there', () => {
    const books = [
      { id: 'top', row: 0, x: 0 },
      { id: 'low', row: 4, x: 0.2 },
      { id: 'floor', row: 5, x: -0.5 },
    ]
    expect(pepernootCandidates(books, [4, 5]).map((b) => b.id)).toEqual(['low', 'floor'])
    expect(pepernootCandidates(books, [2]).map((b) => b.id)).toEqual(['top', 'low', 'floor'])
  })

  it('never hides one behind the rolling ladder or the phone buttons where the first view finds it', () => {
    const books = [
      { id: 'behind', row: 5, x: -0.55 },
      { id: 'free', row: 5, x: 0.1 },
    ]
    expect(pepernootCandidates(books, [5], [[-0.8, -0.3]]).map((b) => b.id)).toEqual(['free'])
    // only covered books on the rows in view: still there rather than on a shelf out of view
    expect(pepernootCandidates([...books.slice(0, 1), { id: 'up', row: 1, x: 0 }], [5], [[-0.8, -0.3]]).map((b) => b.id)).toEqual(['behind'])
    // on a phone: neither under the buttons at the left nor at the right
    expect(pepernootCandidates(books, [5], [[-Infinity, -0.2], [0.05, Infinity]])).toEqual(books)
    expect(pepernootCandidates([...books, { id: 'middle', row: 5, x: 0 }], [5], [[-Infinity, -0.2], [0.05, Infinity]]).map((b) => b.id)).toEqual(['middle'])
  })
})
