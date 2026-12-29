import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, renderHook } from '@testing-library/react'
import type { OwnChallenge } from '#/lib/ownChallenges'
import type { Extras } from '#/lib/extras'

/**
 * Two devices, one account (T-0297): a device whose copy is older never saves it over the newer list
 * in her account. Each device has its own storage; the pretend server keeps the whole list it was
 * last sent, as the real one does.
 */

const server: { list: OwnChallenge[]; failLoad: boolean; failSave: boolean; loads: number; saves: OwnChallenge[][]; hold: null | Promise<void>; loseAnswer: boolean } = {
  list: [],
  failLoad: false,
  failSave: false,
  loads: 0,
  saves: [],
  hold: null,
  loseAnswer: false,
}
vi.mock('#/server/shelf', () => ({
  loadShelf: async () => null,
  saveShelf: async () => ({ updated: 't' }),
  loadChallenges: async () => {
    server.loads++
    const answer = structuredClone(server.list)
    if (server.hold) await server.hold
    if (server.failLoad) throw new Error('offline')
    return answer
  },
  saveChallenges: async ({ data }: { data: { challenges: OwnChallenge[] } }) => {
    if (server.failSave) throw new Error('offline')
    server.saves.push(structuredClone(data.challenges))
    server.list = structuredClone(data.challenges)
    if (server.loseAnswer) throw new Error('the answer got lost')
    return true
  },
}))
const { useOwnChallenges } = await import('./OwnChallenges')
const { FRESH_MS } = await import('./ownChallengesSync')
const { extrasEntry, extrasOf, withoutExtras } = await import('#/lib/extras')

const c = (id: string, more: Partial<OwnChallenge> = {}): OwnChallenge => ({ id, name: `Challenge ${id}`, target: 10, year: 2026, rule: 'any', ...more })
const START: Extras = {
  darts: { n: 'Queen', o: 'Wormy', k: '2026-12-01' },
  dog: { n: 'Biscuit', m: 1, p: 40 },
  holiday: { f: '2099-07-01', t: '2099-07-09' },
  treats: [{ id: 'taaaa0000', text: 'Cake', on: 'series' }],
  goals: { p: { 2026: 5000 } },
}

const settle = () => act(async () => void (await new Promise((r) => setTimeout(r, 30))))
const ids = () => withoutExtras(server.list).map((x) => x.id)
const extras = () => extrasOf(server.list)

/** what each device keeps in its browser */
const kept: Record<string, Record<string, string>> = {}
let on: string | null = null
function pickUp(device: string) {
  cleanup()
  if (on) kept[on] = Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)!]))
  localStorage.clear()
  for (const [k, v] of Object.entries(kept[device] ?? {})) localStorage.setItem(k, v)
  on = device
}
/** opens the app on a device and lets it read the account (or fail to) */
async function open(device: string) {
  pickUp(device)
  const view = renderHook(() => useOwnChallenges('u1'))
  await settle()
  const v = () => view.result.current
  return {
    v,
    addChallenge: (x: OwnChallenge) => act(() => v()[1]([...v()[0], x])),
    remove: (id: string) => act(() => v()[1](v()[0].filter((x) => x.id !== id))),
    change: (f: (now: Extras) => Extras) => act(() => v()[7](f)),
  }
}
const offline = () => Object.assign(server, { failLoad: true, failSave: true })
const online = () => Object.assign(server, { failLoad: false, failSave: false })

beforeEach(() => {
  localStorage.clear()
  for (const k of Object.keys(kept)) delete kept[k]
  on = null
  Object.assign(server, { list: [extrasEntry(START, 2026), c('one')], failLoad: false, failSave: false, loads: 0, saves: [], hold: null, loseAnswer: false })
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

/** the phone has an older copy: the laptop saved something since, and the phone's first read fails */
async function phoneBehind(onLaptop: (laptop: Awaited<ReturnType<typeof open>>) => void) {
  await open('phone')
  const laptop = await open('laptop')
  onLaptop(laptop)
  await settle()
  server.failLoad = true
  const phone = await open('phone')
  server.failLoad = false
  return phone
}

describe('a failed first read, then a save on an older copy', () => {
  it('keeps the challenge from the other device and the nickname changed here', async () => {
    const phone = await phoneBehind((l) => l.addChallenge(c('laptop')))
    phone.change((now) => ({ ...now, darts: { ...now.darts, n: 'Reader' } }))
    await settle()
    expect(ids()).toEqual(['one', 'laptop'])
    expect(extras().darts).toEqual({ ...START.darts, n: 'Reader' })
    expect(phone.v()[0].map((x) => x.id)).toEqual(['one', 'laptop'])
  })

  it('keeps the darts, the holiday and the companion from the other device, and a challenge made here', async () => {
    const phone = await phoneBehind((l) =>
      l.change((now) => ({ ...now, darts: { ...now.darts, o: 'Moth' }, holiday: { f: '2099-08-01', t: '2099-08-05' }, dog: { n: 'Biscuit', p: 40 } })),
    )
    phone.addChallenge(c('phone'))
    await settle()
    expect(ids()).toEqual(['one', 'phone'])
    expect(extras().darts?.o).toBe('Moth')
    expect(extras().holiday).toEqual({ f: '2099-08-01', t: '2099-08-05' })
    expect(extras().dog).toEqual({ n: 'Biscuit', p: 40 })
  })

  it('keeps the holiday and the companion changed here next to a challenge from the other device', async () => {
    const phone = await phoneBehind((l) => l.addChallenge(c('laptop')))
    phone.change((now) => ({ ...now, holiday: { f: '2099-09-01', t: '2099-09-05' } }))
    phone.change((now) => ({ ...now, dog: { n: 'Biscuit', p: 40 } }))
    await settle()
    expect(ids()).toEqual(['one', 'laptop'])
    expect(extras().holiday).toEqual({ f: '2099-09-01', t: '2099-09-05' })
    expect(extras().dog?.m).toBeUndefined()
  })
})

describe('offline', () => {
  it('sends nothing, keeps the change over a reload, says so, and sends it once online', async () => {
    await open('laptop')
    await open('phone')
    offline()
    let phone = await open('phone')
    expect(phone.v()[10]).toBeNull()
    phone.change((now) => ({ ...now, holiday: { f: '2099-09-01', t: '2099-09-05' } }))
    phone.addChallenge(c('phone'))
    await settle()
    expect(server.saves).toEqual([])
    expect(phone.v()[2]).toBe(true)
    expect(phone.v()[10]).toBe('challenge-not-sent')
    // reloaded, still offline: still there, still said
    phone = await open('phone')
    expect(phone.v()[3].holiday?.f).toBe('2099-09-01')
    expect(phone.v()[10]).toBe('challenge-not-sent')
    // meanwhile another device saves; then the phone is online again
    online()
    const l = await open('laptop')
    l.addChallenge(c('laptop'))
    await settle()
    phone = await open('phone')
    expect(ids()).toEqual(['one', 'laptop', 'phone'])
    expect(extras().holiday).toEqual({ f: '2099-09-01', t: '2099-09-05' })
    expect(phone.v()[10]).toBeNull()
  })

  it('goes up by itself when the internet is back, without a reload', async () => {
    const phone = await open('phone')
    offline()
    phone.change((now) => ({ ...now, darts: { ...now.darts, n: 'Reader' } }))
    await settle()
    expect(phone.v()[2]).toBe(true)
    online()
    act(() => void window.dispatchEvent(new Event('online')))
    await settle()
    expect(extras().darts?.n).toBe('Reader')
    expect(phone.v()[2]).toBe(false)
  })

  it('a device that has never seen her account adds what was made there, and overwrites no setting', async () => {
    offline()
    const tablet = await open('tablet')
    expect(tablet.v()[9]).toBe('no')
    tablet.addChallenge(c('tablet'))
    tablet.change((now) => ({ ...now, darts: { k: '2026-12-29' }, goals: { pile: { 2026: 5 } } }))
    await settle()
    online()
    const again = await open('tablet')
    expect(ids()).toEqual(['one', 'tablet'])
    expect(extras().darts).toEqual(START.darts)
    expect(extras().goals).toEqual({ p: { 2026: 5000 }, pile: { 2026: 5 } })
    // the kick-off picked there gave way, and that is said
    expect(again.v()[10]).toBe('changed-twice')
  })
})

describe('deleted', () => {
  it('deleted here offline: it stays deleted, and so does one deleted on the other device', async () => {
    server.list = [extrasEntry(START, 2026), c('one'), c('two'), c('three')]
    await open('phone')
    const laptop = await open('laptop')
    laptop.remove('two')
    await settle()
    server.failLoad = true
    const phone = await open('phone')
    server.failLoad = false
    expect(phone.v()[0]).toHaveLength(3)
    phone.remove('one')
    await settle()
    expect(ids()).toEqual(['three'])
    expect(phone.v()[10]).toBeNull()
    await open('laptop')
    expect(ids()).toEqual(['three'])
  })

  it('deleted on one device and changed on the other: kept, and said', async () => {
    const phone = await phoneBehind((l) => act(() => l.v()[1](l.v()[0].map((x) => ({ ...x, target: 25 })))))
    phone.remove('one')
    await settle()
    expect(withoutExtras(server.list)).toEqual([c('one', { target: 25 })])
    expect(phone.v()[0]).toEqual([c('one', { target: 25 })])
    expect(phone.v()[10]).toBe('changed-twice')
  })
})

describe('a normal save', () => {
  it('goes up at once, without reading first', async () => {
    const phone = await open('phone')
    const loads = server.loads
    let sent = 0
    act(() => {
      phone.v()[1]([...phone.v()[0], c('new')])
      sent = server.saves.length
    })
    expect(sent).toBe(1)
    await settle()
    expect(server.loads).toBe(loads)
    expect(ids()).toEqual(['one', 'new'])
  })

  it('a page left open for a while, or out of sight, reads before it saves', async () => {
    const phone = await open('phone')
    // another device, while this page stays open
    server.list = [...server.list, c('laptop')]
    const now = Date.now()
    vi.spyOn(Date, 'now').mockImplementation(() => now + FRESH_MS + 1000)
    phone.addChallenge(c('phone'))
    await settle()
    expect(ids()).toEqual(['one', 'laptop', 'phone'])
    // the phone is put away and picked up again
    server.list = [...server.list, c('laptop2')]
    act(() => void document.dispatchEvent(new Event('visibilitychange')))
    phone.addChallenge(c('phone2'))
    await settle()
    expect(ids()).toEqual(['one', 'laptop', 'phone', 'laptop2', 'phone2'])
  })

  it('a read asked before a save never undoes it', async () => {
    const phone = await open('phone')
    let answer = () => {}
    server.hold = new Promise((r) => (answer = r))
    act(() => void window.dispatchEvent(new Event('online')))
    phone.addChallenge(c('new'))
    await settle()
    server.hold = null
    answer()
    await settle()
    expect(ids()).toEqual(['one', 'new'])
    expect(phone.v()[0].map((x) => x.id)).toEqual(['one', 'new'])
  })

  it('a save that arrived without an answer: undoing it still undoes it', async () => {
    const phone = await open('phone')
    server.loseAnswer = true
    phone.change((now) => ({ ...now, darts: { ...now.darts, n: 'Oops' } }))
    await settle()
    server.loseAnswer = false
    expect(extras().darts?.n).toBe('Oops')
    phone.change((now) => ({ ...now, darts: { ...now.darts, n: 'Queen' } }))
    await settle()
    expect(extras().darts?.n).toBe('Queen')
    expect(phone.v()[3].darts?.n).toBe('Queen')
  })
})

describe('what can not be sent', () => {
  it('more than one list holds: nothing is cut off, it is said, and removing one sends the rest', async () => {
    const many = (n: number, p: string) => Array.from({ length: n }, (_, i) => c(`${p}${i}`))
    server.list = [extrasEntry(START, 2026), ...many(45, 'old')]
    const phone = await phoneBehind((l) => act(() => l.v()[1]([...l.v()[0], ...many(3, 'laptop')])))
    phone.addChallenge(c('phone1'))
    phone.addChallenge(c('phone2'))
    await settle()
    expect(server.saves).toHaveLength(1)
    expect(phone.v()[10]).toBe('list-full')
    expect(phone.v()[0]).toHaveLength(47)
    phone.remove('phone1')
    await settle()
    expect(phone.v()[10]).toBeNull()
    expect(ids()).toHaveLength(49)
    expect(ids()).toEqual(expect.arrayContaining(['laptop0', 'laptop1', 'laptop2', 'phone2']))
    expect(extras().darts).toEqual(START.darts)
  })

  it('a browser that stores nothing: the change holds on the page, goes up, and an old copy never passes for a change', async () => {
    await open('phone')
    const laptop = await open('laptop')
    laptop.addChallenge(c('laptop'))
    await settle()
    pickUp('phone')
    const real = localStorage
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => real.getItem(k),
      setItem: () => {
        throw new Error('full')
      },
      removeItem: (k: string) => real.removeItem(k),
    })
    const view = renderHook(() => useOwnChallenges('u1'))
    await settle()
    act(() => view.result.current[1]([...view.result.current[0], c('phone')]))
    await settle()
    expect(ids()).toEqual(['one', 'laptop', 'phone'])
    expect(view.result.current[0].map((x) => x.id)).toEqual(['one', 'laptop', 'phone'])
    // it really stored nothing
    expect(localStorage.getItem('hannas-reading-list:own-challenges:u1')).not.toMatch(/laptop|phone/)
    vi.unstubAllGlobals()
    // reloaded with the old copy from before
    await open('phone')
    expect(ids()).toEqual(['one', 'laptop', 'phone'])
  })
})

describe('a device from before this (no record of what the account had)', () => {
  it('a failed first read and a save: only the change goes on the newest list', async () => {
    localStorage.clear()
    const key = 'hannas-reading-list:own-challenges:u1'
    kept.phone = { [key]: JSON.stringify(server.list), [`${key}:synced`]: '1' }
    server.list = [extrasEntry({ ...START, holiday: undefined }, 2026), c('one'), c('laptop')]
    server.failLoad = true
    const phone = await open('phone')
    server.failLoad = false
    phone.change((now) => ({ ...now, darts: { ...now.darts, n: 'Reader' } }))
    await settle()
    expect(ids()).toEqual(['one', 'laptop'])
    expect(extras().darts).toEqual({ ...START.darts, n: 'Reader' })
    expect(extras().holiday).toBeUndefined()
  })
})
