import { act, cleanup, render } from '@testing-library/react'
import type * as THREE from 'three'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Sheep } from '#/lib/garden/sheep'
import { moversOf, nightHill, placeFlock } from '#/lib/night/flockSpots'

/** The moving sheep's canvas (T-0276 Design §6 and §7), with a graphics card that only counts. */

const gl = vi.hoisted(() => ({ made: [] as Array<{ canvas: HTMLCanvasElement; frames: Array<{ draws: number; triangles: number; sheep: number }>; disposed: boolean; lost: boolean }>, broken: false }))

vi.mock('three', async (load) => {
  const three = await load<typeof THREE>()
  class WebGLRenderer {
    info = { autoReset: true, reset() {}, render: { calls: 0, triangles: 0 } }
    me: (typeof gl.made)[number]
    constructor({ canvas }: { canvas: HTMLCanvasElement }) {
      if (gl.broken) throw new Error('no 3D')
      gl.made.push((this.me = { canvas, frames: [], disposed: false, lost: false }))
    }
    setClearColor() {}
    setPixelRatio() {}
    setSize() {}
    setScissorTest(on: boolean) {
      if (!on) this.me.frames.push({ draws: 0, triangles: 0, sheep: 0 })
    }
    setScissor() {}
    setViewport() {}
    clear() {}
    clearDepth() {}
    async compileAsync() {}
    render(scene: THREE.Scene) {
      const frame = this.me.frames.at(-1)!
      frame.sheep++
      scene.traverseVisible((o) => {
        if (!(o instanceof three.Mesh)) return
        frame.draws++
        frame.triangles += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3
      })
    }
    dispose() {
      this.me.disposed = true
    }
    forceContextLoss() {
      this.me.lost = true
      this.me.canvas.dispatchEvent(new Event('webglcontextlost'))
    }
  }
  return { ...three, WebGLRenderer }
})

const { SheepStage } = await import('./SheepStage')

const KINDS = ['starry', 'pyjamas', 'white', 'lilac', 'black'] as const
const flock: Sheep[] = Array.from({ length: 30 }, (_, i) => ({ day: `2026-12-${String(i + 1).padStart(2, '0')}`, kind: KINDS[i % 5] }))

let waiting: FrameRequestCallback[] = []
let clock = 0
/** Lets the browser draw for a while. */
const run = (frames: number, every = 16.7) =>
  act(() => {
    for (let i = 0; i < frames; i++) {
      clock += every
      const now = waiting
      waiting = []
      for (const f of now) f(clock)
    }
  })
/** Until the toys are built and it asks for its first frame. */
const settle = () => vi.waitFor(() => expect(waiting.length).toBeGreaterThan(0), { timeout: 5000, interval: 10 })
let sight: (on: boolean) => void = () => {}

beforeEach(() => {
  gl.made.length = 0
  gl.broken = false
  waiting = []
  clock = 0
  vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => waiting.push(f))
  vi.stubGlobal('cancelAnimationFrame', () => (waiting = []))
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(cb: (e: unknown[]) => void) {
        sight = (on) => act(() => cb([{ isIntersecting: on }]))
      }
      observe() {}
      disconnect() {}
    },
  )
  vi.spyOn(SVGElement.prototype as SVGGraphicsElement, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 360, 560))
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 360, 560))
  ;(SVGElement.prototype as unknown as { getScreenCTM: () => unknown }).getScreenCTM = () => ({ a: 1, e: 0, f: 0 })
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  Object.defineProperty(document, 'hidden', { value: false, configurable: true })
})

const page = (over: Partial<Parameters<typeof SheepStage>[0]> = {}, sheep = flock) => {
  const phone = over.phone ?? true
  const hill = nightHill({ ...(phone ? { w: 360, h: 560 } : { w: 800, h: 430 }), squares: 11 })
  const placed = placeFlock(hill, sheep, !!over.jumper)
  const props = { hill, movers: moversOf(placed).map((m) => ({ ...m, lie: 0 })), jumper: null, lullaby: false, phone, paused: false, onReady: vi.fn(), onLost: vi.fn(), ...over }
  const all = (p: typeof props) => (
    <div>
      <svg className="night-scene" />
      <SheepStage {...p} />
    </div>
  )
  const view = render(all(props))
  return { ...view, props, again: (more: Partial<typeof props>) => view.rerender(all({ ...props, ...more })) }
}
const frames = () => gl.made.at(-1)!.frames.length

describe('the moving sheep', () => {
  it.each([
    [true, 55, 15_100],
    [false, 55, 38_900],
  ])('draws five sheep within the budget (phone: %s)', async (phone, draws, triangles) => {
    // the heaviest five there can be
    const { props } = page({ phone }, Array.from({ length: 30 }, (_, i) => ({ day: flock[i].day, kind: i % 2 ? 'pyjamas' : 'starry' })))
    await settle()
    expect(props.onReady).not.toHaveBeenCalled()
    run(3)
    expect(props.onReady).toHaveBeenCalledTimes(1)
    const last = gl.made[0].frames.at(-1)!
    expect(last.sheep).toBe(5)
    expect(last.draws).toBeLessThanOrEqual(draws)
    expect(last.triangles).toBeLessThanOrEqual(triangles)
  })

  it('draws half as often on a phone', async () => {
    page({ phone: true })
    await settle()
    run(60)
    const phone = frames()
    cleanup()
    page({ phone: false })
    await settle()
    run(60)
    expect(phone).toBeLessThanOrEqual(33)
    expect(frames()).toBeGreaterThanOrEqual(58)
  })

  it('stops while the page is hidden, the hill is out of sight or something covers it, and goes on after', async () => {
    const { again } = page()
    await settle()
    run(10)
    const stops = (before: () => void, after: () => void) => {
      before()
      run(2)
      const n = frames()
      run(20)
      expect(frames()).toBe(n)
      after()
      run(10)
      expect(frames()).toBeGreaterThan(n)
    }
    const hide = (hidden: boolean) => () =>
      act(() => {
        Object.defineProperty(document, 'hidden', { value: hidden, configurable: true })
        document.dispatchEvent(new Event('visibilitychange'))
      })
    stops(hide(true), hide(false))
    stops(() => sight(false), () => sight(true))
    stops(() => again({ paused: true }), () => again({ paused: false }))
  })

  it('says so when the 3D is lost, and stops', async () => {
    const { props } = page()
    await settle()
    run(5)
    act(() => void gl.made[0].canvas.dispatchEvent(new Event('webglcontextlost')))
    expect(props.onLost).toHaveBeenCalledTimes(1)
    const n = frames()
    run(20)
    expect(frames()).toBe(n)
  })

  it('says so when the 3D never comes', async () => {
    gl.broken = true
    const { props } = page()
    await vi.waitFor(() => expect(props.onLost).toHaveBeenCalledTimes(1))
    expect(props.onReady).not.toHaveBeenCalled()
  })

  it('gives the graphics card back when she leaves, without a word', async () => {
    const { props, unmount } = page()
    await settle()
    run(5)
    unmount()
    expect(gl.made[0]).toMatchObject({ disposed: true, lost: true })
    expect(props.onLost).not.toHaveBeenCalled()
  })

  it('keeps out of the way: no buttons, nothing said', async () => {
    const { container } = page()
    await settle()
    const stage = container.querySelector('.night-sheep-stage')!
    expect(stage.getAttribute('aria-hidden')).toBe('true')
    expect(stage.querySelectorAll('canvas')).toHaveLength(1)
  })
})
