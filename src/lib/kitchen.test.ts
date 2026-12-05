import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import {
  MAX_DECORATED,
  RECIPES,
  addBake,
  bakeKey,
  bakeName,
  bakesToMake,
  bakesToSaveBack,
  cleanBakes,
  decoString,
  isBaked,
  latestBake,
  mergeBakes,
  readDeco,
  recipeBook,
  recipeFor,
  stepsFor,
  unlockedBakes,
} from './kitchen'
import { cleanExtras, extrasEntry } from './extras'

const book = (id: string, finished: string[] = [], extra: Partial<Book> = {}): Book => ({ id, title: `Book ${id}`, authors: ['A'], color: '#336699', status: 'read', addedAt: 0, finished, ...extra })

describe('what unlocks a bake (Hanna, 5 Dec 2026)', () => {
  it('each book finished from 5 December, plus her last three before it', () => {
    const books = [
      book('old1', ['2026-10-01']),
      book('old2', ['2026-11-01']),
      book('old3', ['2026-11-15']),
      book('old4', ['2026-11-30']),
      book('new1', ['2026-12-06']),
      book('none'),
    ]
    expect(unlockedBakes(books).map((u) => u.book.id)).toEqual(['old2', 'old3', 'old4', 'new1'])
  })
  it('a baked book waits no more', () => {
    const books = [book('a', ['2026-12-06']), book('b', ['2026-12-07'])]
    const bakes = addBake(undefined, 'a', [])
    expect(bakesToMake(books, bakes).map((u) => u.book.id)).toEqual(['b'])
    expect(isBaked(bakes, 'a')).toBe(true)
  })
})

describe('the bake', () => {
  it('is named after the book and always the same recipe', () => {
    const b = book('x1', [], { title: 'Little Women' })
    expect(bakeName(b)).toBe(`${recipeFor('x1').name} for Little Women`)
    expect(recipeFor('x1')).toBe(recipeFor('x1'))
    expect(RECIPES.length).toBeGreaterThanOrEqual(10)
  })
  it('has five calm steps, ending in decorating', () => {
    for (const r of RECIPES) {
      const steps = stepsFor(r)
      expect(steps).toHaveLength(5)
      expect(steps[0]).toBe('bowl')
      expect(steps[4]).toBe('decorate')
    }
  })
  it('a decoration packs into three characters a topping', () => {
    const t = [
      { kind: 's' as const, x: 10, y: 63 },
      { kind: 'b' as const, x: 0, y: 32 },
    ]
    expect(decoString(t)).toHaveLength(6)
    expect(readDeco(decoString(t))).toEqual(t)
  })
})

describe('saved with her shelf', () => {
  it('cleans: one entry per book, decorations only on the newest few', () => {
    const many = Array.from({ length: MAX_DECORATED + 3 }, (_, i) => `${bakeKey(`b${i}`)}:s00`)
    const clean = cleanBakes([...many, many[0], 'nonsense'])!
    expect(clean).toHaveLength(MAX_DECORATED + 3)
    expect(clean.filter((e) => e.includes(':'))).toHaveLength(MAX_DECORATED)
  })
  it('two devices: a bake on either counts', () => {
    const a = addBake(undefined, 'a', [{ kind: 'b', x: 5, y: 5 }])
    const b = addBake(addBake(undefined, 'a', []), 'b', [])
    const merged = mergeBakes(a, b)!
    expect(merged).toHaveLength(2)
    expect(merged[0]).toBe(a![0])
    expect(bakesToSaveBack(a, b)).toEqual(merged)
    expect(bakesToSaveBack(merged, a)).toBeUndefined()
  })
  it('her recipe book, newest first, and the latest bake for the village bakery', () => {
    const books = [book('a', ['2026-12-06'], { accent: '#ffcc00' }), book('b', ['2026-12-07'])]
    const bakes = addBake(addBake(undefined, 'a', [{ kind: 'h', x: 30, y: 30 }]), 'b', [])
    expect(recipeBook(bakes, books).map((d) => d.book.id)).toEqual(['b', 'a'])
    const latest = latestBake(bakes, books)!
    expect(latest.book.id).toBe('b')
    expect(latest.colours.main).toBe('#336699')
    expect(latest.toppings.length).toBeGreaterThan(0)
    expect(recipeBook(bakes, books)[1].toppings).toEqual([{ kind: 'h', x: 30, y: 30 }])
    expect(latestBake(undefined, books)).toBeNull()
  })
  it('rides in the extras entry, small', () => {
    const bakes = addBake(undefined, 'a', [{ kind: 's', x: 1, y: 2 }])
    const back = cleanExtras(extrasEntry({ bakes }, 2026) as unknown as Record<string, unknown>, 2026)
    expect(back.bakes).toEqual(bakes)
    expect(bakes![0].length).toBeLessThanOrEqual(7 + 1 + 3)
  })
})
