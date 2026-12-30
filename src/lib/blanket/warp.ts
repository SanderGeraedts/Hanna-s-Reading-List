import { LINEAR_OF, byteOf } from './paintSquare'
import type { Slice } from './yarnArt'

/**
 * Lays a flat painted picture over a curved surface, without any 3D code (T-0293): the surface is a grid
 * of points on the screen, worked out beforehand (drape.ts, basketFold.ts). Each spot is the average of
 * four looks at the picture, in linear light, so edges and thin yarn stay smooth.
 */

export interface Mesh {
  /** Grid points across and down; the picture is stretched evenly over them. */
  cols: number
  rows: number
  /** Per point: its place in the target, how near it is (more is nearer) and how much light it gets (1 = as painted). */
  x: Float32Array
  y: Float32Array
  z: Float32Array
  light: Float32Array
}

export const emptyMesh = (cols: number, rows: number): Mesh => {
  const n = cols * rows
  return { cols, rows, x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n), light: new Float32Array(n) }
}

const SS = 2

/** A picture and where its top left belongs. */
export interface Placed {
  image: ImageData
  x: number
  y: number
}

/** Draws the rows of the grid from `from` up to `to` into a picture just large enough. */
export async function warp(src: ImageData, mesh: Mesh, pause?: Slice, from = 0, to = mesh.rows - 1): Promise<Placed> {
  const { x, y, z, light, cols, rows } = mesh
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity]
  for (let p = from * cols; p < Math.min(rows, to + 1) * cols; p++) {
    x0 = Math.min(x0, x[p])
    x1 = Math.max(x1, x[p])
    y0 = Math.min(y0, y[p])
    y1 = Math.max(y1, y[p])
  }
  x0 = Math.floor(x0)
  y0 = Math.floor(y0)
  const width = Math.max(1, Math.ceil(x1) - x0)
  const height = Math.max(1, Math.ceil(y1) - y0)
  const W = width * SS
  const H = height * SS
  const near = new Float32Array(W * H).fill(-Infinity)
  const own = new Float32Array(W * H * 4)
  const px = new Uint32Array(src.data.buffer, src.data.byteOffset, src.width * src.height)
  const sw = src.width
  const sh = src.height
  const us = sw / (cols - 1)
  const vs = sh / (rows - 1)

  const triangle = (a: number, b: number, c: number) => {
    const ax = (x[a] - x0) * SS
    const ay = (y[a] - y0) * SS
    const bx = (x[b] - x0) * SS - ax
    const by = (y[b] - y0) * SS - ay
    const cx = (x[c] - x0) * SS - ax
    const cy = (y[c] - y0) * SS - ay
    const area = bx * cy - by * cx
    if (Math.abs(area) < 1e-6) return
    const top = Math.max(0, Math.ceil(ay + Math.min(0, by, cy) - 0.5))
    const bottom = Math.min(H - 1, Math.floor(ay + Math.max(0, by, cy) - 0.5))
    const left = Math.max(0, Math.ceil(ax + Math.min(0, bx, cx) - 0.5))
    const right = Math.min(W - 1, Math.floor(ax + Math.max(0, bx, cx) - 0.5))
    const ua = (a % cols) * us - 0.5
    const va = Math.floor(a / cols) * vs - 0.5
    const ub = (b % cols) * us - 0.5 - ua
    const vb = Math.floor(b / cols) * vs - 0.5 - va
    const uc = (c % cols) * us - 0.5 - ua
    const vc = Math.floor(c / cols) * vs - 0.5 - va
    for (let sy = top; sy <= bottom; sy++) {
      const dy = sy + 0.5 - ay
      for (let sx = left; sx <= right; sx++) {
        const dx = sx + 0.5 - ax
        const f = (dx * cy - dy * cx) / area
        const g = (bx * dy - by * dx) / area
        if (f < -1e-5 || g < -1e-5 || f + g > 1.00001) continue
        const q = sy * W + sx
        const depth = z[a] + f * (z[b] - z[a]) + g * (z[c] - z[a])
        if (depth < near[q]) continue
        const u = ua + f * ub + g * uc
        const v = va + f * vb + g * vc
        const iu = Math.floor(u)
        const iv = Math.floor(v)
        const fu = u - iu
        const fv = v - iv
        let r = 0
        let gr = 0
        let bl = 0
        let al = 0
        for (let k = 0; k < 4; k++) {
          const tx = iu + (k & 1)
          const ty = iv + (k >> 1)
          if (tx < 0 || ty < 0 || tx >= sw || ty >= sh) continue
          const c4 = px[ty * sw + tx]
          const w = ((k & 1 ? fu : 1 - fu) * (k >> 1 ? fv : 1 - fv) * (c4 >>> 24)) / 255
          if (!w) continue
          r += LINEAR_OF[c4 & 255] * w
          gr += LINEAR_OF[(c4 >> 8) & 255] * w
          bl += LINEAR_OF[(c4 >> 16) & 255] * w
          al += w
        }
        if (al < 0.004) continue
        const l = light[a] + f * (light[b] - light[a]) + g * (light[c] - light[a])
        // seen through the edge of what lies in front, what is behind it still counts
        const o = q * 4
        const rest = 1 - al
        own[o] = r * l + own[o] * rest
        own[o + 1] = gr * l + own[o + 1] * rest
        own[o + 2] = bl * l + own[o + 2] * rest
        own[o + 3] = al + own[o + 3] * rest
        if (al > 0.5) near[q] = depth
      }
    }
  }

  for (let r = from; r < Math.min(to, rows - 1); r++) {
    for (let c = 0; c < cols - 1; c++) {
      const p = r * cols + c
      triangle(p, p + 1, p + cols)
      triangle(p + 1, p + cols + 1, p + cols)
    }
    if (pause) await pause()
  }

  const image = new ImageData(width, height)
  const d = image.data
  for (let py = 0, o = 0; py < height; py++) {
    for (let qx = 0; qx < width; qx++, o += 4) {
      const p = (py * SS * W + qx * SS) * 4
      const q = p + W * 4
      const a = own[p + 3] + own[p + 7] + own[q + 3] + own[q + 7]
      if (!a) continue
      for (let k = 0; k < 3; k++) d[o + k] = byteOf((own[p + k] + own[p + 4 + k] + own[q + k] + own[q + 4 + k]) / a)
      d[o + 3] = Math.round((a / SS / SS) * 255)
    }
    if (pause && py % 32 === 31) await pause()
  }
  return { image, x: x0, y: y0 }
}
