import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, renderHook } from '@testing-library/react'
import * as THREE from 'three'
import { newTapPlayer, placeUnder, useRoomTap } from './RoomTaps'
import { frameGeometry, swingCurtains } from './CosyExtras'
import { tapAnswer } from '#/lib/roomTaps'
import { lookFrame } from './dog/DogInRoom'

afterEach(cleanup)

const answers = (o: { still?: boolean; change?: boolean } = {}) => {
  const move = vi.fn()
  const still = vi.fn()
  const now = vi.fn()
  renderHook(() => useRoomTap('it', { object: { current: new THREE.Group() }, seconds: 0.8, move, ...(o.still && { still }), ...(o.change && { change: { at: 0.35, now } }) }))
  return { move, still, now }
}
const run = (p: ReturnType<typeof newTapPlayer>, reduced: boolean, seconds = 1) => {
  for (let t = 0; t < seconds; t += 0.05) p.step(0.05, reduced)
}

describe('a tap on the place of a book still on its way back (T-0287, tester)', () => {
  const spot = { x0: -0.1, x1: -0.06, y0: 0.5, y1: 0.7, out: 0 }
  const ray = (x: number, y: number) => new THREE.Ray(new THREE.Vector3(x, y, 3), new THREE.Vector3(0, 0, -1))
  it('opens that book again, before anything beside it; a book or something of its own in front still wins', () => {
    expect(placeUnder(ray(-0.08, 0.6), [['a', spot]])).toBe('a')
    expect(placeUnder(ray(-0.03, 0.6), [['a', spot]])).toBeUndefined()
    expect(placeUnder(ray(-0.08, 0.6), [])).toBeUndefined()
    expect(tapAnswer([{ away: 'a', thing: 'cat' }, { book: 'b' }])).toEqual({ open: 'a' })
    expect(tapAnswer([{ away: 'a', book: 'b' }])).toBeNull()
  })
})

describe('the movement after a tap (T-0287)', () => {
  it('plays once, ends at rest, and the room rests again; a second tap in between starts nothing', () => {
    const p = newTapPlayer()
    const { move } = answers()
    expect(p.tap('it', false)).toBe(true)
    p.step(0.2, false)
    expect(p.resting()).toBe(false)
    expect(p.tap('it', false)).toBe(false)
    run(p, false)
    expect(move).toHaveBeenLastCalledWith(1)
    expect(p.resting()).toBe(true)
    const calls = move.mock.calls.length
    run(p, false)
    expect(move).toHaveBeenCalledTimes(calls)
    expect(p.tap('it', false)).toBe(true)
  })
  it('switches the lamp once, a moment after the tap', () => {
    const p = newTapPlayer()
    const { now } = answers({ change: true })
    p.tap('it', false)
    p.step(0.1, false)
    expect(now).not.toHaveBeenCalled()
    run(p, false)
    expect(now).toHaveBeenCalledTimes(1)
  })
  it('with reduced motion nothing moves: the lamp switches at once, and only what has a still answer plays', () => {
    const p = newTapPlayer()
    const lamp = answers({ change: true })
    p.tap('it', true)
    expect(lamp.now).toHaveBeenCalledTimes(1)
    expect(p.resting()).toBe(true)
    cleanup()
    const fire = answers({ still: true })
    p.tap('it', true)
    p.step(0.2, true)
    expect(fire.move).not.toHaveBeenCalled()
    expect(fire.still).toHaveBeenCalled()
    run(p, true)
    expect(p.resting()).toBe(true)
    expect(fire.move.mock.calls.every(([k]) => k === 1)).toBe(true)
  })
  it('a thing that left the room answers nothing', () => {
    answers()
    cleanup()
    expect(newTapPlayer().tap('it', false)).toBe(false)
  })
})

describe('what moves', () => {
  it('only the curtains swing, the more the lower, and they hang exactly as before afterwards', () => {
    for (const dims of [undefined, { w: 0.3, h: 0.7, glassW: 0.26, glassH: 0.66, panes: 3 }]) {
      const g = frameGeometry(dims)
      const at = g.getAttribute('position')
      const rest = Float32Array.from(at.array)
      const { from } = g.userData.curtains as { from: number }
      swingCurtains(g, rest, 1)
      expect(Array.from(at.array.slice(0, from * 3))).toEqual(Array.from(rest.slice(0, from * 3)))
      const moved = Array.from({ length: at.count - from }, (_, i) => ({ y: rest[(from + i) * 3 + 1], by: at.getX(from + i) - rest[(from + i) * 3] })).sort((a, b) => a.y - b.y)
      expect(moved[0].by).toBeGreaterThan(0.015)
      expect(moved.at(-1)!.by).toBeCloseTo(0, 3)
      swingCurtains(g, rest, 0)
      expect(Array.from(at.array)).toEqual(Array.from(rest))
    }
  })
  it('her dog sits up, looks at you, wags and goes back to how she lay', () => {
    expect(lookFrame(0, 0, 'lie')).toMatchObject({ pose: 'lie', mix: 0, earsUp: 0, wag: 0 })
    expect(lookFrame(0.35, 0, 'lie')).toMatchObject({ to: 'sit', mix: 1, earsUp: 1, wag: 0 })
    expect(lookFrame(0.35, 0, 'lie').headTilt!).toBeGreaterThan(0.5)
    expect(lookFrame(0.75, 0, 'sleep')).toMatchObject({ pose: 'sleep', wag: 1, mouth: 'open' })
    expect(lookFrame(1, 0, 'lie')).toMatchObject({ mix: 0, earsUp: 0, wag: 0 })
  })
})
