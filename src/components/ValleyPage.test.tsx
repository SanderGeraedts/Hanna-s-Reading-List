import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'
import { forgetValley, keptYear } from '#/lib/valley'
import { CreaturesProvider } from './creatures/CreaturesContext'
import { ValleyPage } from './ValleyPage'

const TODAY = '2026-12-17'
const book = (id: string, extra: Partial<Book> = {}): Book => ({ id, title: `Book ${id}`, authors: ['A'], color: '#cc4466', status: 'want', addedAt: new Date(2024, 4, 10).getTime(), ...extra })
const read = (id: string, day: string) => book(id, { status: 'read', finished: [day] })
const BOOKS = [read('a', '2025-03-01'), read('b', '2026-02-01'), read('c', '2026-04-01'), read('d', '2026-05-01')]

const choices = (log: unknown[]) => ({
  choices: { log, hatch: () => {}, rename: () => {}, feed: () => {}, hatchEgg: () => {}, record: vi.fn(), buy: () => false },
  seen: {},
  see: () => {},
  challenges: [],
  forceShiny: false,
  forceDuplicate: false,
})
const at = new Date('2026-12-01T09:00:00Z').getTime()
const HATCHED = [{ id: 'h1', at, kind: 'hatch', egg: 'welcome', species: 'red-fox' }]

const wrap = (log: unknown[], ui: ReactNode) => <CreaturesProvider value={choices(log) as never}>{ui}</CreaturesProvider>

const props = () => ({ onOpen: vi.fn(), onVisit: vi.fn(), onDen: vi.fn() })

beforeEach(() => {
  localStorage.clear()
  forgetValley()
})
afterEach(cleanup)

describe('the 🏞️ Valley page (T-0231)', () => {
  it('shows this year with the pond, village, garden, den and Choice tree as buttons', () => {
    render(wrap([], <ValleyPage books={BOOKS} today={TODAY} goals={{}} {...props()} />))
    expect(screen.getByRole('heading', { name: '🏞️ Valley' })).toBeTruthy()
    expect(screen.getByText('2026')).toBeTruthy()
    for (const name of [/^Pond, 2026, 3 fish$/, /^Village, 2026/, /^Valley garden, 2026, 3 plants$/, /^Creature den/, 'Choice tree'] as const) {
      expect(screen.getByRole('button', { name })).toBeTruthy()
    }
  })

  it('each part opens what it showed before, in the year she is looking at', () => {
    const p = props()
    render(wrap([], <ValleyPage books={BOOKS} today={TODAY} goals={{}} {...p} />))
    fireEvent.click(screen.getByRole('button', { name: /^Pond/ }))
    fireEvent.click(screen.getByRole('button', { name: /^Village/ }))
    fireEvent.click(screen.getByRole('button', { name: /^Valley garden/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Choice tree' }))
    expect(p.onOpen.mock.calls.map((c) => c[0])).toEqual(['aquarium', 'village', 'garden', 'tree'])
    expect(keptYear()).toBe(2026)
  })

  it('the year switch changes the pond, garden and village together, stops at both ends, and is kept', () => {
    render(wrap([], <ValleyPage books={BOOKS} today={TODAY} goals={{}} {...props()} />))
    const later = screen.getByRole('button', { name: 'Later year' }) as HTMLButtonElement
    const earlier = screen.getByRole('button', { name: 'Earlier year' }) as HTMLButtonElement
    expect(later.disabled).toBe(true)
    fireEvent.click(earlier)
    expect(screen.getByText('2025')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Pond, 2025, 1 fish' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Valley garden, 2025, 1 plant' })).toBeTruthy()
    expect(screen.getByRole('group', { name: 'Valley of 2025' })).toBeTruthy()
    expect(earlier.disabled).toBe(true)
    expect(keptYear()).toBe(2025)
    // back in the valley later, it opens on that year
    cleanup()
    render(wrap([], <ValleyPage books={BOOKS} today={TODAY} goals={{}} {...props()} />))
    expect(screen.getByRole('button', { name: 'Pond, 2025, 1 fish' })).toBeTruthy()
  })

  it('a year with nothing shows an empty pond and bare soil', () => {
    render(wrap([], <ValleyPage books={[book('x')]} today={TODAY} goals={{}} {...props()} />))
    expect(screen.getByRole('button', { name: 'Pond, 2026, nothing yet' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Valley garden, 2026, bare soil' })).toBeTruthy()
    expect(screen.getByText('Nothing yet in 2026')).toBeTruthy()
  })

  it('without creatures the den invites her to hatch the first one, and a tap opens the first hatch', () => {
    const p = props()
    render(wrap([], <ValleyPage books={BOOKS} today={TODAY} goals={{}} {...p} />))
    expect(screen.getByText('Hatch your first creature')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Creature den, hatch your first creature' }))
    expect(p.onDen).toHaveBeenCalledWith('hatch')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('a tap on the den opens the full Creatures page, with no sheet in between (Hanna, 17 Dec 2026)', () => {
    const p = props()
    render(wrap(HATCHED, <ValleyPage books={BOOKS} today={TODAY} goals={{}} {...p} />))
    const den = screen.getByRole('button', { name: 'Creature den, open your creatures' })
    fireEvent.click(den)
    expect(p.onDen).toHaveBeenCalledWith('creatures')
    expect(screen.queryByRole('dialog')).toBeNull()
    fireEvent.keyDown(den, { key: 'Enter' })
    expect(p.onDen).toHaveBeenCalledTimes(2)
  })

  it('her creature walks the valley, is a button, and a tap visits it', () => {
    const p = props()
    render(wrap(HATCHED, <ValleyPage books={BOOKS} today={TODAY} goals={{}} {...p} />))
    const pet = screen.getByRole('button', { name: /^Creature: .*, tap to visit$/ })
    expect(document.querySelector('.valley-pet')?.classList.contains('still')).toBe(false)
    fireEvent.click(pet)
    expect(p.onVisit).toHaveBeenCalledTimes(1)
  })

  it('with reduced motion the creatures and fish stand still', () => {
    const real = window.matchMedia
    window.matchMedia = ((q: string) => ({ matches: q.includes('reduce'), media: q, addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {} })) as never
    try {
      render(wrap(HATCHED, <ValleyPage books={BOOKS} today={TODAY} goals={{}} {...props()} />))
      expect(document.querySelector('.valley-pet')?.classList.contains('still')).toBe(true)
      for (const f of document.querySelectorAll('.valley-fish')) expect(f.classList.contains('still')).toBe(true)
    } finally {
      window.matchMedia = real
    }
  })
})
