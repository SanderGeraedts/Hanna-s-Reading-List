import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Garden } from '#/lib/walledGarden'
import type { Played, Walled } from '#/lib/walledAreas'

/**
 * The walled garden with areas on a device and in the account (T-0301, D-0173): the first meeting with the server, playing
 * without a signal, a server that doesn't keep the garden, and an older tab on the same device. Made-up gardens only.
 */

const server: { keeps: boolean; drops: boolean; up: boolean; refuses: boolean; who: string; garden?: Garden; wg: Walled | null; loads: number; saves: number; gate: Promise<void> | null } = { keeps: true, drops: false, up: true, refuses: false, who: '', wg: null, loads: 0, saves: 0, gate: null }
vi.mock('#/server/games', async () => {
  const { cleanWalled, mergeWalled } = await import('#/lib/walledAreas')
  const answer = () => {
    if (!server.up) throw new Error('no signal')
    return server.keeps
  }
  return {
    loadWalled: async ({ data }: { data: { account: string; old?: boolean } }) => {
      server.loads++
      await server.gate
      if (!answer()) return { kept: false }
      if (data.account !== server.who) return { other: true }
      return { kept: true, walled: server.wg && structuredClone(server.wg), ...(data.old && server.garden && { garden: server.garden }) }
    },
    saveWalled: async ({ data }: { data: { account: string; walled: Walled } }) => {
      if (!answer()) return { kept: false }
      if (data.account !== server.who) return { other: true }
      server.saves++
      if (server.drops || server.refuses) return { kept: false }
      const clean = cleanWalled(structuredClone(data.walled))!
      server.wg = server.wg ? mergeWalled(server.wg, clean) : clean
      return { kept: true, walled: structuredClone(server.wg) }
    },
  }
})
const { openedIn, useWalledGarden } = await import('./useWalledGarden')
const A = await import('#/lib/walledAreas')

const NOW = Date.UTC(2026, 11, 31, 12)
const old: Garden = { s: NOW - 100, o: 9, g: 'b1f0f0' + '--'.repeat(27), p: ['b1@10,20', 'e2@30,40'] }
interface P {
  garden?: Garden
  heard?: boolean
  asked?: boolean
}
let n = 0
let id = ''
const keyOf = (account = id) => `hannas-reading-list:walled-garden:${account}`
const open = (p: P = {}, account: string | null = id) =>
  renderHook(({ garden, heard, asked }: P) => useWalledGarden(account, garden, heard!, asked ?? heard!), { initialProps: { garden: old, heard: true, ...p } as P })
const place = (w: Walled): Played => A.placeThing(w, 0, 'b1', 'w', 50, 60, NOW)
const settle = (ms = 0) => act(() => new Promise<void>((r) => setTimeout(r, ms)))

beforeEach(() => {
  localStorage.clear()
  id = `u${++n}`
  Object.assign(server, { keeps: true, drops: false, up: true, refuses: false, who: id, garden: undefined, wg: null, loads: 0, saves: 0, gate: null })
})
afterEach(() => {
  vi.useRealTimers()
  cleanup()
  vi.restoreAllMocks()
})

describe('meeting the account', () => {
  it('moves the old garden once: everything is there, on the server too, and opening it again saves nothing', async () => {
    const was = JSON.stringify(old)
    const page = open()
    expect(page.result.current.state).toBe('waiting')
    // she already sees her things
    expect(A.thingsOf(page.result.current.w)).toHaveLength(2)
    expect(page.result.current.change(place)).toBe('gone')
    await waitFor(() => expect(page.result.current.state).toBe('areas'))
    expect(server.wg).toEqual(A.layTogether(undefined, old))
    expect(page.result.current.w).toEqual(server.wg)
    expect(server.saves).toBe(1)
    page.unmount()
    const again = open()
    expect(again.result.current.state).toBe('areas')
    await waitFor(() => expect(server.loads).toBe(2))
    await settle(30)
    expect(server.saves).toBe(1)
    expect(JSON.stringify(old)).toBe(was)
  })

  it('no playing before the old garden was read: a new board would win from one that wasn’t seen', async () => {
    server.garden = old
    const page = open({ garden: undefined, heard: false })
    await settle(20)
    expect(page.result.current.state).toBe('waiting')
    expect([server.loads, server.saves]).toEqual([0, 0])
    expect(localStorage.getItem(keyOf())).toBeNull()
    // her list couldn't be read, but the server answers now: the old garden comes with that answer
    page.rerender({ garden: undefined, heard: false, asked: true })
    await waitFor(() => expect(page.result.current.state).toBe('areas'))
    expect(page.result.current.w.b.g).toBe(old.g)
  })

  it('without a signal a new device says it can’t be fetched now, and goes on by itself when there is one', async () => {
    server.up = false
    const page = open()
    expect(page.result.current).toMatchObject({ state: 'waiting', cut: false })
    await waitFor(() => expect(page.result.current.cut).toBe(true))
    expect(page.result.current.change(place)).toBe('gone')
    server.up = true
    act(() => void window.dispatchEvent(new Event('online')))
    await waitFor(() => expect(page.result.current).toMatchObject({ state: 'areas', cut: false }))
    expect(A.thingsOf(server.wg!)).toHaveLength(2)
  })

  it('away at the first visit and back without the browser noticing: it is tried again by itself', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    server.up = false
    server.garden = old
    const page = open({ garden: undefined, heard: false, asked: true })
    await waitFor(() => expect(page.result.current.cut).toBe(true))
    await act(() => vi.advanceTimersByTimeAsync(20_500))
    expect(server.loads).toBe(2)
    server.up = true
    await act(() => vi.advanceTimersByTimeAsync(20_500))
    await waitFor(() => expect(page.result.current).toMatchObject({ state: 'areas', cut: false }))
    expect(A.thingsOf(page.result.current.w)).toHaveLength(2)
    expect(page.result.current.w.b.g).toBe(old.g)
    const loads = server.loads
    await act(() => vi.advanceTimersByTimeAsync(60_000))
    expect(server.loads).toBe(loads)
  })

  it('a new device gets what the account holds, and what an older version placed since', async () => {
    const w = place(A.layTogether(undefined, old)) as Walled
    server.wg = structuredClone(w)
    const page = open({ garden: { ...old, s: NOW + 5, p: [...old.p, 's4@1,2'] } })
    await waitFor(() => expect(page.result.current.state).toBe('areas'))
    expect(A.thingsOf(page.result.current.w).map((t) => t.code).sort()).toEqual(['b1', 'b1', 'e2', 's4'])
    expect(page.result.current.w.b).toEqual(w.b)
    await waitFor(() => expect(A.thingsOf(server.wg!)).toHaveLength(4))
  })

  it('what comes into the old garden while the page is open is added', async () => {
    const page = open()
    await waitFor(() => expect(page.result.current.state).toBe('areas'))
    page.rerender({ garden: { ...old, s: NOW, p: [...old.p, 'f5@7,8'] }, heard: true })
    expect(A.thingsOf(page.result.current.w)).toHaveLength(3)
    page.rerender({ garden: undefined, heard: true })
    expect(A.thingsOf(page.result.current.w)).toHaveLength(3)
    await waitFor(() => expect(A.thingsOf(server.wg!)).toHaveLength(3), { timeout: 2000 })
  })
})

describe('a server that doesn’t keep it', () => {
  it.each([
    ['has no games field', { keeps: false }, 0],
    ['drops the new key', { drops: true }, 1],
    ['refuses the first save', { refuses: true }, 1],
  ])('%s: the game stays as it is, nothing is kept on the device, and nothing changes any more this visit', async (_, how, saves) => {
    Object.assign(server, how)
    const page = open()
    await waitFor(() => expect(page.result.current.state).toBe('old'))
    expect(server.saves).toBe(saves)
    expect(openedIn(page.result.current)).toBeUndefined()
    expect(page.result.current.change(place)).toBe('gone')
    expect(localStorage.getItem(keyOf())).toBeNull()
    Object.assign(server, { keeps: true, drops: false, refuses: false })
    act(() => void window.dispatchEvent(new Event('online')))
    await settle(20)
    expect(page.result.current.state).toBe('old')
    expect(server.saves).toBe(saves)
  })

  it('that stops keeping it later: this device’s garden with all its areas stays, and goes up when it is kept again', async () => {
    const page = open()
    await waitFor(() => expect(page.result.current.state).toBe('areas'))
    server.keeps = false
    act(() => void window.dispatchEvent(new Event('online')))
    await settle(20)
    expect(page.result.current.state).toBe('areas')
    act(() => void page.result.current.change(place))
    expect(A.thingsOf(page.result.current.w)).toHaveLength(3)
    server.keeps = true
    act(() => void window.dispatchEvent(new Event('online')))
    await waitFor(() => expect(A.thingsOf(server.wg!)).toHaveLength(3))
  })
})

describe('two accounts in one browser', () => {
  it('someone else signs in while a window of the first is open: nothing goes from one to the other, and nothing is lost', async () => {
    const [a, b] = [id, `${id}b`]
    const gardenB: Garden = { s: NOW, o: 3, g: '--'.repeat(30), p: ['s4@5,6'] }
    const page = open()
    await waitFor(() => expect(page.result.current.state).toBe('areas'))
    const hers = structuredClone(server.wg!)
    // a change of A's, and within the 0.8 s B signs in
    act(() => void page.result.current.change(place))
    server.who = b
    server.wg = null
    const pageB = open({ garden: gardenB }, b)
    await waitFor(() => expect(pageB.result.current.state).toBe('areas'))
    act(() => void window.dispatchEvent(new Event('online')))
    await settle(1000)
    expect(A.thingsOf(server.wg!).map((t) => t.code)).toEqual(['s4'])
    expect(A.thingsOf(pageB.result.current.w).map((t) => t.code)).toEqual(['s4'])
    expect(A.thingsOf(page.result.current.w).map((t) => t.code).sort()).toEqual(['b1', 'b1', 'e2'])
    // A is back: what she did meanwhile goes up to her own garden
    server.who = a
    server.wg = hers
    act(() => void window.dispatchEvent(new Event('online')))
    await waitFor(() => expect(A.thingsOf(server.wg!).map((t) => t.code).sort()).toEqual(['b1', 'b1', 'e2']))
    await settle(20)
    expect(A.thingsOf(pageB.result.current.w).map((t) => t.code)).toEqual(['s4'])
  })

  it('B’s change doesn’t put away the save of A’s that still waits', async () => {
    const page = open()
    await waitFor(() => expect(page.result.current.state).toBe('areas'))
    const b = `${id}b`
    localStorage.setItem(keyOf(b), JSON.stringify({ m: 1, wg: A.layTogether(undefined, old) }))
    const pageB = open({}, b)
    act(() => void page.result.current.change(place))
    act(() => void pageB.result.current.change((w) => A.moveThing(w, '00b1', 'w', 1, 1, NOW)))
    await waitFor(() => expect(A.thingsOf(server.wg!)).toHaveLength(3), { timeout: 2000 })
    expect(A.thingsOf(server.wg!).find((t) => t.id === '00b1')).not.toMatchObject({ x: 1, y: 1 })
  })

  it('never fetched here, and someone else is signed in: it waits, and nothing is shown of the other', async () => {
    server.who = 'someone'
    server.wg = place(A.layTogether(undefined, old)) as Walled
    const page = open({ garden: undefined, heard: false, asked: true })
    await waitFor(() => expect(page.result.current).toMatchObject({ state: 'waiting', cut: true }))
    expect(A.thingsOf(page.result.current.w)).toHaveLength(0)
    expect([server.saves, localStorage.getItem(keyOf())]).toEqual([0, null])
  })
})

describe('playing', () => {
  it('goes up by itself; without a signal it stays here and goes up when there is one', async () => {
    const page = open()
    await waitFor(() => expect(page.result.current.state).toBe('areas'))
    server.up = false
    act(() => void expect(page.result.current.change(place)).toBeNull())
    expect(A.thingsOf(page.result.current.w)).toHaveLength(3)
    page.unmount()
    const again = open()
    expect(again.result.current.state).toBe('areas')
    expect(A.thingsOf(again.result.current.w)).toHaveLength(3)
    expect(A.thingsOf(server.wg!)).toHaveLength(2)
    server.up = true
    act(() => void window.dispatchEvent(new Event('online')))
    await waitFor(() => expect(A.thingsOf(server.wg!)).toHaveLength(3))
  })

  it('is refused with its reason, and then nothing is written', async () => {
    const page = open()
    await waitFor(() => expect(page.result.current.state).toBe('areas'))
    const text = localStorage.getItem(keyOf())
    expect(page.result.current.change(() => 'full')).toBe('full')
    expect(page.result.current.change((w) => w)).toBeNull()
    expect(localStorage.getItem(keyOf())).toBe(text)
  })

  it('uses the copy as it is now, also when another tab changed it; and an older tab never touches that key', async () => {
    const page = open()
    await waitFor(() => expect(page.result.current.state).toBe('areas'))
    const other = A.moveThing(page.result.current.w, '01e2', 'w', 88, 89, NOW) as Walled
    localStorage.setItem(keyOf(), JSON.stringify({ m: 1, wg: { ...other, later: 'key' } }))
    localStorage.setItem(`hannas-reading-list:games-room:${id}`, JSON.stringify({ k: 1 }))
    act(() => void page.result.current.change(place))
    expect(A.thingsOf(page.result.current.w).find((t) => t.id === '01e2')).toMatchObject({ x: 88, y: 89 })
    expect(A.thingsOf(page.result.current.w)).toHaveLength(3)
    expect(JSON.parse(localStorage.getItem(keyOf())!).wg.later).toBe('key')
  })

  it('a browser that can’t store any more loses nothing this visit, and it goes up', async () => {
    const page = open()
    await waitFor(() => expect(page.result.current.state).toBe('areas'))
    vi.spyOn(Object.getPrototypeOf(localStorage) as Storage, 'setItem').mockImplementation(() => {
      throw new Error('full')
    })
    act(() => void page.result.current.change(place))
    expect(A.thingsOf(page.result.current.w)).toHaveLength(3)
    await waitFor(() => expect(A.thingsOf(server.wg!)).toHaveLength(3), { timeout: 2000 })
  })

  it('without an account it lives on the device, and an empty garden that is only looked at writes nothing', async () => {
    const page = open({ garden: undefined }, null)
    expect(page.result.current.state).toBe('areas')
    expect(page.result.current.w).toEqual(A.newWalled())
    expect(localStorage.getItem(keyOf('local'))).toBeNull()
    page.rerender({ garden: old, heard: true })
    expect(A.thingsOf(page.result.current.w)).toHaveLength(2)
    act(() => void page.result.current.change(place))
    page.unmount()
    expect(A.thingsOf(open({}, null).result.current.w)).toHaveLength(3)
    expect(server.loads + server.saves).toBe(0)
  })
})
