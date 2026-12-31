import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { LemonStage } from '#/lib/lemonTree'
import { ball, dice, leaf, mergePainted, tube, turned } from './soft'
import type { Piece } from './soft'
import { TAP_SECONDS, swayAt } from '#/lib/roomTaps'
import { useRoomTap } from './RoomTaps'

/**
 * The lemon tree in the book room (D-0131): real leaves, blossom and lemons in the plant's terracotta
 * pot, all painted into one mesh, so one draw (T-0286, D-0168). It grows from a sprout to a little
 * tree with lemons; at scale 1 it stays under half a metre, like the plant it replaces, so it fits
 * on the mantel under the dartboard.
 */

const POT_TOP = 0.12
/** at each stage: how high the bare stem is, its crown's radius and how many leaves it has (fewer on a phone) */
const SHAPE: Record<LemonStage, { stem: number; crown: number; leaves: number }> = {
  sprout: { stem: 0.05, crown: 0, leaves: 3 },
  seedling: { stem: 0.1, crown: 0, leaves: 7 },
  'little-bush': { stem: 0.02, crown: 0.075, leaves: 70 },
  bush: { stem: 0.025, crown: 0.095, leaves: 105 },
  'young-tree': { stem: 0.12, crown: 0.098, leaves: 120 },
  blossom: { stem: 0.13, crown: 0.112, leaves: 145 },
  lemons: { stem: 0.13, crown: 0.112, leaves: 145 },
}
const GREENS = ['#5f9a55', '#78b06a', '#4c8449', '#8cbf76']

export interface LemonTreeGeometry {
  pot: THREE.BufferGeometry
  trunk: THREE.BufferGeometry | null
  leaves: THREE.BufferGeometry
  blossom: THREE.BufferGeometry | null
  lemons: THREE.BufferGeometry | null
}

/** The tree's parts at a stage; `lemons` only counts on the full tree; `lite`: a phone, with fewer leaves. */
export function lemonTreeGeometry(stage: LemonStage, lemons = 0, lite = false): LemonTreeGeometry {
  const { stem, crown, leaves: count } = SHAPE[stage]
  const roll = dice(5)
  const pot = mergePainted([
    {
      geometry: turned([[0.05, 0], [0.056, 0.006], [0.066, 0.05], [0.0735, 0.09], [0.083, 0.094], [0.0855, 0.1], [0.0855, 0.113], [0.083, POT_TOP], [0.076, POT_TOP], [0.071, 0.106], [0.001, 0.109]], lite ? 12 : 22),
      color: '#c9754f',
      shade: (c, x, y, z) => (Math.hypot(x, z) < 0.0715 && y > 0.105 ? c.set('#4d3324') : 0.9 + 0.9 * y),
    },
  ])
  const crownY = POT_TOP + stem + crown * 0.88
  const trunk = crown
    ? mergePainted([
        { geometry: tube([[0, 0.1, 0], [0.004, POT_TOP + stem * 0.4, 0.002], [-0.004, POT_TOP + stem * 0.8, 0], [0.002, crownY, 0]], 0.0085, 7, 6), color: '#8a6748', shade: (_c, x, y) => 0.9 + 0.18 * Math.sin(y * 160 + x * 300) },
      ])
    : null
  const leafPieces: Piece[] = []
  if (!crown) {
    // a green stem, its leaves in turns up it
    leafPieces.push({ geometry: tube([[0, 0.1, 0], [0.003, POT_TOP + stem * 0.5, 0], [0, POT_TOP + stem, 0]], 0.004, 5, 5), color: '#7fae62' })
    for (let i = 0; i < count; i++) {
      const up = count > 3 ? 1 - Math.floor(i / 2) * 0.28 : 1
      leafPieces.push({ geometry: leaf(0.05, 0.026), color: GREENS[(i + 1) % 4], position: [0, POT_TOP + stem * up, 0], rotation: [0, i * 2.4, 0.45] })
    }
  } else {
    // a dark heart, and leaves all round it, each turned a little its own way
    leafPieces.push({ geometry: ball(crown * 0.8, 9, 7), color: '#477a43', position: [0, crownY, 0], scale: [1.03, 0.9, 1] })
    const n = Math.round(count * (lite ? 0.46 : 1))
    const big = lite ? 1.4 : 1
    for (let i = 0; i < n; i++) {
      const y = 1 - (2 * (i + 0.5)) / n
      const a = i * 2.39996
      const r = Math.sqrt(1 - y * y)
      const k = crown * (0.66 + roll() * 0.16)
      leafPieces.push({
        geometry: leaf((0.036 + roll() * 0.012) * big, 0.021 * big),
        color: GREENS[i % 4],
        position: [Math.cos(a) * r * k, crownY + y * 0.92 * k, Math.sin(a) * r * k],
        rotation: [roll() * 0.8 - 0.4, -a + roll() * 0.9 - 0.45, y * 0.9 - 0.2 + roll() * 0.5],
        shade: () => 0.9 + 0.14 * y,
      })
    }
  }
  const leaves = mergePainted(leafPieces)
  /** a place on the crown's outside, spread evenly and kept off its very top and foot */
  const on = (i: number, n: number, k: number): [number, number, number] => {
    const y = 0.62 - (1.1 * (i + 0.5)) / n
    const a = i * 2.39996 + 1.2
    const r = Math.sqrt(1 - y * y)
    return [Math.cos(a) * r * k, crownY + y * 0.92 * k, Math.sin(a) * r * k]
  }
  const flowers = stage === 'blossom' ? 9 : stage === 'lemons' ? 4 : 0
  const blossom = flowers
    ? mergePainted(
        Array.from({ length: flowers }, (_, i) => {
          const at = on(i + 0.5, flowers, crown * 1.02)
          const a = Math.atan2(at[0], at[2])
          return [
            ...Array.from({ length: 5 }, (_, j): Piece => {
              const t = j * 1.257
              return { geometry: ball(0.0058, lite ? 4 : 5, lite ? 2 : 3), color: '#fffaf0', scale: [1, 1, 0.5], rotation: [0, a, 0], position: [at[0] + Math.sin(t) * 0.0066 * Math.cos(a), at[1] + Math.cos(t) * 0.0066, at[2] - Math.sin(t) * 0.0066 * Math.sin(a)] }
            }),
            { geometry: ball(0.0038, lite ? 4 : 5, lite ? 2 : 3), color: '#f1c64b', position: [at[0] + Math.sin(a) * 0.003, at[1], at[2] + Math.cos(a) * 0.003] } as Piece,
          ]
        }).flat(),
      )
    : null
  const pale = new THREE.Color('#fbe890')
  const fruit =
    stage === 'lemons' && lemons > 0
      ? mergePainted(
          Array.from({ length: lemons }, (_, i): Piece => ({
            geometry: lite ? turned([[0.0005, -0.0235], [0.011, -0.0145], [0.0158, 0], [0.011, 0.0145], [0.0005, 0.0215]], 6) : turned([[0.0005, -0.0235], [0.004, -0.0215], [0.012, -0.014], [0.0158, 0], [0.012, 0.014], [0.004, 0.0205], [0.0005, 0.0215]], 10),
            color: '#f3cf45',
            position: on(i, lemons, crown * 0.98),
            shade: (c, _x, _y, _z, ny) => (ny > 0 ? c.lerp(pale, ny * 0.4) : 1 + ny * 0.18),
          })),
        )
      : null
  return { pot, trunk, leaves, blossom, lemons: fruit }
}

/** The whole tree as one geometry: one draw. */
export function lemonTreeMesh(stage: LemonStage, lemons = 0, lite = false): THREE.BufferGeometry {
  const parts = Object.values(lemonTreeGeometry(stage, lemons, lite)).filter((g): g is THREE.BufferGeometry => !!g)
  const all = mergeGeometries(parts, false)
  for (const g of parts) g.dispose()
  if (!all) throw new Error('LemonTree: parts that cannot be merged')
  return all
}

export function LemonTreeModel({ stage, lemons, onTap, lite }: { stage: LemonStage; lemons: number; onTap?: () => void; lite: boolean }) {
  const g = useMemo(() => lemonTreeMesh(stage, lemons, lite), [stage, lemons, lite])
  useEffect(() => () => g.dispose(), [g])
  // the leaves are seen from both sides
  const m = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }), [])
  useEffect(() => () => m.dispose(), [m])
  const [hover, setHover] = useState(false)
  useEffect(() => {
    m.emissive.set(hover && !lite ? '#1b2618' : '#000000')
  }, [hover, lite, m])
  // a tap also sways it a little (T-0287)
  const all = useRef<THREE.Group>(null)
  useRoomTap('plant', { object: all, seconds: TAP_SECONDS.sway, move: (k) => void (all.current && (all.current.rotation.z = 0.05 * swayAt(k))) })
  return (
    <group
      ref={all}
      userData={{ roomTap: 'plant' }}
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
      <mesh castShadow receiveShadow geometry={g} material={m} />
    </group>
  )
}
