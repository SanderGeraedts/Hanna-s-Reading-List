import { describe, expect, it } from 'vitest'
import { mergeExtras, mergeLists, sameList } from './ownMerge'
import type { Ctx } from './ownMerge'
import { extrasEntry } from './extras'
import type { Extras } from './extras'
import type { OwnChallenge } from './ownChallenges'
import { practised, setPractised } from './practice'
import { dartsDays, setDartsDay } from './darts/store'
import { addListen, minutesByDay } from './podcasts/listening'
import { earnPiece } from './podcasts/treehouse'

/** Two devices' settings put together (T-0297). */

function merge(base: Extras, here: Extras, there: Extras, prefer: Ctx['prefer'] = 'here') {
  let clashes = 0
  const x = mergeExtras(base, here, there, { prefer, clash: () => clashes++ })
  return { x, clashes }
}
const c = (id: string, more: Partial<OwnChallenge> = {}): OwnChallenge => ({ id, name: id, target: 5, year: 2026, rule: 'any', ...more })

describe('one setting changed here, another there', () => {
  it('darts: a nickname, the look, darts days and board squares each stay', () => {
    const base = { darts: setDartsDay({ n: 'Q', b: { 2026: '0'.repeat(21) } }, '2026-12-30', true, '2026-12-29') }
    const here = { darts: { ...setDartsDay(base.darts, '2026-12-30', false, '2026-12-29'), n: 'Reader', b: { 2026: '1' + '0'.repeat(20) } } }
    const there = { darts: { ...setDartsDay(base.darts, '2026-12-31', true, '2026-12-29'), l: 1 as const, b: { 2026: '0'.repeat(20) + '2' } } }
    const { x, clashes } = merge(base, here, there)
    expect(x.darts).toMatchObject({ n: 'Reader', l: 1, b: { 2026: '1' + '0'.repeat(19) + '2' } })
    expect([...dartsDays(x.darts)]).toEqual(['2026-12-31'])
    expect(clashes).toBe(0)
  })

  it('a setting taken away on one side is gone', () => {
    const base: Extras = { darts: { n: 'Q', l: 1 }, dog: { n: 'B', m: 1 }, treatEvery: 5, treatsFrom: 1_760_000_000_000 }
    expect(merge(base, { ...base, darts: { n: 'Q' } }, base).x).toEqual({ ...base, darts: { n: 'Q' } })
    expect(merge(base, base, { darts: base.darts, dog: { n: 'B' } }).x).toEqual({ darts: base.darts, dog: { n: 'B' } })
  })

  it('her dog: the companion from here, a new outfit and the friendship from there, the walk with its route', () => {
    const base: Extras = { dog: { n: 'B', m: 1, p: 10, r: 'a', w: 500, s: '2026-12-20', f: 'c' } }
    const { x, clashes } = merge(base, { dog: { ...base.dog, m: undefined, p: 11 } }, { dog: { ...base.dog, p: 14, r: 'b', w: 20, s: '2026-12-28', f: 'ca' } })
    expect(x.dog).toEqual({ n: 'B', p: 14, r: 'b', w: 20, s: '2026-12-28', f: 'ca' })
    expect(clashes).toBe(0)
  })

  it('holiday: the goal from here, a packed book from each', () => {
    const h = { f: '2099-07-01', t: '2099-07-09', p: ['a', 'b'] }
    const { x, clashes } = merge({ holiday: h }, { holiday: { ...h, g: 4, p: ['a', 'b', 'mine'] } }, { holiday: { ...h, p: ['b', 'theirs'], w: ['2025-07-01'] } })
    expect(x.holiday).toEqual({ f: h.f, t: h.t, g: 4, p: ['b', 'theirs', 'mine'], w: ['2025-07-01'] })
    expect(clashes).toBe(0)
  })

  it('treats, goals, awards and podcasts each go one by one', () => {
    const t = (id: string, had?: number) => ({ id, text: id, on: 'series' as const, ...(had && { had }) })
    const base: Extras = { treats: [t('a'), t('b')], goals: { p: { 2026: 5000 }, m: { k: 'b', n: 3 } }, awards: { 2026: { n: { best: ['x'] } } }, podcasts: [{ i: 'p12345', n: 'Pod', c: 3 }] }
    const here: Extras = { ...base, treats: [t('a', 1), t('b'), t('c')], goals: { ...base.goals, pile: { 2026: 4 } }, awards: { 2026: { n: { best: ['x', 'y'] } } }, podcasts: [{ i: 'p12345', n: 'Pod', c: 4 }] }
    const there: Extras = { ...base, treats: [t('a'), t('d')], goals: { ...base.goals, m: { k: 'p', n: 900 } }, awards: { 2026: { n: { best: ['x', 'z'] }, w: { cover: 'q' } } }, podcasts: [{ i: 'p12345', n: 'Pod', c: 6 }] }
    const { x, clashes } = merge(base, here, there)
    expect(x.treats).toEqual([t('a', 1), t('d'), t('c')])
    expect(x.goals).toEqual({ p: { 2026: 5000 }, m: { k: 'p', n: 900 }, pile: { 2026: 4 } })
    expect(x.awards).toEqual({ 2026: { n: { best: ['x', 'z', 'y'] }, w: { cover: 'q' } } })
    expect(x.podcasts?.[0].c).toBe(7)
    expect(clashes).toBe(0)
  })

  it('practice day by day, also an untick', () => {
    const base = { practice: setPractised(undefined, '2026-12-01', true) }
    const { x } = merge(base, { practice: setPractised(base.practice, '2026-12-01', false) }, { practice: setPractised(base.practice, '2026-12-02', true) })
    expect(practised(x.practice, '2026-12-01')).toBe(false)
    expect(practised(x.practice, '2026-12-02')).toBe(true)
  })

  it('podcast minutes and treehouse pieces from both count, and a save that arrived already counts once', () => {
    const add = (x: Extras, mark: string, day: string): Extras => ({ listen: addListen(x.listen, mark, 30, day), treehouse: earnPiece(x.treehouse, { add: mark }, day) })
    const base = add({}, 'aa', '2026-12-20')
    const here = add(base, 'bb', '2026-12-21')
    const there = add(base, 'cc', '2026-12-21')
    const { x } = merge(base, here, there)
    expect(minutesByDay(x.listen)).toEqual({ '2026-12-20': 30, '2026-12-21': 60 })
    expect(x.treehouse).toEqual({ n: 3, k: ['aa', 'cc', 'bb'] })
    const later = add(here, 'dd', '2026-12-22')
    expect(merge(base, here, later).x).toEqual(later)
  })
})

describe('the same thing changed on both', () => {
  it('this device wins and it is said; a device that never saw the account gives way', () => {
    const base: Extras = { darts: { n: 'Q' } }
    expect(merge(base, { darts: { n: 'Here' } }, { darts: { n: 'There' } })).toEqual({ x: { darts: { n: 'Here' } }, clashes: 1 })
    expect(merge({}, { darts: { n: 'Here' } }, { darts: { n: 'There' } }, 'there')).toEqual({ x: { darts: { n: 'There' } }, clashes: 1 })
    expect(merge(base, { darts: { n: 'Same' } }, { darts: { n: 'Same' } }).clashes).toBe(0)
  })

  it('a holiday taken away on one side and changed on the other is kept', () => {
    const h = { f: '2099-07-01', t: '2099-07-09' }
    expect(merge({ holiday: h }, {}, { holiday: { ...h, g: 3 } })).toEqual({ x: { holiday: { ...h, g: 3 } }, clashes: 1 })
    expect(merge({ holiday: h }, {}, { holiday: h })).toEqual({ x: {}, clashes: 0 })
    expect(merge({}, { holiday: h }, {})).toEqual({ x: { holiday: h }, clashes: 0 })
  })
})

describe('whole lists', () => {
  it('a name from one and a month pick from the other; what it counts stays together', () => {
    const base = c('m', { kind: 'monthly', target: 12, months: { '01': 'a' } })
    const m = mergeLists([base], [{ ...base, name: 'Mine' }], [{ ...base, months: { '01': 'a', '02': 'b' } }], {}, 2026)
    expect(m.list).toEqual([{ ...base, name: 'Mine', months: { '01': 'a', '02': 'b' } }])
    expect(m.clash).toBe(false)
    const r = mergeLists([c('x')], [c('x', { rule: 'genre', value: 'Fantasy' })], [c('x', { target: 9 })], {}, 2026)
    expect(r.list).toEqual([c('x', { rule: 'genre', value: 'Fantasy' })])
    expect(r.clash).toBe(true)
  })

  it('a full list without room for the extras never reads as "extras deleted"', () => {
    const many = Array.from({ length: 50 }, (_, i) => c(`c${i}`))
    const x: Extras = { darts: { n: 'Q' } }
    const m = mergeLists([extrasEntry(x, 2026), ...many.slice(0, 49)], [extrasEntry(x, 2026), ...many.slice(0, 49)], many, x, 2026)
    expect(m.extras).toEqual(x)
  })

  it('more monthly challenges or treats than are kept: full, not cut off', () => {
    const monthly = (p: string, n: number) => Array.from({ length: n }, (_, i) => c(`${p}${i}`, { kind: 'monthly', target: 12, months: {} }))
    expect(mergeLists([], monthly('a', 6), monthly('b', 5), {}, 2026).full).toBe(true)
    expect(mergeLists([], monthly('a', 5), monthly('b', 5), {}, 2026).full).toBe(false)
    const treats = (p: string): OwnChallenge[] => [extrasEntry({ treats: Array.from({ length: 6 }, (_, i) => ({ id: `${p}${i}`, text: 'x', on: 'series' as const })) }, 2026)]
    expect(mergeLists([], treats('a'), treats('b'), {}, 2026).full).toBe(true)
  })

  it('the year in the extras entry is no change', () => {
    expect(sameList([extrasEntry({ attic: 1 }, 2026)], [extrasEntry({ attic: 1 }, 2027)])).toBe(true)
  })
})
