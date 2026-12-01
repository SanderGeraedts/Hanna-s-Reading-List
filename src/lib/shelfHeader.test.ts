import { describe, expect, it } from 'vitest'
import { shelfLine } from './shelfHeader'

describe('the line under the shelf title (T-0141, D-0109)', () => {
  it('says nothing when nothing filters a shelf with books: no counts line', () => {
    expect(shelfLine(112, 112, [])).toBeNull()
  })

  it('says how many books a filter shows', () => {
    const line = shelfLine(112, 12, ['Fantasy'])
    expect(line).toBe('12 of 112 books · Fantasy')
    expect(line).toMatch(/^\d+ of \d+ books · /)
  })

  it('says so when the shelf is empty', () => {
    expect(shelfLine(0, 0, [])).toBe('An empty shelf, waiting for stories')
  })

  it('never counts the shelf by status any more', () => {
    for (const line of [shelfLine(1, 1, []), shelfLine(3, 3, [])]) expect(line ?? '').not.toMatch(/\d+ books? · /)
  })
})
