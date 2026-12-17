/**
 * The reading journal's felt cover (Hanna, 17 Dec 2026): only the year, its digits a mosaic of
 * small tiles of that year's book covers, on felt in a calm colour picked from those books.
 * Pure, so the colour pick and the tiling are tested on their own; readingJournalRender.ts draws it.
 */

export interface Tile {
  x: number
  y: number
  w: number
  h: number
  row: number
  col: number
}

function rgb(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{6})$/i.exec((hex ?? '').trim())
  if (!m) return null
  const n = parseInt(m[1], 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/** A colour's hue (0–360), saturation and lightness (0–1). */
export function toHsl(hex: string): [number, number, number] | null {
  const c = rgb(hex)
  if (!c) return null
  const [r, g, b] = c.map((v) => v / 255)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  const d = max - min
  if (d === 0) return [0, 0, l]
  const s = d / (1 - Math.abs(2 * l - 1))
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  h *= 60
  if (h < 0) h += 360
  return [h, s, l]
}

export function fromHsl(h: number, s: number, l: number): string {
  const c = (1 - Math.abs(2 * l - 1)) * s
  const hp = (((h % 360) + 360) % 360) / 60
  const x = c * (1 - Math.abs((hp % 2) - 1))
  const [r, g, b] = hp < 1 ? [c, x, 0] : hp < 2 ? [x, c, 0] : hp < 3 ? [0, c, x] : hp < 4 ? [0, x, c] : hp < 5 ? [x, 0, c] : [c, 0, x]
  const m = l - c / 2
  return '#' + [r, g, b].map((v) => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join('')
}

/**
 * The cover's felt colour: the books' colours averaged round the colour wheel (the more colourful
 * a book, the more it counts), then made calm: little saturation and mid-dark, so the mosaic of
 * covers stands out. Without any colour, a calm hue from the year itself. Same books, same colour.
 */
export function coverFelt(colors: readonly (string | undefined)[], year: number): string {
  let x = 0
  let y = 0
  for (const c of colors) {
    const hsl = c ? toHsl(c) : null
    if (!hsl) continue
    const [h, s] = hsl
    const a = (h * Math.PI) / 180
    x += Math.cos(a) * s
    y += Math.sin(a) * s
  }
  const strength = Math.hypot(x, y)
  const hue = strength > 1e-6 ? ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360 : (year * 47) % 360
  // a calm felt: muted, mid-dark; a touch lighter for yellows, which go muddy when dark
  const yellow = hue > 35 && hue < 75
  return fromHsl(Math.round(hue), 0.26, yellow ? 0.4 : 0.36)
}

/** A grid of book-shaped tiles (`w` × `h`, `gap` between) laid over `box`, centred. */
export function tileGrid(box: { x: number; y: number; w: number; h: number }, w: number, h: number, gap: number): Tile[] {
  const cols = Math.max(1, Math.floor((box.w + gap) / (w + gap)))
  const rows = Math.max(1, Math.floor((box.h + gap) / (h + gap)))
  const x0 = box.x + (box.w - (cols * (w + gap) - gap)) / 2
  const y0 = box.y + (box.h - (rows * (h + gap) - gap)) / 2
  const out: Tile[] = []
  for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) out.push({ x: x0 + col * (w + gap), y: y0 + row * (h + gap), w, h, row, col })
  return out
}

/** The tiles that touch the digits: any of a tile's corners, edge middles or centre lies inside. */
export function tilesInMask(tiles: readonly Tile[], inside: (x: number, y: number) => boolean): Tile[] {
  return tiles.filter((t) => {
    for (const fx of [0, 0.5, 1]) for (const fy of [0, 0.5, 1]) if (inside(t.x + t.w * fx, t.y + t.h * fy)) return true
    return false
  })
}

/** How far the next row's covers shift: so no tile has the same cover as a neighbour, also diagonally, when there are four books or more. */
export function rowStride(n: number): number {
  if (n < 3) return 1
  for (let s = Math.max(2, Math.floor(n / 3)); s < n + 2; s++) if (s % n !== 0 && (s + 1) % n !== 0 && (s - 1) % n !== 0) return s
  return 2
}

/** Which of `n` books a tile shows: covers repeat when there are few, neighbours differ. -1 without books. */
export function tileBook(t: Pick<Tile, 'row' | 'col'>, n: number): number {
  if (n <= 0) return -1
  return (t.col + t.row * rowStride(n)) % n
}
