import { readFileSync } from 'node:fs'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { Book } from '#/lib/library'
import { PACK_PROGRESS_KEY } from '#/lib/packing'
import { GamesPage } from './GamesPage'

/**
 * A finger on a thing drags it, a finger beside it scrolls the page (T-0280). Tests have no scrolling: what is checked is
 * whether the browser is told to leave the move alone. Tried with real touches in the running app too.
 */

const books: Book[] = ['2026-11-02', '2026-11-12', '2026-11-20'].map((d, i) => ({ id: `b${i}`, title: `Book ${i}`, authors: ['A'], color: '#88aacc', status: 'read', addedAt: 0, finished: [d], pages: 200 }))
beforeEach(() => localStorage.removeItem(PACK_PROGRESS_KEY))
afterEach(cleanup)

/** Does a move of `fingers` that starts here stay with the page's own scrolling? And is the touch itself left alone, so a tap stays a tap? */
const scrolls = (el: Element, fingers = 1) => {
  const send = (type: string) => {
    const e = new Event(type, { bubbles: true, cancelable: true })
    Object.defineProperty(e, 'touches', { value: Array.from({ length: fingers }, () => ({})) })
    el.dispatchEvent(e)
    return !e.defaultPrevented
  }
  expect(send('touchstart')).toBe(true)
  return send('touchmove')
}

describe('a finger in the games', () => {
  it('garden: drags a thing, scrolls over the lawn, zooms with two', () => {
    render(<GamesPage books={books} days={new Set()} games={{ garden: { s: 1, o: 0, g: '--'.repeat(30), p: ['e2@50,50'] } }} onGamesChange={() => {}} today="2026-12-07" game="garden" onOpen={() => {}} />)
    const hen = document.querySelector('.wg-placed .wg-grab')!
    expect(scrolls(hen)).toBe(false)
    expect(scrolls(hen, 2)).toBe(true)
    expect(scrolls(document.querySelector('.wg-ground')!)).toBe(true)
  })

  it('Packing: drags a thing, scrolls beside it', () => {
    render(<GamesPage books={books} days={new Set()} games={{}} onGamesChange={() => {}} today="2026-12-07" game="pack" onOpen={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: /Pack it November 2026/ }))
    fireEvent.click(screen.getByRole('button', { name: /Cosy/ }))
    expect(scrolls(document.querySelector('.pk-piece .pk-grab')!)).toBe(false)
    expect(scrolls(document.querySelector('.pk-svg')!)).toBe(true)
    expect(scrolls(document.querySelector('.pk-box rect')!)).toBe(true)
  })

  it('no browser box round a pressed thing: only the keyboard’s own ring', () => {
    const css = readFileSync('src/styles.css', 'utf8').replace(/\r\n/g, '\n')
    for (const c of ['wg-placed', 'pk-piece', 'pk-box']) expect(css, c).toContain(`.${c}:focus {\n  outline: none;`)
    for (const ring of ['.wg-placed:focus-visible > g {', '.pk-piece:focus-visible .pk-grab', '.pk-box:focus-visible .pk-cursor {']) expect(css).toContain(ring)
  })
})
