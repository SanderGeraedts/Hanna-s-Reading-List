import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import type { Leg } from '#/lib/darts/game'
import { WORLDS_FACTS, factLeg, recentFacts } from '#/lib/darts/worldsFacts'
import { WALK_ON_FACT_MS, WALK_ON_MS, WalkOn } from './WalkOn'

const leg = (match: number, number: number): Leg =>
  ({ match, set: 1, leg: number, number, start: '2026-12-10', startAt: 501, herLeft: 501, wormLeft: 501, moments: [], days: 0, readingDays: 0, pages: 0, average: null, rematch: false }) as Leg

describe('the walk-on with a World Championship fact (T-0215)', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it('on the match fact leg the Bookworm tells a fact, remembers it, and stays a little longer', () => {
    vi.useFakeTimers()
    const done = vi.fn()
    const m = 12
    render(<WalkOn leg={leg(m, factLeg(m))} nick="Hanna" worm="The Bookworm" onDone={done} />)
    const fact = screen.getByText(/^Did you know\?/)
    expect(WORLDS_FACTS).toContain(fact.textContent)
    expect(screen.getByRole('status').getAttribute('aria-label')).toContain(`The Bookworm says: ${fact.textContent}`)
    expect(recentFacts()).toEqual([WORLDS_FACTS.indexOf(fact.textContent!)])
    act(() => vi.advanceTimersByTime(WALK_ON_MS + 100))
    expect(done).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(WALK_ON_FACT_MS - WALK_ON_MS))
    expect(done).toHaveBeenCalledTimes(1)
  })

  it('on the other legs only the usual line', () => {
    const m = 12
    const other = factLeg(m) === 1 ? 2 : 1
    render(<WalkOn leg={leg(m, other)} nick="Hanna" worm="The Bookworm" onDone={() => {}} />)
    expect(screen.queryByText(/^Did you know\?/)).toBeNull()
    expect(screen.getByText(/Game on!/)).toBeTruthy()
    expect(recentFacts()).toEqual([])
  })
})
