import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import type { ThreeEvent } from '@react-three/fiber'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Book } from '#/lib/library'
import type { BookendSlot, CompanionSlot } from '#/lib/shelfLayout'
import { BOOKEND, SLIM_CD } from '#/lib/shelfLife'
import type { BookendKind } from '#/lib/shelfLife'
import { SLIM_CD_ATLAS, paintSlimCd } from './textures'
import { dartboardMaterial } from './darts/DartsLook'

/**
 * Life on the shelf (BOOKS B), the pieces that aren't books: the bookends at the ends of the rows
 * and the slim CD case leaning next to a paper book she also listens to. Every bookend is three
 * draws (its stand, its figure, its little face), from geometry and materials made once and
 * shared by every shelf, never disposed; a CD case is one draw.
 */

const W = BOOKEND.w
const H = BOOKEND.h
const D = BOOKEND.d
const PLATE = 0.008
const BASE = 0.007

/** The pastel figure colour of each bookend (the earned ones in their own colours). */
const FIGURE: Record<BookendKind, { color: string; metal?: boolean; rough?: number; face?: string; real?: boolean }> = {
  // the real ones (T-0227): no cream stand, the whole bookend in its own heavy material
  oak: { color: '#9a6a3c', rough: 0.78, face: '#6e4626', real: true },
  iron: { color: '#2b2b2e', rough: 0.6, face: '#5a4636', real: true },
  marble: { color: '#ebe7e0', rough: 0.32, face: '#a39d94', real: true },
  cat: { color: '#c9b6e4' },
  owl: { color: '#e9c9a3' },
  fox: { color: '#f4b393' },
  bunny: { color: '#f6c6d0' },
  bear: { color: '#b9d4ee' },
  dog: { color: '#d9b48a' },
  darts: { color: '#141214' },
  series: { color: '#e2b544', metal: true },
  creature: { color: '#b8e0c2' },
}

const box = (w: number, h: number, d: number, x: number, y: number, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z)
const ball = (r: number, x: number, y: number, z = 0, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 14, 10).scale(sx, sy, sz).translate(x, y, z)
const cone = (r: number, h: number, x: number, y: number, z = 0, rz = 0) => new THREE.ConeGeometry(r, h, 10).rotateZ(rz).translate(x, y, z)
const cyl = (rt: number, rb: number, h: number, x: number, y: number, z = 0) => new THREE.CylinderGeometry(rt, rb, h, 16).translate(x, y, z)
/** A flat disc facing her (+z). */
const disc = (r: number, x: number, y: number, z: number) => new THREE.CircleGeometry(r, 16).translate(x, y, z)

const merge = (parts: THREE.BufferGeometry[]) => {
  // every part as plain triangles with the same attributes, so they merge into one draw
  const plain = parts.map((g) => {
    const n = g.index ? g.toNonIndexed() : g
    for (const name of Object.keys(n.attributes)) if (name !== 'position' && name !== 'normal' && name !== 'uv') n.deleteAttribute(name)
    return n
  })
  return mergeGeometries(plain)!
}

/**
 * Each bookend's figure and face, in its own frame: the bottom-centre of the bookend at the origin,
 * her side towards +z, the upright plate on the left (against the books) and the figure sitting
 * on the base to its right.
 */
function figureParts(kind: BookendKind): { body: THREE.BufferGeometry[]; face: THREE.BufferGeometry[] } {
  const cx = PLATE / 2 + 0.006 // the figure's centre, a little right of the middle
  const y0 = BASE
  const front = 0.03
  // the real ones stand right against the books: their left side is the bookend's left side
  const left = -W / 2
  const deep = D - 0.02
  switch (kind) {
    case 'oak': {
      // a heavy block of oak, as tall as the bookend (a leaning book rests on its top corner), its
      // top a little rounded towards her, a fine groove across its front
      const w = W * 0.5
      return {
        body: [box(w, H - 0.006, deep, left + w / 2, (H - 0.006) / 2), new THREE.CylinderGeometry(0.006, 0.006, w, 10).rotateZ(Math.PI / 2).translate(left + w / 2, H - 0.006, deep / 2 - 0.006), box(w, 0.006, deep - 0.006, left + w / 2, H - 0.003, -0.003)],
        face: [box(w * 0.7, 0.003, 0.002, left + w / 2, H * 0.18, deep / 2 + 0.001)],
      }
    }
    case 'iron':
      // a black iron L-bracket: a thin upright plate and its foot, on a little cork pad
      return {
        body: [box(0.004, H, deep, left + 0.002, H / 2), box(W * 0.75, 0.003, deep, left + (W * 0.75) / 2, 0.0025)],
        face: [box(W * 0.72, 0.001, deep - 0.01, left + (W * 0.75) / 2, 0.0005)],
      }
    case 'marble': {
      // pale marble in two steps: a tall slab against the books and a low block beside it, a few grey veins on its front
      const w = W * 0.62
      const slab = w * 0.42
      return {
        body: [box(slab, H, deep, left + slab / 2, H / 2), box(w, H * 0.42, deep, left + w / 2, H * 0.21)],
        face: [
          new THREE.BoxGeometry(slab * 0.9, 0.0012, 0.001).rotateZ(0.9).translate(left + slab / 2, H * 0.7, deep / 2 + 0.0005),
          box(w * 0.5, 0.001, 0.001, left + w * 0.6, H * 0.25, deep / 2 + 0.0005),
        ],
      }
    }
    case 'cat':
      return {
        body: [ball(0.03, cx, y0 + 0.03, 0, 1, 1.05, 0.9), ball(0.024, cx, y0 + 0.082), cone(0.009, 0.022, cx - 0.013, y0 + 0.106, 0, 0.25), cone(0.009, 0.022, cx + 0.013, y0 + 0.106, 0, -0.25), cyl(0.004, 0.004, 0.05, cx + 0.03, y0 + 0.03, -0.01)],
        face: [ball(0.0032, cx - 0.008, y0 + 0.086, 0.021), ball(0.0032, cx + 0.008, y0 + 0.086, 0.021), ball(0.0025, cx, y0 + 0.078, 0.023)],
      }
    case 'owl':
      return {
        body: [ball(0.032, cx, y0 + 0.045, 0, 1, 1.4, 0.85), cone(0.008, 0.02, cx - 0.017, y0 + 0.095, 0, 0.35), cone(0.008, 0.02, cx + 0.017, y0 + 0.095, 0, -0.35)],
        face: [disc(0.009, cx - 0.011, y0 + 0.068, front - 0.003), disc(0.009, cx + 0.011, y0 + 0.068, front - 0.003), cone(0.004, 0.01, cx, y0 + 0.056, front - 0.002, Math.PI)],
      }
    case 'fox':
      return {
        body: [ball(0.029, cx, y0 + 0.03, 0, 1, 1, 0.9), ball(0.023, cx, y0 + 0.078), cone(0.009, 0.026, cx - 0.013, y0 + 0.104, 0, 0.3), cone(0.009, 0.026, cx + 0.013, y0 + 0.104, 0, -0.3), ball(0.012, cx + 0.03, y0 + 0.018, 0, 1.6, 0.8, 0.9)],
        face: [ball(0.0032, cx - 0.008, y0 + 0.083, 0.02), ball(0.0032, cx + 0.008, y0 + 0.083, 0.02), ball(0.003, cx, y0 + 0.072, 0.024)],
      }
    case 'bunny':
      return {
        body: [ball(0.03, cx, y0 + 0.03, 0, 1, 1, 0.9), ball(0.022, cx, y0 + 0.075), ball(0.007, cx - 0.008, y0 + 0.115, 0, 1, 3, 0.7), ball(0.007, cx + 0.008, y0 + 0.115, 0, 1, 3, 0.7), ball(0.009, cx + 0.03, y0 + 0.022)],
        face: [ball(0.003, cx - 0.008, y0 + 0.08, 0.019), ball(0.003, cx + 0.008, y0 + 0.08, 0.019), ball(0.0028, cx, y0 + 0.071, 0.021)],
      }
    case 'bear':
      return {
        body: [ball(0.031, cx, y0 + 0.031, 0, 1, 1, 0.9), ball(0.025, cx, y0 + 0.083), ball(0.009, cx - 0.018, y0 + 0.103), ball(0.009, cx + 0.018, y0 + 0.103)],
        face: [ball(0.0032, cx - 0.009, y0 + 0.088, 0.022), ball(0.0032, cx + 0.009, y0 + 0.088, 0.022), ball(0.0045, cx, y0 + 0.078, 0.023)],
      }
    case 'dog':
      // a friendly dog with floppy ears (not her dog's name anywhere: that is hers alone)
      return {
        body: [ball(0.03, cx, y0 + 0.03, 0, 1.05, 1, 0.9), ball(0.024, cx, y0 + 0.08), ball(0.011, cx, y0 + 0.072, 0.019, 1, 0.8, 1), ball(0.009, cx - 0.024, y0 + 0.078, 0, 0.7, 1.7, 0.9), ball(0.009, cx + 0.024, y0 + 0.078, 0, 0.7, 1.7, 0.9)],
        face: [ball(0.0032, cx - 0.009, y0 + 0.089, 0.021), ball(0.0032, cx + 0.009, y0 + 0.089, 0.021), ball(0.0042, cx, y0 + 0.075, 0.03)],
      }
    case 'darts':
      // a little dartboard on a stand, in a real board's colours (Hanna, 13 December 2026)
      return {
        body: [cyl(0.034, 0.034, 0.012, 0, 0, 0).rotateX(Math.PI / 2).translate(cx, y0 + 0.07, 0), box(0.01, 0.04, 0.01, cx, y0 + 0.02, -0.004)],
        face: [disc(0.03, cx, y0 + 0.07, 0.0065)],
      }
    case 'series':
      // a gold trophy cup: one for every five series she finished
      return {
        body: [box(0.04, 0.01, 0.03, cx, y0 + 0.005), cyl(0.005, 0.007, 0.03, cx, y0 + 0.025), cyl(0.026, 0.012, 0.045, cx, y0 + 0.062), ball(0.008, cx - 0.028, y0 + 0.068, 0, 0.6, 1.2, 0.4), ball(0.008, cx + 0.028, y0 + 0.068, 0, 0.6, 1.2, 0.4)],
        face: [box(0.026, 0.006, 0.002, cx, y0 + 0.005, 0.016)],
      }
    case 'creature':
      // a little round grown-up creature with two horns
      return {
        body: [ball(0.034, cx, y0 + 0.04, 0, 1, 1.15, 0.9), cone(0.006, 0.02, cx - 0.014, y0 + 0.085, 0, 0.3), cone(0.006, 0.02, cx + 0.014, y0 + 0.085, 0, -0.3), ball(0.008, cx - 0.03, y0 + 0.012), ball(0.008, cx + 0.03, y0 + 0.012)],
        face: [ball(0.0045, cx - 0.011, y0 + 0.052, 0.029), ball(0.0045, cx + 0.011, y0 + 0.052, 0.029), box(0.01, 0.002, 0.002, cx, y0 + 0.04, 0.031)],
      }
  }
}

interface BookendLook {
  /** the cream ceramic stand of the animals and the earned ones; a real bookend has none (two draws) */
  stand: THREE.BufferGeometry | null
  body: THREE.BufferGeometry
  face: THREE.BufferGeometry
  bodyMat: THREE.Material
  faceMat: THREE.Material
}
const looks = new Map<BookendKind, BookendLook>()
let standMat: THREE.Material | null = null
let standGeo: THREE.BufferGeometry | null = null

/** A bookend's three pieces (a real one's two), made once per kind. */
export function bookendLook(kind: BookendKind): BookendLook {
  const known = looks.get(kind)
  if (known) return known
  // the stand: a base and the upright plate the books lean on, glazed cream like a ceramic
  standGeo ??= merge([box(W, BASE, D - 0.01, 0, BASE / 2), box(PLATE, H, D - 0.01, -W / 2 + PLATE / 2, H / 2)])
  standMat ??= new THREE.MeshStandardMaterial({ color: '#f3ece2', roughness: 0.45 })
  const parts = figureParts(kind)
  const fig = FIGURE[kind]
  const look: BookendLook = {
    stand: fig.real ? null : standGeo,
    body: merge(parts.body),
    face: merge(parts.face),
    bodyMat: new THREE.MeshStandardMaterial({ color: fig.color, roughness: fig.rough ?? (fig.metal ? 0.3 : 0.55), metalness: fig.metal ? 0.8 : 0 }),
    faceMat: fig.face
      ? new THREE.MeshStandardMaterial({ color: fig.face, roughness: 0.8 })
      : kind === 'darts'
        ? dartboardMaterial()
        : kind === 'owl'
          ? new THREE.MeshStandardMaterial({ color: '#fbf6ec', roughness: 0.6 })
          : kind === 'series'
            ? new THREE.MeshStandardMaterial({ color: '#5a3a06', roughness: 0.5 })
            : new THREE.MeshStandardMaterial({ color: '#2b2230', roughness: 0.4 }),
  }
  looks.set(kind, look)
  return look
}

export function Bookends({ items }: { items: BookendSlot[] }) {
  return (
    <>
      {items.map((b) => (
        <PlacedBookend key={`${b.row}:${b.kind}`} slot={b} />
      ))}
    </>
  )
}

function PlacedBookend({ slot }: { slot: BookendSlot }) {
  const group = useRef<THREE.Group>(null)
  useFrame((_, dt) => {
    const g = group.current
    if (!g) return
    const d = Math.min(dt, 0.05)
    g.position.x = THREE.MathUtils.damp(g.position.x, slot.x, 8, d)
    g.position.y = THREE.MathUtils.damp(g.position.y, slot.floorY, 8, d)
  })
  const look = bookendLook(slot.kind)
  return (
    <group ref={group} position={[slot.x, slot.floorY, slot.z]}>
      {look.stand && <mesh geometry={look.stand} material={standMat!} castShadow receiveShadow />}
      <mesh geometry={look.body} material={look.bodyMat} castShadow />
      <mesh geometry={look.face} material={look.faceMat} />
    </group>
  )
}

let slimGeo: THREE.BufferGeometry | null = null
/**
 * The slim case as ONE draw (UX review): a box whose faces all read from one picture
 * (paintSlimCd), each face mapped to its part of it. BoxGeometry face order: +x, -x (the sides:
 * plastic over the insert), +y, -y (plastic), +z (her side: the spine), -z (plastic).
 */
export function slimCaseGeometry() {
  if (slimGeo) return slimGeo
  const g = new THREE.BoxGeometry(SLIM_CD.t, SLIM_CD.h, SLIM_CD.w)
  const uv = g.attributes.uv
  const parts = [SLIM_CD_ATLAS.cover, SLIM_CD_ATLAS.cover, SLIM_CD_ATLAS.plastic, SLIM_CD_ATLAS.plastic, SLIM_CD_ATLAS.spine, SLIM_CD_ATLAS.plastic]
  for (let face = 0; face < 6; face++) {
    const [u0, u1] = parts[face]
    for (let k = 0; k < 4; k++) {
      const i = face * 4 + k
      uv.setX(i, u0 + uv.getX(i) * (u1 - u0))
    }
  }
  // one group, one material: one draw
  g.clearGroups()
  slimGeo = g
  return g
}

/** The slim CD cases leaning next to paper books she also listens to; tapping one opens the book. */
export function SlimCases({ items, books, onOpen }: { items: CompanionSlot[]; books: Map<string, Book>; onOpen: ((id: string) => void) | null }) {
  return (
    <>
      {items.map((c) => {
        const book = books.get(c.id)
        if (!book) return null
        return <SlimCase key={c.id} slot={c} book={book} onOpen={onOpen} />
      })}
    </>
  )
}

function SlimCase({ slot, book, onOpen }: { slot: CompanionSlot; book: Book; onOpen: ((id: string) => void) | null }) {
  const group = useRef<THREE.Group>(null)
  // clear glossy plastic: the gloss is the plastic's, the picture carries the insert, hinges and title
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const material = useMemo(() => new THREE.MeshStandardMaterial({ map: paintSlimCd(book), roughness: 0.12, metalness: 0.05 }), [book.title, book.color])
  useEffect(
    () => () => {
      material.map?.dispose()
      material.dispose()
    },
    [material],
  )
  useFrame((_, dt) => {
    const g = group.current
    if (!g) return
    const d = Math.min(dt, 0.05)
    g.position.x = THREE.MathUtils.damp(g.position.x, slot.x, 8, d)
    g.position.y = THREE.MathUtils.damp(g.position.y, slot.y, 8, d)
  })
  const click = (e: ThreeEvent<MouseEvent>) => {
    if (!onOpen) return
    e.stopPropagation()
    onOpen(slot.id)
  }
  return (
    <group ref={group} position={[slot.x, slot.y, slot.z]} rotation={[0, 0, slot.lean]}>
      <mesh geometry={slimCaseGeometry()} material={material} castShadow receiveShadow onClick={click} />
    </group>
  )
}
