import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { TreasureMapGame } from './TreasureMapGame'

const days = (month: string, n: number) => new Set(Array.from({ length: n }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`))

describe('the treasure map card (T-0180)', () => {
  it("shows this month's map, the finds so far and an empty chest at first", () => {
    render(<TreasureMapGame days={days('2026-12', 9)} today="2026-12-09" />)
    expect(screen.getByText('9 of 20 steps. 3 more reading days to a frozen lake.')).toBeTruthy()
    expect(screen.getByText(/a pine cone at a pine grove/)).toBeTruthy()
    expect(screen.getByText('Finished maps and their finds will be kept here.')).toBeTruthy()
  })
  it('keeps last month in the treasure chest', () => {
    render(<TreasureMapGame days={days('2026-12', 20)} today="2027-01-03" />)
    expect(screen.getByText(/a music box that plays a carol/)).toBeTruthy()
  })
})
