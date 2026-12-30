import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { fingerOnly, ladderHooks, railBrackets } from './LibraryLadder'
import { CASE } from '#/lib/bookcase'
import { LADDER, asideReach, ladderReach, ladderShape } from '#/lib/libraryLadder'

describe('the ladder\'s wide grip (T-0284 review)', () => {
  it('is not there for a mouse, so a book beside the wood gets the pointer; a finger can still drag by it', () => {
    let finger = false
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1, 0.05))
    grip.raycast = fingerOnly(() => finger)
    const ray = new THREE.Raycaster(new THREE.Vector3(0.025, 0, 2), new THREE.Vector3(0, 0, -1))
    expect(ray.intersectObject(grip)).toEqual([])
    finger = true
    expect(ray.intersectObject(grip).length).toBeGreaterThan(0)
  })
})

describe('the ladder in its resting places on the built-in case (T-0285, tester)', () => {
  const box = (x: number, y: number, z: number, w: number, h: number, d: number) => new THREE.Box3(new THREE.Vector3(x - w / 2, y - h / 2, z - d / 2), new THREE.Vector3(x + w / 2, y + h / 2, z + d / 2))
  const both = [-1, 1]

  it.each([0.95, 1.03, 1.18])('its hooks and stiles touch no column, block or bracket (inner width %f)', (innerWidth) => {
    const H = 2.5
    const { top, angle, length } = ladderShape(H)
    const { block, round } = CASE
    // z from the case's front; the wood of a column: its blocks at top and foot, and the half-round between them
    const wood = both.flatMap((s) => {
      const x = s * (innerWidth / 2 + CASE.columnAt)
      return [
        box(x, H - block.size / 2, block.out / 2, block.size, block.size, block.out),
        box(x, 0.06 + block.size / 2, block.out / 2, block.size, block.size, block.out),
        box(x, H / 2, round.out / 2, round.column, H, round.out),
      ]
    })
    const brackets = railBrackets(innerWidth).translate(0, top, LADDER.railOut)
    const b = brackets.attributes.position
    for (const s of both) {
      const one = new THREE.Box3()
      for (let i = 0; i < b.count; i++) if (Math.sign(b.getX(i)) === s) one.expandByPoint(new THREE.Vector3().fromBufferAttribute(b, i))
      // from the rail right into the column
      expect(one.min.z).toBeLessThanOrEqual(round.out)
      expect(one.max.z).toBeCloseTo(LADDER.railOut, 6)
      wood.push(one)
    }
    const stiles = both.map((s) => new THREE.BoxGeometry(LADDER.stile, length, LADDER.stileDepth).translate((s * (LADDER.w - LADDER.stile)) / 2, -length / 2, 0))
    // each hook and stile by itself, as it hangs
    const hooks = ladderHooks()
    const n = hooks.attributes.position.count / 2
    const shapes = [...stiles.map((g) => ({ g, from: 0, to: g.attributes.position.count })), { g: hooks, from: 0, to: n }, { g: hooks, from: n, to: 2 * n }]
    for (const reach of [asideReach(innerWidth), ladderReach(innerWidth)])
      for (const s of both)
        for (const { g, from, to } of shapes) {
          const at = new THREE.Matrix4().makeRotationX(-angle).setPosition(s * reach, top, LADDER.railOut)
          const it = new THREE.Box3()
          for (let i = from; i < to; i++) {
            const p = new THREE.Vector3().fromBufferAttribute(g.attributes.position, i).applyMatrix4(at)
            // a stile leans away from the case: only its top is near the rail
            if (p.y > H / 2) it.expandByPoint(p)
          }
          for (const w of wood) expect(it.isEmpty() || !it.intersectsBox(w), `${JSON.stringify(it)} in ${JSON.stringify(w)}`).toBe(true)
        }
  })

  it('still steps as far aside, and its hooks still reach round the rail', () => {
    expect(asideReach(1.03)).toBeCloseTo(0.365, 9)
    const hooks = ladderHooks()
    hooks.computeBoundingBox()
    expect(hooks.boundingBox!.min.z).toBeLessThan(-LADDER.railR)
    expect(hooks.boundingBox!.max.z).toBeGreaterThan(LADDER.railR)
  })
})
