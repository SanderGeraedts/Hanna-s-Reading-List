import { createContext, useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { Flight } from '#/lib/darts/rewards'
import { BOARD_COLOURS } from './Board'
import { dartsMedalRing } from '#/lib/darts/look'

/**
 * The darts look's 3D pieces (D-0119 §1): the flight bookmark, the dartboard
 * medal and the nook trophies. Whether the look is on is decided only by
 * `dartsLookOn` (look.ts); the scene hands the answer down through this context.
 */

export interface DartsLookState {
  flight: Flight
  /** names for the nook trophies, newest first ("Match 1", "Big fish") */
  trophies: readonly string[]
}

export const DartsLookContext = createContext<DartsLookState | null>(null)


const medalMaterials = new Map<string, THREE.MeshStandardMaterial>()

/** A tiny dartboard face; shared per ring, never disposed (like the metal medals). */
export function dartsMedalMaterial(reads: number) {
  return boardMaterial(dartsMedalRing(reads))
}

/** A whole real dartboard face with every ring bright (the darts bookend); shared, never disposed. */
export const dartboardMaterial = () => boardMaterial('all')

function boardMaterial(ring: string) {
  const lit = (r: string) => (ring === r || ring === 'all' ? 1 : 0.45)
  let m = medalMaterials.get(ring)
  if (m) return m
  const S = 128
  const c = document.createElement('canvas')
  c.width = c.height = S
  const g = c.getContext('2d')
  if (g) {
    g.translate(S / 2, S / 2)
    const R = S / 2
    for (let i = 0; i < 20; i++) {
      const a1 = ((i * 18 - 99) * Math.PI) / 180
      const a2 = a1 + (18 * Math.PI) / 180
      const seg = (r1: number, r2: number, colour: string, alpha: number) => {
        g.globalAlpha = alpha
        g.fillStyle = colour
        g.beginPath()
        g.arc(0, 0, r2, a1, a2)
        g.arc(0, 0, r1, a2, a1, true)
        g.fill()
      }
      // a real dartboard's colours (Hanna, 13 December 2026: the pastel medals were hard to see):
      // black and cream singles, red and green doubles and trebles; the ring she earned is bright
      seg(R * 0.15, R, BOARD_COLOURS.face[i % 2], 1)
      seg(R * 0.86, R, BOARD_COLOURS.ring[i % 2], lit('outer'))
      seg(R * 0.5, R * 0.6, BOARD_COLOURS.ring[i % 2], lit('inner'))
    }
    g.globalAlpha = 1
    g.fillStyle = BOARD_COLOURS.outerBull
    g.beginPath()
    g.arc(0, 0, R * 0.15, 0, Math.PI * 2)
    g.fill()
    g.globalAlpha = lit('bull')
    g.fillStyle = BOARD_COLOURS.bull
    g.beginPath()
    g.arc(0, 0, R * 0.07, 0, Math.PI * 2)
    g.fill()
    g.globalAlpha = 1
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })
  medalMaterials.set(ring, m)
  return m
}

/** A dart flight shape (one piece, two crossed vanes). */
function flightGeometry() {
  const s = new THREE.Shape()
  s.moveTo(0, 0)
  s.lineTo(0.012, 0.012)
  s.lineTo(0.012, 0.03)
  s.lineTo(0, 0.022)
  s.lineTo(-0.012, 0.03)
  s.lineTo(-0.012, 0.012)
  s.closePath()
  const a = new THREE.ShapeGeometry(s)
  const b = a.clone().rotateY(Math.PI / 2)
  const shaft = new THREE.CylinderGeometry(0.0015, 0.0015, 0.03, 6).translate(0, -0.012, 0).toNonIndexed()
  const parts = [a.toNonIndexed(), b.toNonIndexed(), shaft]
  for (const p of parts) p.deleteAttribute('uv')
  const total = parts.reduce((n, p) => n + p.attributes.position.count, 0)
  const pos = new Float32Array(total * 3)
  let o = 0
  for (const p of parts) {
    pos.set(p.attributes.position.array as Float32Array, o)
    o += p.attributes.position.array.length
  }
  const out = new THREE.BufferGeometry()
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  out.computeVertexNormals()
  parts.forEach((p) => p.dispose())
  a.dispose()
  b.dispose()
  return out
}

/** The flight bookmark: pokes out above the pages at her page, in her chosen flights. */
export function FlightBookmark({ x, y, z, flight }: { x: number; y: number; z: number; flight: Flight }) {
  const geometry = useMemo(flightGeometry, [])
  const material = useMemo(() => new THREE.MeshStandardMaterial({ color: flight.colours[0], roughness: 0.5, side: THREE.DoubleSide }), [flight])
  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => material.dispose(), [material])
  return <mesh geometry={geometry} material={material} position={[x, y, z]} />
}

const plateTextures = new Map<string, THREE.CanvasTexture>()
function plateTexture(name: string) {
  let t = plateTextures.get(name)
  if (t) return t
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 32
  const g = c.getContext('2d')
  if (g) {
    g.fillStyle = '#efe7fa'
    g.fillRect(0, 0, 128, 32)
    g.fillStyle = '#2d2038'
    g.font = 'bold 18px sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(name.slice(0, 12), 64, 17)
  }
  t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  plateTextures.set(name, t)
  return t
}

/** A trophy on a little stand with its name plate, or a small dartboard when there is none for this nook. */
export function NookTrophy({ name, z }: { name: string | undefined; z: number }) {
  const plate = useMemo(() => (name ? new THREE.MeshStandardMaterial({ map: plateTexture(name), roughness: 0.8 }) : null), [name])
  useEffect(() => () => plate?.dispose(), [plate])
  if (!name) {
    return (
      <mesh position={[0, 0.06, z - 0.04]} material={dartsMedalMaterial(1)}>
        <circleGeometry args={[0.022, 24]} />
      </mesh>
    )
  }
  return (
    <group position={[0, 0, z]}>
      <mesh position={[0, 0.006, 0]}>
        <boxGeometry args={[0.05, 0.012, 0.03]} />
        <meshStandardMaterial color="#8f7bb0" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.006, 0.0152]} material={plate!}>
        <planeGeometry args={[0.048, 0.011]} />
      </mesh>
      <mesh position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.012, 0.006, 0.03, 10]} />
        <meshStandardMaterial color="#e9c46a" metalness={0.5} roughness={0.35} />
      </mesh>
    </group>
  )
}
