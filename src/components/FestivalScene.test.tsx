import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { festivalOn, stagesUp, stallsOf } from '#/lib/festivals'
import { FestivalPanel } from './FestivalScene'

afterEach(cleanup)

describe('the festival panel (T-0175)', () => {
  it('shows the winter market, how it goes, and the stalls once they are up', () => {
    const week = festivalOn('2026-12-29')!
    render(<FestivalPanel week={week} read={2} day="2026-12-29" stages={stagesUp(2)} stalls={stallsOf('winter', [{ first: 'Hazel', kind: 'bakery' }], ['Pip'])} />)
    expect(screen.getByRole('heading', { name: /Winter market/ })).toBeTruthy()
    expect(screen.getByText('2 of 7 days read. Next reading day brings lanterns.')).toBeTruthy()
    expect(screen.getByText(/mince pies and mulled cider/)).toBeTruthy()
  })
  it('keeps the stalls away until the second reading day', () => {
    const week = festivalOn('2026-12-27')!
    render(<FestivalPanel week={week} read={0} day="2026-12-27" stages={stagesUp(0)} stalls={[]} />)
    expect(screen.queryByRole('list', { name: 'The stalls' })).toBeNull()
    expect(screen.getByText(/starts this week/)).toBeTruthy()
  })
})
