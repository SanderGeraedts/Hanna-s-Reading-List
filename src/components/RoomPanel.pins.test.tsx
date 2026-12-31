import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { RoomPanel, useRoom } from './RoomPanel'
import type { Season } from '#/lib/garden/seasons'

vi.mock('#/server/weather', () => ({ findTown: async () => [], getWeather: async () => null }))
afterEach(() => {
  cleanup()
  localStorage.clear()
})

/** The 🎨 panel on the room as this device keeps it: a tick says "may come", a pin "always" (T-0287). */
function panel(season: Season = 'winter', atPins = false) {
  const hook = renderHook(() => useRoom())
  const ui = () => <RoomPanel season={season} atPins={atPins} room={hook.result.current[0]} onRoom={(r) => act(() => hook.result.current[1](r))} onClose={() => {}} />
  const view = render(ui())
  const press = (el: HTMLElement) => {
    fireEvent.click(el)
    view.rerender(ui())
  }
  return { press, room: () => hook.result.current[0] }
}
const tick = (name: string) => screen.getByRole<HTMLInputElement>('checkbox', { name })
const pin = (name: string) => screen.getByRole('button', { name: `Pin ${name}, always in the room` })
const line = (name: string) => document.getElementById(tick(name).getAttribute('aria-describedby')!)?.textContent

describe('pins in the 🎨 panel (T-0287)', () => {
  it('says how it works at the top, and under each name what it does this season', () => {
    panel()
    expect(screen.getByText('A few at a time, others with each season. Pin what should always stay.')).toBeTruthy()
    expect([line('Reading corner'), line('Lemon tree'), line('Fireplace'), line('Day & night')]).toEqual(['always here', 'comes back in spring and summer', 'here this winter', ''])
  })
  it('pins and unpins, and says so; the four things that are always here have no pin', () => {
    const p = panel()
    expect(pin('Lemon tree').getAttribute('aria-pressed')).toBe('false')
    p.press(pin('Lemon tree'))
    expect(pin('Lemon tree').getAttribute('aria-pressed')).toBe('true')
    expect(line('Lemon tree')).toBe('pinned: always here')
    p.press(pin('Lemon tree'))
    expect(line('Lemon tree')).toBe('comes back in spring and summer')
    expect(p.room().plant).toBe(true)
    for (const name of ['Reading corner', 'Weather window', 'Rug, blanket & tea', 'Day & night']) expect(screen.queryByRole('button', { name: `Pin ${name}, always in the room` })).toBeNull()
  })
  it('pinning one that is off ticks it; unticking a pinned one takes its pin off', () => {
    const p = panel()
    p.press(tick('Gallery wall'))
    expect(line('Gallery wall')).toBe('off')
    p.press(pin('Gallery wall'))
    expect([tick('Gallery wall').checked, line('Gallery wall')]).toEqual([true, 'pinned: always here'])
    p.press(tick('Gallery wall'))
    expect([tick('Gallery wall').checked, pin('Gallery wall').getAttribute('aria-pressed')]).toEqual([false, 'false'])
  })
  it('the line stands above everything she can choose, and its button goes to the pins, as the note’s does', () => {
    Element.prototype.scrollIntoView = () => {}
    panel()
    const line = screen.getByText('A few at a time, others with each season. Pin what should always stay.')
    const wood = screen.getByRole('group', { name: 'Wood' })
    expect(line.compareDocumentPosition(wood) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Choose what stays ›' }))
    expect(document.activeElement).toBe(screen.getByRole('group', { name: 'Your room' }))
    cleanup()
    panel('winter', true)
    expect(document.activeElement).toBe(screen.getByRole('group', { name: 'Your room' }))
  })
  it('Reset asks before her pins go; without pins it resets at once, as before', () => {
    const p = panel()
    p.press(tick('Mug'))
    p.press(screen.getByRole('button', { name: 'Reset' }))
    expect(p.room().mug).toBe(true)
    p.press(pin('Lemon tree'))
    p.press(screen.getByRole('button', { name: 'Reset' }))
    expect(p.room().pins).toEqual(['plant'])
    expect(screen.getByText('Reset your room? Your pins go too.')).toBeTruthy()
    p.press(screen.getByRole('button', { name: 'Keep it' }))
    expect(p.room().pins).toEqual(['plant'])
  })
  it('each row goes tick, then pin, from the keyboard', () => {
    panel()
    const stops = [...document.querySelectorAll<HTMLElement>('.room-extra-row input, .room-extra-row button')]
    expect(stops.indexOf(pin('Mug'))).toBe(stops.indexOf(tick('Mug')) + 1)
    expect(stops.every((s) => s.tabIndex === 0)).toBe(true)
  })
})
