import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { Book } from '#/lib/library'
import { previewTreasures } from '#/lib/museum'
import type { MuseumDarts, Treasure } from '#/lib/museum'
import { MUSEUM_WELCOME_KEY, Museum, MuseumTile } from './MuseumPage'
import { VillagePage } from './VillagePage'

const TODAY = '2026-12-09'
const BOOKS = [{ title: 'Circe' }, { title: 'Piranesi' }]

beforeEach(() => localStorage.clear())
afterEach(cleanup)

const treasures = (): Treasure[] => previewTreasures(BOOKS, TODAY)

describe('the 🏛️ museum (T-0178)', () => {
  it('greets with a welcome card the first time on a device, then the curator', () => {
    const { unmount } = render(<Museum treasures={treasures()} hello="Hello!" onBack={() => {}} />)
    const card = screen.getByRole('region', { name: 'Welcome to the museum' })
    expect(within(card).getByText('Welcome to the village museum!')).toBeTruthy()
    fireEvent.click(within(card).getByRole('button', { name: 'Look around' }))
    expect(screen.queryByRole('region', { name: 'Welcome to the museum' })).toBeNull()
    expect(screen.getByText('Hello!')).toBeTruthy()
    expect(localStorage.getItem(MUSEUM_WELCOME_KEY)).toBe('1')
    unmount()
    render(<Museum treasures={treasures()} hello="Hello again!" onBack={() => {}} />)
    expect(screen.queryByRole('region', { name: 'Welcome to the museum' })).toBeNull()
    expect(screen.getByText('Hello again!')).toBeTruthy()
  })

  it('has a Creature hall of statues and a Darts hall of cabinets, each with room for the next', () => {
    const list = treasures()
    render(<Museum treasures={list} hello="Hi" onBack={() => {}} />)
    const creatures = screen.getByRole('region', { name: 'Creature hall' })
    const darts = screen.getByRole('region', { name: 'Darts hall' })
    const statues = list.filter((t) => t.hall === 'creature')
    expect(within(creatures).getAllByRole('button').length).toBe(statues.length)
    expect(creatures.querySelectorAll('.mu-plinth').length).toBe(statues.length)
    expect(creatures.querySelectorAll('.mu-empty').length).toBeGreaterThan(0)
    expect(darts.querySelectorAll('.mu-cabinet').length).toBe(list.length - statues.length)
    expect(within(darts).getByText('5 trophies')).toBeTruthy()
  })

  it('reads a plaque on a tap and closes it with Escape, back on the treasure', () => {
    localStorage.setItem(MUSEUM_WELCOME_KEY, '1')
    render(<Museum treasures={treasures()} hello="Hi" onBack={() => {}} />)
    const cup = screen.getByRole('button', { name: /^Worlds 2026, World Championship trophy/ })
    fireEvent.click(cup)
    const plaque = screen.getByRole('region', { name: 'Plaque: Worlds 2026' })
    expect(within(plaque).getByText('Won the Worlds 2026 with Circe')).toBeTruthy()
    expect(within(plaque).getByText(/^Won \d+ \w+ 202\d$/)).toBeTruthy()
    expect(document.activeElement).toBe(plaque)
    fireEvent.keyDown(plaque, { key: 'Escape' })
    expect(screen.queryByRole('region', { name: 'Plaque: Worlds 2026' })).toBeNull()
    expect(document.activeElement).toBe(cup)
  })

  it('shows the building on the lane with the curator and a door', () => {
    let entered = false
    render(<MuseumTile count={12} hello="Mind the plinths!" snow={false} onEnter={() => (entered = true)} />)
    expect(screen.getByRole('img', { name: 'The village museum' })).toBeTruthy()
    expect(screen.getByText('Mind the plinths!')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Step inside the museum, 12 treasures' }))
    expect(entered).toBe(true)
  })
})

describe('the museum on the Village page', () => {
  const book: Book = { id: 'b1', title: 'Circe', authors: ['A'], color: '#cc4466', status: 'want', addedAt: 0 }
  const nineDarters = (n: number): MuseumDarts =>
    ({
      game: {
        legs: Array.from({ length: n }, (_, i) => ({
          match: i + 1,
          number: 1,
          winner: 'her',
          moments: [{ day: `2026-0${1 + (i % 9)}-1${i % 10}`, kind: 'nine-darter' }],
        })),
        matches: [],
      },
      tournaments: [],
      rawByDay: {},
    }) as unknown as MuseumDarts

  it('stays closed at nine treasures', () => {
    render(<VillagePage books={[book]} today={TODAY} clock={{ day: TODAY, hour: 12 }} darts={nineDarters(9)} />)
    expect(screen.queryByRole('button', { name: /Step inside the museum/ })).toBeNull()
  })

  it('opens at ten: the building stands by the plot, and stepping inside shows the halls and back again', () => {
    render(<VillagePage books={[book]} today={TODAY} clock={{ day: TODAY, hour: 12 }} darts={nineDarters(10)} />)
    fireEvent.click(screen.getByRole('button', { name: 'Step inside the museum, 10 treasures' }))
    expect(screen.getByRole('heading', { name: '🏛️ Village museum' })).toBeTruthy()
    expect(within(screen.getByRole('region', { name: 'Darts hall' })).getByText('10 trophies')).toBeTruthy()
    expect(screen.getByRole('region', { name: 'Welcome to the museum' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '← Back to the village' }))
    expect(screen.getByRole('heading', { name: '🏡 Village' })).toBeTruthy()
  })

  it('has a Night room (T-0225): a glass case with a lamp, a pillow and tea, and her sleep reads’ night creatures', () => {
    const sleepy = { ...book, id: 'sleepy-1', title: 'Bedtime Fox', sleepRead: true, readingLog: { [TODAY]: 0.1 } } as Book
    render(<VillagePage books={[book, sleepy]} today={TODAY} clock={{ day: TODAY, hour: 12 }} darts={nineDarters(10)} />)
    fireEvent.click(screen.getByRole('button', { name: 'Step inside the museum, 10 treasures' }))
    const room = screen.getByRole('region', { name: 'Night room' })
    expect(within(room).getByRole('img', { name: 'A bedside lamp, a pillow and a cup of tea' })).toBeTruthy()
    expect(within(room).getByText('1 night creature resting by the lamp')).toBeTruthy()
    const creatures = within(room).getByRole('list', { name: 'Night creatures from your sleep reads' })
    expect(within(creatures).getAllByRole('listitem')).toHaveLength(1)
    expect(within(creatures).getByText('Bedtime Fox')).toBeTruthy()
    expect(creatures.querySelector('.aq-svg')).toBeTruthy()
  })
})
