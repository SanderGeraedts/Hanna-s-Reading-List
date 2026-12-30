import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/** A browser that refuses storage still keeps all her creature choices for the visit (T-0310). */

vi.mock('#/server/creatures', () => ({ loadCreatures: async () => ({ kept: false, events: [] }), saveCreatures: async () => ({ kept: false, events: [] }) }))

const { creaturesKey, useCreatureChoices, useSeenLevels } = await import('./useCreatureChoices')

const real = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')!
/** every test an account of its own: what one visit kept is still there in the next */
let account = 0
beforeEach(() => void account++)
afterEach(() => {
  cleanup()
  Object.defineProperty(globalThis, 'localStorage', real)
  vi.restoreAllMocks()
})

const pet = 'pet1'
const open = (storage?: Storage) => renderHook(() => useCreatureChoices(`a${account}`, storage)).result
const kinds = (r: ReturnType<typeof open>) => r.current.log.map((e) => e.kind).sort()

/** the ways a browser refuses: it throws when the storage is named, or only when something is put in */
const refusals: Array<[string, () => void]> = [
  ['throws when it is only named', () => Object.defineProperty(globalThis, 'localStorage', { configurable: true, get: () => { throw new DOMException('no', 'SecurityError') } })],
  ['has none', () => Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: undefined })],
  ['throws when something is put in', () => {
    const full = { getItem: () => null, setItem: () => { throw new DOMException('full', 'QuotaExceededError') } } as unknown as Storage
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: full })
  }],
]

describe('creature choices in a browser that refuses storage', () => {
  for (const [name, refuse] of refusals)
    it(`all stay for the visit, on every page: it ${name}`, () => {
      refuse()
      const first = open()
      act(() => first.current.hatch('red-fox'))
      act(() => first.current.rename(pet, 'Pip'))
      act(() => first.current.feed(pet, 2))
      act(() => first.current.feed(pet, 3))
      expect(kinds(first)).toEqual(['feed', 'hatch', 'name'])
      expect(first.current.log.find((e) => e.kind === 'feed')).toMatchObject({ amount: 5 })
      cleanup()
      expect(kinds(open())).toEqual(['feed', 'hatch', 'name'])
    })

  it('a once-only purchase is not made twice', () => {
    refusals[0][1]()
    const r = open()
    let second = true
    act(() => void r.current.buy({ kind: 'buy', item: 'hat-bow', price: 5 }))
    act(() => void (second = r.current.buy({ kind: 'buy', item: 'hat-bow', price: 5 })))
    expect(r.current.log).toHaveLength(second ? 2 : 1)
    expect(second).toBe(false)
  })

  it('a level-up she has seen stays seen', () => {
    refusals[0][1]()
    const seen = () => renderHook(() => useSeenLevels(`a${account}`)).result
    const first = seen()
    act(() => first.current[1](pet, 4))
    expect(seen().current[0]).toEqual({ [pet]: 4 })
  })

  it('goes back into the storage as soon as that takes it, beside what another tab kept', () => {
    const inside = new Map<string, string>()
    let full = true
    const storage = {
      getItem: (k: string) => inside.get(k) ?? null,
      setItem: (k: string, v: string) => {
        if (full) throw new DOMException('full', 'QuotaExceededError')
        inside.set(k, v)
      },
    } as unknown as Storage
    const key = creaturesKey(`a${account}`)
    const r = open(storage)
    act(() => r.current.hatch('red-fox'))
    inside.set(key, JSON.stringify([{ id: 'name-other', at: 5, kind: 'name', key: 'pet2', name: 'Moss' }]))
    full = false
    act(() => r.current.rename(pet, 'Pip'))
    expect(JSON.parse(inside.get(key)!)).toHaveLength(3)
    expect(kinds(r)).toEqual(['hatch', 'name', 'name'])
    // emptied storage is empty again: nothing old comes back from the visit
    inside.clear()
    cleanup()
    expect(open(storage).current.log).toEqual([])
  })
})
