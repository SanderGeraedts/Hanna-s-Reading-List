import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { drawCost } from '../creatures/shopModels'
import {
  INSTRUMENTS,
  INSTRUMENT_FAMILY,
  MUSIC_CORNER_SIZE,
  MUSIC_STAND_TOP,
  heldInstrumentGeometry,
  musicCornerGeometry,
  musicianGeometry,
} from './musicModels'

const triangles = (g: THREE.BufferGeometry) => drawCost(new THREE.Mesh(g), false).triangles

function box(g: THREE.BufferGeometry): THREE.Box3 {
  g.computeBoundingBox()
  return g.boundingBox!
}

/** One draw call's worth: coloured in the vertices, not indexed, no texture coordinates, no NaN. */
function expectModel(g: THREE.BufferGeometry) {
  expect(g.index).toBeNull()
  expect(g.attributes.uv).toBeUndefined()
  const count = g.attributes.position.count
  expect(count).toBeGreaterThan(0)
  expect(count % 3).toBe(0)
  for (const name of ['position', 'normal', 'color']) {
    const a = g.attributes[name]
    expect(a, name).toBeDefined()
    expect(a.count).toBe(count)
    expect((a.array as Float32Array).every((v) => Number.isFinite(v)), `${name} is finite`).toBe(true)
  }
  // every normal has a length: no flat, collapsed triangle slipped in
  const n = g.attributes.normal
  for (let i = 0; i < n.count; i++) {
    expect(Math.hypot(n.getX(i), n.getY(i), n.getZ(i))).toBeCloseTo(1, 3)
  }
}

describe('the held instruments (T-0156)', () => {
  it('names all thirteen, each once, each with a family', () => {
    expect(INSTRUMENTS).toHaveLength(13)
    expect(new Set(INSTRUMENTS).size).toBe(13)
    for (const i of INSTRUMENTS) expect(['strings', 'woodwinds', 'brass', 'percussion']).toContain(INSTRUMENT_FAMILY[i])
    expect(Object.keys(INSTRUMENT_FAMILY).sort()).toEqual([...INSTRUMENTS].sort())
  })

  it.each(INSTRUMENTS)('%s is a coloured model of at most 36 triangles', (i) => {
    const g = heldInstrumentGeometry(i)
    expectModel(g)
    expect(triangles(g)).toBeLessThanOrEqual(36)
  })

  it.each(INSTRUMENTS)('%s stays near the musician and above the ground', (i) => {
    const b = box(heldInstrumentGeometry(i))
    expect(b.min.y).toBeGreaterThanOrEqual(-0.01)
    expect(b.max.y).toBeLessThanOrEqual(1.4)
    expect(Math.max(Math.abs(b.min.x), Math.abs(b.max.x))).toBeLessThanOrEqual(1)
    expect(b.max.z).toBeLessThanOrEqual(1.05)
  })

  it('the double bass is taller than the musician, the cello more than half of it', () => {
    expect(box(heldInstrumentGeometry('doubleBass')).max.y).toBeGreaterThan(1)
    expect(box(heldInstrumentGeometry('cello')).max.y).toBeGreaterThan(0.5)
  })
})

describe('the musician (T-0156)', () => {
  it('is at most 76 triangles, 88 on a cushion (rounder after the UX review)', () => {
    const plain = musicianGeometry('#b9a3d8')
    const seated = musicianGeometry('#b9a3d8', { cushion: '#f2b8c6' })
    expectModel(plain)
    expectModel(seated)
    expect(triangles(plain)).toBeLessThanOrEqual(76)
    expect(triangles(seated)).toBeLessThanOrEqual(88)
    expect(triangles(seated)).toBeGreaterThan(triangles(plain))
  })

  it('is about 1 tall and stands on the ground', () => {
    const b = box(musicianGeometry('#a8dcc4'))
    expect(b.min.y).toBeCloseTo(0, 2)
    expect(b.max.y - b.min.y).toBeGreaterThanOrEqual(0.85)
    expect(b.max.y - b.min.y).toBeLessThanOrEqual(1.15)
  })

  it('wears its tint, and keeps its own eyes and bow tie', () => {
    const colours = (tint: string) => {
      const c = musicianGeometry(tint).attributes.color
      const seen = new Set<string>()
      for (let i = 0; i < c.count; i++) seen.add(new THREE.Color(c.getX(i), c.getY(i), c.getZ(i)).getHexString())
      return seen
    }
    const hex = (s: string) => new THREE.Color().fromArray(new THREE.Color(s).toArray().map((v) => Math.fround(v))).getHexString()
    const lilac = colours('#b9a3d8')
    const mint = colours('#a8dcc4')
    expect(lilac.has(hex('#b9a3d8'))).toBe(true)
    expect(mint.has(hex('#a8dcc4'))).toBe(true)
    expect(mint.has(hex('#b9a3d8'))).toBe(false)
    for (const own of ['#3a3350', '#ffffff']) {
      expect(lilac.has(hex(own))).toBe(true)
      expect(mint.has(hex(own))).toBe(true)
    }
  })
})

describe('the music corner (T-0156)', () => {
  const corner = musicCornerGeometry()

  it('is two meshes of at most 2,800 triangles together', () => {
    expectModel(corner.wood)
    expectModel(corner.metal)
    const group = new THREE.Group()
    group.add(new THREE.Mesh(corner.wood), new THREE.Mesh(corner.metal))
    const cost = drawCost(group, false)
    expect(cost.calls).toBe(2)
    expect(cost.triangles).toBeLessThanOrEqual(2800)
  })

  it('fits its box, on a footprint of at most 0.7 by 0.45 m', () => {
    expect(MUSIC_CORNER_SIZE.width).toBeLessThanOrEqual(0.7)
    expect(MUSIC_CORNER_SIZE.depth).toBeLessThanOrEqual(0.45)
    const b = box(corner.wood).clone().union(box(corner.metal))
    expect(b.min.x).toBeGreaterThanOrEqual(-MUSIC_CORNER_SIZE.width / 2)
    expect(b.max.x).toBeLessThanOrEqual(MUSIC_CORNER_SIZE.width / 2)
    expect(b.min.z).toBeGreaterThanOrEqual(-MUSIC_CORNER_SIZE.depth / 2)
    expect(b.max.z).toBeLessThanOrEqual(MUSIC_CORNER_SIZE.depth / 2)
    expect(b.min.y).toBeGreaterThanOrEqual(-0.001)
    expect(b.max.y).toBeLessThanOrEqual(MUSIC_CORNER_SIZE.height)
    // the music stand is about 1.05 m tall
    expect(b.max.y).toBeGreaterThan(1)
  })

  it('starts its note just above the music stand', () => {
    const b = box(corner.metal)
    expect(MUSIC_STAND_TOP[1]).toBeGreaterThan(0.9)
    expect(MUSIC_STAND_TOP[1]).toBeGreaterThan(b.max.y)
    expect(MUSIC_STAND_TOP[1]).toBeLessThan(b.max.y + 0.1)
    expect(Math.abs(MUSIC_STAND_TOP[0])).toBeLessThanOrEqual(MUSIC_CORNER_SIZE.width / 2)
  })
})
