import { describe, expect, it } from 'vitest'
import { isPlayerEntry, playerEntry } from './playerHistory'

/** T-0246 review: a player's page gets a history entry of its own, apart from the router's scroll memory. */
describe('a player page history entry', () => {
  it('its own router key and the next index, over the tab it opens on', () => {
    const tab = { __TSR_index: 3, key: 'abc', __TSR_key: 'abc', other: 1 }
    const e = playerEntry(tab, 'Luke Littler')
    expect(e).toEqual({ __TSR_index: 4, key: 'abc~player', __TSR_key: 'abc~player', other: 1, dartsPlayer: 'Luke Littler' })
    expect(isPlayerEntry(e)).toBe(true)
    expect(isPlayerEntry(tab)).toBe(false)
    expect(isPlayerEntry(null)).toBe(false)
  })

  it('another player from the page replaces the entry: same key and index', () => {
    const e = playerEntry({ __TSR_index: 3, key: 'abc', __TSR_key: 'abc' }, 'Luke Littler')
    expect(playerEntry(e, 'Rob Cross')).toMatchObject({ __TSR_index: 4, __TSR_key: 'abc~player', dartsPlayer: 'Rob Cross' })
    expect(playerEntry(null, 'Rob Cross')).toEqual({ key: 'darts~player', __TSR_key: 'darts~player', dartsPlayer: 'Rob Cross' })
  })
})
