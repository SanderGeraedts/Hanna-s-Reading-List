import { describe, expect, it } from 'vitest'
import {
  CELLS,
  CHAINS,
  EMPTY_GRID,
  MAX_PLACED,
  canOpen,
  cellsOf,
  cleanGarden,
  freeCells,
  gardenToSaveBack,
  isTop,
  mergeGarden,
  mergeOf,
  moveCell,
  movePlaced,
  nameOf,
  nextOf,
  openPacket,
  packetItems,
  packetsEarned,
  packetsWaiting,
  plant,
  readPlaced,
} from './walledGarden'
import type { Garden } from './walledGarden'
import { cleanExtras, extrasEntry } from './extras'

const grid = (cells: Record<number, string>) => Array.from({ length: CELLS }, (_, i) => cells[i] ?? '--').join('')
const g = (cells: Record<number, string>, more: Partial<Garden> = {}): Garden => ({ s: 1, o: 1, g: grid(cells), p: [], ...more })

describe('the chains (Hanna, 5 Dec 2026)', () => {
  it('grow as she chose them', () => {
    expect(CHAINS.map((c) => c.levels.join(' > '))).toEqual([
      'seed > sprout > bud > flower > bouquet > flower arch',
      'pebble > stepping stone > path > birdbath > fountain',
      'acorn > sapling > little tree > apple tree > orchard corner',
      'egg > chick > hen',
      'bee > hive',
    ])
  })
  it('two equal things grow into the next; the last of a chain does not', () => {
    expect(mergeOf('f0', 'f0')).toBe('f1')
    expect(nameOf(mergeOf('e1', 'e1')!)).toBe('hen')
    expect(mergeOf('f0', 'f1')).toBeNull()
    expect(mergeOf('f5', 'f5')).toBeNull()
    expect(nextOf('b0')).toBe('b1')
    expect(isTop('b1') && isTop('s4') && isTop('t4') && !isTop('t3')).toBe(true)
  })
})

describe('seed packets', () => {
  it('one a reading day and a golden one per finished book, from 5 December on', () => {
    const books = [{ finished: ['2026-12-04', '2026-12-06'] }, { finished: ['2026-12-06'] }]
    const p = packetsEarned(['2026-12-04', '2026-12-05', '2026-12-06', '2026-12-06'], books)
    expect(p.map((x) => x.id)).toEqual(['d2026-12-05', 'd2026-12-06', 'g2026-12-06-0', 'g2026-12-06-1'])
    expect(p.filter((x) => x.golden)).toHaveLength(2)
  })
  it('a packet always holds the same three starters (golden ones bigger)', () => {
    const a = packetItems({ id: 'd2026-12-07', golden: false })
    expect(a).toHaveLength(3)
    expect(packetItems({ id: 'd2026-12-07', golden: false })).toEqual(a)
    for (const c of a) expect(c[1]).toBe('0')
    for (const c of packetItems({ id: 'g2026-12-07-0', golden: true })) expect(Number(c[1])).toBeGreaterThanOrEqual(0)
    const golden = Array.from({ length: 20 }, (_, i) => packetItems({ id: `g2026-12-${i}`, golden: true })).flat()
    expect(golden.some((c) => Number(c[1]) >= 1)).toBe(true)
  })
})

describe('playing the board', () => {
  const earned = packetsEarned(['2026-12-05', '2026-12-06'], [])

  it('a packet fills the first free cells and counts as opened', () => {
    const after = openPacket(undefined, earned, 1000)!
    expect(after.o).toBe(1)
    expect(cellsOf(after).slice(0, 3)).toEqual(packetItems(earned[0]))
    expect(freeCells(after)).toBe(CELLS - 3)
    expect(packetsWaiting(after, earned)).toBe(1)
    expect(after.s).toBe(1000)
  })

  it('a full board keeps the packets in the basket, none lost', () => {
    const full: Garden = { s: 1, o: 0, g: 'f0'.repeat(CELLS - 2) + '----', p: [] }
    expect(canOpen(full, earned)).toBe(false)
    expect(openPacket(full, earned, 5)).toBe(full)
    expect(packetsWaiting(full, earned)).toBe(2)
  })

  it('dragging onto a twin grows it, onto a free cell moves, onto another thing swaps', () => {
    const start = g({ 0: 'f0', 1: 'f0', 2: 's0' })
    const grown = moveCell(start, 0, 1, 10)!
    expect(cellsOf(grown).slice(0, 3)).toEqual([null, 'f1', 's0'])
    const moved = moveCell(grown, 2, 7, 11)!
    expect(cellsOf(moved)[7]).toBe('s0')
    expect(cellsOf(moved)[2]).toBeNull()
    const swapped = moveCell(moved, 1, 7, 12)!
    expect(cellsOf(swapped)[1]).toBe('s0')
    expect(cellsOf(swapped)[7]).toBe('f1')
  })

  it('only the last of a chain is placed in the garden, and can be moved there', () => {
    const start = g({ 0: 'f5', 1: 'f4' })
    expect(plant(start, 1, 10, 10, 5)).toBe(start)
    const planted = plant(start, 0, 33.4, 120, 5)!
    expect(planted.p).toEqual(['f5@33,100'])
    expect(cellsOf(planted)[0]).toBeNull()
    const moved = movePlaced(planted, 0, 70, 40, 6)!
    expect(moved.p).toEqual(['f5@70,40'])
    expect(readPlaced(moved.p[0])).toEqual({ code: 'f5', x: 70, y: 40 })
  })
})

describe('saved with her shelf', () => {
  it('cleans what it reads and is empty until something happened', () => {
    expect(cleanGarden(undefined)).toBeUndefined()
    expect(cleanGarden({ s: 0, o: 0, g: EMPTY_GRID, p: [] })).toBeUndefined()
    const c = cleanGarden({ s: 5, o: 2, g: 'zz' + 'f0'.repeat(CELLS - 1), p: ['f5@1,2', 'f4@1,2', 'x', 'h9@1,1'] })!
    expect(c.g.slice(0, 4)).toBe('--f0')
    expect(c.p).toEqual(['f5@1,2'])
  })

  it('two devices: the newest change wins as a whole', () => {
    const phone = g({ 0: 'f1' }, { s: 200, o: 3 })
    const computer = g({ 0: 's2' }, { s: 100, o: 5 })
    expect(mergeGarden(phone, computer)).toEqual(phone)
    expect(mergeGarden(computer, phone)).toEqual(phone)
    // at the same moment: more packets opened wins
    expect(mergeGarden({ ...phone, s: 100 }, computer)).toEqual(computer)
    expect(mergeGarden(undefined, computer)).toEqual(computer)
    expect(gardenToSaveBack(computer, phone)).toEqual(phone)
    expect(gardenToSaveBack(phone, computer)).toBeUndefined()
  })

  it('rides in the extras entry and stays small at its fullest', () => {
    const full: Garden = { s: Date.now(), o: 99_999, g: 'f4'.repeat(CELLS), p: Array.from({ length: MAX_PLACED }, () => 'f5@100,100') }
    const back = cleanExtras(extrasEntry({ garden: full }, 2026) as unknown as Record<string, unknown>, 2026)
    expect(back.garden).toEqual(full)
    expect(JSON.stringify(full).length).toBeLessThan(1024)
  })
})
