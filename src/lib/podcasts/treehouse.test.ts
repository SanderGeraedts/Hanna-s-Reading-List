import { describe, expect, it } from 'vitest'
import { MAX_EARNED, PIECES, PIECES_PER_TREEHOUSE, animalFor, cleanTreehouse, earnPiece, forestOf, treeLine, treePop } from './treehouse'
import type { Treehouse } from './treehouse'
import { withPodcasts } from './sheet'
import { cleanExtras, extrasEntry, extrasOf } from '../extras'

const DAY = '2026-12-06'
const addMany = (t: Treehouse | undefined, n: number, day = DAY) => {
  for (let i = 0; i < n; i++) t = earnPiece(t, { add: `e${i.toString(36)}` }, day)
  return t
}

describe('the podcast treehouse', () => {
  it('has 20 pieces, each once', () => {
    expect(PIECES).toHaveLength(20)
    expect(new Set(PIECES.map((p) => p.id)).size).toBe(20)
  })

  it('starts as a bare tree', () => {
    const f = forestOf(undefined)
    expect(f).toEqual({ pieces: 0, index: 0, done: [], total: 0 })
    expect(treeLine(f)).toBe('A bare tree, waiting for its first plank')
  })

  it('adds a piece per heard episode, and an un-tick takes it back', () => {
    let t = earnPiece(undefined, { add: 'abc' }, DAY)
    expect(t).toEqual({ n: 1, k: ['abc'] })
    t = earnPiece(t, { add: 'def' }, DAY)
    expect(forestOf(t).pieces).toBe(2)
    t = earnPiece(t, { take: 'abc' }, DAY)
    expect(t).toEqual({ n: 1, k: ['def'] })
    t = earnPiece(t, { take: 'def' }, DAY)
    expect(t).toBeUndefined()
  })

  it('an un-tick of an episode that earned nothing takes nothing', () => {
    const t = earnPiece(undefined, { add: 'abc' }, DAY)
    expect(earnPiece(t, { take: 'old' }, DAY)).toEqual(t)
    expect(earnPiece(undefined, { take: 'old' }, DAY)).toBeUndefined()
  })

  it('finishes a treehouse after 20 pieces: an animal moves in, with the day', () => {
    const t = addMany(undefined, PIECES_PER_TREEHOUSE)
    const f = forestOf(t)
    expect(f.pieces).toBe(0)
    expect(f.index).toBe(1)
    expect(f.done).toEqual([{ index: 0, day: DAY, animal: animalFor(0) }])
    expect(treeLine(f)).toBe('Treehouse 2: a new tree, waiting for its first plank')
  })

  it('taking back the finishing piece un-finishes the treehouse', () => {
    const t = earnPiece(addMany(undefined, PIECES_PER_TREEHOUSE - 1), { add: 'last' }, DAY)
    expect(forestOf(t).done).toHaveLength(1)
    const back = earnPiece(t, { take: 'last' }, DAY)
    expect(forestOf(back).done).toHaveLength(0)
    expect(back?.f).toBeUndefined()
    expect(forestOf(back).pieces).toBe(19)
  })

  it('remembers only the latest earned marks, and stays small', () => {
    const t = addMany(undefined, 200)
    expect(t!.k).toHaveLength(MAX_EARNED)
    expect(forestOf(t).done).toHaveLength(10)
    expect(JSON.stringify(t).length).toBeLessThan(800)
  })

  it('cleans what is saved', () => {
    expect(cleanTreehouse(null)).toBeUndefined()
    expect(cleanTreehouse({ n: 0 })).toBeUndefined()
    expect(cleanTreehouse({ n: 3.5 })).toBeUndefined()
    expect(cleanTreehouse({ n: 5, k: ['ok', 'NOT OK', 7], f: ['2026-12-01'] })).toEqual({ n: 5, k: ['ok'] })
    expect(cleanTreehouse({ n: 41, f: ['x', '2026-12-01', '2026-12-09', '2026-12-20'] })).toEqual({ n: 41, f: ['2026-12-09', '2026-12-20'] })
  })

  it('pops the newest piece in once, or says hello when one was finished', () => {
    expect(treePop(undefined, forestOf({ n: 3 }))).toEqual({ movedIn: false, seen: 3 })
    expect(treePop(2, forestOf({ n: 3 }))).toEqual({ piece: 2, movedIn: false, seen: 3 })
    expect(treePop(19, forestOf({ n: 20 }))).toEqual({ movedIn: true, seen: 20 })
    expect(treePop(5, forestOf({ n: 4 }))).toEqual({ movedIn: false, seen: 4 })
  })
})

describe('the treehouse with her podcasts', () => {
  it('only a change that earned something touches the treehouse', () => {
    const same = withPodcasts({}, (l) => l)
    expect(same.treehouse).toBeUndefined()
    const once = withPodcasts({}, (l) => l, { add: 'abc' }, DAY)
    expect(once.treehouse).toEqual({ n: 1, k: ['abc'] })
    const back = withPodcasts(once, (l) => l, { take: 'abc' }, DAY)
    expect(back.treehouse).toBeUndefined()
  })

  it('rides in the extras entry and comes back the same', () => {
    const x = { treehouse: { n: 22, k: ['abc'], f: [DAY] } }
    const entry = extrasEntry(x, 2026)
    expect(extrasOf([entry as never])).toEqual(x)
    expect(cleanExtras(JSON.parse(JSON.stringify(entry)), 2026)).toEqual(x)
  })
})
