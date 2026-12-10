import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { Book } from '#/lib/library'
import { AquariumPage } from './AquariumPage'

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
    expect(within(tank2026).getByRole('button', { name: 'Book b, a seahorse' })).toBeTruthy()
    expect(screen.getByText('3 fish in 2 tanks, one for every book you finished, newest year on top. Tap a fish to say hello.')).toBeTruthy()
  })

  it('a tap makes the fish wiggle and blow bubbles, and shows its title on a small label', () => {
    render(<AquariumPage books={[read('a', '2026-03-01', { title: 'The Night Circus' })]} goals={{}} />)
    const fish = screen.getByRole('button', { name: 'The Night Circus, a minnow' })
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

  it('works from the keyboard: a fish is a button, so Enter taps it', () => {
    render(<AquariumPage books={[read('a', '2026-03-01')]} goals={{}} />)
    const fish = screen.getByRole('button', { name: 'Book a, a minnow' })
    expect(fish.tagName).toBe('BUTTON')
    expect(fish.getAttribute('type')).toBe('button')
  })

  it('draws a sleep read as a sleepy fish', () => {
    render(<AquariumPage books={[read('s', '2026-03-01', { sleepRead: true })]} goals={{}} />)
    const fish = screen.getByRole('button', { name: 'Book s, a sleepy minnow' })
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
    expect(screen.getByText('3 fish · 2 plants for the months you read · a treasure chest for reaching your goal of 3 books · a castle for Moonlight')).toBeTruthy()
  })

  it('has no chest when the goal is not reached yet', () => {
    render(<AquariumPage books={[read('a', '2026-01-04')]} goals={{ 2026: 30 }} />)
    expect(document.querySelector('[data-decor="chest"]')).toBeNull()
  })
})
