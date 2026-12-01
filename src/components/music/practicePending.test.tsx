import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import type { OwnChallenge } from '#/lib/ownChallenges'

/** A practice tick or untick that never reached the server survives a reload, and only that one (T-0156 tester send-back). */

const server: { list: OwnChallenge[]; fail: boolean } = { list: [], fail: false }
vi.mock('#/server/shelf', () => ({
  loadShelf: async () => null,
  saveShelf: async () => ({ updated: 't' }),
  loadChallenges: async () => structuredClone(server.list),
  saveChallenges: async ({ data }: { data: { challenges: OwnChallenge[] } }) => {
    if (server.fail) throw new Error('offline')
    server.list = structuredClone(data.challenges)
    return true
  },
}))

const { useOwnChallenges } = await import('../OwnChallenges')
const { practised, setPractised } = await import('#/lib/practice')
const { withExtras } = await import('#/lib/extras')

const TODAY = '2026-11-29'
const C1: OwnChallenge = { id: 'c1', name: 'Fantasy year', target: 10, year: 2026, rule: 'any' }
const tick = (on: boolean) => (now: { practice?: Record<string, string> }) => ({ ...now, practice: setPractised(now.practice, TODAY, on) })
const settle = () => act(async () => void (await new Promise((r) => setTimeout(r, 50))))

beforeEach(() => {
  localStorage.clear()
  server.list = [C1]
  server.fail = false
})
afterEach(cleanup)

describe('a pending practice change', () => {
  it('an untick made offline is not revived by the server’s tick after a reload', async () => {
    const a = renderHook(() => useOwnChallenges('u1'))
    await waitFor(() => expect(a.result.current[0]).toHaveLength(1))
    act(() => a.result.current[7](tick(true)))
    await waitFor(() => expect(practised(server.list[0].practice, TODAY)).toBe(true))
    server.fail = true
    act(() => a.result.current[7](tick(false)))
    await waitFor(() => expect(a.result.current[2]).toBe(true))
    a.unmount()
    server.fail = false
    const b = renderHook(() => useOwnChallenges('u1'))
    await waitFor(() => expect(b.result.current[0]).toHaveLength(1))
    await settle()
    expect(practised(b.result.current[3].practice, TODAY)).toBe(false)
    // and saved back, so every device agrees
    expect(server.list.some((c) => practised(c.practice, TODAY))).toBe(false)
  })

  it('an untick from another device is not revived once this device’s tick was saved', async () => {
    const a = renderHook(() => useOwnChallenges('u1'))
    await waitFor(() => expect(a.result.current[0]).toHaveLength(1))
    act(() => a.result.current[7](tick(true)))
    await waitFor(() => expect(practised(server.list[0].practice, TODAY)).toBe(true))
    a.unmount()
    // the other device unticks today
    server.list = withExtras([C1], {}, 2026)
    const b = renderHook(() => useOwnChallenges('u1'))
    await waitFor(() => expect(b.result.current[0]).toHaveLength(1))
    await settle()
    expect(practised(b.result.current[3].practice, TODAY)).toBe(false)
  })
})
