import { describe, expect, it } from 'vitest'
import type { ReplayEvent } from './replay'
import { replayEvents, replayOrder } from './replay'
import { replayDemo } from './replayDemo'
import { CASE, MOTION, PACE, dayAt, highlightAt, layoutCase, paceReplay, planReplay, poseAt, shelvesAfterSteps } from './replayPlan'

const ev = (day: string, kind: 'got' | 'finished', id: string, extra: Partial<ReplayEvent> = {}): ReplayEvent => ({ day, kind, id, highlights: [], ...extra })
const thin = () => 0.03

describe('paceReplay', () => {
  it('plays a full demo year in about a minute and the year so far (15 July) in 25 to 35 s', () => {
    const { books } = replayDemo('year')
    const year = paceReplay(replayEvents(books, 2027, '2027-12-31'), '2027-01-01', '2027-12-31')
    expect(year.total).toBeGreaterThan(55)
    expect(year.total).toBeLessThan(65)
    expect(year.days).toHaveLength(365)
    const mid = paceReplay(replayEvents(books, 2027, '2027-07-15'), '2027-01-01', '2027-07-15')
    expect(mid.total).toBeGreaterThan(25)
    expect(mid.total).toBeLessThan(35)
    expect(mid.days.at(-1)!.day).toBe('2027-07-15')
  })

  it('makes a busy day visibly slower than a quiet one', () => {
    const { books } = replayDemo('mid')
    const p = paceReplay(replayEvents(books, 2027, '2027-07-15'), '2027-01-01', '2027-07-15')
    const len = (day: string) => {
      const d = p.days.find((x) => x.day === day)!
      return d.end - d.start
    }
    expect(len('2027-06-05')).toBeGreaterThan(len('2027-06-06') * 10)
  })

  it('lasts at least 6 s, even on the second day of the year', () => {
    expect(paceReplay([ev('2027-01-01', 'got', 'a')], '2027-01-01', '2027-01-02').total).toBeGreaterThanOrEqual(PACE.least - 1e-9)
  })

  it('holds the ticker on a highlight for its pause', () => {
    const p = paceReplay([ev('2027-01-03', 'finished', 'a', { highlights: [{ kind: 'first', text: 'First book of 2027', spoken: 'First book of 2027' }] })], '2027-01-01', '2027-12-31')
    const s = p.steps[0]
    const mid = (s.highlights[0].start + s.highlights[0].end) / 2
    expect(dayAt(p, mid)).toBe('2027-01-03')
    expect(highlightAt(p, mid)?.highlight.text).toBe('First book of 2027')
    expect(highlightAt(p, s.start)).toBeNull()
    expect(dayAt(p, p.total + 1)).toBe('2027-12-31')
  })
})

describe('the little bookcase', () => {
  it('keeps finished books on top and unread ones below, each in order', () => {
    const order = new Map([['a', 0], ['b', 1], ['c', 2]])
    const shelves = shelvesAfterSteps([ev('d1', 'got', 'c'), ev('d1', 'got', 'a'), ev('d2', 'got', 'b'), ev('d3', 'finished', 'c'), ev('d4', 'finished', 'z')], order)
    expect(shelves[2]).toEqual({ top: [], bottom: ['a', 'b', 'c'] })
    expect(shelves[3]).toEqual({ top: ['c'], bottom: ['a', 'b'] })
    expect(shelves[4]).toEqual({ top: ['c', 'z'], bottom: ['a', 'b'] })
  })

  it('adds a row when a part is full, and the case grows', () => {
    const many = Array.from({ length: 40 }, (_, i) => `b${i}`)
    const one = layoutCase({ top: [], bottom: many.slice(0, 5) }, thin)
    const two = layoutCase({ top: [], bottom: many }, thin)
    expect(one.bottomRows).toBe(1)
    expect(two.bottomRows).toBe(2)
    expect(two.height).toBeGreaterThan(one.height)
    // the top part has its row even when empty, and unread books stand below the divider
    expect(one.topRows).toBe(1)
    expect(one.places.get('b0')!.y).toBeLessThan(-CASE.pitch)
    for (const p of two.places.values()) expect(Math.abs(p.x)).toBeLessThan(CASE.width / 2)
  })
})

describe('poseAt', () => {
  const order = new Map([['a', 0], ['b', 1]])
  const events = [ev('2027-01-02', 'got', 'a'), ev('2027-01-02', 'got', 'b'), ev('2027-01-05', 'finished', 'a')]
  const plan = planReplay(events, '2027-01-01', '2027-12-31', order, thin)
  const fin = plan.pacing.steps[2]
  const inAir = fin.start + (MOTION.lift + MOTION.turn / 2) * fin.speed

  it('lifts a finished book towards the viewer and turns it real in mid-air', () => {
    const a = poseAt(plan, inAir, false).poses.find((p) => p.id === 'a')!
    expect(a.z).toBeGreaterThan(0.1)
    expect(a.real).toBeGreaterThan(0)
    expect(a.real).toBeLessThan(1)
    const done = poseAt(plan, fin.animEnd + 0.01, false).poses.find((p) => p.id === 'a')!
    expect(done).toMatchObject({ z: 0, real: 1, opacity: 1 })
    expect(done.y).toBeGreaterThan(-CASE.pitch - 0.01)
  })

  it('with reduced motion moves nothing through the air: the real one fades in on top as the pale one fades out', () => {
    const { poses } = poseAt(plan, fin.start + (MOTION.fade / 2) * fin.speed, true)
    const a = poses.find((p) => p.id === 'a')!
    const ghost = poses.find((p) => p.id === 'ghost:a')!
    expect(a.z).toBe(0)
    expect(a.turn).toBe(0)
    expect(a.y).toBe(plan.layouts[3].places.get('a')!.y)
    expect(a.opacity).toBeGreaterThan(0)
    expect(a.opacity).toBeLessThan(1)
    expect(ghost.real).toBe(0)
    expect(ghost.y).toBe(plan.layouts[2].places.get('a')!.y)
    for (const p of poses) expect(p.z).toBe(0)
  })

  it('shows nothing before the first event, and the demo year never puts a book outside the case', () => {
    expect(poseAt(plan, 0, false).poses).toEqual([])
    const { books } = replayDemo('year')
    const evs = replayEvents(books, 2027, '2027-12-31')
    const p = planReplay(evs, '2027-01-01', '2027-12-31', replayOrder(books, 'title'), thin)
    for (let t = 0; t < p.pacing.total; t += 0.37) {
      const { poses, height } = poseAt(p, t, false)
      for (const q of poses) {
        expect(Math.abs(q.x)).toBeLessThan(CASE.width / 2 + 0.01)
        expect(q.y).toBeLessThanOrEqual(0.2)
        expect(q.y).toBeGreaterThan(-height - 0.01)
      }
    }
  })
})
