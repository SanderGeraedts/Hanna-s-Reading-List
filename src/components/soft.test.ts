import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { ball, cushion, dice, heart, leaf, mergePainted, moulding, placed, plank, rod, softBox, star, trianglesOf, turned } from './soft'

/** The room's soft shapes (T-0286): round to the light, closed towards the eye, and light. */

/** how many triangles face the other way than their own corners' normals say */
function insideOut(g: THREE.BufferGeometry): number {
  const p = g.getAttribute('position')
  const n = g.getAttribute('normal')
  const index = g.index ? Array.from(g.index.array) : Array.from({ length: p.count }, (_, i) => i)
  const v = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, i: number) => new THREE.Vector3(a.getX(i), a.getY(i), a.getZ(i))
  let wrong = 0
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => v(p, index[i + k]))
    const face = b.sub(a).cross(c.sub(a))
    if (face.lengthSq() < 1e-18) continue
    const mean = [0, 1, 2].reduce((m, k) => m.add(v(n, index[i + k])), new THREE.Vector3())
    if (face.normalize().dot(mean.normalize()) < -0.01) wrong++
  }
  return wrong
}
const size = (g: THREE.BufferGeometry) => {
  g.computeBoundingBox()
  return g.boundingBox!.getSize(new THREE.Vector3()).toArray()
}
/** outward: the surface's volume counts positive when its triangles face out */
function volume(g: THREE.BufferGeometry): number {
  const p = g.getAttribute('position')
  const ix = g.index ? Array.from(g.index.array) : Array.from({ length: p.count }, (_, i) => i)
  let sum = 0
  for (let i = 0; i < ix.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => new THREE.Vector3(p.getX(ix[i + k]), p.getY(ix[i + k]), p.getZ(ix[i + k])))
    sum += a.dot(b.cross(c)) / 6
  }
  return sum
}

describe('the soft shapes', () => {
  it('a soft box has its own size, faces outwards and costs 44 triangles', () => {
    const g = softBox(0.4, 0.1, 0.2, 0.01)
    size(g).forEach((v, i) => expect(v).toBeCloseTo([0.4, 0.1, 0.2][i], 6))
    expect(trianglesOf(g)).toBe(44)
    expect(insideOut(g)).toBe(0)
    expect(volume(g)).toBeGreaterThan(0.0075)
    expect(volume(g)).toBeLessThan(0.008)
  })
  it('a plank, a rod, a cushion and a turned foot face outwards', () => {
    for (const [name, g] of Object.entries({ plank: plank(0.4, 0.03, 0.16), rod: rod(0.01, 0.3), cushion: cushion(0.26, 0.09, 0.19), foot: turned([[0.001, 0], [0.1, 0], [0.09, 0.02], [0.001, 0.03]]), star: star(0.03) })) {
      expect(insideOut(g), name).toBe(0)
      expect(volume(g), name).toBeGreaterThan(0)
    }
    size(plank(0.4, 0.03, 0.16)).forEach((v, i) => expect(v).toBeCloseTo([0.4, 0.03, 0.16][i], 6))
    const [w, , d] = size(cushion(0.26, 0.09, 0.19))
    expect(w).toBeCloseTo(0.26, 2)
    expect(d).toBeCloseTo(0.19, 2)
  })
  it('a moulding goes round its rectangle and shows its face to the room', () => {
    const g = moulding(0.2, 0.3, [[0, 0], [0.002, 0.006], [0.006, 0.008], [0.01, 0.006], [0.012, 0]])
    const [w, h] = size(g)
    expect(w).toBeCloseTo(0.2, 6)
    expect(h).toBeCloseTo(0.3, 6)
    expect(insideOut(g)).toBe(0)
  })
  it('a heart and a leaf are light and lie the way they should', () => {
    expect(trianglesOf(leaf(0.04, 0.02))).toBeLessThanOrEqual(12)
    const h = heart(0.018, 0.03)
    h.computeBoundingBox()
    // its point is below: lower than the top of its bows is high
    expect(-h.boundingBox!.min.y).toBeGreaterThan(h.boundingBox!.max.y)
  })
})

describe('painting shapes into one', () => {
  it('keeps every shape round: its own normals and its index, however it is turned and stretched', () => {
    const g = mergePainted([
      { geometry: ball(0.1, 12), color: '#ffffff', position: [1, 0, 0], scale: [1, 2, 1] },
      { geometry: new THREE.IcosahedronGeometry(0.1, 1), color: '#ff0000' },
    ])
    expect(g.index).not.toBeNull()
    expect(insideOut(g)).toBe(0)
    // round: the corners of one triangle look in different directions
    const n = g.getAttribute('normal')
    const [a, b] = [0, 1].map((k) => new THREE.Vector3(n.getX(g.index!.getX(k)), n.getY(g.index!.getX(k)), n.getZ(g.index!.getX(k))))
    expect(a.dot(b)).toBeLessThan(0.999)
  })
  it('paints by the shape’s own place, and moves pieces together', () => {
    const g = mergePainted(placed([{ geometry: softBox(0.2, 0.2, 0.2), color: '#808080', position: [0.1, 0, 0], shade: (_c, x) => (x > 0 ? 2 : 1) }], [1, 0, 0], Math.PI / 2, 2))
    const c = g.getAttribute('color')
    const seen = new Set(Array.from({ length: c.count }, (_, i) => c.getX(i).toFixed(4)))
    expect(seen.size).toBe(2)
    g.computeBoundingBox()
    expect(g.boundingBox!.getCenter(new THREE.Vector3()).toArray().map((v) => Math.round(v * 1000) / 1000)).toEqual([1, 0, -0.2])
  })
  it('the dice always fall the same', () => {
    const [a, b] = [dice(5), dice(5)]
    expect([a(), a(), a()]).toEqual([b(), b(), b()])
  })
})
