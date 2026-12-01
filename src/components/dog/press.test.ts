import { describe, expect, it } from 'vitest'
import { pressKind } from './press'

/** Tap = trick, stroke = petting, never confused (T-0154 Design §3). */
describe('tap or stroke', () => {
  it('a press that moves more than 6 px is always a stroke', () => {
    expect(pressKind(6, 100)).toBe('tap')
    expect(pressKind(7, 100)).toBe('stroke')
    expect(pressKind(40, 50, true)).toBe('stroke')
  })
  it('a long press is a stroke on a phone only', () => {
    expect(pressKind(0, 599, true)).toBe('tap')
    expect(pressKind(0, 600, true)).toBe('stroke')
    expect(pressKind(0, 900, false)).toBe('tap')
  })
})
