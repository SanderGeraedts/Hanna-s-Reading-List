import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { MatchLevel } from './MatchLevel'
import { useMatchLevels } from './useMatchLevels'

afterEach(cleanup)
beforeEach(() => localStorage.clear())

/** Easy, normal or hard per 501 match (T-0207). */
describe('the This match chooser', () => {
  it('asks on the first day with three buttons, and saves her pick', () => {
    const choose = vi.fn()
    render(<MatchLevel now={{ match: 4, open: true, choose }} worm="The Bookworm" />)
    expect(screen.getByText('New match! Easy, normal or hard?')).toBeTruthy()
    expect(screen.getByRole('button', { name: /Easy.*20 % less/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Normal.*as usual/ })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Hard.*20 % more/ }))
    expect(choose).toHaveBeenCalledWith('h')
  })

  it('shows her pick, still changeable, on the first day', () => {
    render(<MatchLevel now={{ match: 4, open: true, level: 'e', choose: () => {} }} worm="The Bookworm" />)
    expect(screen.getByRole('button', { name: /Easy/ }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByText(/you can still change it today/)).toBeTruthy()
  })

  it('after the first day: a locked chip, no buttons; nothing for a match never answered', () => {
    render(<MatchLevel now={{ match: 4, open: false, level: 'h', choose: () => {} }} worm="The Bookworm" />)
    expect(screen.getByText('Hard match')).toBeTruthy()
    expect(screen.queryByRole('button')).toBeNull()
    cleanup()
    const { container } = render(<MatchLevel now={{ match: 4, open: false, choose: () => {} }} worm="The Bookworm" />)
    expect(container.textContent).toBe('')
  })
})

describe('useMatchLevels on this device (signed out)', () => {
  it('keeps her choice, and refuses one after the first day', () => {
    const { result } = renderHook(() => useMatchLevels(null))
    act(() => result.current.choose(3, '2026-12-13', 'e', '2026-12-13'))
    expect(result.current.levels).toMatchObject({ s: 3, x: 'e' })
    act(() => result.current.choose(3, '2026-12-13', 'h', '2026-12-14'))
    expect(result.current.levels).toMatchObject({ s: 3, x: 'e' })
    // another view reads the same
    const other = renderHook(() => useMatchLevels(null))
    expect(other.result.current.levels).toMatchObject({ s: 3, x: 'e' })
  })
})
