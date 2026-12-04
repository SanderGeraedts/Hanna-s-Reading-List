import { describe, expect, it, vi } from 'vitest'
import type { Book } from '../library'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const { BLACK_CHANCE, LILAC_CHANCE, SHEEP_SHOWN, allSheep, flockLine, jumpLine, nightLuck, rareAlbum, sheepJumps, sheepKind, shownSheep, yearFlock } = await import('./sheep')
const { addDays } = await import('../creatures/days')

/** Counting sheep (TODO LIST part 11): one sheep per sleep-read night, some of them rare. */

const TODAY = '2026-12-03'
const book = (id: string, extra: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: ['Someone'],
  color: '#888888',
  status: 'reading',
  addedAt: 1,
  ...extra,
})
/** a sleep read listened to on these days */
const sleepRead = (id: string, days: string[], extra: Partial<Book> = {}) =>
  book(id, { sleepRead: true, readingLog: Object.fromEntries(days.map((d) => [d, 0.1])), ...extra })

describe('one sheep per sleep-read night', () => {
  it('counts each night once, only that year, and never a night still to come', () => {
    const books = [
      sleepRead('a', ['2026-03-01', '2026-03-02', '2025-12-31']),
      sleepRead('b', ['2026-03-02', '2026-12-10']),
      // a day read, not a sleep read: no sheep
      book('c', { readingLog: { '2026-04-01': 0.5 } }),
      // a wish is not on the shelf
      sleepRead('d', ['2026-05-05'], { wish: true }),
    ]
    const flock = yearFlock(books, 2026, TODAY)
    expect(flock.sheep.map((s) => s.day)).toEqual(['2026-03-01', '2026-03-02'])
    expect(yearFlock(books, 2025, TODAY).sheep.map((s) => s.day)).toEqual(['2025-12-31'])
    expect(yearFlock([], 2026, TODAY).sheep).toEqual([])
  })

  it('says how many sheep the flock has', () => {
    expect(flockLine(yearFlock([sleepRead('a', ['2026-03-01', '2026-03-05'])], 2026, TODAY))).toBe(
      '2 sheep in the 2026 flock: one for every night with a sleep read.',
    )
    expect(flockLine(yearFlock([], 2026, TODAY))).toMatch(/No sheep/)
  })
})

describe('rare sheep', () => {
  it('puts a sheep in pyjamas on the 7th night in a row, and the 14th', () => {
    const days = Array.from({ length: 15 }, (_, i) => addDays('2026-01-01', i))
    const kinds = allSheep([sleepRead('a', days)], TODAY).map((s) => s.kind)
    expect(kinds[6]).toBe('pyjamas')
    expect(kinds[13]).toBe('pyjamas')
    expect(kinds.filter((k) => k === 'pyjamas')).toHaveLength(2)
  })

  it('starts the week again after a night off', () => {
    const days = [...Array.from({ length: 6 }, (_, i) => addDays('2026-01-01', i)), ...Array.from({ length: 6 }, (_, i) => addDays('2026-01-08', i))]
    expect(allSheep([sleepRead('a', days)], TODAY).some((s) => s.kind === 'pyjamas')).toBe(false)
  })

  it('makes the sheep starry on a night she finished a sleep read', () => {
    const books = [sleepRead('a', ['2026-02-10'], { status: 'read', finished: ['2026-02-11'] })]
    const flock = yearFlock(books, 2026, TODAY)
    expect(flock.sheep.map((s) => [s.day, s.kind === 'starry'])).toEqual([
      ['2026-02-10', flock.sheep[0].kind === 'starry'],
      ['2026-02-11', true],
    ])
    expect(sheepKind('2026-02-11', 1, true)).toBe('starry')
  })

  it('is the same sheep for the same night on every device', () => {
    for (const day of ['2026-01-01', '2026-06-15', '2026-12-03']) expect(sheepKind(day, 1, false)).toBe(sheepKind(day, 1, false))
  })

  it('has black sheep rarely and lilac ones now and then', () => {
    const days = Array.from({ length: 3000 }, (_, i) => addDays('2020-01-01', i))
    const kinds = days.map((d) => sheepKind(d, 1, false))
    const share = (k: string) => kinds.filter((x) => x === k).length / kinds.length
    expect(share('black')).toBeGreaterThan(BLACK_CHANCE / 2)
    expect(share('black')).toBeLessThan(BLACK_CHANCE * 2)
    expect(share('lilac')).toBeGreaterThan(LILAC_CHANCE / 2)
    expect(share('lilac')).toBeLessThan(LILAC_CHANCE * 2)
    expect(share('white')).toBeGreaterThan(0.7)
    for (const d of days.slice(0, 50)) {
      const n = nightLuck(d)
      expect(n).toBeGreaterThanOrEqual(0)
      expect(n).toBeLessThan(1)
    }
  })

  it('keeps an album of each rare kind with its count and first night', () => {
    const days = Array.from({ length: 7 }, (_, i) => addDays('2026-01-01', i))
    const album = rareAlbum(yearFlock([sleepRead('a', days)], 2026, TODAY))
    expect(album.map((a) => a.kind)).toEqual(['lilac', 'starry', 'black', 'pyjamas'])
    expect(album.find((a) => a.kind === 'pyjamas')).toEqual({ kind: 'pyjamas', count: 1, first: '2026-01-07' })
    expect(album.find((a) => a.kind === 'starry')).toEqual({ kind: 'starry', count: 0 })
  })
})

describe('the hill and the jump', () => {
  const many = yearFlock([sleepRead('a', Array.from({ length: 40 }, (_, i) => addDays('2026-01-01', i * 2)))], 2026, TODAY)

  it(`draws at most ${SHEEP_SHOWN} sheep, the newest always, with a count of the rest`, () => {
    const { shown, more } = shownSheep(many)
    expect(shown).toHaveLength(SHEEP_SHOWN)
    expect(more).toBe(40 - SHEEP_SHOWN)
    expect(shown.at(-1)).toEqual(many.sheep.at(-1))
    // the rare ones are kept before plain ones
    const rareShown = shown.filter((s) => s.kind !== 'white').length
    const newestRare = many.sheep.at(-1)!.kind !== 'white'
    expect(rareShown).toBe(newestRare ? Math.min(SHEEP_SHOWN, many.rare.length) : Math.min(SHEEP_SHOWN - 1, many.rare.length))
    const few = yearFlock([sleepRead('a', ['2026-01-01'])], 2026, TODAY)
    expect(shownSheep(few)).toEqual({ shown: few.sheep, more: 0 })
  })

  it('jumps the day after its night, once per device, and not for a night long ago', () => {
    const flock = yearFlock([sleepRead('a', ['2026-12-01', '2026-12-02'])], 2026, TODAY)
    expect(sheepJumps(flock, TODAY, null)).toBe(true)
    expect(sheepJumps(flock, TODAY, '2026-12-02')).toBe(false)
    expect(sheepJumps(flock, TODAY, '2026-12-01')).toBe(true)
    // tonight's sheep waits for tomorrow
    expect(sheepJumps(yearFlock([sleepRead('a', [TODAY])], 2026, TODAY), TODAY, null)).toBe(false)
    expect(sheepJumps(yearFlock([sleepRead('a', ['2026-10-01'])], 2026, TODAY), TODAY, null)).toBe(false)
    expect(sheepJumps(yearFlock([], 2026, TODAY), TODAY, null)).toBe(false)
    expect(jumpLine({ day: '2026-12-02', kind: 'white' }, TODAY)).toBe("A new sheep jumped the fence for last night's sleep read.")
    expect(jumpLine({ day: '2026-11-30', kind: 'lilac' }, TODAY)).toBe('A new lilac sheep jumped the fence for your sleep read on 30 November.')
  })
})

describe('sheep names (Night page, 4 Dec 2026)', () => {
  it('calls a white sheep "Sheep of <date>" and gives a rare one a fixed made-up name', async () => {
    const { sheepName, RARE_SHEEP_NAMES } = await import('./sheep')
    expect(sheepName({ day: '2026-12-02', kind: 'white' })).toBe('Sheep of 2 Dec')
    const a = sheepName({ day: '2026-11-20', kind: 'lilac' })
    expect(RARE_SHEEP_NAMES).toContain(a)
    // the same night always gets the same name, whatever its kind is drawn as
    expect(sheepName({ day: '2026-11-20', kind: 'starry' })).toBe(a)
    const names = new Set(Array.from({ length: 30 }, (_, i) => sheepName({ day: `2026-01-${String(i + 1).padStart(2, '0')}`, kind: 'black' })))
    expect(names.size).toBeGreaterThan(5)
  })
})

describe('the Night page’s hill (4 Dec 2026)', () => {
  it('shows the newest sheep as they came, mostly white, and the rest as "+M"', async () => {
    const { newestSheep, sheepKind, fullDay } = await import('./sheep')
    const days = Array.from({ length: 120 }, (_, i) => new Date(Date.UTC(2026, 0, 1 + i * 2)).toISOString().slice(0, 10))
    const flock = { year: 2026, sheep: days.map((day) => ({ day, kind: sheepKind(day, 1, false) })), rare: [] }
    const { shown, more } = newestSheep(flock, 16)
    expect(shown).toEqual(flock.sheep.slice(-16))
    expect(more).toBe(104)
    expect(flock.sheep.filter((s) => s.kind === 'white').length / flock.sheep.length).toBeGreaterThan(0.75)
    expect(fullDay('2026-12-04')).toBe('4 Dec 2026')
  })
})
