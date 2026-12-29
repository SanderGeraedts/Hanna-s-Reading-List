import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mapGarden } from './mapLayout'
import type { MapPlant } from './mapLayout'
import { gardenScene } from './mapThings'
import type { SceneInput } from './mapThings'
import { groundPicture, paintGarden, pictureOf, scenePictures } from './paintGarden'
import type { Art } from './paintGarden'

/** The painter (T-0288 step 4) on a canvas that only writes down what it is asked to do. */

interface Did {
  what: string
  /** the picture's name, for a drawn picture */
  src?: string
  mode: string
}
function recorder() {
  const did: Did[] = []
  const state: Record<string, unknown> = { globalCompositeOperation: 'source-over', canvas: { width: 360, height: 690 } }
  const g = new Proxy(state, {
    get: (t, k: string) => {
      if (k in t) return t[k]
      return (...a: unknown[]) => {
        did.push({ what: k, src: (a[0] as { src?: string } | undefined)?.src, mode: String(t.globalCompositeOperation) })
        if (k === 'measureText') return { width: 30 }
        if (k.startsWith('create')) return { addColorStop: () => {} }
        if (k === 'getImageData') return { data: new Uint8ClampedArray(4) }
        return undefined
      }
    },
    set: (t, k: string, v) => {
      t[k] = v
      return true
    },
  }) as unknown as CanvasRenderingContext2D
  return { g, did }
}

const art = (src: string) => ({ src, width: 10, height: 10 }) as unknown as Art
const plant = (id: string, since: string, kind = 'oak', over: Partial<MapPlant> = {}): MapPlant => ({ id, since, growth: 1, reads: 1, kind: { id: kind }, book: { title: id, color: '#884466' }, ...over })
const PLANTS = [plant('a', '2026-01-10'), plant('b', '2026-04-10', 'rose'), plant('c', '2026-07-10', 'poppy', { night: true }), plant('d', '2026-10-10', 'fern')]
const scene = (over: Partial<SceneInput<MapPlant>> = {}) => gardenScene({ map: mapGarden('tall', { year: 2026, plants: PLANTS }), year: 2026, season: 'summer', ...over })
const names = (did: Did[]) => did.filter((d) => d.what === 'drawImage' && d.src).map((d) => d.src!.replace(/^\/garden\/|-(spring|summer|autumn|winter)\.webp.*$/g, ''))

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((() => recorder().g) as never)
})
afterEach(() => vi.restoreAllMocks())

describe('the evening air', () => {
  it('has no veil and no mist, so it is never grey, while rain may fall', () => {
    const count = (weather: 'mist' | 'cloud' | 'rain' | undefined, night: boolean) => {
      const { g, did } = recorder()
      paintGarden(g, scene(), art, { night, weather })
      return did.length
    }
    const clear = count(undefined, true)
    expect(count('mist', true)).toBe(clear)
    expect(count('cloud', true)).toBe(clear)
    expect(count('rain', true)).toBeGreaterThan(clear)
    expect(count('mist', false)).toBeGreaterThan(count(undefined, false))
  })
})

describe('painting the garden', () => {
  it('leaves out a ground that lies under the canvas already', () => {
    const { g, did } = recorder()
    paintGarden(g, scene(), art, { under: true })
    expect(names(did)).not.toContain('ground-tall')
    expect(names(did)).toContain('oak')
  })

  it('paints the ground first, then everything from the back to the front, each once', () => {
    const s = scene()
    const { g, did } = recorder()
    paintGarden(g, s, art)
    const drawn = names(did)
    expect(drawn[0]).toBe('ground-tall')
    const standing = s.things.filter((t) => !t.flat).map((t) => t.name)
    // the tree's little books come straight after the tree
    expect(drawn.filter((n) => standing.includes(n))).toEqual(standing)
    for (const id of ['oak', 'rose', 'poppy', 'fern']) expect(drawn.filter((n) => n === id)).toHaveLength(1)
  })

  it('writes the four signs last, over everything', () => {
    const { g, did } = recorder()
    paintGarden(g, scene(), art, { night: true, weather: 'snow' })
    const last = did.map((d) => d.what).lastIndexOf('drawImage')
    expect(did.filter((d) => d.what === 'fillText')).toHaveLength(4)
    expect(did.findIndex((d) => d.what === 'fillText')).toBeGreaterThan(last)
  })

  it('lays the blue evening over the whole painting, then the lights over that; by day neither', () => {
    const { g, did } = recorder()
    paintGarden(g, scene(), art, { night: true })
    const drawn = did.filter((d) => d.what === 'drawImage')
    const dark = drawn.findIndex((d) => d.mode === 'multiply')
    expect(drawn.filter((d) => d.mode === 'multiply')).toHaveLength(1)
    expect(drawn.slice(dark).some((d) => d.src)).toBe(false)
    expect(drawn.slice(dark + 1).every((d) => d.mode === 'lighter')).toBe(true)
    expect(drawn.length - dark).toBeGreaterThan(8)
    const day = recorder()
    paintGarden(day.g, scene(), art)
    expect(day.did.every((d) => d.mode === 'source-over')).toBe(true)
  })

  it('stands a sprout where a picture failed, and leaves the place open while it is still on its way', () => {
    const s = scene()
    const rose = pictureOf(s.things.find((t) => t.plant === 'b')!)!.src
    const without = (src: string) => (src === rose ? null : art(src))
    const failed = recorder()
    paintGarden(failed.g, s, without)
    expect(names(failed.did)).toContain('sprout')
    expect(names(failed.did)).not.toContain('rose')
    const coming = recorder()
    paintGarden(coming.g, s, without, { waiting: (src) => src === rose })
    expect(names(coming.did)).not.toContain('sprout')
  })

  it('asks for the ground and the upper corners first, and for no picture twice', () => {
    const s = scene()
    const { first, later } = scenePictures(s)
    expect(first[0]).toBe(groundPicture(s)!.src)
    expect(first.some((x) => x.includes('/rose-'))).toBe(true)
    expect(later.map((x) => /garden\/(\w+)-/.exec(x)![1]).sort()).toEqual(['fern', 'poppy'])
    expect(new Set([...first, ...later]).size).toBe(first.length + later.length)
  })

  it('gives every corner its own season when that is set (D-0155 §7)', () => {
    const map = mapGarden('tall', { year: 2026, plants: PLANTS })
    const own = gardenScene({ map, year: 2026, season: 'winter' }, true)
    const wears = Object.fromEntries(own.things.filter((t) => t.plant).map((t) => [t.plant, t.season]))
    expect(wears).toEqual({ a: 'winter', b: 'spring', c: 'summer', d: 'autumn' })
    const real = gardenScene({ map, year: 2026, season: 'winter' }, false)
    expect(real.things.filter((t) => t.plant).every((t) => t.season === 'winter')).toBe(true)
  })
})
