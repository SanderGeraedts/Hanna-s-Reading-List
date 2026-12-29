import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { EMPTY_PREDICT, bracketOn, newBracket, setName } from '#/lib/darts/predict'
import type { Bracket } from '#/lib/darts/predict'
import { BracketPage } from './predict/BracketPage'
import { PREDICT_KEY, readPredict } from './predict/usePredict'

vi.mock('#/server/games', () => ({ loadPredict: vi.fn(), savePredict: vi.fn() }))

/**
 * A double tap on what gives or takes something does it once (T-0300, useSecondTap.ts). Tapping the
 * winner again takes the result away, so the second tap of a double one would leave nothing.
 */

const TODAY = '2026-12-06'
const NAMES = ['Ann Arrow', 'Bea Bull', 'Cat Check', 'Dee Double', 'Eve Eight', 'Fay Flight', 'Gia Game', 'Hal Hit']
/** a real press: the browser counts it, and says where and when */
const press = (el: Element, at: number, x = 10, y = 10) => {
  const e = new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1, clientX: x, clientY: y })
  Object.defineProperty(e, 'timeStamp', { value: at })
  fireEvent(el, e)
}
const played = () => readPredict().open[0].res.filter((r) => r >= 0).length

beforeEach(() => {
  localStorage.clear()
  let b: Bracket = newBracket('m', '2026-12-08', { hand: true, size: 8 })
  NAMES.forEach((n, i) => {
    b = setName(b, i, n)
  })
  localStorage.setItem(PREDICT_KEY, JSON.stringify({ ...EMPTY_PREDICT, at: 1, open: [{ ...b, go: 1 }] }))
  render(<BracketPage window={bracketOn(readPredict(), [], TODAY)!} nick="Hanna" today={TODAY} />)
  fireEvent.click(screen.getByRole('button', { name: '🏁 Results' }))
})
afterEach(cleanup)

describe('a double tap in the bracket', () => {
  it('on a match card enters the result once, and leaves the match that slides under the finger alone', () => {
    press(screen.getByRole('button', { name: 'Bea Bull won match 1' }), 1000)
    expect(played()).toBe(1)
    press(screen.getByRole('button', { name: 'Bea Bull won match 1: undo' }), 1200)
    expect(played()).toBe(1)
    // the same place in the next card
    press(screen.getByRole('button', { name: 'Dee Double won match 2' }), 1400)
    expect(played()).toBe(1)
    // later it is a tap of its own again: the result goes
    press(screen.getByRole('button', { name: 'Bea Bull won match 1: undo' }), 3000)
    expect(played()).toBe(0)
  })

  it('on the tree does the same; a quick tap elsewhere counts', () => {
    const tree = (name: string) => screen.getByRole('button', { name })
    press(tree('Ann Arrow won Quarter-finals match 1'), 1000)
    press(tree('Ann Arrow won Quarter-finals match 1: undo'), 1200)
    expect(played()).toBe(1)
    press(tree('Cat Check won Quarter-finals match 2'), 1400, 10, 120)
    expect(played()).toBe(2)
  })
})
