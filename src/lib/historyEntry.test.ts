import { describe, expect, it } from 'vitest'
import { playerEntry } from './darts/playerHistory'
import { entryOver } from './historyEntry'

describe('an entry over a page (T-0246, T-0291)', () => {
  it('keeps the page’s own state, with its own key and the next index', () => {
    const page = { __TSR_index: 3, key: 'abc', __TSR_key: 'abc', other: 1 }
    const one = entryOver(page, 'popup', { popup: 1 })
    expect(one).toEqual({ __TSR_index: 4, key: 'abc~popup', __TSR_key: 'abc~popup', other: 1, popup: 1 })
    expect(entryOver(one, 'popup', { popup: 2 })).toMatchObject({ __TSR_index: 5, __TSR_key: 'abc~popup', popup: 2 })
    expect(entryOver(null, 'popup', { popup: 1 })).toEqual({ key: 'page~popup', __TSR_key: 'page~popup', popup: 1 })
  })
  it('a pop-up over a darts player’s page stays on that page, and a name tapped in a pop-up is no pop-up', () => {
    const over = entryOver(playerEntry({ __TSR_index: 1, __TSR_key: 'k' }, 'Luke Littler'), 'popup', { popup: 1 })
    expect(over).toMatchObject({ dartsPlayer: 'Luke Littler', popup: 1, __TSR_index: 3 })
    expect(playerEntry(entryOver({ __TSR_index: 1, __TSR_key: 'k' }, 'popup', { popup: 1 }), 'Rob Cross')).not.toHaveProperty('popup')
  })
})
