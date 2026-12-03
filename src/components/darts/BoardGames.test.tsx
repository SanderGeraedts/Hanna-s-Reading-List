import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { CheckoutCard } from './BoardGames'
import { showCheckout } from '#/lib/darts/checkoutLive'
import { CHECKOUT_NUMBERS, checkoutOfTheDay } from '#/lib/darts/checkout'
import { checkDarts, resultLine } from '#/lib/darts/checkoutPuzzle'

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
    fireEvent.click(screen.getByRole('button', { name: 'Check' }))
    expect(screen.getByRole('status').textContent).toBe('Game shot! ✓')
    cleanup()
    render(<CheckoutCard today={day} />)
    expect(screen.getByText('Solved today ✓')).toBeTruthy()
  })
})
