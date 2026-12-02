import type { AlbumPage } from './album'
import { pageLine } from './album'
import type { Season } from './seasons'

/**
 * A garden album page as a picture (Garden part 2): drawn on a canvas on the device, like the share
 * images (`shareImage.ts`), from the page alone, so it is the same every time it is drawn. The
 * reading tree on the left with a book-leaf per book, the pond on the right (frozen in winter), the
 * bench under the tree, and the year's path winding across the front, one stone per reading day
 * with the gold stones bigger. Portrait, 1080 × 1350, pastel.
 */

export const SNAP_W = 1080
export const SNAP_H = 1350

const SKY: Record<Season, [string, string]> = {
  spring: ['#fde4ee', '#e3f0fb'],
  summer: ['#d9efff', '#fff6dc'],
  autumn: ['#fde3cc', '#f6efe2'],
  winter: ['#e3e9f4', '#f7f8fc'],
}
const GRASS: Record<Season, [string, string]> = {
  spring: ['#bfe0a8', '#a9d38e'],
  summer: ['#a8d48a', '#94c776'],
  autumn: ['#c9d49a', '#b8c486'],
  winter: ['#eef2f8', '#e2e8f2'],
}
const CANOPY = {
  blossom: ['#f6c6d8', '#fbe6ee'],
  green: ['#7fb069', '#98c47e'],
  golden: ['#e2b04a', '#d98f3a'],
  bare: ['#8a6a4e', '#8a6a4e'],
} as const

/** Where each of the path's stones lies: a gentle S across the front of the lawn, left to right. */
export function stonePlaces(n: number, w = SNAP_W, h = SNAP_H): Array<{ x: number; y: number; r: number }> {
  if (n <= 0) return []
  const top = h * 0.74
  const bottom = h * 0.9
  // three rows that wind back and forth, so a whole year fits without the stones overlapping much
  const rows = n > 120 ? 3 : n > 40 ? 2 : 1
  const perRow = Math.ceil(n / rows)
  const r = Math.max(5, Math.min(18, ((w - 160) / perRow) * 0.42))
  return Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / perRow)
    const k = (i % perRow) / Math.max(1, perRow - 1)
    const t = row % 2 ? 1 - k : k
    const y = top + ((bottom - top) * (row + 0.5)) / rows + Math.sin(t * Math.PI * 2) * 14
    return { x: 80 + t * (w - 160), y, r }
  })
}

/** Draw an album page on a 2D canvas of `SNAP_W` × `SNAP_H`. */
export function drawSnapshot(ctx: CanvasRenderingContext2D, p: AlbumPage) {
  const W = SNAP_W
  const H = SNAP_H
  const [s0, s1] = SKY[p.season]
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.5)
  sky.addColorStop(0, s0)
  sky.addColorStop(1, s1)
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, W, H)
  // the lawn
  const [g0, g1] = GRASS[p.season]
  ctx.fillStyle = g0
  ctx.beginPath()
  ctx.ellipse(W / 2, H * 0.98, W * 0.8, H * 0.5, 0, Math.PI, 0)
  ctx.fill()
  ctx.fillStyle = g1
  ctx.fillRect(0, H * 0.7, W, H * 0.3)
  // the title
  ctx.fillStyle = '#5b4a6b'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.font = '600 68px Georgia, serif'
  ctx.fillText(p.label, W / 2, 120)
  ctx.font = '36px system-ui, sans-serif'
  ctx.fillStyle = '#7a6a86'
  ctx.fillText('My reading garden', W / 2, 172)
  drawPond(ctx, p, W * 0.72, H * 0.62)
  drawTree(ctx, p, W * 0.3, H * 0.64)
  // the bench in front of the tree
  ctx.fillStyle = '#8a6444'
  ctx.fillRect(W * 0.3 + 40, H * 0.64 - 46, 150, 20)
  ctx.fillStyle = '#9a7250'
  ctx.fillRect(W * 0.3 + 40, H * 0.64 - 14, 150, 12)
  ctx.fillStyle = '#7a5638'
  ctx.fillRect(W * 0.3 + 48, H * 0.64 - 2, 10, 26)
  ctx.fillRect(W * 0.3 + 172, H * 0.64 - 2, 10, 26)
  // the path: one stone per reading day, gold for a day she finished a book
  for (const [i, s] of stonePlaces(p.stones.length).entries()) {
    const stone = p.stones[i]
    ctx.beginPath()
    ctx.fillStyle = stone.gold ? '#e8c15a' : stone.color || '#b9b2a6'
    ctx.arc(s.x, s.y, stone.gold ? s.r * 1.35 : s.r, 0, Math.PI * 2)
    ctx.fill()
  }
  // the line and the app's name at the bottom
  ctx.fillStyle = 'rgba(255,255,255,0.75)'
  ctx.fillRect(0, H - 120, W, 120)
  ctx.fillStyle = '#5b4a6b'
  ctx.font = '600 40px system-ui, sans-serif'
  ctx.fillText(pageLine(p), W / 2, H - 66)
  ctx.font = '28px system-ui, sans-serif'
  ctx.fillStyle = '#8a7a96'
  ctx.fillText('Hanna’s Reading List', W / 2, H - 26)
}

function drawPond(ctx: CanvasRenderingContext2D, p: AlbumPage, x: number, y: number) {
  if (!p.pond) return
  const r = 90 + p.pond.radius * 150
  ctx.fillStyle = p.pond.frozen ? '#e4e8ef' : '#b9b2a6'
  ctx.beginPath()
  ctx.ellipse(x, y, r * 1.12, r * 0.5, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = p.pond.frozen ? '#d9ebf5' : '#7fb7d6'
  ctx.beginPath()
  ctx.ellipse(x, y, r, r * 0.42, 0, 0, Math.PI * 2)
  ctx.fill()
  if (p.pond.frozen) return
  for (let i = 0; i < Math.min(5, p.pond.series); i++) {
    const a = i * 2.4 + 0.6
    const lx = x + Math.cos(a) * r * 0.6
    const ly = y + Math.sin(a) * r * 0.25
    ctx.fillStyle = '#6fa35a'
    ctx.beginPath()
    ctx.ellipse(lx, ly, 22, 10, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#f7c3d6'
    ctx.beginPath()
    ctx.arc(lx + 6, ly - 4, 7, 0, Math.PI * 2)
    ctx.fill()
  }
}

function drawTree(ctx: CanvasRenderingContext2D, p: AlbumPage, x: number, ground: number) {
  const { tree } = p
  const g = tree.growth
  const r = 60 + 120 * g
  const trunk = 60 + 220 * g
  const w = 16 + 26 * g
  ctx.fillStyle = 'rgba(0,0,0,0.12)'
  ctx.beginPath()
  ctx.ellipse(x, ground + 6, r * 0.9, 22, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#7a5a40'
  ctx.fillRect(x - w / 2, ground - trunk, w, trunk)
  const top = ground - trunk - r * 0.45
  const blobs = 1 + Math.min(4, Math.floor(g * 5))
  const around: Array<[number, number]> = [
    [-0.75, 0.15],
    [0.75, 0.1],
    [0, -0.45],
    [0, 0.25],
  ]
  const centres = [{ x, y: top, r }, ...around.slice(0, blobs - 1).map(([dx, dy]) => ({ x: x + dx * r, y: top + dy * r, r: r * 0.72 }))]
  const bare = tree.look === 'bare'
  if (bare) {
    ctx.strokeStyle = '#7a5a40'
    ctx.lineCap = 'round'
    ctx.lineWidth = w * 0.45
    for (const dx of [-0.6, -0.2, 0.2, 0.6]) {
      ctx.beginPath()
      ctx.moveTo(x, ground - trunk)
      ctx.lineTo(x + dx * r, ground - trunk - r * 0.9)
      ctx.stroke()
    }
    if (tree.snow) {
      ctx.fillStyle = '#ffffff'
      for (const dx of [-0.6, 0.6]) {
        ctx.beginPath()
        ctx.ellipse(x + dx * r * 0.7, ground - trunk - r * 0.6, r * 0.18, r * 0.06, 0, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  } else {
    centres.forEach((c, i) => {
      ctx.fillStyle = CANOPY[tree.look][i % 2]
      ctx.beginPath()
      ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2)
      ctx.fill()
    })
  }
  // a little leaf per book, in the book's colour
  const golden = Math.PI * (3 - Math.sqrt(5))
  const n = tree.leaves.length
  tree.leaves.forEach((colour, i) => {
    const c = bare ? { x, y: ground - trunk - r * 0.5, r: r * 0.85 } : centres[i % centres.length]
    const d = Math.sqrt((i + 0.5) / Math.max(1, n)) * c.r * 0.85
    const lx = c.x + Math.cos(i * golden) * d
    const ly = c.y + Math.sin(i * golden) * d * 0.9
    ctx.save()
    ctx.translate(lx, ly)
    ctx.rotate(((i * 47) % 90) * (Math.PI / 180) - Math.PI / 4)
    ctx.fillStyle = colour
    ctx.beginPath()
    ctx.moveTo(-12, 0)
    ctx.lineTo(0, -7)
    ctx.lineTo(12, 0)
    ctx.lineTo(0, 7)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  })
  if (tree.lights) {
    const lights = ['#ffd978', '#ffb3c8', '#bfe3ff', '#fff1b8']
    for (let i = 0; i < 14; i++) {
      const c = centres[i % centres.length]
      ctx.fillStyle = lights[i % lights.length]
      ctx.beginPath()
      ctx.arc(c.x + Math.cos(i * 2.1) * c.r * 0.75, c.y + Math.sin(i * 2.1) * c.r * 0.6, 7, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

/** The page drawn as a PNG, or null where the device can't draw (no canvas). */
export async function snapshotBlob(p: AlbumPage): Promise<Blob | null> {
  const canvas = document.createElement('canvas')
  canvas.width = SNAP_W
  canvas.height = SNAP_H
  let ctx: CanvasRenderingContext2D | null = null
  try {
    ctx = canvas.getContext('2d')
  } catch {
    ctx = null
  }
  if (!ctx) return null
  drawSnapshot(ctx, p)
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), 'image/png'))
}
