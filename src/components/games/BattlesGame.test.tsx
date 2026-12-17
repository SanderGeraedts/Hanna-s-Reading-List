import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { BattlesGame } from './BattlesGame'
import { readDevice } from './useBattles'

const TODAY = '2026-12-17'
const days = new Set<string>()

beforeEach(() => localStorage.clear())
afterEach(cleanup)

describe('Bookish Battles (T-0228)', () => {
  it('makes a hero once, spends the welcome gift, and beats the dust bunny; saved on this device', () => {
    render(<BattlesGame books={[]} days={days} today={TODAY} accountId={null} />)
    fireEvent.click(screen.getByRole('button', { name: 'Curls' }))
    fireEvent.click(screen.getByRole('button', { name: 'Begin' }))
    expect(screen.getByText('9')).toBeTruthy() // the welcome gift
    fireEvent.click(screen.getAllByRole('button', { name: 'Level 1: 3 points' })[0]) // sword
    fireEvent.click(screen.getAllByRole('button', { name: 'Level 1: 3 points' })[0]) // shield
    expect(readDevice(null)!.lv).toEqual([1, 1, 0, 0])
    expect(readDevice(null)!.h[0]).toBe(4)
    fireEvent.click(screen.getByRole('button', { name: /Meet the dust bunny/ }))
    expect(screen.getByRole('meter', { name: /Dust bunny: 28 of 28 health/ })).toBeTruthy()
    // the tree is frozen during a fight
    expect((screen.getAllByRole('button', { name: 'Level 1: 3 points' })[0] as HTMLButtonElement).disabled).toBe(true)
    for (let i = 0; i < 20 && screen.queryByRole('button', { name: /Attack|Achoo/ }); i++) {
      const warned = screen.queryByText(/A trick is coming/)
      fireEvent.click(screen.getByRole('button', { name: warned ? /Defend/ : /Attack|Achoo/ }))
    }
    expect(screen.getByText(/The dust bunny is your friend now/)).toBeTruthy()
    expect(screen.getByText(/arrives on Monday 21 December/)).toBeTruthy()
    expect(readDevice(null)!.n).toBe(1)
    expect(readDevice(null)!.f).toBeUndefined()
  })

  it('a fight left halfway comes back exactly as it was', () => {
    const first = render(<BattlesGame books={[]} days={days} today={TODAY} accountId={null} />)
    fireEvent.click(screen.getByRole('button', { name: 'Begin' }))
    fireEvent.click(screen.getByRole('button', { name: /Meet the dust bunny/ }))
    fireEvent.click(screen.getByRole('button', { name: /Attack/ }))
    const saved = readDevice(null)!
    expect(saved.f!.c).toBe(23)
    first.unmount()
    render(<BattlesGame books={[]} days={days} today={TODAY} accountId={null} />)
    expect(screen.getByRole('meter', { name: /Dust bunny: 23 of 28 health/ })).toBeTruthy()
  })
})
