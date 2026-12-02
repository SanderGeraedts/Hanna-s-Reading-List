import { useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { TreasureSlot } from '#/lib/shelfLayout'
import type { TreasureKind } from '#/lib/shelfTreasures'

/**
 * Shelf treasures on the shelf (shelfTreasures): small, cute, low-poly objects she earned. Each is
 * two draws (its body and one accent), from geometry and materials made once per kind and shared,
 * never disposed; at most 12 stand on the shelf, so a phone draws at most 24 more meshes.
 *
 * Every model is in its own frame: the bottom-centre at the origin, her side towards +z, within
 * the treasure's footprint (TREASURE in shelfLayout: 5 cm wide and deep, at most 10 cm tall).
 */

const SEG = 10
const box = (w: number, h: number, d: number, x: number, y: number, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z)
const ball = (r: number, x: number, y: number, z = 0, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, SEG, 8).scale(sx, sy, sz).translate(x, y, z)
const cyl = (rt: number, rb: number, h: number, x: number, y: number, z = 0) => new THREE.CylinderGeometry(rt, rb, h, SEG).translate(x, y, z)
const cone = (r: number, h: number, x: number, y: number, z = 0, rz = 0) => new THREE.ConeGeometry(r, h, SEG).rotateZ(rz).translate(x, y, z)
const ring = (r: number, tube: number, x: number, y: number, z = 0) => new THREE.TorusGeometry(r, tube, 6, 16).translate(x, y, z)
/** a flat disc facing her (+z) */
const disc = (r: number, x: number, y: number, z: number) => new THREE.CircleGeometry(r, 14).translate(x, y, z)
/** a cylinder lying on its side, its round face towards her */
const coin = (r: number, t: number, x: number, y: number, z = 0) => new THREE.CylinderGeometry(r, r, t, 14).rotateX(Math.PI / 2).translate(x, y, z)

const merge = (parts: THREE.BufferGeometry[]) => {
  const plain = parts.map((g) => {
    const n = g.index ? g.toNonIndexed() : g
    for (const name of Object.keys(n.attributes)) if (name !== 'position' && name !== 'normal' && name !== 'uv') n.deleteAttribute(name)
    return n
  })
  return mergeGeometries(plain)!
}

interface Look {
  body: THREE.BufferGeometry[]
  accent: THREE.BufferGeometry[]
  bodyColor: string
  accentColor: string
  metal?: boolean
  glow?: boolean
}

function lookOf(kind: TreasureKind): Look {
  switch (kind) {
    case 'sword':
      // a little sword standing in a stone
      return {
        body: [box(0.007, 0.058, 0.003, 0, 0.044), cone(0.0035, 0.008, 0, 0.011, 0, Math.PI), box(0.03, 0.005, 0.006, 0, 0.075)],
        accent: [ball(0.016, 0, 0.008, 0, 1.2, 0.6, 1), cyl(0.003, 0.003, 0.014, 0, 0.084), ball(0.0045, 0, 0.094)],
        bodyColor: '#dfe5ec',
        accentColor: '#9a8b7a',
        metal: true,
      }
    case 'teacup':
      // a teacup on its saucer
      return {
        body: [cyl(0.022, 0.019, 0.004, 0, 0.002), cyl(0.016, 0.011, 0.022, 0, 0.015), ring(0.006, 0.0022, 0.0165, 0.016)],
        accent: [cyl(0.0145, 0.0145, 0.001, 0, 0.0255)],
        bodyColor: '#f8d7e0',
        accentColor: '#a4643a',
      }
    case 'magnifier':
      // a magnifying glass on a little stand
      return {
        body: [cyl(0.004, 0.004, 0.032, 0, 0.022), ring(0.016, 0.003, 0, 0.056), cyl(0.012, 0.014, 0.005, 0, 0.0025)],
        accent: [disc(0.0145, 0, 0.056, 0)],
        bodyColor: '#8a5a3c',
        accentColor: '#bfe3f2',
      }
    case 'rocket':
      return {
        body: [cyl(0.009, 0.011, 0.045, 0, 0.032), cone(0.009, 0.02, 0, 0.0645)],
        accent: [box(0.004, 0.016, 0.014, 0.012, 0.016), box(0.004, 0.016, 0.014, -0.012, 0.016), box(0.014, 0.016, 0.004, 0, 0.016, -0.01), disc(0.0045, 0, 0.04, 0.0105)],
        bodyColor: '#f3f0ea',
        accentColor: '#e07a6a',
      }
    case 'ghost':
      // a friendly little ghost
      return {
        body: [ball(0.017, 0, 0.034, 0, 1, 1.25, 0.9), cyl(0.017, 0.019, 0.02, 0, 0.012)],
        accent: [ball(0.0028, -0.006, 0.04, 0.015), ball(0.0028, 0.006, 0.04, 0.015), ball(0.0035, 0, 0.03, 0.015, 1, 1.3, 0.6)],
        bodyColor: '#fbf8f2',
        accentColor: '#2b2230',
      }
    case 'heart':
      // a little heart on a gold stand
      return {
        body: [ball(0.011, -0.0075, 0.05, 0, 1, 1, 0.6), ball(0.011, 0.0075, 0.05, 0, 1, 1, 0.6), cone(0.0175, 0.026, 0, 0.034, 0, Math.PI).scale(1, 1, 0.6)],
        accent: [cyl(0.014, 0.016, 0.006, 0, 0.003), cyl(0.0025, 0.0025, 0.02, 0, 0.012)],
        bodyColor: '#f08aa6',
        accentColor: '#e2b544',
      }
    case 'compass':
      // a brass compass standing up, its face towards her
      return {
        body: [coin(0.019, 0.008, 0, 0.026), ring(0.004, 0.0015, 0, 0.048), box(0.024, 0.005, 0.014, 0, 0.0025), box(0.0025, 0.02, 0.001, 0, 0.026, 0.0046)],
        accent: [disc(0.016, 0, 0.026, 0.0041)],
        bodyColor: '#c9a24a',
        accentColor: '#fbf3df',
        metal: true,
      }
    case 'quill':
      // a feather quill in an inkpot
      return {
        body: [ball(0.006, 0, 0.05, 0, 1, 5, 0.35).rotateZ(-0.25)],
        accent: [cyl(0.012, 0.014, 0.018, 0, 0.009), cyl(0.006, 0.006, 0.004, 0, 0.02)],
        bodyColor: '#f6f1e6',
        accentColor: '#2c3550',
      }
    case 'trophy':
      // a little gold cup on a dark base
      return {
        body: [cyl(0.004, 0.006, 0.02, 0, 0.022), cyl(0.018, 0.009, 0.03, 0, 0.047), ring(0.005, 0.002, -0.0185, 0.05), ring(0.005, 0.002, 0.0185, 0.05)],
        accent: [box(0.03, 0.012, 0.024, 0, 0.006)],
        bodyColor: '#e2b544',
        accentColor: '#4a3326',
        metal: true,
      }
    case 'lamp':
      // a reading lamp with a warm shade
      return {
        body: [cyl(0.014, 0.016, 0.005, 0, 0.0025), cyl(0.0022, 0.0022, 0.055, 0, 0.032)],
        accent: [cyl(0.011, 0.02, 0.022, 0, 0.068)],
        bodyColor: '#b08a4a',
        accentColor: '#ffe3a8',
        glow: true,
      }
    case 'globe':
      return {
        body: [ball(0.018, 0, 0.042, 0, 1, 1, 1)],
        accent: [cyl(0.012, 0.014, 0.005, 0, 0.0025), cyl(0.0025, 0.0025, 0.02, 0, 0.012), ring(0.021, 0.0018, 0, 0.042)],
        bodyColor: '#7fb6d9',
        accentColor: '#c9a24a',
      }
    case 'gold-books':
      // a little stack of gold books with cream pages
      return {
        body: [box(0.042, 0.009, 0.032, 0, 0.0045), box(0.038, 0.008, 0.029, 0.002, 0.0135).rotateY(0.12), box(0.034, 0.008, 0.026, -0.001, 0.0215).rotateY(-0.1)],
        accent: [box(0.04, 0.006, 0.001, 0, 0.0045, 0.0162), box(0.036, 0.005, 0.001, 0.002, 0.0135, 0.0147)],
        bodyColor: '#e2b544',
        accentColor: '#fbf3df',
        metal: true,
      }
  }
}

interface Made {
  body: THREE.BufferGeometry
  accent: THREE.BufferGeometry
  bodyMat: THREE.Material
  accentMat: THREE.Material
}
const made = new Map<TreasureKind, Made>()

/** A treasure's two pieces, made once per kind. */
export function treasureLook(kind: TreasureKind): Made {
  const known = made.get(kind)
  if (known) return known
  const l = lookOf(kind)
  const m: Made = {
    body: merge(l.body),
    accent: merge(l.accent),
    bodyMat: new THREE.MeshStandardMaterial({ color: l.bodyColor, roughness: l.metal ? 0.3 : 0.55, metalness: l.metal ? 0.7 : 0 }),
    accentMat: new THREE.MeshStandardMaterial({ color: l.accentColor, roughness: 0.5, ...(l.glow && { emissive: '#ffcf7a', emissiveIntensity: 0.6 }) }),
  }
  made.set(kind, m)
  return m
}

export function ShelfTreasures({ items }: { items: TreasureSlot[] }) {
  return (
    <>
      {items.map((t) => (
        <PlacedTreasure key={`${t.id}:${t.kind}`} slot={t} />
      ))}
    </>
  )
}

function PlacedTreasure({ slot }: { slot: TreasureSlot }) {
  const group = useRef<THREE.Group>(null)
  // it moves along with the books when the shelf changes, like the bookends
  useFrame((_, dt) => {
    const g = group.current
    if (!g) return
    const d = Math.min(dt, 0.05)
    g.position.x = THREE.MathUtils.damp(g.position.x, slot.x, 8, d)
    g.position.y = THREE.MathUtils.damp(g.position.y, slot.floorY, 8, d)
  })
  const look = treasureLook(slot.kind)
  return (
    <group ref={group} position={[slot.x, slot.floorY, slot.z]}>
      <mesh geometry={look.body} material={look.bodyMat} castShadow />
      <mesh geometry={look.accent} material={look.accentMat} />
    </group>
  )
}
