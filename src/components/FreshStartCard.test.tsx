import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import type { MoreGoals } from '#/lib/moreGoalsStore'
import { FreshStartCard } from './FreshStartCard'

vi.mock('#/server/shelf', () => ({ saveGoal: vi.fn(() => Promise.resolve()), loadGoals: vi.fn(() => Promise.resolve(null)) }))

describe('the New Year goal card (T-0174)', () => {
  it('walks through the four goals and notes the year when done', () => {
    let goals: MoreGoals | undefined = { m: { k: 'b', n: 3 } }
    const onGoals = (f: (now: MoreGoals | undefined) => MoreGoals) => (goals = f(goals))
    render(<FreshStartCard books={[]} goals={goals} year={2027} accountId={null} today="2027-01-02" onGoals={onGoals} />)
    expect(screen.getByText('Set your goals for 2027')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Books in 2027' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /^Same/ }))
    expect(screen.getByRole('heading', { name: 'Pages in 2027' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /^Stretch/ }))
    expect(goals?.p?.['2027']).toBeGreaterThan(0)
    expect(screen.getByRole('heading', { name: 'Your monthly goal' })).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Or your own number'), { target: { value: '4' } })
    fireEvent.click(screen.getByRole('button', { name: 'Use it' }))
    expect(goals?.m).toEqual({ k: 'b', n: 4 })
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }))
    expect(goals?.fs).toBe(2027)
    expect(goals?.pile).toBeUndefined()
  })
})
