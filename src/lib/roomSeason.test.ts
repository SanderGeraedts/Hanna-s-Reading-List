import { describe, expect, it } from 'vitest'
import { DEFAULT_ROOM, ROOM_EXTRAS, cleanRoom, resetDecorating } from './room'
import type { RoomExtra } from './room'
import { PINNABLE, SEASON_FOUR, dutchSeason, extraLine, isHere, pinExtra, seasonRoom, tickExtra, waiting } from './roomSeason'
import type { Season } from './garden/seasons'
import { dutch } from './dutchTime.fixture'

const SEASONS: Season[] = ['winter', 'spring', 'summer', 'autumn']
const ALWAYS: RoomExtra[] = ['readingCorner', 'dayNight', 'weatherWindow', 'cosyFloor']
/** the extras on top of what is always there */
const here = (room = DEFAULT_ROOM, season: Season = 'winter') => PINNABLE.filter((k) => seasonRoom(room, season)[k]).sort()

describe('a few extras at a time (T-0287)', () => {
  it('shows exactly the four of the season with everything ticked and nothing pinned, and what is always there', () => {
    expect(here(DEFAULT_ROOM, 'winter')).toEqual(['eveningGlow', 'fireplace', 'mug', 'seasonal'])
    expect(here(DEFAULT_ROOM, 'spring')).toEqual(['frames', 'ladder', 'plant', 'seasonal'])
    expect(here(DEFAULT_ROOM, 'summer')).toEqual(['frames', 'mug', 'plant', 'seasonal'])
    expect(here(DEFAULT_ROOM, 'autumn')).toEqual(['eveningGlow', 'fireplace', 'ladder', 'seasonal'])
    for (const s of SEASONS) for (const k of ALWAYS) expect(seasonRoom(DEFAULT_ROOM, s)[k]).toBe(true)
  })

  it('one pin makes five, one unticked three, and nothing takes its place', () => {
    for (const s of ['winter', 'summer'] as const) {
      const away = PINNABLE.find((k) => !SEASON_FOUR[s].includes(k))!
      expect(here(pinExtra(DEFAULT_ROOM, away), s)).toHaveLength(5)
      expect(here(tickExtra(DEFAULT_ROOM, SEASON_FOUR[s][1]), s)).toHaveLength(3)
    }
  })

  it('keeps what was off in an older saved room off in all four seasons, and changes none of her switches', () => {
    for (const { key } of ROOM_EXTRAS) {
      const saved = cleanRoom({ [key]: false })
      for (const s of SEASONS) {
        expect(seasonRoom(saved, s)[key]).toBe(false)
        expect(isHere(saved, key, s)).toBe(false)
      }
      expect(saved[key]).toBe(false)
      expect(ROOM_EXTRAS.filter((e) => !saved[e.key]).map((e) => e.key)).toEqual([key])
    }
  })

  it('leaves the saved room itself alone', () => {
    const before = JSON.stringify(DEFAULT_ROOM)
    const drawn = seasonRoom(DEFAULT_ROOM, 'winter')
    expect(JSON.stringify(DEFAULT_ROOM)).toBe(before)
    expect({ ...drawn, plant: true, frames: true, ladder: true }).toEqual(DEFAULT_ROOM)
  })

  it('pinning something off ticks it; unticking something pinned unpins it, also once it is ticked again', () => {
    const off = tickExtra(DEFAULT_ROOM, 'plant')
    const pinned = pinExtra(off, 'plant')
    expect([off.plant, pinned.plant, pinned.pins]).toEqual([false, true, ['plant']])
    const again = tickExtra(tickExtra(pinned, 'plant'), 'plant')
    expect([again.plant, again.pins]).toEqual([true, undefined])
    expect(pinExtra(pinned, 'plant').pins).toBeUndefined()
  })

  it('cleans saved pins: only what takes turns, once each, never something switched off', () => {
    expect(cleanRoom({ pins: ['plant', 'plant', 'weatherWindow', 'nonsense', 3] }).pins).toEqual(['plant'])
    expect(cleanRoom({ pins: ['plant'], plant: false }).pins).toBeUndefined()
    expect('pins' in cleanRoom({ pins: 'plant' })).toBe(false)
    expect('pins' in resetDecorating({ ...DEFAULT_ROOM, pins: ['mug'] })).toBe(false)
  })

  it('says under each name what it does', () => {
    const room = pinExtra(tickExtra(DEFAULT_ROOM, 'mug'), 'plant')
    expect(Object.fromEntries(ROOM_EXTRAS.map(({ key }) => [key, extraLine(room, key, 'winter')]))).toEqual({
      readingCorner: 'always here',
      dayNight: null,
      plant: 'pinned: always here',
      seasonal: 'here this winter',
      weatherWindow: 'always here',
      mug: 'off',
      frames: 'comes back in spring and summer',
      fireplace: 'here this winter',
      cosyFloor: 'always here',
      eveningGlow: 'here this winter',
      ladder: 'comes back in spring and autumn',
    })
    expect(extraLine(DEFAULT_ROOM, 'mug', 'autumn')).toBe('comes back in winter and summer')
  })

  it('turns with the Dutch day, on a device in any time zone', () => {
    expect(dutchSeason(dutch(2027, 2, 28, 23, 59))).toEqual({ season: 'winter', since: '2026-12-01' })
    expect(dutchSeason(dutch(2027, 3, 1, 0, 0))).toEqual({ season: 'spring', since: '2027-03-01' })
    expect(dutchSeason(dutch(2027, 5, 31, 23, 59)).season).toBe('spring')
    expect(dutchSeason(dutch(2027, 6, 1, 0, 0))).toEqual({ season: 'summer', since: '2027-06-01' })
    expect(dutchSeason(dutch(2027, 9, 1, 0, 0))).toEqual({ season: 'autumn', since: '2027-09-01' })
    expect(dutchSeason(dutch(2027, 12, 1, 0, 0))).toEqual({ season: 'winter', since: '2027-12-01' })
  })
})

describe('a phone, where the ladder is never drawn (T-0287, UX review)', () => {
  const phone = { phone: true, upright: true }
  const onPhone = (room = DEFAULT_ROOM, season: Season = 'winter') => PINNABLE.filter((k) => k !== 'ladder' && seasonRoom(room, season, true)[k]).sort()
  it('has the mug in the ladder’s place in spring and autumn, and changes nothing she saved', () => {
    expect(onPhone(DEFAULT_ROOM, 'spring')).toEqual(['frames', 'mug', 'plant', 'seasonal'])
    expect(onPhone(DEFAULT_ROOM, 'autumn')).toEqual(['eveningGlow', 'fireplace', 'mug', 'seasonal'])
    for (const s of ['winter', 'summer'] as const) expect(onPhone(DEFAULT_ROOM, s)).toEqual(here(DEFAULT_ROOM, s))
    // a mug she put away stays away there too; one she pinned is there once, and no other takes its place
    expect(onPhone(tickExtra(DEFAULT_ROOM, 'mug'), 'spring')).toHaveLength(3)
    expect(onPhone(pinExtra(DEFAULT_ROOM, 'mug'), 'spring')).toHaveLength(4)
    const saved = pinExtra(DEFAULT_ROOM, 'ladder')
    const before = JSON.stringify(saved)
    seasonRoom(saved, 'spring', true)
    expect(JSON.stringify(saved)).toBe(before)
  })
  it('says of the fireplace and the reading corner where they are, only on the upright view', () => {
    const where = 'on a computer or a phone held sideways'
    expect([extraLine(DEFAULT_ROOM, 'fireplace', 'winter', phone), extraLine(DEFAULT_ROOM, 'readingCorner', 'winter', phone)]).toEqual([where, where])
    expect(extraLine(pinExtra(DEFAULT_ROOM, 'fireplace'), 'fireplace', 'spring', phone)).toBe(where)
    expect(extraLine(tickExtra(DEFAULT_ROOM, 'fireplace'), 'fireplace', 'winter', phone)).toBe('off')
    expect(extraLine(DEFAULT_ROOM, 'fireplace', 'winter', { phone: true })).toBe('here this winter')
    expect(extraLine(DEFAULT_ROOM, 'mug', 'spring', phone)).toBe('here this spring')
  })
  it('names what waits by when it comes back, and only what this screen can show', () => {
    expect(waiting(DEFAULT_ROOM, 'winter')).toEqual([{ season: 'spring', keys: ['plant', 'frames', 'ladder'] }])
    expect(waiting(DEFAULT_ROOM, 'winter', phone)).toEqual([{ season: 'spring', keys: ['plant', 'frames'] }])
    expect(waiting(DEFAULT_ROOM, 'spring', phone)).toEqual([{ season: 'autumn', keys: ['eveningGlow'] }])
    expect(waiting(DEFAULT_ROOM, 'autumn').map((w) => w.season)).toEqual(['winter', 'spring'])
    expect(waiting(['plant', 'frames', 'ladder'].reduce((r, k) => pinExtra(r, k as RoomExtra), DEFAULT_ROOM), 'winter')).toEqual([])
  })
})
