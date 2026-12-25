import { describe, expect, it, vi } from 'vitest'
import type { Book } from './library'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const { partLabel, partMove, partSign, sleepSeriesOff, splitToRead, toReadPartOf, tournamentKinds } = await import('./toRead')
const { PILE_CAP, isSomeday, pileBooks, sleepShelfIds } = await import('./someday')
const { computeLayout } = await import('./shelfLayout')

const at = (day: string) => new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), 12).getTime()
const book = (id: string, extra: Partial<Book> = {}): Book => ({
  id,
  title: `Title ${id}`,
  authors: ['Someone'],
  color: '#888888',
  status: 'want',
  // added after the big move by hand: on the pile
  addedAt: at('2026-12-10'),
  ...extra,
})
const DAY = '2026-12-24'
const someday = (id: string, extra: Partial<Book> = {}) => book(id, { someday: { since: '2026-12-05' }, ...extra })
const pileOf = (n: number) => Array.from({ length: n }, (_, i) => book(`p${i}`))
const fox = (i: number, extra: Partial<Book> = {}) => book(`fox${i}`, { title: `Bedtime Fox ${i}`, series: 'Bedtime Fox', seriesIndex: i, authors: ['Nora Night'], sleepSeries: undefined, ...extra })
/** the Bedtime Fox series, not marked yet: one read, one on the pile, one on Someday */
const foxes = (): Book[] => [fox(1, { status: 'read', finished: ['2026-12-01'] }), fox(2), fox(3, { someday: { since: '2026-12-05' } })]

describe('the parts of To read (T-0259)', () => {
  it('puts each want-to-read book in exactly one part', () => {
    const shelf = [book('a'), someday('b'), book('c', { sleepRead: true }), book('d', { sleepRead: true, status: 'read' }), someday('e', { someday: { since: '2026-12-05', letGo: true } }), book('w', { wish: true })]
    const sleep = sleepShelfIds(shelf)
    expect(shelf.map((b) => toReadPartOf(b, sleep) ?? '-')).toEqual(['pile', 'someday', 'sleep', '-', '-', '-'])
    const parts = splitToRead(shelf, sleep)
    expect(parts.pile.map((b) => b.id)).toEqual(['a'])
    expect(parts.sleep.map((b) => b.id)).toEqual(['c'])
    expect(parts.someday.map((b) => b.id)).toEqual(['b'])
  })

  it('shows the Someday book of the month on the pile', () => {
    const shelf = [someday('g')]
    expect(toReadPartOf(shelf[0], new Set(), 'g')).toBe('pile')
  })

  it('signs and screen reader groups', () => {
    expect(partSign('pile', 12)).toBe('Pile 12 / 15')
    expect(partSign('pile', 17)).toBe('Pile 17 / 15')
    expect(partSign('sleep', 3)).toBe('🌙 Sleep reads')
    expect(partSign('someday', 23)).toBe('☁️ Someday · 23')
    expect([partLabel('pile', 12), partLabel('sleep', 3), partLabel('someday', 0)]).toEqual(['Pile, 12 of 15', 'Sleep reads, 3', 'Someday, 0'])
  })

  it('offers the tournament that has 4 or more books', () => {
    expect(tournamentKinds(4, 4)).toEqual(['pile', 'someday'])
    expect(tournamentKinds(3, 9)).toEqual(['someday'])
    expect(tournamentKinds(2, 1)).toEqual([])
  })
})

describe('dropping a book in another part (T-0259)', () => {
  it('reorders within its own part', () => {
    const shelf = [book('a')]
    expect(partMove(shelf, shelf[0], 'pile', 'pile', new Set(), DAY)).toEqual({ kind: 'reorder' })
  })

  it('pile → Someday is toSomedayPatch, Up next goes', () => {
    const a = book('a', { upNext: 0 })
    const move = partMove([a], a, 'pile', 'someday', new Set(), DAY)
    expect(move).toEqual({ kind: 'update', patches: [['a', { someday: { since: DAY }, upNext: undefined }]], line: 'Moved to Someday' })
  })

  it('the Someday book of the month stays on the pile as a guest', () => {
    const g = someday('g')
    expect(partMove([g], g, 'pile', 'someday', new Set(), DAY)).toEqual({ kind: 'refuse', line: "This month's Someday book stays on your pile until its month is over." })
  })

  it('Someday → pile with room is toPilePatch', () => {
    const shelf = [...pileOf(12), someday('s')]
    const move = partMove(shelf, shelf[12], 'someday', 'pile', new Set(), DAY)
    expect(move).toEqual({ kind: 'update', patches: [['s', { pileFrom: DAY, someday: undefined }]], line: 'On your pile: 13 / 15' })
  })

  it('Someday → a full pile asks the swap question and saves nothing', () => {
    const shelf = [...pileOf(PILE_CAP), someday('s')]
    expect(partMove(shelf, shelf[PILE_CAP], 'someday', 'pile', new Set(), DAY)).toEqual({ kind: 'swap', book: shelf[PILE_CAP] })
  })

  it('pile or Someday → sleep reads marks it a sleep read', () => {
    const s = someday('s')
    expect(partMove([s], s, 'someday', 'sleep', new Set(), DAY)).toEqual({ kind: 'update', patches: [['s', { sleepRead: true }]], line: 'Now a sleep read 🌙' })
  })

  it('a sleep read on its own leaves the moonlit shelf alone', () => {
    const z = book('z', { sleepRead: true })
    const shelf = [z, book('a')]
    const sleep = sleepShelfIds(shelf)
    const move = partMove(shelf, z, 'sleep', 'pile', sleep, DAY)
    expect(move.kind).toBe('update')
    // it was on the pile by rule (added by hand): only the mark goes
    if (move.kind === 'update') expect(move.patches).toEqual([['z', { sleepRead: undefined }]])
  })
})

describe('a sleep series leaves the moonlit shelf together (Hanna, 24 December 2026)', () => {
  it('takes the whole series off, the finished book too', async () => {
    const { seriesGroups } = await import('./series')
    const list = foxes()
    const key = seriesGroups(list).get('fox1')!.key
    const { markSleepSeries } = await import('./sleepSeries')
    const patches = markSleepSeries(list, key, true)
    const shelf = list.map((b) => ({ ...b, ...patches.get(b.id) }))
    const off = sleepSeriesOff(shelf, shelf[1])
    expect([...off.keys()].sort()).toEqual(['fox1', 'fox2', 'fox3'])
    expect([...off.values()].every((p) => 'sleepSeries' in p && p.sleepSeries === undefined)).toBe(true)
  })

  it('onto the pile: every waiting book joins, the finished one only loses its mark', async () => {
    const { seriesGroups } = await import('./series')
    const { markSleepSeries } = await import('./sleepSeries')
    const list = foxes()
    const key = seriesGroups(list).get('fox1')!.key
    const patches = markSleepSeries(list, key, true)
    const shelf = [...pileOf(3), ...list.map((b) => ({ ...b, ...patches.get(b.id) }))]
    const sleep = sleepShelfIds(shelf)
    const move = partMove(shelf, shelf.find((b) => b.id === 'fox2')!, 'sleep', 'pile', sleep, DAY)
    expect(move.kind).toBe('update')
    if (move.kind !== 'update') return
    const after = shelf.map((b) => ({ ...b, ...Object.fromEntries(move.patches)[b.id] }))
    expect(sleepShelfIds(after).size).toBe(0)
    expect(pileBooks(after).map((b) => b.id).sort()).toEqual(['fox2', 'fox3', 'p0', 'p1', 'p2'])
    expect(after.find((b) => b.id === 'fox1')!.status).toBe('read')
    expect(move.line).toBe('2 books on your pile: 5 / 15')
  })

  it('onto Someday: every waiting book goes to Someday', async () => {
    const { seriesGroups } = await import('./series')
    const { markSleepSeries } = await import('./sleepSeries')
    const list = foxes()
    const key = seriesGroups(list).get('fox1')!.key
    const patches = markSleepSeries(list, key, true)
    const shelf = list.map((b) => ({ ...b, ...patches.get(b.id) }))
    const move = partMove(shelf, shelf[1], 'sleep', 'someday', sleepShelfIds(shelf), DAY)
    if (move.kind !== 'update') throw new Error(move.kind)
    const after = shelf.map((b) => ({ ...b, ...Object.fromEntries(move.patches)[b.id] }))
    expect(after.filter(isSomeday).map((b) => b.id)).toEqual(['fox2', 'fox3'])
    expect(move.line).toBe('Moved 2 books to Someday')
  })

  it('snaps back when the series does not fit on the pile (no swap for a series)', async () => {
    const { seriesGroups } = await import('./series')
    const { markSleepSeries } = await import('./sleepSeries')
    const list = foxes()
    const key = seriesGroups(list).get('fox1')!.key
    const patches = markSleepSeries(list, key, true)
    const shelf = [...pileOf(14), ...list.map((b) => ({ ...b, ...patches.get(b.id) }))]
    const move = partMove(shelf, shelf.find((b) => b.id === 'fox2')!, 'sleep', 'pile', sleepShelfIds(shelf), DAY)
    expect(move).toEqual({ kind: 'refuse', line: 'This sleep series has 2 books waiting and your pile has room for 1. Make room first.' })
  })
})

describe('a bookcase in parts (T-0259 layout)', () => {
  const plain = (id: string) => book(id, { title: `Book ${id}` })
  it('starts each part on a shelf of its own', () => {
    const shelf = ['a', 'b', 'c', 'd', 'e'].map(plain)
    const layout = computeLayout(shelf, { innerWidth: 1.6, minRows: 1 }, undefined, [], null, [['a', 'b'], ['c'], ['d', 'e']])
    expect(layout.parts).toEqual([
      { from: 0, to: 0 },
      { from: 1, to: 1 },
      { from: 2, to: layout.rows - 1 },
    ])
    expect(['a', 'b', 'c', 'd', 'e'].map((id) => layout.slots.get(id)!.row)).toEqual([0, 0, 1, 2, 2])
  })

  it('gives an empty pile and an empty Someday one empty shelf each', () => {
    const shelf = ['s1', 's2'].map(plain)
    const layout = computeLayout(shelf, { innerWidth: 1.6, minRows: 1 }, undefined, [], null, [[], ['s1', 's2'], []])
    expect(layout.parts).toEqual([
      { from: 0, to: 0 },
      { from: 1, to: 1 },
      { from: 2, to: 2 },
    ])
    expect(layout.slots.get('s1')!.row).toBe(1)
    expect(layout.rows).toBe(3)
  })

  it('packs exactly as before without parts', () => {
    const shelf = ['a', 'b', 'c'].map(plain)
    const before = computeLayout(shelf, { innerWidth: 1.6, minRows: 1 }, undefined, [])
    expect(before.parts).toBeUndefined()
    expect(shelf.map((b) => before.slots.get(b.id)!.row)).toEqual([0, 0, 0])
  })
})

describe('the demo for To read (T-0259)', () => {
  it('has sleep reads waiting, and &pile=full fills the pile to the cap', async () => {
    const { demoShelf, fillDemoPile } = await import('./devDemo')
    const shelf = demoShelf(DAY)
    const sleep = sleepShelfIds(shelf)
    expect(splitToRead(shelf, sleep).sleep.map((b) => b.title)).toEqual(['Bedtime Fox 4', 'Bedtime Fox 5'])
    const full = fillDemoPile(shelf, DAY)
    expect(pileBooks(full).length).toBe(PILE_CAP)
    expect(splitToRead(full, sleepShelfIds(full)).someday.length).toBeGreaterThan(0)
  })
})
