import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor, within } from '@testing-library/react'
import { RoomPanel, useRoom } from './RoomPanel'
import { DEFAULT_ROOM } from '#/lib/room'
import type { Room } from '#/lib/room'

/** The cosy book room in the 🎨 panel (T-0144, D-0111): four switches, the town field and the mug colours. */

const findTown = vi.fn()
vi.mock('#/server/weather', () => ({ findTown: (...a: unknown[]) => findTown(...a), getWeather: async () => null }))

afterEach(() => {
  cleanup()
  localStorage.clear()
  findTown.mockReset()
})

const utrecht = { name: 'Utrecht', region: 'Utrecht', country: 'Netherlands', lat: 52.09, lon: 5.12 }
const springfields = [
  { name: 'Springfield', region: 'Illinois', country: 'United States', lat: 39.8, lon: -89.64 },
  { name: 'Springfield', region: 'Missouri', country: 'United States', lat: 37.21, lon: -93.29 },
]

/** The panel on the room kept by useRoom, so a choice lands in localStorage like on her phone. */
function livePanel(props: Partial<Parameters<typeof RoomPanel>[0]> = {}) {
  const hook = renderHook(() => useRoom())
  const view = render(<RoomPanel room={hook.result.current[0]} onRoom={(r) => act(() => hook.result.current[1](r))} onClose={() => {}} {...props} />)
  const rerender = () => view.rerender(<RoomPanel room={hook.result.current[0]} onRoom={(r) => act(() => hook.result.current[1](r))} onClose={() => {}} {...props} />)
  return { hook, rerender }
}
const saved = () => JSON.parse(localStorage.getItem('hannas-reading-list:room') ?? '{}')

describe('the 🎨 panel: four new switches among the cosy extras', () => {
  it('reads Weather window, Mug, Gallery wall, Fireplace, Rug, blanket & tea, Fairy lights & candles after the four extras (T-0239: the gallery wall replaced Framed favourites), all ticked', () => {
    render(<RoomPanel room={DEFAULT_ROOM} onRoom={vi.fn()} onClose={() => {}} />)
    const group = screen.getByRole('group', { name: 'Your room' })
    const labels = within(group)
      .getAllByRole('checkbox')
      .map((b) => b.closest('label')?.textContent)
    expect(labels).toEqual(['Reading corner', 'Day & night', 'Lemon tree', 'Seasonal decorations', 'Weather window', 'Mug', 'Gallery wall', 'Fireplace', 'Rug, blanket & tea', 'Fairy lights & candles', 'Library ladder & reading pile'])
    expect((within(group).getAllByRole('checkbox') as HTMLInputElement[]).every((b) => b.checked)).toBe(true)
  })

  it('each switch flips only its own extra; turning the window off keeps the town', () => {
    const town = { name: 'Utrecht', country: 'Netherlands', lat: 52.09, lon: 5.12 }
    const room: Room = { ...DEFAULT_ROOM, weatherTown: town }
    for (const [label, key] of [
      ['Weather window', 'weatherWindow'],
      ['Mug', 'mug'],
      ['Gallery wall', 'frames'],
      ['Fireplace', 'fireplace'],
      ['Rug, blanket & tea', 'cosyFloor'],
      ['Fairy lights & candles', 'eveningGlow'],
    ] as const) {
      const onRoom = vi.fn()
      render(<RoomPanel room={room} onRoom={onRoom} onClose={() => {}} />)
      fireEvent.click(screen.getByRole('checkbox', { name: label }))
      expect(onRoom).toHaveBeenCalledWith({ ...room, [key]: false })
      cleanup()
    }
  })

  it('shows the town field and the mug colours only while their switch is on', () => {
    render(<RoomPanel room={{ ...DEFAULT_ROOM, weatherWindow: false, mug: false }} onRoom={vi.fn()} onClose={() => {}} />)
    expect(screen.queryByLabelText('Your town')).toBeNull()
    expect(screen.queryByRole('group', { name: 'Mug colour' })).toBeNull()
  })
})

describe('the town field', () => {
  it('starts empty with its words: Your town, e.g. Utrecht, Find, Only on this device.', () => {
    render(<RoomPanel room={DEFAULT_ROOM} onRoom={vi.fn()} onClose={() => {}} />)
    const field = screen.getByLabelText('Your town') as HTMLInputElement
    expect(field.value).toBe('')
    expect(field.placeholder).toBe('e.g. Utrecht')
    expect(screen.getByRole('button', { name: 'Find' })).toBeTruthy()
    expect(screen.getByText('Only on this device.')).toBeTruthy()
  })

  it('typing a town with one match saves it in the room in localStorage at once', async () => {
    findTown.mockResolvedValue([utrecht])
    const { hook, rerender } = livePanel()
    fireEvent.change(screen.getByLabelText('Your town'), { target: { value: 'Utrecht' } })
    fireEvent.click(screen.getByRole('button', { name: 'Find' }))
    expect(findTown).toHaveBeenCalledWith({ data: { query: 'Utrecht' } })
    await waitFor(() => expect(saved().weatherTown).toEqual({ name: 'Utrecht', country: 'Netherlands', lat: 52.09, lon: 5.12 }))
    expect(hook.result.current[0].weatherTown?.name).toBe('Utrecht')
    rerender()
    expect(screen.getByText('Utrecht, Netherlands · Showing day and night')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Change' })).toBeTruthy()
  })

  it('several matches: a list to pick from, focus on the first; picking one saves it', async () => {
    findTown.mockResolvedValue(springfields)
    livePanel()
    fireEvent.change(screen.getByLabelText('Your town'), { target: { value: 'Springfield' } })
    // Enter in the field is Find
    fireEvent.submit(screen.getByLabelText('Your town').closest('form')!)
    const first = await screen.findByRole('button', { name: 'Springfield, Illinois, United States' })
    await waitFor(() => expect(document.activeElement).toBe(first))
    fireEvent.click(screen.getByRole('button', { name: 'Springfield, Missouri, United States' }))
    expect(saved().weatherTown).toEqual({ name: 'Springfield', country: 'United States', lat: 37.21, lon: -93.29 })
  })

  it('Escape in the results goes back to the field and leaves the panel open', async () => {
    findTown.mockResolvedValue(springfields)
    const onClose = vi.fn()
    render(<RoomPanel room={DEFAULT_ROOM} onRoom={vi.fn()} onClose={onClose} />)
    fireEvent.change(screen.getByLabelText('Your town'), { target: { value: 'Springfield' } })
    fireEvent.click(screen.getByRole('button', { name: 'Find' }))
    const first = await screen.findByRole('button', { name: 'Springfield, Illinois, United States' })
    // the list can be in the page before the effect that focuses its first town has run; pressing
    // Escape then let that late effect focus a button about to be removed, leaving focus on <body>
    // (flaky, 13 and 19 Dec 2026). Wait for focus where she would see it, as a real press would.
    await waitFor(() => expect(document.activeElement).toBe(first))
    act(() => {
      fireEvent.keyDown(first, { key: 'Escape' })
    })
    expect(onClose).not.toHaveBeenCalled()
    // focus moves back after the results close: wait for it (a slow CI run flaked here, 13 Dec 2026)
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Your town')))
    expect(screen.queryByRole('button', { name: 'Springfield, Illinois, United States' })).toBeNull()
  })

  it('no match and an unreachable service say so in words, keeping her text and her town', async () => {
    findTown.mockResolvedValueOnce([])
    render(<RoomPanel room={DEFAULT_ROOM} onRoom={vi.fn()} onClose={() => {}} />)
    fireEvent.change(screen.getByLabelText('Your town'), { target: { value: 'Utrecth' } })
    fireEvent.click(screen.getByRole('button', { name: 'Find' }))
    expect(await screen.findByText('No town found. Check the spelling?')).toBeTruthy()
    expect((screen.getByLabelText('Your town') as HTMLInputElement).value).toBe('Utrecth')
    findTown.mockResolvedValueOnce(null)
    fireEvent.click(screen.getByRole('button', { name: 'Find' }))
    expect(await screen.findByText("Can't get the weather now. Showing day and night.")).toBeTruthy()
  })

  it('says Looking… and disables Find while it looks', async () => {
    let answer: (v: unknown) => void = () => {}
    findTown.mockReturnValue(new Promise((r) => (answer = r)))
    render(<RoomPanel room={DEFAULT_ROOM} onRoom={vi.fn()} onClose={() => {}} />)
    fireEvent.change(screen.getByLabelText('Your town'), { target: { value: 'Utrecht' } })
    fireEvent.click(screen.getByRole('button', { name: 'Find' }))
    expect(screen.getByRole('status').textContent).toBe('Looking…')
    expect((screen.getByRole('button', { name: 'Find' }) as HTMLButtonElement).disabled).toBe(true)
    await act(async () => answer([]))
  })

  it('a chosen town with fresh weather reads "Utrecht, Netherlands · Rain, 6 °C"; Change brings the field back', () => {
    const town = { name: 'Utrecht', country: 'Netherlands', lat: 52.09, lon: 5.12 }
    const weather = { sky: 'rain' as const, day: false, tempC: 6.2, at: Date.now() }
    render(<RoomPanel room={{ ...DEFAULT_ROOM, weatherTown: town }} onRoom={vi.fn()} onClose={() => {}} weather={weather} />)
    expect(screen.getByText('Utrecht, Netherlands · Rain, 6 °C')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Change' }))
    expect((screen.getByLabelText('Your town') as HTMLInputElement).value).toBe('Utrecht')
  })
})

describe('the mug colours', () => {
  it('six named swatches in a Mug colour group, lilac chosen at the start', () => {
    render(<RoomPanel room={DEFAULT_ROOM} onRoom={vi.fn()} onClose={() => {}} />)
    const group = screen.getByRole('group', { name: 'Mug colour' })
    const swatches = within(group).getAllByRole('button')
    expect(swatches.map((b) => b.getAttribute('aria-label'))).toEqual(['Lilac', 'Pink', 'Mint', 'Sky', 'Peach', 'Cream'])
    expect(swatches.filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.getAttribute('aria-label'))).toEqual(['Lilac'])
  })

  it('picking one saves it in the room on this device', () => {
    livePanel()
    fireEvent.click(screen.getByRole('button', { name: 'Mint' }))
    expect(saved().mugColour).toBe('mint')
  })

  it('Reset turns all four on, forgets the town and sets the mug to lilac', () => {
    const onRoom = vi.fn()
    const town = { name: 'Utrecht', lat: 52.09, lon: 5.12 }
    render(<RoomPanel room={{ ...DEFAULT_ROOM, weatherWindow: false, frames: false, mugColour: 'peach', weatherTown: town }} onRoom={onRoom} onClose={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }))
    expect(onRoom).toHaveBeenCalledWith(DEFAULT_ROOM)
    expect(DEFAULT_ROOM.weatherTown).toBeUndefined()
  })
})

describe('the old Mug of tea in Decorations (T-0144 review)', () => {
  it('reads "Mug of tea (hidden while Mug is on)" while Mug is on, and keeps its own tick (off by default since D-0133)', () => {
    render(<RoomPanel room={DEFAULT_ROOM} onRoom={vi.fn()} onClose={() => {}} />)
    const box = screen.getByRole('checkbox', { name: 'Mug of tea (hidden while Mug is on)' }) as HTMLInputElement
    expect(box.checked).toBe(false)
    cleanup()
    render(<RoomPanel room={{ ...DEFAULT_ROOM, mug: false }} onRoom={vi.fn()} onClose={() => {}} />)
    expect(screen.getByRole('checkbox', { name: 'Mug of tea' })).toBeTruthy()
  })
})

describe('the ladder and the pile are not on a phone, so their switches are not either (D-0160)', () => {
  const size = { w: window.innerWidth, h: window.innerHeight }
  const turn = (w: number, h: number) =>
    act(() => {
      Object.assign(window, { innerWidth: w, innerHeight: h })
      window.dispatchEvent(new Event('resize'))
    })
  afterEach(() => turn(size.w, size.h))
  const rows = () => ['Library ladder & reading pile', 'Now-reading stack'].map((name) => !!screen.queryByRole('checkbox', { name }))

  it('follows the phone as she turns it, and leaves the saved room as it was', () => {
    const before = JSON.stringify({ ...DEFAULT_ROOM, ladder: false, readingSpot: false })
    localStorage.setItem('hannas-reading-list:room', before)
    turn(1280, 800)
    livePanel()
    expect(rows()).toEqual([true, true])
    turn(390, 844)
    expect(rows()).toEqual([false, false])
    turn(1280, 800)
    expect(rows()).toEqual([true, true])
    expect(localStorage.getItem('hannas-reading-list:room')).toBe(before)
  })

  it('another switch changed on a phone keeps both saved ticks', () => {
    localStorage.setItem('hannas-reading-list:room', JSON.stringify({ ...DEFAULT_ROOM, ladder: false, readingSpot: false }))
    turn(390, 844)
    const { rerender } = livePanel()
    fireEvent.click(screen.getByRole('checkbox', { name: 'Fireplace' }))
    rerender()
    expect(saved()).toMatchObject({ fireplace: false, ladder: false, readingSpot: false })
  })
})
