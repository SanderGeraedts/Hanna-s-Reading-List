import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { STEAM_OPACITY } from './CosyExtras'
import { LOOKS } from '#/lib/roomMoment'

/** What the UX review sent back (T-0144): steam that reads, and lilac and cream that stay so. */

describe('the cosy pieces as seen (T-0144 review)', () => {
  it('the window frame and curtains are drawn in their own colours by day: lilac stays lilac, cream stays cream', () => {
    // unlit and untinted by day, so #c9b1ea and #f5efe6 reach the screen as they are
    expect(new THREE.Color(LOOKS.morning.tint).getHexString()).toBe('ffffff')
    // dimmed with the room at night, keeping its cool lilac tone
    const dusk = new THREE.Color(LOOKS.night.tint)
    expect(dusk.r).toBeLessThan(1)
    expect(dusk.b).toBeGreaterThanOrEqual(dusk.r)
  })

  it('the steam is full enough to read against a cream spine', () => {
    expect(STEAM_OPACITY).toBeGreaterThanOrEqual(0.7)
  })
})
