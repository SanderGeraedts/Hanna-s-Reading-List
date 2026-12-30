import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { fingerOnly } from './LibraryLadder'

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
