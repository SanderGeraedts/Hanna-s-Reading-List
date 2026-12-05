import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import type { Book } from '#/lib/library'
import type { Concert } from '#/lib/concerts'
import { PracticeContext } from '../PracticeContext'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const { OrchestraPage } = await import('./OrchestraPage')
const { ConcertTickets } = await import('../ConcertTickets')
const { concertTickets } = await import('#/lib/concerts')

/** Her concerts on the 🎻 Orchestra page (Hanna, 5 December 2026). */

const books: Book[] = [{ id: 'a', title: 'A', authors: [], color: '#333', addedAt: 1, status: 'read', finished: ['2026-10-01'] }]
const practice = { days: new Set<string>(), tick: vi.fn(), ready: true }
let played = 0
class FakeAudio {
  currentTime = 0
  state = 'running'
  destination = {}
  private node = () => ({ connect: (x: unknown) => x ?? this.node(), gain: { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {} } })
  createGain = () => this.node()
  createBiquadFilter = () => ({ ...this.node(), type: '', frequency: { value: 0 } })
  createOscillator = () => {
    played++
    return { ...this.node(), type: '', frequency: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, start() {}, stop() {} }
  }
  resume = async () => {}
  close = async () => {}
}

beforeEach(() => {
  played = 0
  localStorage.clear()
  ;(window as unknown as { AudioContext: unknown }).AudioContext = FakeAudio
})
afterEach(cleanup)

function Page({ today, start }: { today: string; start?: Concert[] }) {
  const [concerts, setConcerts] = useState<Concert[] | undefined>(start)
  return (
    <PracticeContext.Provider value={practice}>
      <OrchestraPage books={books} today={today} concerts={concerts} onConcertsChange={(change) => setConcerts((c) => change(c))} />
    </PracticeContext.Provider>
  )
}

const winter: Concert = { i: 'cwinter1', d: '2026-12-13', t: '20:00', n: 'Winter concert', u: 1 }

describe('adding, changing and deleting a concert', () => {
  it('adds one with a name, a date and a time and shows it as the next concert', () => {
    render(<Page today="2026-12-04" />)
    fireEvent.click(screen.getByRole('button', { name: '+ Add a concert' }))
    const save = screen.getByRole('button', { name: 'Save' }) as HTMLButtonElement
    expect(save.disabled).toBe(true)
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Winter concert' } })
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2026-12-13' } })
    fireEvent.change(screen.getByLabelText('Time'), { target: { value: '20:00' } })
    fireEvent.click(save)
    expect(screen.getByRole('heading', { name: 'Next concert' })).toBeTruthy()
    expect(screen.getByText('Winter concert')).toBeTruthy()
    expect(screen.getByText('13 December 2026, 20:00')).toBeTruthy()
    expect(screen.getByText('· in 9 days')).toBeTruthy()
  })

  it('changes it, and deletes it only after a yes', () => {
    render(<Page today="2026-12-04" start={[winter]} />)
    fireEvent.click(screen.getByRole('button', { name: 'Change Winter concert' }))
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Winter gala' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByText('Winter gala')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Delete Winter gala' }))
    fireEvent.click(screen.getByRole('button', { name: 'Keep it' }))
    expect(screen.getByText('Winter gala')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Delete Winter gala' }))
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }))
    expect(screen.queryByText('Winter gala')).toBeNull()
    expect(screen.getByRole('heading', { name: 'Your concerts' })).toBeTruthy()
  })

  it('changing a concert without a time keeps it without one (bug hunt, 5 December 2026)', () => {
    const noTime: Concert = { i: winter.i, d: winter.d, n: winter.n, u: winter.u }
    render(<Page today="2026-12-04" start={[noTime]} />)
    expect(screen.getByText('13 December 2026')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Change Winter concert' }))
    expect((screen.getByLabelText('Time') as HTMLInputElement).value).toBe('')
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Winter gala' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByText('13 December 2026')).toBeTruthy()
    expect(screen.queryByText('13 December 2026, 20:00')).toBeNull()
  })
})

describe('the concert form', () => {
  it("uses the app's own input boxes, not white ones", () => {
    render(<Page today="2026-12-01" start={[]} />)
    fireEvent.click(screen.getByRole('button', { name: '+ Add a concert' }))
    const boxes = [...document.querySelectorAll('.concert-form input')]
    expect(boxes.length).toBe(3)
    for (const b of boxes) expect(b.classList.contains('input')).toBe(true)
  })
})

describe('concert day: the gala', () => {
  it('shows the curtain, good luck and an audience only on the day; ▶ plays the medley and stops', () => {
    const { container, unmount } = render(<Page today="2026-12-12" start={[winter]} />)
    expect(container.querySelector('.concert-gala')).toBeNull()
    unmount()
    const day = render(<Page today="2026-12-13" start={[winter]} />)
    expect(screen.getByRole('heading', { name: '🎼 Winter concert' })).toBeTruthy()
    expect(screen.getByText('Good luck tonight! 🎼')).toBeTruthy()
    expect(day.container.querySelectorAll('.gala-audience img').length).toBeGreaterThan(0)
    const play = screen.getByRole('button', { name: '▶ Play the medley' })
    fireEvent.click(play)
    expect(played).toBeGreaterThan(0)
    const stop = day.container.querySelector('.gala-play') as HTMLButtonElement
    expect(stop.textContent).toBe('■ Stop')
    expect(stop.getAttribute('aria-pressed')).toBe('true')
    // only the medley's own button turns into ■ Stop: the page's ▶ Play stays as it is
    const own = day.container.querySelector('.orchestra-play') as HTMLButtonElement
    expect(own.textContent).toBe('▶ Play')
    expect(own.getAttribute('aria-pressed')).toBe('false')
    fireEvent.click(stop)
    expect(screen.getByRole('button', { name: '▶ Play the medley' })).toBeTruthy()
  })
})

describe('the ticket the morning after', () => {
  it('shows each ticket with its name and date, newest first', () => {
    const autumn: Concert = { i: 'cautumn1', d: '2026-11-08', t: '15:00', n: 'Autumn concert', u: 1 }
    render(<ConcertTickets tickets={concertTickets([winter, autumn], '2026-12-14')} />)
    const names = [...document.querySelectorAll('.concert-ticket-name')].map((x) => x.textContent)
    expect(names).toEqual(['Winter concert', 'Autumn concert'])
    expect(screen.getByText('13 December 2026, 20:00')).toBeTruthy()
  })
})
