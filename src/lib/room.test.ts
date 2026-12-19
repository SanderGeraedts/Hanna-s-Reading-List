import { describe, expect, it } from 'vitest'
import { DECOR_VERSION, DEFAULT_ROOM, NIGHT_MODES, cleanRoom, decorLabel, drawnDecor, isNightNow, moveDecor, shownDecor, toggleDecor } from './room'
import { computeLayout } from './shelfLayout'
import type { Book } from './library'

/** the room with every free decoration switched on, as it was before D-0133 */
const ALL_ON = { ...DEFAULT_ROOM, decor: DEFAULT_ROOM.decor.map((d) => ({ ...d, on: true })) }

describe('only the koala on the shelves by default (Hanna, 2 December 2026, D-0133)', () => {
  it('a fresh device shows the koala and nothing else of the free decorations; the rest are listed, off', () => {
    expect(shownDecor(DEFAULT_ROOM)).toEqual(['koala'])
    expect(DEFAULT_ROOM.decor.map((d) => d.kind)).toEqual(['koala', 'cat', 'mug', 'ivy', 'candle', 'succulent', 'frame', 'vase'])
    expect(shownDecor(cleanRoom(null))).toEqual(['koala'])
  })

  it('a device that saved its decorations before switches them off once, keeping the koala and her order', () => {
    const saved = { decor: [{ kind: 'cat', on: true }, { kind: 'koala', on: true }, { kind: 'ivy', on: true }, { kind: 'vase', on: false }] }
    const r = cleanRoom(JSON.parse(JSON.stringify(saved)))
    expect(r.decor.slice(0, 4)).toEqual([
      { kind: 'cat', on: false },
      { kind: 'koala', on: true },
      { kind: 'ivy', on: false },
      { kind: 'vase', on: false },
    ])
    expect(r.decorVersion).toBe(DECOR_VERSION)
  })

  it('a koala she had switched off stays off', () => {
    expect(shownDecor(cleanRoom({ decor: [{ kind: 'koala', on: false }] }))).toEqual([])
  })

  it('what she switches back on afterwards stays on', () => {
    const once = cleanRoom({ decor: [{ kind: 'cat', on: true }] })
    const cat = toggleDecor(once, 'cat')
    const again = cleanRoom(JSON.parse(JSON.stringify(cat)))
    expect(shownDecor(again)).toEqual(['cat', 'koala'])
  })

  it('bought decorations keep what she chose, and a new purchase still joins at the top, on', () => {
    const saved = { decor: [{ kind: 'dragon-plush', on: true }, { kind: 'snow-globe', on: false }, { kind: 'cat', on: true }] }
    const r = cleanRoom(saved, ['dragon-plush', 'snow-globe', 'pennant'])
    expect(shownDecor(r)).toEqual(['pennant', 'dragon-plush', 'koala'])
    expect(r.decor.find((d) => d.kind === 'snow-globe')?.on).toBe(false)
  })
})

describe('make the room yours', () => {
  it('starts as the room was: walnut, lavender, every decoration in the usual order', () => {
    expect(cleanRoom(null)).toEqual(DEFAULT_ROOM)
    expect(DEFAULT_ROOM.wood).toBe('walnut')
    expect(DEFAULT_ROOM.wallpaper).toBe('lavender')
    expect(shownDecor(DEFAULT_ROOM)[0]).toBe('koala')
  })

  it('cleans a saved room: unknown values back to the defaults, every decoration once', () => {
    const r = cleanRoom({ wood: 'plastic', wallpaper: 'midnight', decor: [{ kind: 'cat', on: false }, { kind: 'cat' }, { kind: 'dragon' }] })
    expect(r.wood).toBe('walnut')
    expect(r.wallpaper).toBe('midnight')
    expect(r.decor[0]).toEqual({ kind: 'cat', on: false })
    expect(r.decor.length).toBe(DEFAULT_ROOM.decor.length)
  })

  it('draws detailed books by default, and only a saved false turns them off (D-0035)', () => {
    expect(DEFAULT_ROOM.detailedBooks).toBe(true)
    expect(cleanRoom({}).detailedBooks).toBe(true)
    for (const v of [undefined, null, 'no', 1, 0, 'false']) expect(cleanRoom({ detailedBooks: v }).detailedBooks).toBe(true)
    expect(cleanRoom({ detailedBooks: false }).detailedBooks).toBe(false)
    expect(cleanRoom({ ...DEFAULT_ROOM, detailedBooks: false }).detailedBooks).toBe(false)
  })

  it('loads a room saved before the switch with detailed books on and its other choices kept', () => {
    const old = { wood: 'cherry', wallpaper: 'midnight', decor: [{ kind: 'mug', on: false }] }
    const r = cleanRoom(JSON.parse(JSON.stringify(old)))
    expect(r.detailedBooks).toBe(true)
    expect(r.wood).toBe('cherry')
    expect(r.wallpaper).toBe('midnight')
    expect(r.decor[0]).toEqual({ kind: 'mug', on: false })
    expect(r.decor.length).toBe(DEFAULT_ROOM.decor.length)
  })

  it('switches decorations off and moves them up or down', () => {
    let r = toggleDecor(ALL_ON, 'koala')
    expect(shownDecor(r)[0]).toBe('cat')
    r = moveDecor(ALL_ON, 'mug', -1)
    expect(shownDecor(r).slice(0, 3)).toEqual(['koala', 'mug', 'cat'])
    expect(moveDecor(DEFAULT_ROOM, 'koala', -1)).toBe(DEFAULT_ROOM)
  })

  it('puts the chosen decorations on the shelves in her order, and none when all are off', () => {
    const books: Book[] = Array.from({ length: 200 }, (_, i) => ({ id: `b${i}`, title: `B ${i}`, authors: [], color: '#888888', status: 'want', addedAt: 0 }))
    const order = shownDecor(moveDecor(toggleDecor(ALL_ON, 'koala'), 'ivy', -1))
    const { decor } = computeLayout(books, {}, new Map(), order)
    expect(decor.slice(0, 3).map((d) => d.kind)).toEqual(order.slice(0, 3))
    expect(decor.some((d) => d.kind === 'koala')).toBe(false)
    expect(computeLayout(books, {}, new Map(), []).decor).toEqual([])
  })
})

/** Night mode for the pages (D-0085). */
describe('night mode', () => {
  it('follows the phone’s own dark setting by default', () => {
    expect(DEFAULT_ROOM.night).toBe('auto')
    expect(isNightNow('auto', true)).toBe(true)
    expect(isNightNow('auto', false)).toBe(false)
  })

  it('holds it on or off whatever the phone says', () => {
    for (const deviceDark of [true, false]) {
      expect(isNightNow('on', deviceDark)).toBe(true)
      expect(isNightNow('off', deviceDark)).toBe(false)
    }
  })

  it('offers her three choices, in her words', () => {
    expect(NIGHT_MODES.map((m) => m.id)).toEqual(['auto', 'on', 'off'])
    expect(NIGHT_MODES.map((m) => m.label)).toEqual(['Follow my phone', 'Always', 'Never'])
  })

  it('keeps a room saved before it existed on the clock, and keeps her choice', () => {
    expect(cleanRoom({ ...DEFAULT_ROOM, night: undefined }).night).toBe('auto')
    expect(cleanRoom({ ...DEFAULT_ROOM, night: 'midnight' }).night).toBe('auto')
    expect(cleanRoom({ ...DEFAULT_ROOM, night: 'on' }).night).toBe('on')
    expect(cleanRoom({ ...DEFAULT_ROOM, night: 'off' }).night).toBe('off')
  })

  it('is this device’s own, like the rest of the room', () => {
    // nothing about the room is sent anywhere (D-0022): the night is a look, not a setting on her books
    const room = cleanRoom({ ...DEFAULT_ROOM, night: 'on' })
    expect(Object.keys(room)).toContain('night')
  })
})

describe('shelf nudges (T-0138, D-0106 §1)', () => {
  const keys = ['readingGlow', 'seriesGaps', 'readingSpot'] as const

  it('are all on in a new room, and in a room saved before they existed', () => {
    for (const k of keys) {
      expect(DEFAULT_ROOM[k]).toBe(true)
      expect(cleanRoom({ wood: 'cherry', decor: [] })[k]).toBe(true)
      expect(cleanRoom(null)[k]).toBe(true)
    }
  })

  it('reads each one: only a saved false turns it off, and the others stay as they were', () => {
    for (const k of keys) {
      for (const v of [undefined, null, 'no', 0, 'false']) expect(cleanRoom({ [k]: v })[k]).toBe(true)
      const off = cleanRoom(JSON.parse(JSON.stringify({ ...DEFAULT_ROOM, [k]: false })))
      expect(off[k]).toBe(false)
      for (const other of keys.filter((o) => o !== k)) expect(off[other]).toBe(true)
    }
  })

  it('stand in their own Shelf nudges list, in the designed words', async () => {
    const { SHELF_NUDGES, ROOM_EXTRAS } = await import('./room')
    // the reading glow is off in the scene (T-0227 review, 18 Dec): no switch that does nothing
    expect(SHELF_NUDGES.map((n) => n.label)).toEqual(['See-through series gaps', 'Now-reading stack', 'Souvenirs in books'])
    expect(SHELF_NUDGES.map((n) => n.key)).not.toContain('readingGlow')
    expect(ROOM_EXTRAS.map((e) => e.key)).not.toContain('readingGlow')
  })
})

describe('room: the cosy book room (T-0144, D-0111 §1)', () => {
  it('loads a saved room without the new fields with weather window, mug, frames and fireplace on, no town, mug colour lilac', () => {
    const old = { wood: 'cherry', wallpaper: 'midnight', readingCorner: false, plant: false }
    const r = cleanRoom(JSON.parse(JSON.stringify(old)))
    expect(r).toMatchObject({ weatherWindow: true, mug: true, frames: true, fireplace: true, mugColour: 'lilac' })
    expect(r.weatherTown).toBeUndefined()
    expect(r).toMatchObject({ wood: 'cherry', wallpaper: 'midnight', readingCorner: false, plant: false })
  })

  it('Reset gives the same', () => {
    expect(DEFAULT_ROOM).toMatchObject({ weatherWindow: true, mug: true, frames: true, fireplace: true, mugColour: 'lilac' })
    expect('weatherTown' in DEFAULT_ROOM).toBe(false)
    expect(cleanRoom(DEFAULT_ROOM)).toEqual(DEFAULT_ROOM)
  })

  it('keeps a saved town and mug colour, and only a saved false turns a switch off', () => {
    const town = { name: 'Utrecht', country: 'Netherlands', lat: 52.09, lon: 5.12 }
    const r = cleanRoom({ weatherWindow: false, weatherTown: town, mugColour: 'mint', frames: 0, fireplace: 'no' })
    expect(r).toMatchObject({ weatherWindow: false, weatherTown: town, mugColour: 'mint', frames: true, fireplace: true })
  })

  it('drops a town that is not a real place, and an unknown mug colour', () => {
    for (const bad of [{ name: '', lat: 1, lon: 1 }, { name: 'X', lat: 91, lon: 1 }, { name: 'X', lat: 'a', lon: 1 }, 'Utrecht', null]) {
      expect(cleanRoom({ weatherTown: bad }).weatherTown).toBeUndefined()
    }
    expect(cleanRoom({ mugColour: 'gold' }).mugColour).toBe('lilac')
  })
})

describe('room: one mug (T-0144 review)', () => {
  it('the old Mug of tea is not drawn while Mug is on, and comes back when Mug is off; her choice is kept', () => {
    expect(drawnDecor(ALL_ON)).not.toContain('mug')
    expect(shownDecor(ALL_ON)).toContain('mug')
    expect(drawnDecor({ ...ALL_ON, mug: false })).toContain('mug')
    // off by default since D-0133
    expect(DEFAULT_ROOM.decor.find((d) => d.kind === 'mug')?.on).toBe(false)
  })

  it('its line in Decorations says so', () => {
    expect(decorLabel(DEFAULT_ROOM, 'mug')).toBe('Mug of tea (hidden while Mug is on)')
    expect(decorLabel({ ...DEFAULT_ROOM, mug: false }, 'mug')).toBe('Mug of tea')
    expect(decorLabel(DEFAULT_ROOM, 'koala')).toBe('Koala')
  })
})

describe('the ladder switch (Hanna, 2 December)', () => {
  it('is on by default and can be switched off, the ladder and its tray together', async () => {
    const { DEFAULT_ROOM, cleanRoom } = await import('./room')
    expect(DEFAULT_ROOM.ladder).toBe(true)
    expect(cleanRoom({ ...DEFAULT_ROOM, ladder: false }).ladder).toBe(false)
  })
})

describe('the cosier room settings (T-0239)', () => {
  it('a fresh device has stars and the cosy floor on; an older saved room gets the same', () => {
    expect(DEFAULT_ROOM.wallPattern).toBe('stars')
    expect(DEFAULT_ROOM.cosyFloor).toBe(true)
    const old = cleanRoom({ wood: 'cherry', wallpaper: 'midnight' })
    expect(old.wallPattern).toBe('stars')
    expect(old.cosyFloor).toBe(true)
  })

  it('keeps a saved pattern, and cleans an unknown one back to stars', () => {
    expect(cleanRoom({ wallPattern: 'flowers' }).wallPattern).toBe('flowers')
    expect(cleanRoom({ wallPattern: 'stripes' }).wallPattern).toBe('stripes')
    for (const v of ['tartan', 3, null, '']) expect(cleanRoom({ wallPattern: v }).wallPattern).toBe('stars')
  })

  it('turns the cosy floor off only with a saved false', () => {
    expect(cleanRoom({ cosyFloor: false }).cosyFloor).toBe(false)
    for (const v of [undefined, 0, 'no']) expect(cleanRoom({ cosyFloor: v }).cosyFloor).toBe(true)
  })

  it('has Fairy lights & candles on by default and in older saved rooms; off only with a saved false (T-0240)', async () => {
    expect(DEFAULT_ROOM.eveningGlow).toBe(true)
    expect(cleanRoom({ wood: 'cherry', cosyFloor: false }).eveningGlow).toBe(true)
    expect(cleanRoom({ eveningGlow: false }).eveningGlow).toBe(false)
    for (const v of [undefined, 0, 'no']) expect(cleanRoom({ eveningGlow: v }).eveningGlow).toBe(true)
    const { ROOM_EXTRAS } = await import('./room')
    const keys = ROOM_EXTRAS.map((e) => e.key)
    expect(ROOM_EXTRAS.find((e) => e.key === 'eveningGlow')?.label).toBe('Fairy lights & candles')
    expect(keys.indexOf('eveningGlow')).toBe(keys.indexOf('cosyFloor') + 1)
  })

  it('names the switches in the designed words: Gallery wall, and Rug, blanket & tea', async () => {
    const { ROOM_EXTRAS, WALLPAPERS, WALL_PATTERNS } = await import('./room')
    expect(ROOM_EXTRAS.find((e) => e.key === 'frames')?.label).toBe('Gallery wall')
    expect(ROOM_EXTRAS.find((e) => e.key === 'cosyFloor')?.label).toBe('Rug, blanket & tea')
    expect(Object.values(WALLPAPERS)).toEqual(['Lavender', 'Midnight blue'])
    expect(Object.values(WALL_PATTERNS)).toEqual(['Stars', 'Flowers', 'Stripes'])
  })
})
