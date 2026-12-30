import { describe, expect, it } from 'vitest'
import { CASE_WOODS, CLOUD_PUFFS, UNDER_GLOW, alongGlow, backGlow, bookShelfLight, cloudSpot, edgeGlow, glowLevel, halves, leafSpots, plankShade, sideGlow, topGlow } from './bookcase'
import { cleanRoom } from './room'
import { SHELF_LIGHT } from './roomExtras'
import { clearOfPost } from './shelfLayout'
import { POST_W } from './tallCase'

/** The bookcase's sums (D-0161, T-0285): its halves, the painted shelf light, the woods and the carving. */

const steps = Array.from({ length: 41 }, (_, i) => i / 40)

describe('the halves', () => {
  it('lie on both sides of the post, and are one without it', () => {
    expect(halves(1, 0.05)).toEqual([[-0.5, -0.025], [0.025, 0.5]])
    expect(halves(1)).toEqual([[-0.5, 0.5]])
  })
})

describe('the painted shelf light', () => {
  it('stays between 0 and 1 everywhere', () => {
    for (const u of steps) {
      const all = [edgeGlow(u), topGlow(u), ...steps.map((t) => backGlow(u, t * 0.4, 0.4)), sideGlow(u * 0.4, 0.4), UNDER_GLOW]
      for (const g of all) {
        expect(g).toBeGreaterThanOrEqual(0)
        expect(g).toBeLessThanOrEqual(1)
      }
    }
  })

  it('runs along the whole shelf like its strip, a little softer only at the very ends (Hanna, 30 December 2026)', () => {
    for (const u of steps) {
      expect(alongGlow(u)).toBeGreaterThanOrEqual(0.8)
      if (u >= 0.1 && u <= 0.9) expect(alongGlow(u)).toBe(1)
      // as even on the back as on the edge, at every height
      expect(backGlow(u, 0.2, 0.4) / backGlow(0.5, 0.2, 0.4)).toBeCloseTo(alongGlow(u), 9)
      expect(edgeGlow(u) / edgeGlow(0.5)).toBeCloseTo(alongGlow(u), 9)
    }
  })

  it('reaches the inner sides and is softer towards the shelf below, never gone', () => {
    expect(sideGlow(0.06, 0.4)).toBeGreaterThan(0.5)
    expect(backGlow(0.5, 0.4, 0.4)).toBeLessThan(backGlow(0.5, 0.06, 0.4) / 2)
    expect(backGlow(0, 0.4, 0.4)).toBeGreaterThan(0.15)
    expect(sideGlow(0.4, 0.4)).toBeGreaterThan(0.15)
  })

  it('is stronger in the evening', () => {
    expect(glowLevel(true)).toBeGreaterThan(glowLevel(false))
  })

  it('gives every book the same light, a little more than before the case (at most 1.35 times)', () => {
    for (const level of [SHELF_LIGHT.day, SHELF_LIGHT.night]) {
      expect(bookShelfLight(level)).toBeGreaterThanOrEqual(level)
      expect(bookShelfLight(level)).toBeLessThanOrEqual(level * 1.35)
    }
  })
})

describe('the clouds over Someday (T-0285, tester)', () => {
  it('hang clear of the middle post and inside the case, and as before without a post', () => {
    for (const [share, puffs] of CLOUD_PUFFS) {
      for (const W of [1.03, 1.18]) {
        const x = cloudSpot(share, puffs, W, POST_W)
        for (const [radius, dx] of puffs) {
          const [l, r] = [x + dx * 0.5 - radius * 0.45, x + dx * 0.5 + radius * 0.45]
          expect(clearOfPost(l, r, POST_W), `cloud ${share}, ${W}`).toBe(true)
          expect(Math.max(-l, r)).toBeLessThanOrEqual(W / 2 + 1e-9)
        }
      }
      expect(cloudSpot(share, puffs, 0.62)).toBe(share * 0.62)
    }
  })
})

describe('the woods', () => {
  it('are all five there, and a saved room keeps its own', () => {
    const woods = Object.keys(CASE_WOODS)
    expect(woods.sort()).toEqual(['cherry', 'ebony', 'honey', 'walnut', 'whitewash'])
    for (const wood of woods) {
      const room = cleanRoom({ wood })
      expect(room.wood).toBe(wood)
      // nothing new is saved for the case
      expect(Object.keys(room).filter((k) => /case|post|glow|crown/i.test(k))).toEqual(Object.keys(cleanRoom({})).filter((k) => /case|post|glow|crown/i.test(k)))
    }
  })

  it('vary their planks by 4 % at most', () => {
    for (let i = 0; i < 40; i++) expect(Math.abs(plankShade(i) - 1)).toBeLessThanOrEqual(0.04)
  })
})

describe('the leaves on the frieze', () => {
  it('leave the middle free for the open book on a computer, and stay on the wood', () => {
    const spots = leafSpots(0.62, true)
    expect(spots.length % 2).toBe(0)
    for (const x of spots) {
      expect(Math.abs(x)).toBeGreaterThan(0.12)
      expect(Math.abs(x)).toBeLessThan(0.62 - 0.04)
    }
  })

  it('run in one row over the whole width of a phone', () => {
    const spots = leafSpots(0.36, false)
    expect(spots.length).toBeGreaterThan(5)
    expect(spots.reduce((a, x) => a + x, 0)).toBeCloseTo(0)
    expect(Math.max(...spots)).toBeLessThan(0.36)
  })
})
