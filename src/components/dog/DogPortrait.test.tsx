import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DogPortrait } from './DogPortrait'

const C = ['#f6eee2', '#fbf7f0', '#8a5a4e'] as const

/** Her portrait is the felt toy she is in the room (Hanna, 5 December 2026). */
describe('her portrait', () => {
  it('draws the felt toy: a big round head, big black bead eyes with a light, in her colours', () => {
    const { container } = render(<DogPortrait colours={C} />)
    const head = container.querySelector('circle[r="18.5"]')
    expect(head?.getAttribute('fill')).toBe(C[0])
    const eyes = container.querySelectorAll('circle[fill="#17110f"]')
    expect(eyes.length).toBe(2)
    for (const e of eyes) expect(Number(e.getAttribute('r'))).toBeGreaterThan(4)
    expect(container.querySelectorAll('circle[fill="#fff"]').length).toBeGreaterThanOrEqual(2)
    // the lilac collar with its tag
    expect(container.querySelector('path[fill="#c8b1ee"]')).not.toBeNull()
  })

  it('wears the Piet cap and the bow tie on their days, the bow tie in the tag’s place', () => {
    const { container } = render(<DogPortrait colours={C} outfit={{ pietCap: true, bowTie: true }} />)
    expect(container.querySelector('[data-day="pietCap"]')).not.toBeNull()
    expect(container.querySelector('[data-day="bowTie"]')).not.toBeNull()
    expect(container.querySelector('circle[r="2.4"]')).toBeNull()
    // they are not outfits she picked
    expect(container.querySelector('[data-outfit]')).toBeNull()
  })

  it('wears her coat up to the collar', () => {
    const { container } = render(<DogPortrait colours={C} outfit={{ coat: 'raincoat' }} />)
    expect(container.querySelector('[data-outfit="raincoat"]')).not.toBeNull()
  })
})
