import { describe, expect, it } from 'vitest'
import { PHONE_SCALE, QUICK_CLEAR_PX, clearOfQuickButton } from './DogInRoom'

/** Her basket on an upright phone (T-0154 review): clear of the round 📖 button, drawn at 0.8. */
describe('the basket on an upright phone', () => {
  const camera = { position: { x: 0, y: 0.6, z: 3.2 } as never, fov: 50, aspect: 390 / 700 }
  const screenX = (x: number, z: number) => {
    const halfW = (camera.position as unknown as { z: number }).z - z
    const w = halfW * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect
    return ((x / w + 1) / 2) * 390
  }

  it("moves right until its left edge is at least 12 px right of the 📖 button's column", () => {
    const x = clearOfQuickButton(camera as never, 390, 0.5, -2)
    const leftEdge = x - 0.25 * PHONE_SCALE
    expect(screenX(leftEdge, 0.5)).toBeGreaterThanOrEqual(QUICK_CLEAR_PX - 0.5)
    expect(QUICK_CLEAR_PX).toBe(80)
  })

  it('never stands further left than on a computer', () => {
    expect(clearOfQuickButton(camera as never, 390, 0.5, 5)).toBe(5)
  })

  it('is drawn smaller there (her resting pose about half the screen)', () => {
    expect(PHONE_SCALE).toBeLessThanOrEqual(0.8)
    expect(PHONE_SCALE).toBeGreaterThanOrEqual(0.6)
  })
})
