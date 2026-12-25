import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import type { Piece } from '#/lib/packing'
import { GardenThing, WalledBackdrop } from './GardenArt'
import { PieceArt } from './PackingGame'

/** T-0230 round 2 (Hanna, 24 Dec 2026): the walled garden and the things to pack as felt toys. */

afterEach(cleanup)

const filtered = (root: Element) => [...root.querySelectorAll('[filter]')].map((el) => el.getAttribute('filter'))

describe('the walled garden in felt', () => {
  it('puts every thing under the scene’s felt filter, with the bead eyes on top', () => {
    const { container } = render(
      <svg>
        <GardenThing code="e2" felt="wg-felt-x" />
      </svg>,
    )
    expect(filtered(container)).toEqual(['url(#wg-felt-x)'])
    const felt = container.querySelector('[filter]')!
    // the bead eye (dark, with a speck of light) sits outside the felt, crisp
    const beads = [...container.querySelectorAll('circle[fill="#3a2e2a"]')]
    expect(beads).toHaveLength(1)
    expect(felt.contains(beads[0])).toBe(false)
  })

  it('sews the flowers and trees with a running stitch', () => {
    for (const code of ['f3', 't3', 's1'] as const) {
      const { container } = render(
        <svg>
          <GardenThing code={code} felt="f" />
        </svg>,
      )
      expect(container.querySelector('[stroke-dasharray]'), code).not.toBeNull()
      cleanup()
    }
  })

  it('stitches the wall and the lawn, and puts only the small gate and the ivy under the filter', () => {
    const { container } = render(
      <svg>
        <WalledBackdrop felt="wg-felt-x" />
      </svg>,
    )
    expect(filtered(container)).toEqual(['url(#wg-felt-x)', 'url(#wg-felt-x)'])
    expect(container.querySelector('pattern#wg-felt-x-fibre')).not.toBeNull()
    expect(container.querySelectorAll('[stroke-dasharray]').length).toBeGreaterThan(2)
  })
})

describe('the things to pack in felt', () => {
  const teacup: Piece = { id: 't', kind: 'teacup', label: 'a teacup', colour: '#f4b6cf', w: 2, h: 2 } as Piece

  it('puts a thing under the box’s felt filter and keeps its fragile glass crisp on top', () => {
    const { container } = render(
      <svg>
        <PieceArt piece={teacup} w={2} h={2} felt="pk-felt-x" />
      </svg>,
    )
    expect(filtered(container)).toEqual(['url(#pk-felt-x)'])
    const felt = container.querySelector('[filter]')!
    const glass = container.querySelector('path[stroke="#c0446a"]')!
    expect(glass).not.toBeNull()
    expect(felt.contains(glass)).toBe(false)
    // its edge stays drawn, so where it ends is easy to see
    expect(felt.querySelector('[stroke="rgba(60,40,60,0.45)"]')).not.toBeNull()
  })
})
