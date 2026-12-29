import { afterEach, describe, expect, it, vi } from 'vitest'
import { artOf, loadArt } from './gardenImages'

/** The garden's pictures, kept ready for the painter (T-0288 step 4). */

afterEach(() => vi.unstubAllGlobals())

const bitmap = { width: 200, height: 100 }
const stub = (ok: () => boolean) => {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: ok(), blob: async () => ({}) })))
  vi.stubGlobal('createImageBitmap', async () => bitmap)
}

describe('the pictures', () => {
  it('fetches a picture once, and tries one that failed again for the next garden', async () => {
    let there = false
    stub(() => there)
    await loadArt(['/garden/rose.webp', '/garden/rose.webp'])
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(artOf('/garden/rose.webp')).toBeNull()
    there = true
    await loadArt(['/garden/rose.webp'])
    await loadArt(['/garden/rose.webp'])
    expect(fetch).toHaveBeenCalledTimes(2)
    expect(artOf('/garden/rose.webp')).toBe(bitmap)
  })
})
