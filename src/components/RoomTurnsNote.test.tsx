import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { DEFAULT_ROOM } from '#/lib/room'
import type { Room, RoomExtra } from '#/lib/room'
import { pinExtra, tickExtra } from '#/lib/roomSeason'
import { turnsUntold } from '#/lib/roomTurns'
import { RoomTurnsNote, turnsText } from './RoomTurnsNote'

afterEach(() => {
  cleanup()
  localStorage.clear()
})
const show = (room: Room = DEFAULT_ROOM) => {
  const [onPins, onClose] = [vi.fn(), vi.fn()]
  render(<RoomTurnsNote room={room} season="winter" onPins={onPins} onClose={onClose} />)
  return { onPins, onClose }
}

describe('the one note that the room takes turns (T-0287, UX review)', () => {
  it('names what left and when it comes back, in the designer’s words', () => {
    expect(turnsText(DEFAULT_ROOM, 'winter')).toBe('Your room now takes turns with the seasons. Back in spring: lemon tree, gallery wall and ladder. Pin what should always stay.')
    expect(turnsText(DEFAULT_ROOM, 'winter', { phone: true, upright: true })).toBe('Your room now takes turns with the seasons. Back in spring: lemon tree and gallery wall. Pin what should always stay.')
    expect(turnsText(tickExtra(DEFAULT_ROOM, 'ladder'), 'autumn')).toBe('Your room now takes turns with the seasons. Back in winter: mug. Back in spring: lemon tree and gallery wall. Pin what should always stay.')
    expect(turnsText(DEFAULT_ROOM, 'summer')).toContain('Back in autumn: ladder, fireplace and fairy lights and candles.')
  })
  it('is read out politely, takes no focus, and never comes again', () => {
    expect(turnsUntold()).toBe(true)
    const p = show()
    expect(screen.getByRole('status').textContent).toContain('Back in spring')
    expect(document.activeElement).toBe(document.body)
    expect(turnsUntold()).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: 'Choose what stays' }))
    fireEvent.click(screen.getByRole('button', { name: 'OK' }))
    expect([p.onPins.mock.calls.length, p.onClose.mock.calls.length]).toEqual([1, 1])
  })
  it('says nothing when nothing left her room, now or in a later season', () => {
    show((['plant', 'frames', 'ladder'] as RoomExtra[]).reduce(pinExtra, DEFAULT_ROOM))
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByRole('status').textContent).toBe('')
    expect(turnsUntold()).toBe(false)
  })
})
