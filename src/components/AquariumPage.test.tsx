import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'
import { FISH_NAMES, fishLook } from '#/lib/aquarium'
import { AquariumPage } from './AquariumPage'

/** the kind a book's fish is (T-0224: random but fixed per book) */
const kindOf = (id: string, night = false) => FISH_NAMES[fishLook(id, night).kind]

const book = (id: string, extra: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: ['A'],
  color: '#cc4466',
  status: 'want',
  addedAt: new Date(2024, 4, 10).getTime(),
  ...extra,
})
const read = (id: string, day: string, extra: Partial<Book> = {}) => book(id, { status: 'read', finished: [day], ...extra })

beforeEach(() => localStorage.clear())
afterEach(cleanup)

const years = () => [...document.querySelectorAll<HTMLElement>('.aq-tank')].map((t) => t.dataset.year)

describe('the 🐠 Aquarium page (T-0177)', () => {
  it('shows an empty tank and a kind line when she has finished nothing', () => {
    render(<AquariumPage books={[book('pile')]} goals={{}} />)
    expect(screen.getByRole('heading', { name: '🐠 Aquarium' })).toBeTruthy()
    expect(screen.getByText('Your aquarium is still empty. Finish a book and its fish swims in.')).toBeTruthy()
    expect(document.querySelectorAll('.aq-fish')).toHaveLength(0)
  })

  it('has one tank per reading year, newest on top, with a fish for each book', () => {
    render(<AquariumPage books={[read('a', '2025-03-01'), read('b', '2026-02-01', { genres: ['Fantasy'] }), read('c', '2026-04-01')]} goals={{}} />)
    expect(years()).toEqual(['2026', '2025'])
    const tank2026 = document.querySelector<HTMLElement>('.aq-tank[data-year="2026"]')!
    expect(within(tank2026).getAllByRole('button')).toHaveLength(2)
    expect(within(tank2026).getByRole('button', { name: `Book b, a ${kindOf('b')}` })).toBeTruthy()
    expect(screen.getByText('3 fish in 2 tanks, one for every book you finished, newest year on top. Tap a fish to say hello, tap the water to feed them.')).toBeTruthy()
  })

  it('opened from the valley it shows only the chosen year (T-0231)', () => {
    const books = [read('a', '2025-03-01'), read('b', '2026-02-01'), read('c', '2026-04-01')]
    const { unmount } = render(<AquariumPage books={books} goals={{}} year={2025} />)
    expect(years()).toEqual(['2025'])
    unmount()
    render(<AquariumPage books={books} goals={{}} year={2024} />)
    expect(years()).toEqual(['2024'])
    expect(screen.getByText('Nothing yet in 2024')).toBeTruthy()
  })

  it('a tap makes the fish wiggle and blow bubbles, and shows its title on a small label', () => {
    render(<AquariumPage books={[read('a', '2026-03-01', { title: 'The Night Circus' })]} goals={{}} />)
    const fish = screen.getByRole('button', { name: `The Night Circus, a ${kindOf('a')}` })
    expect(screen.queryByRole('status')).toBeNull()
    fireEvent.click(fish)
    expect(fish.getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('status').textContent).toBe('The Night Circus')
    expect(fish.querySelector('.aq-wiggle')).not.toBeNull()
    expect(document.querySelector('.aq-bubbles')).not.toBeNull()
    // a second tap lets it swim on
    fireEvent.click(fish)
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('a press just beside a small fish is for the nearest fish; further away it feeds them (T-0292)', () => {
    render(<AquariumPage books={[read('a', '2026-03-01'), read('b', '2026-04-01')]} goals={{}} />)
    const rect = (left: number, top: number, width: number, height: number) => ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) }) as DOMRect
    const tank = document.querySelector<HTMLElement>('.aq-tank')!
    const [one, two] = document.querySelectorAll<HTMLElement>('.aq-fish')
    tank.getBoundingClientRect = () => rect(0, 0, 300, 200)
    one.getBoundingClientRect = () => rect(100, 100, 40, 28) // its middle at 120, 114
    two.getBoundingClientRect = () => rect(145, 100, 40, 28) // 165, 114
    fireEvent.click(tank, { clientX: 125, clientY: 134 })
    expect(one.getAttribute('aria-pressed')).toBe('true')
    // both within reach: the nearest
    fireEvent.click(tank, { clientX: 144, clientY: 114 })
    expect(two.getAttribute('aria-pressed')).toBe('true')
    expect(document.querySelectorAll('.aq-flake')).toHaveLength(0)
    fireEvent.click(tank, { clientX: 120, clientY: 160 })
    expect(document.querySelectorAll('.aq-flake').length).toBeGreaterThan(0)
  })

  it('works from the keyboard: a fish is a button, so Enter taps it', () => {
    render(<AquariumPage books={[read('a', '2026-03-01')]} goals={{}} />)
    const fish = screen.getByRole('button', { name: `Book a, a ${kindOf('a')}` })
    expect(fish.tagName).toBe('BUTTON')
    expect(fish.getAttribute('type')).toBe('button')
  })

  it('draws a sleep read as a glowing night creature (T-0224)', () => {
    render(<AquariumPage books={[read('s', '2026-03-01', { sleepRead: true })]} goals={{}} />)
    const fish = screen.getByRole('button', { name: `Book s, a glowing ${kindOf('s', true)}` })
    expect(fish.classList.contains('sleepy')).toBe(true)
  })

  it('decorates a tank with a plant per month read, a chest for the goal and a castle for the favourite series', () => {
    const books = [
      read('m1', '2026-01-04', { series: 'Moonlight', seriesIndex: 1 }),
      read('m2', '2026-03-04', { series: 'Moonlight', seriesIndex: 2 }),
      read('x', '2026-03-20'),
    ]
    render(<AquariumPage books={books} goals={{ 2026: 3 }} />)
    expect([...document.querySelectorAll<HTMLElement>('.aq-plant')].map((p) => p.dataset.month)).toEqual(['1', '3'])
    expect(document.querySelector('[data-decor="chest"]')).not.toBeNull()
    expect(document.querySelector('[data-decor="castle"]')).not.toBeNull()
    expect(screen.getByText('3 fish · 2 plants for the months you read · a treasure chest for reaching your goal of 3 books · a castle for Moonlight · 1 shell · 1 starfish')).toBeTruthy()
  })

  it('has no chest when the goal is not reached yet', () => {
    render(<AquariumPage books={[read('a', '2026-01-04')]} goals={{ 2026: 30 }} />)
    expect(document.querySelector('[data-decor="chest"]')).toBeNull()
  })
})

describe('the 🐠 Aquarium, round 2 (T-0185)', () => {
  afterEach(() => vi.useRealTimers())

  it('a tap on empty water sprinkles food flakes, which go again after a while', () => {
    vi.useFakeTimers()
    render(<AquariumPage books={[read('a', '2026-03-01')]} goals={{}} />)
    const tank = document.querySelector<HTMLElement>('.aq-tank')!
    expect(document.querySelectorAll('.aq-flake')).toHaveLength(0)
    fireEvent.click(tank, { clientX: 40, clientY: 30 })
    expect(document.querySelectorAll('.aq-flake')).toHaveLength(5)
    fireEvent.click(tank, { clientX: 80, clientY: 30 })
    expect(document.querySelectorAll('.aq-flake')).toHaveLength(10)
    act(() => vi.advanceTimersByTime(12_500))
    expect(document.querySelectorAll('.aq-flake')).toHaveLength(0)
  })

  it('a tap on a fish is not food', () => {
    render(<AquariumPage books={[read('a', '2026-03-01')]} goals={{}} />)
    fireEvent.click(screen.getByRole('button', { name: `Book a, a ${kindOf('a')}` }))
    expect(document.querySelectorAll('.aq-flake')).toHaveLength(0)
  })

  it('the first tap says hello, the second tap on the same fish opens its book', () => {
    const shown: string[] = []
    render(<AquariumPage books={[read('a', '2026-03-01', { title: 'Piranesi' }), read('b', '2026-03-02')]} goals={{}} onShowBook={(id) => shown.push(id)} />)
    const fish = screen.getByRole('button', { name: `Piranesi, a ${kindOf('a')}` })
    fireEvent.click(fish)
    expect(shown).toEqual([])
    expect(screen.getByRole('status').textContent).toBe('Piranesitap again to open')
    expect(fish.getAttribute('aria-label')).toBe(`Piranesi, a ${kindOf('a')}, tap again to open the book`)
    fireEvent.click(fish)
    expect(shown).toEqual(['a'])
  })

  it('a tap on another fish first says hello to that one, without opening a book', () => {
    const shown: string[] = []
    render(<AquariumPage books={[read('a', '2026-03-01'), read('b', '2026-03-02')]} goals={{}} onShowBook={(id) => shown.push(id)} />)
    fireEvent.click(screen.getByRole('button', { name: `Book a, a ${kindOf('a')}` }))
    fireEvent.click(screen.getByRole('button', { name: `Book b, a ${kindOf('b')}` }))
    expect(shown).toEqual([])
    expect(screen.getByRole('status').textContent).toContain('Book b')
  })

  it('draws a 5-star book as a golden fish that glints', () => {
    render(<AquariumPage books={[read('g', '2026-03-01', { rating: 5 })]} goals={{}} />)
    const fish = screen.getByRole('button', { name: `Book g, a golden ${kindOf('g')}` })
    expect(fish.classList.contains('golden')).toBe(true)
    expect(fish.querySelectorAll('.aq-glint').length).toBeGreaterThan(0)
  })

  it('draws the fish in felt: one felt filter on the page, stitched seams on every fish', () => {
    render(<AquariumPage books={[read('a', '2026-03-01'), read('b', '2026-03-02', { genres: ['Romance'] })]} goals={{}} />)
    const filters = document.querySelectorAll('filter')
    expect(filters).toHaveLength(1)
    for (const fish of document.querySelectorAll('.aq-fish')) {
      expect(fish.querySelector('g[filter]')?.getAttribute('filter')).toBe(`url(#${filters[0].id})`)
      expect(fish.querySelector('[stroke-dasharray]')).not.toBeNull()
    }
  })

  it('draws detailed felt fish (T-0224): fins of their own, bead eyes, a series as a school, glowing plants for sleep-read months', () => {
    const books = [
      read('m1', '2026-01-04', { series: 'Moonlight', seriesIndex: 1 }),
      read('m2', '2026-03-04', { series: 'Moonlight', seriesIndex: 2 }),
      read('s', '2026-03-20', { sleepRead: true, readingLog: { '2026-02-10': 0.2 } }),
    ]
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 17, 10, 0))
    render(<AquariumPage books={books} goals={{}} />)
    vi.useRealTimers()
    for (const fish of document.querySelectorAll('.aq-fish')) {
      expect(fish.querySelector('.aq-fin')).not.toBeNull()
      expect(fish.querySelector('.aq-bead')).not.toBeNull()
    }
    const schools = [...document.querySelectorAll<HTMLElement>('.aq-fish-spot[data-school]')].map((s) => s.dataset.school)
    expect(schools).toHaveLength(2)
    expect(schools[0]).toBe(schools[1])
    expect([...document.querySelectorAll<HTMLElement>('.aq-nplant')].map((p) => p.dataset.nightMonth)).toEqual(['2', '3'])
    // daytime in the test: no dusk, the fish's eyes open
    expect(document.querySelector('.aq-night')).toBeNull()
  })

  it('dims the tank in the evening, the fish close their eyes and the night creatures stay bright', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 17, 20, 0))
    try {
      render(<AquariumPage books={[read('a', '2026-03-01'), read('s', '2026-03-02', { sleepRead: true })]} goals={{}} />)
      expect(document.querySelector('.aq-tank.aq-night')).not.toBeNull()
      const day = screen.getByRole('button', { name: `Book a, a ${kindOf('a')}` })
      expect(day.querySelector('.aq-bead')).toBeNull()
      const night = screen.getByRole('button', { name: `Book s, a glowing ${kindOf('s', true)}` })
      expect(night.querySelector('.aq-bead')).not.toBeNull()
      expect(night.closest('.aq-glow-spot')).not.toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('puts shells, starfish and a diver in the tank, and lists them on its line', () => {
    const days = Array.from({ length: 14 }, (_, i) => `2026-05-${String(i + 1).padStart(2, '0')}`)
    const books = [
      read('a1', '2026-01-04', { authors: ['Hobb'], series: 'Farseer', seriesIndex: 1 }),
      read('a2', '2026-02-04', { authors: ['Hobb'], series: 'Farseer', seriesIndex: 2 }),
      read('a3', '2026-05-20', { authors: ['Hobb'], readingLog: Object.fromEntries(days.map((d) => [d, 0.05])) }),
    ]
    render(<AquariumPage books={books} goals={{}} />)
    expect(document.querySelectorAll('[data-decor="shell"]')).toHaveLength(1)
    expect(document.querySelectorAll('[data-decor="starfish"]')).toHaveLength(1)
    expect(document.querySelector('[data-decor="diver"]')).not.toBeNull()
    expect(screen.getByText('3 fish · 3 plants for the months you read · a castle for Farseer · 1 shell · 1 starfish · diver')).toBeTruthy()
  })
})
