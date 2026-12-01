import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { RoomPanel } from '../RoomPanel'
import { DEFAULT_ROOM } from '#/lib/room'

/** The companion row in 🎨 (T-0154 Design §6, Done when 9). Made-up names only. */
afterEach(cleanup)

const row = (companion: Parameters<typeof RoomPanel>[0]['companion']) => {
  render(<RoomPanel room={DEFAULT_ROOM} onRoom={() => {}} onClose={() => {}} companion={companion} />)
  return screen.getByRole('group', { name: 'Your companion' })
}

describe('Your companion', () => {
  it('starts on Shelf pet; Dog is muted until she has met her dog', () => {
    const open = vi.fn()
    const g = row({ met: false, name: '', dog: false, onChoose: vi.fn(), onOpen: open })
    expect(within(g).getByRole('button', { name: 'Shelf pet' }).getAttribute('aria-pressed')).toBe('true')
    expect((within(g).getByRole('button', { name: 'Dog' }) as HTMLButtonElement).disabled).toBe(true)
    expect(within(g).getByText('Meet your dog first')).toBeTruthy()
    fireEvent.click(within(g).getByRole('button', { name: 'Meet your dog ›' }))
    expect(open).toHaveBeenCalled()
  })

  it('after meeting her: Dog can be chosen and the link is "<name> and you ›"', () => {
    const choose = vi.fn()
    const g = row({ met: true, name: 'Pip', dog: false, onChoose: choose, onOpen: vi.fn() })
    fireEvent.click(within(g).getByRole('button', { name: 'Dog' }))
    expect(choose).toHaveBeenCalledWith(true)
    expect(within(g).getByRole('button', { name: 'Pip and you ›' })).toBeTruthy()
  })
})
