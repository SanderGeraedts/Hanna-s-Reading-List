import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, renderHook, screen, within } from '@testing-library/react'
import { RoomPanel, useRoom } from './RoomPanel'
import { DEFAULT_ROOM } from '#/lib/room'
import type { Room } from '#/lib/room'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

const panel = (room: Room, onRoom = vi.fn()) => {
  render(<RoomPanel room={room} onRoom={onRoom} onClose={() => {}} />)
  return onRoom
}

describe('the Detailed books switch in the room panel (T-0034, D-0035)', () => {
  it('shows a Detailed books checkbox in a Books group, ticked by default', () => {
    panel(DEFAULT_ROOM)
    const group = screen.getByRole('group', { name: 'Books' })
    const box = within(group).getByRole('checkbox', { name: 'Detailed books' }) as HTMLInputElement
    expect(box.checked).toBe(true)
  })

  it('sits between Wallpaper pattern and the decorations', () => {
    panel(DEFAULT_ROOM)
    const boxes = screen.getAllByRole('checkbox').map((b) => b.closest('label')?.textContent)
    // the first checkbox in the panel, before the decorations' ones
    expect(boxes[0]).toBe('Detailed books')
    const groups = screen.getAllByRole('group').map((g) => g.getAttribute('aria-label'))
    // "Your room" holds the cosy extras, between Books and the decorations (T-0053, D-0045)
    expect(groups).toEqual(['Wood', 'Wallpaper colour', 'Wallpaper pattern', 'Books', 'Your room', 'Mug colour', 'Shelf nudges'])
  })

  it('switches it off, leaving the rest of the room as it was', () => {
    const room: Room = { ...DEFAULT_ROOM, wood: 'cherry', wallpaper: 'midnight' }
    const onRoom = panel(room)
    fireEvent.click(screen.getByRole('checkbox', { name: 'Detailed books' }))
    expect(onRoom).toHaveBeenCalledWith({ ...room, detailedBooks: false })
  })

  it('shows it unticked when off, and Reset ticks it again', () => {
    const onRoom = panel({ ...DEFAULT_ROOM, detailedBooks: false })
    expect((screen.getByRole('checkbox', { name: 'Detailed books' }) as HTMLInputElement).checked).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }))
    expect(onRoom).toHaveBeenCalledWith(DEFAULT_ROOM)
    expect(onRoom.mock.calls[0][0].detailedBooks).toBe(true)
  })

  it('is kept on this device: written to localStorage and read back after a remount', () => {
    const first = renderHook(() => useRoom())
    expect(first.result.current[0].detailedBooks).toBe(true)
    act(() => first.result.current[1]({ ...first.result.current[0], detailedBooks: false }))
    expect(JSON.parse(localStorage.getItem('hannas-reading-list:room') ?? '{}').detailedBooks).toBe(false)
    first.unmount()
    const again = renderHook(() => useRoom())
    expect(again.result.current[0].detailedBooks).toBe(false)
  })

  // tester (T-0034): what a device saved before the switch, read through the hook itself
  it('reads a room saved before the switch as detailed, keeping its other choices', () => {
    localStorage.setItem('hannas-reading-list:room', JSON.stringify({ wood: 'cherry', wallpaper: 'midnight', decor: [{ kind: 'mug', on: false }] }))
    const { result } = renderHook(() => useRoom())
    expect(result.current[0].detailedBooks).toBe(true)
    expect(result.current[0].wood).toBe('cherry')
    expect(result.current[0].wallpaper).toBe('midnight')
    expect(result.current[0].decor.find((d) => d.kind === 'mug')?.on).toBe(false)
  })

  it('falls back to detailed books when the saved room is unreadable', () => {
    localStorage.setItem('hannas-reading-list:room', '{not json')
    const { result } = renderHook(() => useRoom())
    expect(result.current[0].detailedBooks).toBe(true)
  })

  it('unticking it in the panel saves false and keeps the old room\'s other choices', () => {
    localStorage.setItem('hannas-reading-list:room', JSON.stringify({ wood: 'cherry', wallpaper: 'midnight' }))
    const { result } = renderHook(() => useRoom())
    render(<RoomPanel room={result.current[0]} onRoom={(r) => act(() => result.current[1](r))} onClose={() => {}} />)
    fireEvent.click(screen.getByRole('checkbox', { name: 'Detailed books' }))
    const saved = JSON.parse(localStorage.getItem('hannas-reading-list:room') ?? '{}')
    expect(saved).toMatchObject({ wood: 'cherry', wallpaper: 'midnight', detailedBooks: false })
  })
})

describe('Reset and the settings that moved to ⚙️ Settings (T-0274)', () => {
  it('Reset puts the decorating back and keeps font, night mode and the sounds', () => {
    const kept = { font: 'bookish', night: 'off', calmSounds: true, soundMix: 'nature', soundVolume: 0.7 } as const
    const onRoom = panel({ ...DEFAULT_ROOM, ...kept, wood: 'cherry', wallpaper: 'midnight', plant: false, seriesGaps: false, detailedBooks: false })
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }))
    expect(onRoom).toHaveBeenCalledWith({ ...DEFAULT_ROOM, ...kept })
  })

  it('has a link to Settings, and takes the focus on its title when opened from there', () => {
    const onSettings = vi.fn()
    render(<RoomPanel room={DEFAULT_ROOM} onRoom={() => {}} onClose={() => {}} onSettings={onSettings} focusTitle />)
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Your room' }))
    // the colour themes are gone (T-0290): the link no longer promises them
    fireEvent.click(screen.getByRole('button', { name: 'Font, night mode, sounds and more: Settings ›' }))
    expect(onSettings).toHaveBeenCalledTimes(1)
  })
})

describe('the Shelf nudges switches in the room panel (T-0138, D-0106)', () => {
  const NUDGES = ['See-through series gaps', 'Now-reading stack', 'Souvenirs in books']

  it('has no switch for the reading glow, which the scene no longer draws (T-0227 review)', () => {
    panel(DEFAULT_ROOM)
    expect(screen.queryByRole('checkbox', { name: "Glow on books I'm reading" })).toBeNull()
  })

  it('shows three switches (Souvenirs in books since 1 Dec) under Shelf nudges, all ticked, between Your room and the decorations', () => {
    panel(DEFAULT_ROOM)
    const group = screen.getByRole('group', { name: 'Shelf nudges' })
    expect(within(group).getByText('Shelf nudges')).toBeTruthy()
    const boxes = within(group).getAllByRole('checkbox') as HTMLInputElement[]
    expect(boxes.map((b) => b.closest('label')?.textContent)).toEqual(NUDGES)
    expect(boxes.every((b) => b.checked)).toBe(true)
    // after Your room, before the first decoration
    const labels = screen.getAllByRole('checkbox').map((b) => b.closest('label')?.textContent)
    expect(labels.indexOf(NUDGES[0])).toBeGreaterThan(labels.indexOf('Seasonal decorations'))
    expect(labels.indexOf(NUDGES[2]) + 1).toBe(labels.indexOf('Koala'))
  })

  it('switches each one off on its own, leaving the rest of the room as it was', () => {
    const keys = ['seriesGaps', 'readingSpot', 'souvenirs'] as const
    NUDGES.forEach((name, i) => {
      const onRoom = panel(DEFAULT_ROOM)
      fireEvent.click(screen.getByRole('checkbox', { name }))
      expect(onRoom).toHaveBeenCalledWith({ ...DEFAULT_ROOM, [keys[i]]: false })
      cleanup()
    })
  })

  it('is kept on this device after a remount, and Reset turns them on again', () => {
    const first = renderHook(() => useRoom())
    act(() => first.result.current[1]({ ...first.result.current[0], readingGlow: false, readingSpot: false }))
    first.unmount()
    const again = renderHook(() => useRoom())
    expect(again.result.current[0].readingGlow).toBe(false)
    expect(again.result.current[0].seriesGaps).toBe(true)
    expect(again.result.current[0].readingSpot).toBe(false)
    again.unmount()
    const onRoom = panel({ ...DEFAULT_ROOM, readingGlow: false, seriesGaps: false, readingSpot: false })
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }))
    expect(onRoom.mock.calls[0][0]).toMatchObject({ readingGlow: true, seriesGaps: true, readingSpot: true })
  })
})

describe('the wallpaper colour and pattern rows (T-0239 Design §1)', () => {
  it('offers Lavender and Midnight blue, then Stars, Flowers and Stripes; a fresh device has stars', () => {
    panel(DEFAULT_ROOM)
    const colour = screen.getByRole('group', { name: 'Wallpaper colour' })
    expect(within(colour).getByText('Wallpaper colour: on the wall of your room; the pages take its colour')).toBeTruthy()
    expect(within(colour).getAllByRole('button').map((b) => b.textContent)).toEqual(['Lavender', 'Midnight blue'])
    const pattern = screen.getByRole('group', { name: 'Wallpaper pattern' })
    expect(within(pattern).getByText('Wallpaper pattern (the room)')).toBeTruthy()
    const buttons = within(pattern).getAllByRole('button')
    expect(buttons.map((b) => b.textContent)).toEqual(['Stars', 'Flowers', 'Stripes'])
    expect(buttons.map((b) => b.getAttribute('aria-pressed'))).toEqual(['true', 'false', 'false'])
  })

  it('picks a pattern without touching the colour, and each swatch shows the pattern in the chosen colour', () => {
    const room: Room = { ...DEFAULT_ROOM, wallpaper: 'midnight' }
    const onRoom = panel(room)
    const pattern = screen.getByRole('group', { name: 'Wallpaper pattern' })
    const flowers = within(pattern).getByRole('button', { name: 'Flowers' })
    expect(flowers.querySelector('.pattern-flowers.on-midnight')).toBeTruthy()
    fireEvent.click(flowers)
    expect(onRoom).toHaveBeenCalledWith({ ...room, wallPattern: 'flowers' })
  })
})
