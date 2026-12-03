import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { CheckoutCard } from './BoardGames'
import { showCheckout } from '#/lib/darts/checkoutLive'
import { CHECKOUT_NUMBERS, checkoutOfTheDay } from '#/lib/darts/checkout'
import { checkDarts, resultLine, throwDone } from '#/lib/darts/checkoutPuzzle'

afterEach(cleanup)
beforeEach(() => {
  localStorage.clear()
  showCheckout(undefined)
})

/** The Checkout of the day as a puzzle, in place of Shanghai (Hanna, 29 November, T-0153). */
describe('checking her darts', () => {
  it('any real checkout counts: right total, last dart a double or the bullseye', () => {
    expect(checkDarts(121, [{ ring: 'T', n: 20 }, { ring: 'S', n: 11 }, { bull: 50 }]).kind).toBe('shot')
    expect(checkDarts(121, [{ ring: 'T', n: 17 }, { ring: 'T', n: 10 }, { ring: 'D', n: 20 }]).kind).toBe('shot')
    expect(checkDarts(40, [{ ring: 'D', n: 20 }]).kind).toBe('shot')
    expect(checkDarts(50, [{ bull: 50 }]).kind).toBe('shot')
  })
  it('a single or a treble last is not a finish, nor is the outer bull', () => {
    expect(checkDarts(60, [{ ring: 'T', n: 20 }])).toEqual({ kind: 'no-double', total: 60 })
    expect(checkDarts(45, [{ ring: 'S', n: 20 }, { bull: 25 }]).kind).toBe('no-double')
  })
  it('over the total is a bust, under is short, both with what the darts add up to', () => {
    expect(checkDarts(40, [{ ring: 'T', n: 20 }])).toEqual({ kind: 'bust', total: 60 })
    expect(checkDarts(100, [{ ring: 'T', n: 20 }])).toEqual({ kind: 'short', total: 60 })
    expect(resultLine({ kind: 'short', total: 60 })).toBe("Not quite — that's 60. Try again.")
  })
  it('three darts at most', () => {
    expect(checkDarts(8, [{ ring: 'S', n: 2 }, { ring: 'S', n: 2 }, { ring: 'S', n: 2 }, { ring: 'D', n: 1 }]).kind).toBe('too-many')
  })
  it('numbers with no checkout are never chosen', () => {
    for (const n of [169, 168, 166, 165, 163, 162, 159]) expect(CHECKOUT_NUMBERS).not.toContain(n)
    for (let d = 1; d <= 28; d++) expect([169, 168, 166, 165, 163, 162, 159]).not.toContain(checkoutOfTheDay(`2026-02-${String(d).padStart(2, '0')}`).score)
  })
})

describe('the Checkout of the day card', () => {
  const day = '2026-10-15'
  it('shows only the number; the way stays hidden until asked', () => {
    const { score, route } = checkoutOfTheDay(day)
    render(<CheckoutCard today={day} />)
    expect(screen.getByText(String(score))).toBeTruthy()
    expect(document.body.textContent).not.toContain(`One way: ${route.split(' ').join(', ')}`)
    fireEvent.click(screen.getByRole('button', { name: 'A hint' }))
    expect(document.body.textContent).toMatch(/Start with|One dart does it/)
    fireEvent.click(screen.getByRole('button', { name: 'Another hint' }))
    expect(document.body.textContent).toMatch(/Finish on (double \d+|the bull)/)
    fireEvent.click(screen.getByRole('button', { name: 'Show a way' }))
    expect(document.body.textContent).toContain(`One way: ${route.split(' ').join(', ')}`)
    expect(document.body.textContent).not.toMatch(/Shanghai/)
  })
  it('throwing the right darts says "Game shot! ✓" and remembers the day', () => {
    const { route } = checkoutOfTheDay(day)
    render(<CheckoutCard today={day} />)
    for (const d of route.split(' ')) {
      if (d === 'Bull') fireEvent.click(screen.getByRole('button', { name: 'Bullseye, 50' }))
      else if (d === '25') fireEvent.click(screen.getByRole('button', { name: 'Outer bull, 25' }))
      else {
        const ring = d[0] === 'T' ? 'Treble' : d[0] === 'D' ? 'Double' : 'Single'
        fireEvent.click(screen.getByRole('button', { name: ring }))
        fireEvent.click(screen.getByRole('button', { name: `${ring} ${d.replace(/^[TD]/, '')}` }))
      }
    }
    // no Check button: the finishing double checks it by itself (Hanna, 3 December)
    expect(screen.queryByRole('button', { name: 'Check' })).toBeNull()
    expect(screen.getByRole('status').textContent).toBe('Game shot! ✓')
    // the throw is over: no more darts
    expect((screen.getByRole('button', { name: 'Bullseye, 50' }) as HTMLButtonElement).disabled).toBe(true)
    cleanup()
    render(<CheckoutCard today={day} />)
    expect(screen.getByText('Solved today ✓')).toBeTruthy()
  })
  it('a bust is checked the moment it happens; undo takes it back and the next dart checks again', () => {
    const { score } = checkoutOfTheDay(day)
    render(<CheckoutCard today={day} />)
    const bull = () => fireEvent.click(screen.getByRole('button', { name: 'Bullseye, 50' }))
    // bulls until past the number: no result while under it
    const under = Math.ceil(score / 50) - 1
    for (let i = 0; i < under; i++) bull()
    expect(screen.queryByRole('status')).toBeNull()
    bull()
    const total = (under + 1) * 50
    if (total > score) expect(screen.getByRole('status').textContent).toBe(`Not quite — that's ${total}, over the target. Try again.`)
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(screen.queryByRole('status')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }))
    expect(document.body.textContent).toContain('Your darts…')
  })
  it('three darts under the number are checked after the third', () => {
    render(<CheckoutCard today={day} />)
    for (let i = 0; i < 3; i++) {
      fireEvent.click(screen.getByRole('button', { name: 'Single' }))
      fireEvent.click(screen.getByRole('button', { name: 'Single 1' }))
    }
    expect(screen.getByRole('status').textContent).toBe("Not quite — that's 3. Try again.")
    expect((screen.getByRole('button', { name: 'Single 2' }) as HTMLButtonElement).disabled).toBe(true)
  })
})

describe('when the throw is over (no Check button, Hanna 3 December)', () => {
  it('the dart that reaches 0, a bust, or the third dart', () => {
    expect(throwDone(40, [])).toBe(false)
    expect(throwDone(40, [{ ring: 'S', n: 20 }])).toBe(false)
    expect(throwDone(40, [{ ring: 'D', n: 20 }])).toBe(true)
    expect(throwDone(40, [{ ring: 'T', n: 20 }])).toBe(true)
    expect(throwDone(60, [{ ring: 'T', n: 20 }])).toBe(true)
    expect(throwDone(170, [{ ring: 'T', n: 20 }, { ring: 'T', n: 20 }, { ring: 'S', n: 1 }])).toBe(true)
  })
})
