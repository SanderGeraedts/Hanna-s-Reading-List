import { describe, expect, it } from 'vitest'
import {
  MAX_ON_SHELF,
  STORAGE_KEY,
  cleanPlacements,
  kindOfKey,
  loadPlacements,
  lockedThings,
  onShelf,
  ownedPlacements,
  ownedThings,
  placeThing,
  removeThing,
  savePlacements,
  thingKey,
} from './roomThings'
import type { Placements, ThingKind } from './roomThings'

const none = { booksRead: 0, seriesFinished: 0, reread: 0 }

/** A Storage on a plain map, like the browser's localStorage. */
function memory(): Storage {
  const m = new Map<string, string>()
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, String(v)),
    removeItem: (k) => void m.delete(k),
    clear: () => m.clear(),
    key: (i) => [...m.keys()][i] ?? null,
    get length() {
      return m.size
    },
  }
}

describe('her own things (T-0227 part 3)', () => {
  it('the starter set is hers from the start; the rest unlock by reading', () => {
    expect(ownedThings(none).map((t) => t.kind)).toEqual(['thing-plant', 'thing-candle', 'thing-bookends', 'thing-photo', 'thing-mug'])
    expect(lockedThings(none)).toHaveLength(4)
    const kinds = ownedThings({ booksRead: 12, seriesFinished: 1, reread: 1 }).map((t) => t.kind)
    expect(kinds).toContain('thing-lantern')
    expect(kinds).toContain('thing-teapot')
    expect(kinds).toContain('thing-fox')
    expect(kinds).not.toContain('thing-starlamp')
    expect(ownedThings({ booksRead: 50, seriesFinished: 0, reread: 0 }).map((t) => t.kind)).toContain('thing-starlamp')
  })

  it('keys never clash with a treasure and read back', () => {
    expect(thingKey('thing-candle')).toBe('mine:thing-candle')
    expect(kindOfKey('mine:thing-candle')).toBe('thing-candle')
    expect(kindOfKey('keepsake:b1')).toBeUndefined()
    expect(kindOfKey('mine:thing-sofa')).toBeUndefined()
  })
})

describe('placing them', () => {
  it('a candle on a shelf', () => {
    const p = placeThing([], 'thing-candle', { book: 'b1' })
    expect(onShelf(p)).toEqual([{ kind: 'thing-candle', key: 'mine:thing-candle', bookIds: ['b1'] }])
  })

  it('moving a thing takes it from where it was', () => {
    let p = placeThing([], 'thing-mug', { book: 'b1' })
    p = placeThing(p, 'thing-mug', { book: 'b2' })
    expect(onShelf(p)).toEqual([{ kind: 'thing-mug', key: 'mine:thing-mug', bookIds: ['b2'] }])
  })

  it('two by one book, and at most six on the bookcase', () => {
    let p: Placements = []
    p = placeThing(p, 'thing-plant', { book: 'b1' })
    p = placeThing(p, 'thing-candle', { book: 'b1' })
    p = placeThing(p, 'thing-photo', { book: 'b1' })
    expect(onShelf(p).map((t) => t.kind)).toEqual(['thing-candle', 'thing-photo'])
    const all: ThingKind[] = ['thing-plant', 'thing-candle', 'thing-bookends', 'thing-photo', 'thing-mug', 'thing-lantern', 'thing-teapot']
    p = []
    all.forEach((k, i) => (p = placeThing(p, k, { book: `b${i}` })))
    expect(onShelf(p)).toHaveLength(MAX_ON_SHELF)
    expect(onShelf(p).map((t) => t.kind)).not.toContain('thing-plant')
  })

  it('back into the collection, and only the things she has', () => {
    let p = placeThing([], 'thing-starlamp', { book: 'b1' })
    p = placeThing(p, 'thing-plant', { book: 'b2' })
    expect(ownedPlacements(p, ownedThings(none)).map(([k]) => k)).toEqual(['thing-plant'])
    expect(removeThing(p, 'thing-plant').map(([k]) => k)).toEqual(['thing-starlamp'])
  })

  it('cleans what it reads: unknown things, broken entries and the old room spots go quietly', () => {
    expect(
      cleanPlacements([['thing-plant', { book: 'b1' }], ['thing-sofa', { book: 'b1' }], ['thing-mug', { spot: 'seat' }], ['thing-fox', { spot: 'floor' }], 'x', ['thing-candle', { book: '' }]]),
    ).toEqual([['thing-plant', { book: 'b1' }]])
    expect(cleanPlacements(null)).toEqual([])
  })
})

describe('saved on this device only', () => {
  it('a plant saved on the old window seat is ignored; the candle on the shelf still loads', () => {
    const s = memory()
    s.setItem(STORAGE_KEY, JSON.stringify({ v: 1, p: [['thing-plant', { spot: 'seat' }], ['thing-candle', { book: 'b1' }]] }))
    expect(loadPlacements(s)).toEqual([['thing-candle', { book: 'b1' }]])
  })
  it('stays after a reload (written and read back from localStorage)', () => {
    const s = memory()
    let p = placeThing([], 'thing-candle', { book: 'b1' })
    p = placeThing(p, 'thing-plant', { book: 'b2' })
    savePlacements(p, s)
    expect(JSON.parse(s.getItem(STORAGE_KEY)!).v).toBe(1)
    expect(loadPlacements(s)).toEqual(p)
  })
  it('nothing, something broken or another version reads as nothing', () => {
    const s = memory()
    expect(loadPlacements(s)).toEqual([])
    s.setItem(STORAGE_KEY, '{not json')
    expect(loadPlacements(s)).toEqual([])
    s.setItem(STORAGE_KEY, JSON.stringify({ v: 2, p: [['thing-plant', { book: 'b1' }]] }))
    expect(loadPlacements(s)).toEqual([])
  })
  it('an empty shelf clears the key; a blocked storage is quiet', () => {
    const s = memory()
    savePlacements(placeThing([], 'thing-mug', { book: 'b1' }), s)
    savePlacements([], s)
    expect(s.getItem(STORAGE_KEY)).toBeNull()
    const blocked = { setItem: () => { throw new Error('full') }, removeItem: () => { throw new Error('no') } }
    expect(() => savePlacements(placeThing([], 'thing-mug', { book: 'b1' }), blocked)).not.toThrow()
  })
})
