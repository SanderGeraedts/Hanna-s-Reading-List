import { describe, expect, it } from 'vitest'
import { firstPageOf, isClosed, journalSpreads, pagesToDraw, spreadLabel, spreadOfPage, swipeTurn, turnTo } from './journalBook'

describe('the reading journal as a book (T-0238)', () => {
  it('on a computer: closed on the cover, then the numbers page on the right by the endpaper, then two pages side by side, the last alone when odd', () => {
    expect(journalSpreads(5, 'spread')).toEqual([
      [null, 0],
      [null, 1],
      [2, 3],
      [4, null],
    ])
    expect(journalSpreads(4, 'spread')).toEqual([
      [null, 0],
      [null, 1],
      [2, 3],
    ])
    expect(journalSpreads(2, 'spread')).toEqual([
      [null, 0],
      [null, 1],
    ])
    expect(journalSpreads(1, 'spread')).toEqual([[null, 0]])
  })

  it('starts closed: the first opening is only the cover, in both modes', () => {
    expect(isClosed(journalSpreads(6, 'spread')[0])).toBe(true)
    expect(isClosed(journalSpreads(6, 'single')[0])).toBe(true)
    expect(isClosed(journalSpreads(6, 'spread')[1])).toBe(false)
    expect(isClosed(journalSpreads(6, 'single')[1])).toBe(false)
    expect(isClosed(undefined)).toBe(false)
  })

  it('on a phone: one page at a time', () => {
    expect(journalSpreads(3, 'single')).toEqual([
      [0, null],
      [1, null],
      [2, null],
    ])
  })

  it('an empty journal has no openings', () => {
    expect(journalSpreads(0, 'spread')).toEqual([])
    expect(journalSpreads(0, 'single')).toEqual([])
  })

  it('keeps her page when the mode changes', () => {
    const wide = journalSpreads(9, 'spread')
    for (let page = 0; page < 9; page++) {
      const s = wide[spreadOfPage(page, 'spread')]
      expect(s.includes(page)).toBe(true)
      expect(spreadOfPage(page, 'single')).toBe(page)
    }
    expect(firstPageOf([3, 4])).toBe(3)
    expect(firstPageOf([null, 0])).toBe(0)
    expect(firstPageOf([null, 1])).toBe(1)
    expect(spreadOfPage(0, 'spread')).toBe(0)
    expect(spreadOfPage(1, 'spread')).toBe(1)
    expect(spreadOfPage(3, 'spread')).toBe(2)
  })

  it('turns one opening at a time and stops at both covers', () => {
    expect(turnTo(0, 1, 3)).toBe(1)
    expect(turnTo(2, 1, 3)).toBe(2)
    expect(turnTo(0, -1, 3)).toBe(0)
    expect(turnTo(1, -1, 3)).toBe(0)
    expect(turnTo(0, 1, 0)).toBe(0)
  })

  it('draws only the open pages and the next opening', () => {
    const s = journalSpreads(9, 'spread')
    expect(pagesToDraw(s, 0)).toEqual([0, 1])
    expect(pagesToDraw(s, 1)).toEqual([1, 2, 3])
    expect(pagesToDraw(s, 2)).toEqual([2, 3, 4, 5])
    expect(pagesToDraw(s, 4)).toEqual([6, 7, 8])
    expect(pagesToDraw(s, 5)).toEqual([8])
    expect(pagesToDraw(journalSpreads(3, 'single'), 1)).toEqual([1, 2])
    expect(pagesToDraw(journalSpreads(3, 'single'), 2)).toEqual([2])
  })

  it('a sideways swipe turns, a short or mostly up-and-down one does not', () => {
    expect(swipeTurn(-80, 5)).toBe(1)
    expect(swipeTurn(80, -10)).toBe(-1)
    expect(swipeTurn(-20, 0)).toBe(0)
    expect(swipeTurn(-60, 90)).toBe(0)
  })

  it('names the open pages for a screen reader', () => {
    expect(spreadLabel([1, 2], 9)).toBe('Pages 2 and 3 of 9')
    expect(spreadLabel([null, 0], 9)).toBe('The cover')
    expect(spreadLabel([0, null], 9)).toBe('The cover')
    expect(spreadLabel([null, 1], 9)).toBe('Page 2 of 9')
    expect(spreadLabel([8, null], 9)).toBe('Page 9 of 9')
  })
})
