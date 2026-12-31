import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'
import type { TankFish } from './toys/TankStage'
import type { StageAt } from './toys/MovingToys'

/** Which fish swim as round toys (T-0277): the last five of the tank she looks at, and nobody else. */

const stage = vi.hoisted(() => ({ calls: [] as Array<{ at: unknown; cast: unknown; evening: boolean }>, stopped: 0 }))
vi.mock('./toys/TankStage', () => ({
  tankStage: (at: unknown, cast: unknown, evening: boolean) => {
    stage.calls.push({ at, cast, evening })
    return Promise.resolve({ stop: () => stage.stopped++, wake() {} })
  },
}))
vi.mock('./creatures/pageHooks', async (load) => ({ ...(await load<object>()), webglAvailable: () => true }))
const { AquariumPage } = await import('./AquariumPage')

const read = (id: string, day: string, extra: Partial<Book> = {}): Book => ({ id, title: `Book ${id}`, authors: [], color: '#cc4466', status: 'read', finished: [day], addedAt: 0, ...extra })
const books = [
  ...Array.from({ length: 8 }, (_, i) => read(`n${i}`, `2026-03-0${i + 1}`)),
  ...Array.from({ length: 2 }, (_, i) => read(`s${i}`, `2026-04-0${i + 1}`, { sleepRead: true })),
  ...Array.from({ length: 7 }, (_, i) => read(`o${i}`, `2025-03-0${i + 1}`)),
]
let look: (year: number) => void
beforeEach(() => {
  Object.assign(stage, { calls: [], stopped: 0 })
  localStorage.clear()
  const tanks: Array<{ cb: (e: unknown[]) => void; el: HTMLElement }> = []
  vi.stubGlobal('IntersectionObserver', class {
    constructor(private cb: (e: unknown[]) => void) {}
    observe(el: HTMLElement) { if (el.classList.contains('aq-tank')) tanks.push({ cb: this.cb, el }) }
    disconnect() {}
  })
  look = (year) => tanks.forEach(({ cb, el }) => { const on = el.dataset.year === String(year); cb([{ target: el, isIntersecting: on, intersectionRect: { height: on ? 300 : 0 } }]) })
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame'] })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
const show = async (hour: number) => {
  vi.setSystemTime(new Date(2026, 11, 17, hour))
  render(<AquariumPage books={books} goals={{}} />)
  act(() => look(2026))
  await act(() => vi.advanceTimersByTimeAsync(800))
}
const cast = (n = -1) => (stage.calls.at(n)!.cast as TankFish[]).map((f) => f.key.replace(/[^nso\d].*$/, ''))

describe('the fish that swim as toys', () => {
  it('are five of the day’s fish in the tank in front; their pictures make way only once they swim', async () => {
    await show(11)
    expect(stage.calls).toHaveLength(1)
    expect(stage.calls[0].evening).toBe(false)
    expect(cast()).toHaveLength(5)
    expect(cast().every((k) => k.startsWith('n'))).toBe(true)
    expect(document.querySelectorAll('.aq-toy-spot')).toHaveLength(0)
    act(() => (stage.calls[0].at as StageAt).onReady())
    expect(document.querySelectorAll('.aq-toy-spot')).toHaveLength(5)
    // every fish keeps its button and its name
    expect(document.querySelectorAll('.aq-fish[aria-label]')).toHaveLength(17)
    fireEvent.click(document.querySelector('.aq-toy-spot .aq-fish')!)
    expect(screen.getByRole('status').textContent).toMatch(/^Book n/)
  })

  it('are the night creatures in the evening', async () => {
    await show(21)
    expect(stage.calls.at(-1)!.evening).toBe(true)
    expect(cast().sort()).toEqual(['s0', 's1'])
  })

  it('never carry a class of the tank’s own: a ray was once hidden with the evening’s sunbeams', async () => {
    await show(21)
    for (const f of document.querySelectorAll('.aq-fish')) expect([...f.classList].filter((c) => !['aq-fish', 'sleepy', 'golden', 'to-left'].includes(c))).toEqual([])
  })

  it('are all that beats its tail in a very full tank: the pictures only swim there', () => {
    const many = (n: number) => Array.from({ length: n }, (_, i) => read(`f${i}`, `2026-03-0${(i % 9) + 1}`))
    render(<AquariumPage books={many(60)} goals={{}} />)
    expect(document.querySelector('.aq-full')).toBeNull()
    cleanup()
    render(<AquariumPage books={many(61)} goals={{}} />)
    expect(document.querySelector('.aq-full')).not.toBeNull()
  })

  it('move over to another tank when she scrolls there: one canvas at a time', async () => {
    await show(11)
    act(() => look(2025))
    await act(() => vi.advanceTimersByTimeAsync(800))
    expect(stage.stopped).toBe(1)
    expect(stage.calls).toHaveLength(2)
    expect(cast().every((k) => k.startsWith('o'))).toBe(true)
    expect(document.querySelectorAll('canvas')).toHaveLength(1)
  })
})
