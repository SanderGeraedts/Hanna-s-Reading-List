import { beforeEach, describe, expect, it } from 'vitest'
import { RECENT_KEY, loadRecent, pushRecent, recentBooks, rememberRecent } from './recentBooks'

describe('recent books', () => {
  beforeEach(() => localStorage.clear())

  it('puts the newest first, without doubles, at most 5', () => {
    let list: string[] = []
    for (const id of ['a', 'b', 'c', 'a', 'd', 'e', 'f']) list = pushRecent(list, id)
    expect(list).toEqual(['f', 'e', 'd', 'a', 'c'])
  })

  it('keeps the list on this device', () => {
    rememberRecent('a')
    rememberRecent('b')
    expect(loadRecent()).toEqual(['b', 'a'])
  })

  it('shrugs off a broken record', () => {
    localStorage.setItem(RECENT_KEY, '{nope')
    expect(loadRecent()).toEqual([])
    localStorage.setItem(RECENT_KEY, JSON.stringify(['a', 3, null, 'b']))
    expect(loadRecent()).toEqual(['a', 'b'])
  })

  it('skips removed books and the open one', () => {
    const books = [{ id: 'a' }, { id: 'c' }, { id: 'd' }]
    expect(recentBooks(['b', 'a', 'c', 'd'], books, 'c').map((b) => b.id)).toEqual(['a', 'd'])
  })
})
