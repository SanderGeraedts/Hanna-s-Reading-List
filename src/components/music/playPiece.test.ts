import { afterEach, describe, expect, it } from 'vitest'
import { playPiece } from './playPiece'
import type { Voice } from '#/lib/music/orchestra'

/** Her tune in her own instrument's voice (T-0281): the clarinet as loud as the oboe, but hollow where that is reedy. */

interface Heard {
  type: string
  f: number
  cutoff: number
  level: number
}

function heard(voice: Voice): Heard {
  const osc = { type: '', frequency: { value: 0 }, connect: (x: unknown) => x, start() {}, stop() {} }
  const filter = { type: '', frequency: { value: 0 }, connect: (x: unknown) => x }
  let level = 0
  const gain = () => ({ gain: { value: 0, setValueAtTime() {}, linearRampToValueAtTime: (v: number) => (level = v), setTargetAtTime() {} }, connect: (x: unknown) => x })
  ;(window as unknown as { AudioContext: unknown }).AudioContext = class {
    currentTime = 0
    destination = {}
    createGain = gain
    createBiquadFilter = () => filter
    createOscillator = () => osc
    resume = async () => {}
    close = async () => {}
  }
  playPiece([{ at: 0, f: 440, dur: 1, voice }], 1)()
  return { type: osc.type, f: osc.frequency.value, cutoff: filter.frequency.value, level }
}

/** The strength of each overtone after the low-pass filter (Q 1 dB, Web Audio's default). */
function overtones(h: Heard): number[] {
  const q = Math.pow(10, 1 / 20)
  return Array.from({ length: 40 }, (_, i) => {
    const n = i + 1
    const wave = h.type === 'sawtooth' ? 2 / (Math.PI * n) : h.type === 'square' ? (n % 2 ? 4 / (Math.PI * n) : 0) : NaN
    const r = (h.f * n) / h.cutoff
    return (h.level * wave) / Math.hypot(1 - r * r, r / q)
  })
}
const loudness = (h: Heard) => Math.sqrt(overtones(h).reduce((s, a) => s + (a * a) / 2, 0))

afterEach(() => {
  delete (window as unknown as { AudioContext?: unknown }).AudioContext
})

describe('her voice', () => {
  it('plays the note she reads in either instrument', () => {
    expect(heard('oboe').f).toBe(440)
    expect(heard('clarinet').f).toBe(440)
  })
  it('the clarinet is as loud as her oboe, and both lead the other woodwinds', () => {
    const oboe = loudness(heard('oboe'))
    expect(loudness(heard('clarinet')) / oboe).toBeCloseTo(1, 1)
    expect(loudness(heard('clarinet'))).toBeGreaterThan(loudness(heard('woodwinds')))
  })
  it('the clarinet is hollow (no even overtones) and rounder than the reedy oboe', () => {
    const c = overtones(heard('clarinet'))
    const o = overtones(heard('oboe'))
    expect(c[1]).toBe(0)
    expect(o[1] / o[0]).toBeGreaterThan(0.4)
    expect(c[2] / c[0]).toBeLessThan(o[2] / o[0] / 2)
  })
})
