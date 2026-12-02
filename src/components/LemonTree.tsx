import { useEffect, useMemo, useState } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { LemonStage } from '#/lib/lemonTree'

/**
 * The lemon tree in the book room (D-0131): in the plant's terracotta pot, low-poly, at most five
 * draws (pot, trunk, leaves, blossom, lemons), each merged into one geometry so a leaf or a lemon
 * costs nothing extra. It grows from a sprout to a little tree with lemons; at scale 1 it stays
 * under half a metre, like the plant it replaces, so it fits on the mantel under the dartboard.
 */

type V3 = [number, number, number]
interface Piece {
  geometry: THREE.BufferGeometry
  position?: V3
  rotation?: V3
  scale?: V3
}

function merge(pieces: Piece[]): THREE.BufferGeometry | null {
  if (!pieces.length) return null
  const parts = pieces.map(({ geometry, position, rotation, scale }) => {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone()
    g.applyMatrix4(
      new THREE.Matrix4().compose(
        new THREE.Vector3(...(position ?? [0, 0, 0])),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rotation ?? [0, 0, 0]))),
        new THREE.Vector3(...(scale ?? [1, 1, 1])),
      ),
    )
    g.deleteAttribute('uv')
    return g
  })
  return mergeGeometries(parts, false)
}

const POT_TOP = 0.12
/** how the leaves sit at each stage: a stem with leaves while small, then a round faceted crown */
const SHAPE: Record<LemonStage, { trunk: number; crown: { n: number; r: number; spread: number } | null; leaves: number; stem: number }> = {
  sprout: { trunk: 0, crown: null, leaves: 2, stem: 0.05 },
  seedling: { trunk: 0, crown: null, leaves: 4, stem: 0.11 },
  'little-bush': { trunk: 0, crown: { n: 3, r: 0.045, spread: 0.035 }, leaves: 0, stem: 0.04 },
  bush: { trunk: 0, crown: { n: 5, r: 0.06, spread: 0.05 }, leaves: 0, stem: 0.05 },
  'young-tree': { trunk: 0.14, crown: { n: 5, r: 0.065, spread: 0.055 }, leaves: 0, stem: 0 },
  blossom: { trunk: 0.16, crown: { n: 7, r: 0.075, spread: 0.065 }, leaves: 0, stem: 0 },
  lemons: { trunk: 0.16, crown: { n: 7, r: 0.075, spread: 0.065 }, leaves: 0, stem: 0 },
}

export interface LemonTreeGeometry {
  pot: THREE.BufferGeometry
  trunk: THREE.BufferGeometry | null
  leaves: THREE.BufferGeometry
  blossom: THREE.BufferGeometry | null
  lemons: THREE.BufferGeometry | null
}

/** The tree's pieces at a stage; `lemons` only counts on the full tree. Exported for its test. */
export function lemonTreeGeometry(stage: LemonStage, lemons = 0): LemonTreeGeometry {
  const s = SHAPE[stage]
  const pot = merge([
    { geometry: new THREE.CylinderGeometry(0.08, 0.055, 0.11, 10), position: [0, 0.055, 0] },
    { geometry: new THREE.CylinderGeometry(0.084, 0.084, 0.018, 10), position: [0, 0.112, 0] },
  ])!
  const trunk = s.trunk ? merge([{ geometry: new THREE.CylinderGeometry(0.008, 0.013, s.trunk, 6), position: [0, POT_TOP + s.trunk / 2, 0] }]) : null
  const leafPieces: Piece[] = []
  if (s.stem) leafPieces.push({ geometry: new THREE.CylinderGeometry(0.005, 0.006, s.stem, 5), position: [0, POT_TOP + s.stem / 2, 0] })
  // the small stages: leaves fanning out of the stem, two to a tier
  for (let i = 0; i < s.leaves; i++) {
    const a = i * 2.4
    const up = POT_TOP + s.stem * (i < 2 ? 0.95 : 0.6)
    leafPieces.push({
      geometry: new THREE.OctahedronGeometry(0.026, 0),
      position: [Math.cos(a) * 0.024, up, Math.sin(a) * 0.024],
      scale: [1.6, 0.35, 0.8],
      rotation: [0, -a, 0.4],
    })
  }
  // the crown: a few faceted balls round a middle, the way a low-poly tree is drawn
  const crownY = POT_TOP + s.trunk + s.stem + (s.crown ? s.crown.r * 0.9 : 0)
  const around = (i: number, reach: number, lift = 0): V3 => {
    const a = i * 2.4
    return [Math.cos(a) * reach, crownY + lift + ((i % 3) - 1) * 0.018, Math.sin(a) * reach]
  }
  if (s.crown) {
    const { n, r, spread } = s.crown
    leafPieces.push({ geometry: new THREE.IcosahedronGeometry(r * 1.05, 0), position: [0, crownY + r * 0.35, 0] })
    for (let i = 0; i < n; i++) leafPieces.push({ geometry: new THREE.IcosahedronGeometry(r, 0), position: around(i, spread), rotation: [i, i * 0.7, 0] })
  }
  const leaves = merge(leafPieces)!
  const outer = s.crown ? s.crown.spread + s.crown.r * 0.85 : 0
  const blossom =
    stage === 'blossom' || stage === 'lemons'
      ? merge(Array.from({ length: stage === 'blossom' ? 9 : 4 }, (_, i) => ({ geometry: new THREE.OctahedronGeometry(0.011, 0), position: around(i + 0.5, outer, 0.03) })))
      : null
  const fruit =
    stage === 'lemons' && lemons > 0
      ? merge(Array.from({ length: lemons }, (_, i) => ({ geometry: new THREE.IcosahedronGeometry(0.017, 0), position: around(i * 1.3 + 0.2, outer * 0.95, -0.02), scale: [1, 1.3, 1] as V3 })))
      : null
  return { pot, trunk, leaves, blossom, lemons: fruit }
}

export function LemonTreeModel({ stage, lemons, onTap, lite }: { stage: LemonStage; lemons: number; onTap?: () => void; lite: boolean }) {
  const g = useMemo(() => lemonTreeGeometry(stage, lemons), [stage, lemons])
  useEffect(() => () => Object.values(g).forEach((x) => x?.dispose()), [g])
  const m = useMemo(
    () => ({
      pot: new THREE.MeshStandardMaterial({ color: '#c8724c', roughness: 0.9 }),
      trunk: new THREE.MeshStandardMaterial({ color: '#7a5a3c', roughness: 0.9 }),
      leaf: new THREE.MeshStandardMaterial({ color: '#5f9a5c', roughness: 0.8, flatShading: true }),
      blossom: new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.7 }),
      lemon: new THREE.MeshStandardMaterial({ color: '#f4d03f', roughness: 0.6, flatShading: true }),
    }),
    [],
  )
  useEffect(() => () => Object.values(m).forEach((x) => x.dispose()), [m])
  const [hover, setHover] = useState(false)
  useEffect(() => {
    m.leaf.emissive.set(hover && !lite ? '#24331f' : '#000000')
  }, [hover, lite, m])
  return (
    <group
      onClick={
        onTap &&
        ((e: { stopPropagation: () => void; delta: number }) => {
          // a tap never starts a pan, and a drag is not a tap
          e.stopPropagation()
          if (e.delta < 5) onTap()
        })
      }
      onPointerOver={() => {
        if (!onTap) return
        setHover(true)
        if (!lite) document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        setHover(false)
        document.body.style.cursor = ''
      }}
    >
      <mesh castShadow receiveShadow geometry={g.pot} material={m.pot} />
      {g.trunk && <mesh castShadow geometry={g.trunk} material={m.trunk} />}
      <mesh castShadow receiveShadow geometry={g.leaves} material={m.leaf} />
      {g.blossom && <mesh geometry={g.blossom} material={m.blossom} />}
      {g.lemons && <mesh castShadow geometry={g.lemons} material={m.lemon} />}
    </group>
  )
}
