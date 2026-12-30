/** Her dog's pictures in the colours she chose: in the garden (T-0289) and in the Reading nook (T-0278). */

export type Art = CanvasImageSource & { width: number; height: number }
type RGB = [number, number, number]

export const canvasOf = (w: number, h: number) => {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(w))
  c.height = Math.max(1, Math.round(h))
  return c
}

export const rgbOf = (colour: string): RGB => {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(colour.trim())
  if (!m) return [170, 160, 150]
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1]
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB
}

const coats = new Map<string, Art>()
/** the colours the dog's picture was made in: coat, feathering, nose */
const DOG_WAS = ['#f6eee2', '#fbf7f0', '#8a5a4e'].map(rgbOf)
/** Her dog in her own colours. Its file is twice as wide: at the right red is coat, green feathering, blue the nose. */
export function coated(src: string, art: Art, pic: { w: number; h: number }, colours: readonly string[]): Art {
  const key = `${src}|${colours.join()}`
  const had = coats.get(key)
  if (had) return had
  const c = canvasOf(pic.w, pic.h)
  const g = c.getContext('2d', { willReadFrequently: true })
  const both = canvasOf(pic.w * 2, pic.h)
  const b = both.getContext('2d', { willReadFrequently: true })
  if (!g || !b) return both
  b.drawImage(art, 0, 0, pic.w * 2, pic.h)
  const data = b.getImageData(0, 0, pic.w, pic.h)
  const mask = b.getImageData(pic.w, 0, pic.w, pic.h).data
  const p = data.data
  const by = DOG_WAS.map((was, i) => rgbOf(colours[i] ?? '').map((v, j) => (colours[i] ? v / was[j] : 1)))
  for (let i = 0; i < p.length; i += 4) {
    const all = mask[i] + mask[i + 1] + mask[i + 2]
    if (all < 40) continue
    for (let j = 0; j < 3; j++) p[i + j] = Math.min(255, (p[i + j] * (mask[i] * by[0][j] + mask[i + 1] * by[1][j] + mask[i + 2] * by[2][j])) / all)
  }
  g.putImageData(data, 0, 0)
  if (coats.size > 40) coats.clear()
  coats.set(key, c)
  return c
}
