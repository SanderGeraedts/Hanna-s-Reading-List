import { describe, expect, it } from 'vitest'
import { AUTO_SYNC_GAP_MS, shouldAutoSync } from './storytelAutoSync'

describe('Storytel syncs by itself (Hanna, 3 Dec)', () => {
  const base = { saved: true, busy: false, last: null as number | null, now: 1_000_000_000, online: true }
  it('syncs on opening with a saved login', () => {
    expect(shouldAutoSync(base)).toBe(true)
  })
  it('not without a login, while busy or offline', () => {
    expect(shouldAutoSync({ ...base, saved: false })).toBe(false)
    expect(shouldAutoSync({ ...base, busy: true })).toBe(false)
    expect(shouldAutoSync({ ...base, online: false })).toBe(false)
  })
  it('at most once every 15 minutes', () => {
    expect(shouldAutoSync({ ...base, last: base.now - AUTO_SYNC_GAP_MS + 1 })).toBe(false)
    expect(shouldAutoSync({ ...base, last: base.now - AUTO_SYNC_GAP_MS })).toBe(true)
    // a clock set back: sync rather than wait forever
    expect(shouldAutoSync({ ...base, last: base.now + 60_000 })).toBe(true)
  })
})
