import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, renderHook, screen, within } from '@testing-library/react'
import { useRoom } from './useRoom'
import { ColoursCard } from './settings/ColoursCard'
import { DEFAULT_ROOM } from '#/lib/room'
import type { Room } from '#/lib/room'

/** Themes and fonts on ⚙️ Settings (in the 🎨 panel until T-0274; 2 Dec 2026, look.ts). */

afterEach(() => {
  cleanup()
  localStorage.clear()
  delete document.documentElement.dataset.theme
  delete document.documentElement.dataset.font
  document.head.querySelectorAll('link[data-look-font]').forEach((l) => l.remove())
  vi.useRealTimers()
})

const panel = (room: Room, onRoom = vi.fn()) => {
  render(<ColoursCard room={room} onRoom={onRoom} />)
  return onRoom
}

describe('the Colours and Font pickers', () => {
  it('shows every theme and font, with today’s look chosen', () => {
    panel(DEFAULT_ROOM)
    const colours = within(screen.getByRole('group', { name: 'Colours' }))
    expect(colours.getAllByRole('button').map((b) => b.textContent)).toEqual(['Classic', 'Pastel lilac', 'Cosy wood', 'Library green', 'Seasonal'])
    expect(colours.getByRole('button', { name: 'Classic' }).getAttribute('aria-pressed')).toBe('true')
    const fonts = within(screen.getByRole('group', { name: 'Font' }))
    expect(fonts.getAllByRole('button').map((b) => b.textContent)).toEqual(['Clean & simple', 'Bookish serif', 'Round & friendly', 'Handwritten titles'])
    expect(fonts.getByRole('button', { name: 'Clean & simple' }).getAttribute('aria-pressed')).toBe('true')
  })

  it('a tap changes only the theme or the font', () => {
    const onRoom = panel(DEFAULT_ROOM)
    fireEvent.click(within(screen.getByRole('group', { name: 'Colours' })).getByRole('button', { name: 'Library green' }))
    expect(onRoom).toHaveBeenLastCalledWith({ ...DEFAULT_ROOM, theme: 'library' })
    fireEvent.click(within(screen.getByRole('group', { name: 'Font' })).getByRole('button', { name: 'Bookish serif' }))
    expect(onRoom).toHaveBeenLastCalledWith({ ...DEFAULT_ROOM, font: 'bookish' })
  })

  it('Seasonal says which look it shows now', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 2, 12))
    panel({ ...DEFAULT_ROOM, theme: 'seasonal' })
    expect(screen.getByText(/Now: Winter: frosty blue/)).toBeTruthy()
  })
})

describe('on the page', () => {
  it('starts in today’s look and loads no extra font', () => {
    renderHook(() => useRoom())
    expect(document.documentElement.dataset.theme).toBe('classic')
    expect(document.documentElement.dataset.font).toBe('clean')
    expect(document.head.querySelector('link[data-look-font]')).toBeNull()
  })

  it('puts the chosen theme on the page, Seasonal by the date, and keeps it on this device', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2027, 6, 10, 12))
    const { result } = renderHook(() => useRoom())
    act(() => result.current[1]({ ...result.current[0], theme: 'seasonal' }))
    expect(document.documentElement.dataset.theme).toBe('summer')
    act(() => result.current[1]({ ...result.current[0], theme: 'lilac' }))
    expect(document.documentElement.dataset.theme).toBe('lilac')
    expect(JSON.parse(localStorage.getItem('hannas-reading-list:room') ?? '{}').theme).toBe('lilac')
  })

  it('loads only the chosen font, once', () => {
    const { result } = renderHook(() => useRoom())
    act(() => result.current[1]({ ...result.current[0], font: 'round' }))
    act(() => result.current[1]({ ...result.current[0], font: 'clean' }))
    act(() => result.current[1]({ ...result.current[0], font: 'round' }))
    const links = [...document.head.querySelectorAll<HTMLLinkElement>('link[data-look-font]')]
    expect(links.map((l) => l.dataset.lookFont)).toEqual(['round'])
    expect(links[0].href).toContain('family=Nunito')
    expect(document.documentElement.dataset.font).toBe('round')
  })
})
