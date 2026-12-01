import { afterEach, describe, expect, it } from 'vitest'
import { act, cleanup, render } from '@testing-library/react'
import { useOwnChallenges } from './OwnChallenges'
import type { Extras } from '#/lib/extras'

/**
 * Two views of one page hold her extras (the dashboard and the room, T-0152 review fix 1): a save in
 * one reaches the other at once, so the room sees darts days the dashboard's calendar just saved.
 */

afterEach(() => {
  cleanup()
  localStorage.clear()
})

describe('own challenges in two views', () => {
  it("a save in one view reaches the other's extras", () => {
    let saveA: (x: Extras) => void = () => {}
    let seenB: Extras = {}
    const A = () => {
      const [, , , , save] = useOwnChallenges(null)
      saveA = save
      return null
    }
    const B = () => {
      const [, , , extras] = useOwnChallenges(null)
      seenB = extras
      return null
    }
    render(
      <>
        <A />
        <B />
      </>,
    )
    expect(seenB.darts).toBeUndefined()
    act(() => saveA({ darts: { k: '2026-12-01', l: 1 } }))
    expect(seenB.darts).toEqual({ k: '2026-12-01', l: 1 })
  })
})
