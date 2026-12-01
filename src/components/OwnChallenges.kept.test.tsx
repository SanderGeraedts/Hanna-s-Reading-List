import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import type { OwnChallenge } from '#/lib/ownChallenges'

/** Kept days survive a failed save and a reload (T-0143 send-back, D-0110 §3). */

const server: { list: OwnChallenge[]; failNext: boolean; saves: OwnChallenge[][] } = { list: [], failNext: false, saves: [] }

vi.mock('#/server/shelf', () => ({
  loadShelf: async () => null,
  saveShelf: async () => ({ updated: 't' }),
  loadChallenges: async () => structuredClone(server.list),
  saveChallenges: async ({ data }: { data: { challenges: OwnChallenge[] } }) => {
    if (server.failNext) {
      server.failNext = false
      throw new Error('offline')
    }
    server.saves.push(data.challenges)
    server.list = structuredClone(data.challenges)
    return true
  },
}))
const { useOwnChallenges } = await import('./OwnChallenges')
const { keptDaySet } = await import('#/lib/keptDays')
const { challengesFullLine } = await import('#/lib/extras')

const C1: OwnChallenge = { id: 'c1', name: 'Fantasy year', target: 10, year: 2026, rule: 'any' }

beforeEach(() => {
  localStorage.clear()
  server.list = [C1]
  server.failNext = false
  server.saves = []
})
afterEach(cleanup)

describe('kept days and the server', () => {
  it('a day kept while the save fails is still there after a reload, and is saved back', async () => {
    const first = renderHook(() => useOwnChallenges('u1'))
    await waitFor(() => expect(first.result.current[0]).toHaveLength(1))
    server.failNext = true
    act(() => first.result.current[6](['2026-11-26']))
    expect(keptDaySet(first.result.current[3].keptDays).has('2026-11-26')).toBe(true)
    // the save never reached the server
    expect(server.saves).toHaveLength(0)
    first.unmount()

    // a reload: the server's list (without the day) wins, but the day stays and goes up
    const again = renderHook(() => useOwnChallenges('u1'))
    await waitFor(() => expect(server.saves).toHaveLength(1))
    expect(keptDaySet(again.result.current[3].keptDays).has('2026-11-26')).toBe(true)
    expect(server.saves[0].find((c) => c.kind === 'extras')?.keptDays).toBeTruthy()
    expect(server.saves[0].some((c) => c.id === 'c1')).toBe(true)
    again.unmount()

    // the next reload has nothing to add: no save
    const third = renderHook(() => useOwnChallenges('u1'))
    await waitFor(() => expect(keptDaySet(third.result.current[3].keptDays).has('2026-11-26')).toBe(true))
    expect(server.saves).toHaveLength(1)
  })

  it('the full-list line names treats only when she has some', () => {
    const keptOnly = { keptDays: { 2026: 'A'.repeat(61) + 'E' } }
    expect(challengesFullLine(49, keptOnly, 50)).toBe('49 challenges is the most: your saved extras use one place.')
    expect(challengesFullLine(49, { ...keptOnly, treatEvery: 4, treatsFrom: 1 }, 50)).toBe('49 challenges is the most: your treats use one place.')
    expect(challengesFullLine(48, keptOnly, 50)).toBeUndefined()
  })
})
