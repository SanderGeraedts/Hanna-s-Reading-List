import { act, cleanup, render } from '@testing-library/react'
import * as T from 'three'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DAY_KINDS, FISH_PALETTES, NIGHT_KINDS } from '#/lib/fishKinds'
import { SHOP_ANIMALS } from '#/lib/toys/pictures'
import { VILLAGER_COLOURS } from '#/lib/toys/villagerColours'
import { bake } from './bakeToy'
import type { Toy } from './bakeToy'
import { fish } from './fishToy'
import type { StageAt } from './MovingToys'
import { villager } from './villagerToy'

const page = vi.hoisted(() => ({ still: false, visible: true, gl: true }))
vi.mock('../creatures/pageHooks', () => ({
  useReducedMotion: () => page.still,
  usePageVisible: () => page.visible,
  usePhoneAtOnce: () => false,
  webglAvailable: () => page.gl,
}))
const { MovingToys } = await import('./MovingToys')
const { ToyInDrawing, ToyPicture } = await import('./ToyPicture')

function cost(toy: Toy) {
  let tris = 0
  let draws = 0
  toy.root.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const g = o.geometry as T.BufferGeometry
    tris += (g.index?.count ?? g.attributes.position.count) / 3
    draws++
  })
  return { tris, draws }
}

describe('what a moving toy costs (T-0277)', () => {
  // a test browser has no canvas to bake a fish's skin on: the shape is all that counts here
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ fillRect() {}, createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData() {} } as never)
  })
  afterEach(() => vi.restoreAllMocks())

  it('a villager: at most 9 500 triangles, on a phone 5 000, in 10 pieces', () => {
    for (const animal of Object.keys(VILLAGER_COLOURS))
      for (const [detail, most] of [['high', 9500], ['low', 5000]] as const) {
        const { tris, draws } = cost(bake(villager(animal, 0, detail, { wave: true }), 0.3))
        expect(tris, animal).toBeLessThanOrEqual(most)
        expect(draws, animal).toBeLessThanOrEqual(10)
      }
  })

  it('five fish: at most 32 000 triangles, on a phone 17 000', () => {
    for (const [detail, most] of [['high', 32_000], ['low', 17_000]] as const) {
      const all = [...DAY_KINDS, ...NIGHT_KINDS].map((kind) => cost(bake(fish(kind, FISH_PALETTES[kind][0], detail), -0.35)))
      const five = all.sort((a, b) => b.tris - a.tris).slice(0, 5)
      expect(five.reduce((n, f) => n + f.tris, 0)).toBeLessThanOrEqual(most)
      for (const f of all) expect(f.draws).toBeLessThanOrEqual(9)
    }
  })

  it('the four customers together: at most 20 000 triangles on a phone', () => {
    const tris = SHOP_ANIMALS.map(({ animal, round, coat }) => cost(bake(villager(animal, round, 'low', { stand: true, coat, hold: '#b85a3a', bothArms: true }), 0)).tris)
    expect(tris.reduce((a, b) => a + b)).toBeLessThanOrEqual(20_000)
  })
})

/** Pictures that come (or fail) when the test says so. */
const asked: Array<{ src: string; onload?: () => void }> = []
beforeEach(() => {
  asked.length = 0
  Object.assign(page, { still: false, visible: true, gl: true })
  vi.stubGlobal('Image', class {
    onload?: () => void
    #src = ''
    get src() { return this.#src }
    set src(s: string) { this.#src = s; asked.push(this) }
  })
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})
const arrive = (src: string) => act(() => asked.filter((i) => i.src === src).forEach((i) => i.onload?.()))
/** The screen: `see()` brings what is watched into view. */
function screenOf() {
  const all: Array<() => void> = []
  vi.stubGlobal('IntersectionObserver', class {
    constructor(private cb: (e: unknown[]) => void) {}
    observe() { all.push(() => this.cb([{ isIntersecting: true }])) }
    disconnect() {}
  })
  return () => act(() => all.forEach((f) => f()))
}

describe('a toy’s picture (T-0277)', () => {
  it('is fetched only near the screen; the plain drawing stands until it is in', () => {
    const see = screenOf()
    const { container } = render(<ToyPicture src="/toys/one.webp" plain={<i>plain</i>} />)
    expect(asked).toHaveLength(0)
    expect(container.textContent).toBe('plain')
    see()
    expect(asked.map((i) => i.src)).toEqual(['/toys/one.webp'])
    expect(container.textContent).toBe('plain')
    arrive('/toys/one.webp')
    expect(container.querySelector('img')?.getAttribute('src')).toBe('/toys/one.webp')
    expect(container.textContent).toBe('')
  })

  it('that never comes leaves the plain drawing for good, in a drawing too', () => {
    const see = screenOf()
    const { container } = render(<svg><ToyInDrawing src="/toys/lost.webp" x={0} y={0} w={1} h={1}><circle /></ToyInDrawing></svg>)
    see()
    expect(asked).toHaveLength(1)
    expect(container.querySelector('circle')).not.toBeNull()
    expect(container.querySelector('image')).toBeNull()
  })

  it('makes way for another only when that one is in', () => {
    const see = screenOf()
    const { container, rerender } = render(<ToyPicture src="/toys/awake.webp" />)
    see()
    arrive('/toys/awake.webp')
    rerender(<ToyPicture src="/toys/asleep.webp" />)
    expect(container.querySelector('img')?.getAttribute('src')).toBe('/toys/awake.webp')
    arrive('/toys/asleep.webp')
    expect(container.querySelector('img')?.getAttribute('src')).toBe('/toys/asleep.webp')
  })
})

describe('the canvas of moving toys (T-0277)', () => {
  const stages: Array<StageAt & { stop: ReturnType<typeof vi.fn>; wake: ReturnType<typeof vi.fn> }> = []
  const start = vi.fn((at: StageAt) => {
    const s = { ...at, stop: vi.fn(), wake: vi.fn() }
    stages.push(s)
    return Promise.resolve(s)
  })
  const later = () => act(() => vi.advanceTimersByTimeAsync(1000))
  beforeEach(() => {
    stages.length = 0
    start.mockClear()
    vi.useFakeTimers()
  })

  it('begins after the page, and stops for good when she leaves', async () => {
    const moving = vi.fn()
    const { container, unmount } = render(<MovingToys of="a" start={start} onMoving={moving} />)
    expect(start).not.toHaveBeenCalled()
    await later()
    expect(container.querySelectorAll('canvas')).toHaveLength(1)
    stages[0].onReady()
    expect(moving).toHaveBeenLastCalledWith(true)
    unmount()
    expect(stages[0].stop).toHaveBeenCalledTimes(1)
    expect(moving).toHaveBeenLastCalledWith(false)
  })

  it('does nothing with reduced motion or without WebGL: the pictures are all of it', async () => {
    page.still = true
    const { container, unmount } = render(<MovingToys of="a" start={start} onMoving={() => {}} />)
    await later()
    expect(container.innerHTML).toBe('')
    unmount()
    Object.assign(page, { still: false, gl: false })
    render(<MovingToys of="a" start={start} onMoving={() => {}} />)
    await later()
    expect(start).not.toHaveBeenCalled()
    expect(document.querySelector('canvas')).toBeNull()
  })

  it('comes back after the phone took the canvas away, on a fresh one, but not for ever', async () => {
    const moving = vi.fn()
    const { container } = render(<MovingToys of="a" start={start} onMoving={moving} />)
    await later()
    const first = container.querySelector('canvas')
    for (let i = 0; i < 6; i++) {
      act(() => stages.at(-1)!.onLost())
      expect(moving).toHaveBeenLastCalledWith(false)
      await later()
      if (i === 0) expect(container.querySelector('canvas')).not.toBe(first)
    }
    expect(start).toHaveBeenCalledTimes(4)
    expect(container.querySelector('canvas')).toBeNull()
  })

  it('leaves the pictures when the stage can’t be fetched', async () => {
    const moving = vi.fn()
    const { container } = render(<MovingToys of="a" start={() => Promise.reject(new Error('offline'))} onMoving={moving} />)
    await later()
    expect(container.querySelector('canvas')).toBeNull()
    expect(moving).not.toHaveBeenCalledWith(true)
  })

  it('rests while the page is hidden and goes on when she is back', async () => {
    const { rerender } = render(<MovingToys of="a" start={start} onMoving={() => {}} />)
    await later()
    page.visible = false
    rerender(<MovingToys of="a" start={start} onMoving={() => {}} />)
    expect(stages[0].going()).toBe(false)
    page.visible = true
    rerender(<MovingToys of="a" start={start} onMoving={() => {}} />)
    expect(stages[0].going()).toBe(true)
    expect(stages[0].wake).toHaveBeenCalled()
  })
})
