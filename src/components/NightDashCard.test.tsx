import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { NightDashCard } from './SleepNight'

afterEach(cleanup)

describe('the Night block on the dashboard (Hanna, 6 Dec 2026)', () => {
  it('is a normal dashboard card, not the Night page’s pop-up card', () => {
    const { container } = render(<NightDashCard books={[]} today="2026-12-06" />)
    const card = container.querySelector('section')!
    expect(card.className).toContain('dash-card')
    expect(card.className).not.toMatch(/\bnight-card\b/)
    expect(screen.getByRole('heading', { name: 'Night 🌙' })).toBeTruthy()
    expect(screen.getByText('Mark a book as a sleep read and your nights show up here.')).toBeTruthy()
  })
})
