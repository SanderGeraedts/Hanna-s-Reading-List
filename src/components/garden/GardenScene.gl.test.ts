import { describe, expect, it } from 'vitest'
import { GARDEN_GL } from './GardenScene'

// T-0147: Share draws the 3D garden's canvas into its picture; without a preserved drawing
// buffer the canvas reads back blank after a frame and the picture had no garden.
describe('the 3D garden renderer (T-0147)', () => {
  it('keeps the last frame readable for the Share picture', () => {
    expect(GARDEN_GL.preserveDrawingBuffer).toBe(true)
  })
})
