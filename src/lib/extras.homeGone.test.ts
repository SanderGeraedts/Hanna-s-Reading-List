import { describe, expect, it } from 'vitest'
import { cleanExtras } from './extras'

describe('🐨 Home is gone (Hanna, 24 Dec 2026, D-0145)', () => {
  it("drops the old saved home key (the koala, its leaves and her jobs) on the next save, as she chose, and keeps the rest", () => {
    const raw = { home: { n: 'Kiki', l: 12, j: [[1, 2]] }, sdMonth: undefined, treatEvery: 5, treatsFrom: Date.UTC(2026, 10, 1) }
    const out = cleanExtras(raw as Record<string, unknown>, 2026) as Record<string, unknown>
    expect('home' in out).toBe(false)
    expect(out.treatEvery).toBe(5)
  })
})
