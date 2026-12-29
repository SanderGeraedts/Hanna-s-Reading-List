import { afterEach, describe, expect, it, vi } from 'vitest'
import { mapGarden } from './garden/mapLayout'
import { MAP } from './garden/mapShape'
import { gardenScene } from './garden/mapThings'
import { cardOf, gardenPicture } from './gardenShare'

/** A picture of the garden (D-0071 §4, T-0288 Design §10): painted by the page's own painter on a cream card. */

const loaded: string[][] = []
vi.mock('./garden/gardenImages', () => ({
  artOf: () => null,
  isWaiting: () => false,
  loadArt: async (srcs: string[]) => {
    await new Promise((r) => setTimeout(r, 20))
    loaded.push([...srcs])
    return true
  },
}))

const scene = () => gardenScene({ map: mapGarden('tall', { year: 2026, plants: [] }), year: 2026, season: 'winter' })

afterEach(() => vi.restoreAllMocks())

describe('the shared picture', () => {
  it('fits the whole garden on the card in its own shape, on a phone and on a computer', () => {
    for (const m of [MAP.tall, MAP.wide]) {
      const c = cardOf(m)
      expect(c.w / c.h).toBeCloseTo(m.W / m.H, 5)
      expect(c.x + c.w).toBeLessThan(c.width)
      expect(c.y + c.h + c.foot).toBeCloseTo(c.height, -1)
    }
    expect(cardOf(MAP.tall, 540).height).toBeCloseTo(cardOf(MAP.tall).height / 2, -1)
  })

  it('waits for every picture before it paints, and says the title and the line', async () => {
    const told: string[] = []
    const g = new Proxy({} as Record<string, unknown>, {
      get: (t, k: string) => {
        if (k in t) return t[k]
        return (...a: unknown[]) => {
          if (k === 'fillText') told.push(String(a[0]))
          if (k === 'drawImage') expect(loaded).toHaveLength(1)
          return k === 'measureText' ? { width: 10 } : { addColorStop: () => {} }
        }
      },
      set: (t, k: string, v) => {
        t[k] = v
        return true
      },
    })
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(g as never)
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((done, type) => done(new Blob(['x'], { type })))
    const blob = await gardenPicture({ scene: scene(), title: 'My 2026 garden', line: '33 plants' })
    expect(blob?.type).toBe('image/jpeg')
    expect(loaded[0].some((s) => s.includes('ground-tall-winter'))).toBe(true)
    expect(told).toEqual(expect.arrayContaining(['My 2026 garden', '33 plants', 'Winter', 'Hanna’s Reading List']))
  })

  it('gives nothing where the device can’t draw', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    expect(await gardenPicture({ scene: scene(), title: 'a', line: 'b' })).toBeNull()
  })
})
