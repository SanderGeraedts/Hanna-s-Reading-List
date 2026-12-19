import { useEffect, useMemo, useState } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { ThreeEvent } from '@react-three/fiber'
import type { Book } from '#/lib/library'
import type { Wallpaper } from '#/lib/room'
import { coverAtSize } from '#/lib/cover'
import { GALLERY_DESK, GALLERY_PHONE, galleryPictures } from '#/lib/gallery'
import type { DogPose, GalleryFrame, GalleryPicture } from '#/lib/gallery'
import { mergePainted } from './CosyExtras'
import type { Piece } from './CosyExtras'
import { RUG_COLOURS } from './CosyFloor'

/**
 * The gallery wall (T-0239 Design §4): a few frames, salon style, mixing covers of her best-rated
 * books with felt portraits of her dog. All the mouldings and mats are one painted mesh, and all
 * the pictures one mesh on one canvas: 2 draws, on a computer and on a phone.
 */

type V3 = [number, number, number]

/** the moulding's width and depth, and the cream mat's margin inside it */
export const MOULDING = 0.012
const MAT = 0.012
/** the mouldings take these in turn: warm oak, cream, the wallpaper's main colour (no gold) */
export const mouldingColours = (wallpaper: Wallpaper) => ['#b08d57', '#f5efe6', RUG_COLOURS[wallpaper].main]
const MAT_COLOUR = '#f6f0e4'

/** The picture inside a frame: its size (m). */
export const pictureSize = (f: GalleryFrame) => ({ w: f.w - 2 * (MOULDING + MAT), h: f.h - 2 * (MOULDING + MAT) })

/** Turns a point of a frame (from its centre) by its tilt and moves it to the frame's place. */
const placed = (f: GalleryFrame, dx: number, dy: number, z: number): V3 => {
  const c = Math.cos(f.tilt)
  const s = Math.sin(f.tilt)
  return [f.x + dx * c - dy * s, f.y + dx * s + dy * c, z]
}

export function frameGeometry(frames: readonly GalleryFrame[], wallpaper: Wallpaper): THREE.BufferGeometry {
  const colours = mouldingColours(wallpaper)
  const pieces: Piece[] = []
  frames.forEach((f, i) => {
    const colour = colours[i % colours.length]
    const rot: V3 = [0, 0, f.tilt]
    const m = MOULDING
    pieces.push(
      { geometry: new THREE.BoxGeometry(f.w, m, m), color: colour, position: placed(f, 0, f.h / 2 - m / 2, 0), rotation: rot },
      { geometry: new THREE.BoxGeometry(f.w, m, m), color: colour, position: placed(f, 0, -f.h / 2 + m / 2, 0), rotation: rot },
      { geometry: new THREE.BoxGeometry(m, f.h - 2 * m, m), color: colour, position: placed(f, -f.w / 2 + m / 2, 0, 0), rotation: rot },
      { geometry: new THREE.BoxGeometry(m, f.h - 2 * m, m), color: colour, position: placed(f, f.w / 2 - m / 2, 0, 0), rotation: rot },
      { geometry: new THREE.PlaneGeometry(f.w - 2 * m, f.h - 2 * m), color: MAT_COLOUR, position: placed(f, 0, 0, -m / 2 + 0.002), rotation: rot },
    )
  })
  return mergePainted(pieces)
}

/** The pictures' canvas: one cell a frame, side by side. */
export function pictureCells(frames: readonly GalleryFrame[], W: number, H: number): Array<{ x: number; y: number; w: number; h: number }> {
  const cellW = Math.floor(W / Math.max(1, frames.length))
  return frames.map((f, i) => {
    const p = pictureSize(f)
    let w = cellW - 4
    let h = Math.round((w * p.h) / p.w)
    if (h > H - 4) {
      h = H - 4
      w = Math.round((h * p.w) / p.h)
    }
    return { x: i * cellW + 2, y: 2, w, h }
  })
}

/** The pictures' geometry: a plane a frame, in front of its mat, mapped to its cell. */
export function pictureGeometry(frames: readonly GalleryFrame[], W: number, H: number): THREE.BufferGeometry {
  const cells = pictureCells(frames, W, H)
  const parts = frames.map((f, i) => {
    const p = pictureSize(f)
    const g = new THREE.PlaneGeometry(p.w, p.h)
    const c = cells[i]
    const uv = g.getAttribute('uv') as THREE.BufferAttribute
    for (let v = 0; v < uv.count; v++) uv.setXY(v, (c.x + uv.getX(v) * c.w) / W, 1 - (c.y + (1 - uv.getY(v)) * c.h) / H)
    g.rotateZ(f.tilt)
    const [x, y] = placed(f, 0, 0, 0)
    g.translate(x, y, 0.003)
    return g
  })
  const merged = mergeGeometries(parts, false)
  for (const g of parts) g.dispose()
  if (!merged) throw new Error('GalleryWall: pictures that cannot be merged')
  return merged
}

/** Which frame a tapped triangle belongs to (2 triangles a picture). */
export const frameAt = (faceIndex: number | undefined | null): number => (typeof faceIndex === 'number' && faceIndex >= 0 ? Math.floor(faceIndex / 2) : -1)

// ---------------------------------------------------------------------------
// Felt portraits of her dog
// ---------------------------------------------------------------------------

const FELT_BG = ['#efe3cf', '#dfe8d6', '#f1dde2', '#dde3f0']

function stitched(ctx: CanvasRenderingContext2D, draw: () => void, fill: string, scale: number) {
  ctx.fillStyle = fill
  draw()
  ctx.fill()
  // a stitched edge, a shade darker
  ctx.save()
  ctx.setLineDash([3 * scale, 3 * scale])
  ctx.lineWidth = 1.2 * scale
  ctx.strokeStyle = 'rgba(70, 50, 40, 0.35)'
  draw()
  ctx.stroke()
  ctx.restore()
}

const ellipse = (ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, rot = 0) => () => {
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2)
}

/** A felt portrait of her dog in one of four poses, in her own felt colours (coat, feathering, nose & eyes). */
export function paintDog(ctx: CanvasRenderingContext2D, cell: { x: number; y: number; w: number; h: number }, pose: DogPose, colours: readonly [string, string, string], oval = false) {
  const { x, y, w, h } = cell
  const [coat, feather, dark] = colours
  const u = Math.min(w, h) / 100
  const cx = x + w / 2
  const cy = y + h / 2
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, w, h)
  ctx.clip()
  ctx.fillStyle = FELT_BG[['sit', 'asleep', 'ball', 'book'].indexOf(pose)] ?? FELT_BG[0]
  ctx.fillRect(x, y, w, h)
  const eye = (ex: number, ey: number, closed: boolean) => {
    ctx.fillStyle = dark
    ctx.strokeStyle = dark
    if (closed) {
      ctx.lineWidth = 1.6 * u
      ctx.beginPath()
      ctx.arc(ex, ey, 3 * u, 0.2, Math.PI - 0.2)
      ctx.stroke()
    } else {
      ctx.beginPath()
      ctx.arc(ex, ey, 2.6 * u, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  const head = (hx: number, hy: number, closed: boolean, tilt = 0) => {
    // floppy feathered ears, the head, a pale muzzle, eyes and nose
    stitched(ctx, ellipse(ctx, hx - 15 * u, hy + 4 * u, 7 * u, 14 * u, 0.35 + tilt), feather, u)
    stitched(ctx, ellipse(ctx, hx + 15 * u, hy + 4 * u, 7 * u, 14 * u, -0.35 + tilt), feather, u)
    stitched(ctx, ellipse(ctx, hx, hy, 17 * u, 15 * u, tilt), coat, u)
    stitched(ctx, ellipse(ctx, hx, hy + 7 * u, 8 * u, 6 * u), '#fbf7f0', u)
    eye(hx - 6 * u, hy - 3 * u, closed)
    eye(hx + 6 * u, hy - 3 * u, closed)
    ctx.fillStyle = dark
    ctx.beginPath()
    ctx.ellipse(hx, hy + 4 * u, 3.2 * u, 2.4 * u, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  if (pose === 'asleep') {
    // curled up asleep: a round body, the tail round the front, the head resting on it
    stitched(ctx, ellipse(ctx, cx, cy + 12 * u, 34 * u, 20 * u), coat, u)
    stitched(ctx, ellipse(ctx, cx + 14 * u, cy + 26 * u, 22 * u, 6 * u, -0.15), feather, u)
    head(cx - 14 * u, cy + 4 * u, true, -0.25)
    ctx.fillStyle = 'rgba(70, 50, 40, 0.45)'
    ctx.font = `${10 * u}px sans-serif`
    ctx.fillText('z', cx + 14 * u, cy - 18 * u)
    ctx.fillText('z', cx + 22 * u, cy - 26 * u)
  } else {
    // sitting: body, front paws, head
    stitched(ctx, ellipse(ctx, cx, cy + 18 * u, 20 * u, 24 * u), coat, u)
    stitched(ctx, ellipse(ctx, cx - 8 * u, cy + 40 * u, 6 * u, 4 * u), feather, u)
    stitched(ctx, ellipse(ctx, cx + 8 * u, cy + 40 * u, 6 * u, 4 * u), feather, u)
    head(cx, cy - 12 * u, false, pose === 'book' ? 0.12 : 0)
    if (pose === 'ball') {
      stitched(ctx, ellipse(ctx, cx + 28 * u, cy + 38 * u, 8 * u, 8 * u), '#e46d5a', u)
      ctx.strokeStyle = '#fbf6ec'
      ctx.lineWidth = 1.5 * u
      ctx.beginPath()
      ctx.arc(cx + 28 * u, cy + 38 * u, 5 * u, 0.5, 2.4)
      ctx.stroke()
    }
    if (pose === 'book') {
      // a little book between her paws
      ctx.fillStyle = '#c9b6e4'
      ctx.fillRect(cx - 14 * u, cy + 30 * u, 28 * u, 14 * u)
      ctx.fillStyle = '#fbf6ec'
      ctx.fillRect(cx - 12 * u, cy + 32 * u, 11 * u, 10 * u)
      ctx.fillRect(cx + 1 * u, cy + 32 * u, 11 * u, 10 * u)
    }
  }
  if (oval) ovalMat(ctx, cell)
  ctx.restore()
}

/** An empty felt frame: lilac felt with a small stitched heart (no dog met yet). */
export function paintEmpty(ctx: CanvasRenderingContext2D, cell: { x: number; y: number; w: number; h: number }, oval = false) {
  const { x, y, w, h } = cell
  const u = Math.min(w, h) / 100
  ctx.save()
  ctx.fillStyle = '#c9b6e4'
  ctx.fillRect(x, y, w, h)
  const hx = x + w / 2
  const hy = y + h / 2
  const heart = () => {
    ctx.beginPath()
    ctx.moveTo(hx, hy + 12 * u)
    ctx.bezierCurveTo(hx - 20 * u, hy - 2 * u, hx - 9 * u, hy - 16 * u, hx, hy - 5 * u)
    ctx.bezierCurveTo(hx + 9 * u, hy - 16 * u, hx + 20 * u, hy - 2 * u, hx, hy + 12 * u)
  }
  ctx.fillStyle = '#f1dde2'
  heart()
  ctx.fill()
  ctx.setLineDash([3 * u, 3 * u])
  ctx.lineWidth = 1.4 * u
  ctx.strokeStyle = 'rgba(90, 60, 110, 0.55)'
  heart()
  ctx.stroke()
  if (oval) ovalMat(ctx, cell)
  ctx.restore()
}

/** The oval mat: cream round an oval opening. */
function ovalMat(ctx: CanvasRenderingContext2D, { x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  ctx.save()
  ctx.setLineDash([])
  ctx.fillStyle = MAT_COLOUR
  ctx.beginPath()
  ctx.rect(x, y, w, h)
  ctx.ellipse(x + w / 2, y + h / 2, w * 0.44, h * 0.44, 0, 0, Math.PI * 2)
  ctx.fill('evenodd')
  ctx.restore()
}

/** The pictures' canvas, painted now, with each cover drawn in when it has loaded (its colour until then, or if it won't). */
function usePictures(frames: readonly GalleryFrame[], pictures: readonly GalleryPicture[], colours: readonly [string, string, string], W: number, H: number) {
  const key = pictures.map((p) => (p.kind === 'cover' ? `c:${p.book.id}|${p.book.coverUrl}|${p.book.color}` : p.kind === 'dog' ? `d:${p.pose}` : 'e')).join(',') + colours.join('')
  const [tex, setTex] = useState<THREE.CanvasTexture | null>(null)
  useEffect(() => {
    if (typeof document === 'undefined') return
    const c = document.createElement('canvas')
    c.width = W
    c.height = H
    const ctx = c.getContext('2d')
    if (!ctx) return
    const cells = pictureCells(frames, W, H)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    let gone = false
    pictures.forEach((p, i) => {
      const cell = cells[i]
      const oval = !!frames[i].oval
      if (p.kind === 'dog') paintDog(ctx, cell, p.pose, colours, oval)
      else if (p.kind === 'empty') paintEmpty(ctx, cell, oval)
      else {
        ctx.fillStyle = p.book.color || '#8e6b54'
        ctx.fillRect(cell.x, cell.y, cell.w, cell.h)
        const img = new Image()
        img.crossOrigin = 'anonymous'
        img.onload = () => {
          if (gone) return
          ctx.drawImage(img, cell.x, cell.y, cell.w, cell.h)
          t.needsUpdate = true
        }
        img.src = coverAtSize(p.book.coverUrl!, 'M')
      }
    })
    setTex(t)
    return () => {
      gone = true
      t.dispose()
    }
  }, [key, W, H, frames]) // eslint-disable-line react-hooks/exhaustive-deps
  return tex
}

export function GalleryWall({
  covers,
  dog,
  wallpaper,
  portrait,
  onOpen,
  lite,
}: {
  /** her best-rated covers (galleryCovers), best first */
  covers: readonly Book[]
  /** her dog's felt colours, or null when she hasn't met her dog yet */
  dog: readonly [string, string, string] | null
  wallpaper: Wallpaper
  portrait: boolean
  /** opens a book (null while a book is open, a drag or arranging is on) */
  onOpen: ((id: string) => void) | null
  lite: boolean
}) {
  const frames = portrait ? GALLERY_PHONE : GALLERY_DESK
  const [W, H] = portrait ? [512, 256] : [1024, 512]
  const pictures = useMemo(() => galleryPictures(frames, covers, !!dog), [frames, covers, dog])
  const fg = useMemo(() => frameGeometry(frames, wallpaper), [frames, wallpaper])
  useEffect(() => () => fg.dispose(), [fg])
  const pg = useMemo(() => pictureGeometry(frames, W, H), [frames, W, H])
  useEffect(() => () => pg.dispose(), [pg])
  const tex = usePictures(frames, pictures, dog ?? ['#f6eee2', '#fbf7f0', '#8a5a4e'], W, H)
  const m = useMemo(
    () => ({
      frame: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }),
      picture: new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 }),
    }),
    [tex],
  )
  useEffect(() => () => Object.values(m).forEach((x) => x.dispose()), [m])
  const tappable = (e: ThreeEvent<PointerEvent | MouseEvent>) => {
    const p = pictures[frameAt(e.faceIndex)]
    return onOpen && p?.kind === 'cover' ? p.book.id : null
  }
  return (
    <group>
      {/* no shadow of its own: flat on the wall it barely shows, and it would cost a draw per shadow light */}
      <mesh geometry={fg} material={m.frame} raycast={() => null} />
      <mesh
        geometry={pg}
        material={m.picture}
        onClick={(e) => {
          const id = tappable(e)
          if (!id) return
          // a drag is not a tap, and a tap never starts a pan
          e.stopPropagation()
          if (e.delta < 5) onOpen?.(id)
        }}
        onPointerMove={(e) => {
          if (!lite) document.body.style.cursor = tappable(e) ? 'pointer' : ''
        }}
        onPointerOut={() => {
          document.body.style.cursor = ''
        }}
      />
    </group>
  )
}
