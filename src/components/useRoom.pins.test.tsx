import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, renderHook } from '@testing-library/react'
import { ROOM_KEY } from '#/lib/firstLook'
import { DEFAULT_ROOM, cleanRoom } from '#/lib/room'
import type { Room } from '#/lib/room'
import { pinExtra, tickExtra } from '#/lib/roomSeason'
import { dutch } from '#/lib/dutchTime.fixture'
import { PINS_KEY, useOpenedSeason, useRoom } from './useRoom'

beforeEach(() => {
  localStorage.clear()
  window.matchMedia ??= (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

/** the app from before the pins: it reads the whole room, knows no pins, and writes the whole room back */
const olderApp = (change: Partial<Room>) => {
  const { pins: _, ...known } = cleanRoom(JSON.parse(localStorage.getItem(ROOM_KEY) ?? 'null'))
  localStorage.setItem(ROOM_KEY, JSON.stringify({ ...known, ...change }))
}
const open = () => renderHook(() => useRoom())
const heard = (key: string) => act(() => void window.dispatchEvent(new StorageEvent('storage', { key })))

describe('her pins are kept (T-0287)', () => {
  it('are there again when she opens the room, next to her other settings', () => {
    const a = open()
    act(() => a.result.current[1](pinExtra({ ...a.result.current[0], wood: 'cherry' }, 'plant')))
    a.unmount()
    const [room] = open().result.current
    expect([room.pins, room.wood]).toEqual([['plant'], 'cherry'])
  })
  it('survive an older version of the app that saves the room, and so do the settings it knows', () => {
    const a = open()
    act(() => a.result.current[1](pinExtra(tickExtra(a.result.current[0], 'mug'), 'plant')))
    a.unmount()
    olderApp({ wood: 'ebony' })
    const [room] = open().result.current
    expect([room.pins, room.wood, room.mug]).toEqual([['plant'], 'ebony', false])
  })
  it('something the older version switched off stays off, pinned or not', () => {
    const a = open()
    act(() => a.result.current[1](pinExtra(a.result.current[0], 'plant')))
    a.unmount()
    olderApp({ plant: false })
    const b = open()
    expect([b.result.current[0].plant, b.result.current[0].pins]).toEqual([false, undefined])
    act(() => b.result.current[1](tickExtra(b.result.current[0], 'plant')))
    b.unmount()
    expect(open().result.current[0].pins).toBeUndefined()
  })
  it('two open windows keep each other’s changes, also before they have heard of them', () => {
    const [a, b] = [open(), open()]
    act(() => a.result.current[1](pinExtra({ ...a.result.current[0], wood: 'cherry' }, 'ladder')))
    act(() => b.result.current[1]({ ...b.result.current[0], wallpaper: 'midnight' }))
    const [saved] = open().result.current
    expect([saved.pins, saved.wood, saved.wallpaper]).toEqual([['ladder'], 'cherry', 'midnight'])
    expect(a.result.current[0].wallpaper).toBe('lavender')
    heard(ROOM_KEY)
    expect(a.result.current[0].wallpaper).toBe('midnight')
  })
  it('an unreadable key costs her nothing of the other one, also after her next change', () => {
    const mine = { ...DEFAULT_ROOM, fireplace: false, wood: 'cherry' as const }
    localStorage.setItem(ROOM_KEY, JSON.stringify(mine))
    localStorage.setItem(PINS_KEY, '["plant"')
    const a = open()
    expect(a.result.current[0]).toEqual(cleanRoom(mine))
    act(() => a.result.current[1]({ ...a.result.current[0], mugColour: 'mint' }))
    expect(JSON.parse(localStorage.getItem(ROOM_KEY)!)).toMatchObject({ fireplace: false, wood: 'cherry', mugColour: 'mint' })
    a.unmount()
    localStorage.setItem(ROOM_KEY, '{"wood":')
    localStorage.setItem(PINS_KEY, '["plant"]')
    expect(open().result.current[0].pins).toEqual(['plant'])
  })
  it('a room saved before the pins loads as it was, and only a pin makes the new key', () => {
    const old = { ...DEFAULT_ROOM, fireplace: false, wood: 'oak' as const }
    localStorage.setItem(ROOM_KEY, JSON.stringify(old))
    const a = open()
    expect(a.result.current[0]).toEqual(cleanRoom(old))
    act(() => a.result.current[1]({ ...a.result.current[0], mugColour: 'mint' }))
    expect(localStorage.getItem(PINS_KEY)).toBeNull()
    act(() => a.result.current[1](pinExtra(a.result.current[0], 'mug')))
    expect(JSON.parse(localStorage.getItem(PINS_KEY)!)).toEqual(['mug'])
    expect(JSON.parse(localStorage.getItem(ROOM_KEY)!)).not.toHaveProperty('pins')
    act(() => a.result.current[1](pinExtra(a.result.current[0], 'mug')))
    expect(localStorage.getItem(PINS_KEY)).toBeNull()
  })
})

describe('the season swaps only when she opens the app or comes back to it (T-0287)', () => {
  it('stays while she looks, also past midnight on the first of March', () => {
    vi.useFakeTimers({ now: dutch(2027, 2, 28, 23, 50) })
    const s = renderHook(() => useOpenedSeason())
    vi.setSystemTime(dutch(2027, 3, 1, 9))
    s.rerender()
    expect(s.result.current.season).toBe('winter')
    const eye = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    act(() => void document.dispatchEvent(new Event('visibilitychange')))
    expect(s.result.current.season).toBe('winter')
    eye.mockRestore()
    act(() => void document.dispatchEvent(new Event('visibilitychange')))
    expect(s.result.current.season).toBe('spring')
  })
})
