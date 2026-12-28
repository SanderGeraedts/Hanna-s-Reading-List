import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'
import { PHONE_QUERY } from '#/lib/phoneLayout'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }), loadGoals: async () => null, saveGoal: async () => null }))

const { SomedayCorner, TidySomeday, LetGoCloud, DreamSky } = await import('./SomedayDreams')
const { dreamOfWeek, dreamShelf, readDreams, readTidy } = await import('#/lib/somedayDreams')
const { PileCard } = await import('./DashboardExtras')

const at = (day: string) => new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), 12).getTime()
const book = (id: string, extra: Partial<Book> = {}): Book => ({ id, title: `Title ${id}`, authors: ['Ann Writer'], color: '#888888', status: 'want', addedAt: at('2025-03-01'), ...extra })
const someday = (n: number) => Array.from({ length: n }, (_, i) => book(`s${String(i).padStart(2, '0')}`, { addedAt: at(`2025-01-${String(i + 1).padStart(2, '0')}`) }))
const gone = (id: string, extra: Partial<Book> = {}) => book(id, { someday: { since: '2026-12-01', letGo: true }, ...extra })

beforeEach(() => localStorage.clear())
afterEach(cleanup)

describe('Tidy Someday (T-0192)', () => {
  it('shows one cover at a time, 1 of 10, and Keep / Let go / To my pile each go to the next', () => {
    const books = someday(12)
    const onKeep = vi.fn()
    const onLetGo = vi.fn()
    const onPile = vi.fn()
    render(<TidySomeday shelf={books} books={books} onKeep={onKeep} onLetGo={onLetGo} onPile={onPile} onClose={() => {}} />)
    expect(screen.getByText('1 of 10')).toBeTruthy()
    expect(document.querySelector('.tidy-title strong')!.textContent).toBe('Title s00')
    fireEvent.click(screen.getByRole('button', { name: 'Keep' }))
    expect(onKeep).toHaveBeenCalledWith(books[0])
    expect(screen.getByText('2 of 10')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '☁️ Let go' }))
    expect(onLetGo).toHaveBeenCalledWith(books[1])
    fireEvent.click(screen.getByRole('button', { name: '📚 To my pile' }))
    expect(onPile).toHaveBeenCalledWith(books[2])
    expect(document.querySelector('.tidy-title strong')!.textContent).toBe('Title s03')
  })

  it('stop any time: it carries on where she left off', () => {
    const books = someday(12)
    const onClose = vi.fn()
    render(<TidySomeday shelf={books} books={books} onKeep={() => {}} onLetGo={() => {}} onPile={() => {}} onClose={onClose} />)
    fireEvent.click(screen.getByRole('button', { name: 'Keep' }))
    fireEvent.click(screen.getByRole('button', { name: 'Keep' }))
    fireEvent.click(screen.getByRole('button', { name: 'Stop for now' }))
    expect(onClose).toHaveBeenCalled()
    cleanup()
    render(<TidySomeday shelf={books} books={books} onKeep={() => {}} onLetGo={() => {}} onPile={() => {}} onClose={() => {}} />)
    expect(document.querySelector('.tidy-title strong')!.textContent).toBe('Title s02')
    expect(readTidy().left).toHaveLength(8)
  })

  it('after 10 says all done and offers another 10', () => {
    const books = someday(12)
    render(<TidySomeday shelf={books} books={books} onKeep={() => {}} onLetGo={() => {}} onPile={() => {}} onClose={() => {}} />)
    for (let i = 0; i < 10; i++) fireEvent.click(screen.getByRole('button', { name: 'Keep' }))
    expect(screen.getByText('All done: 10 tidied ✨')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Another 10' }))
    expect(document.querySelector('.tidy-title strong')!.textContent).toBe('Title s10')
  })
})

describe('the Let go cloud (T-0192)', () => {
  const cloud = Array.from({ length: 13 }, (_, i) => gone(`g${String(i).padStart(2, '0')}`))

  it('10 at a time with Show more, and a search box', () => {
    render(<LetGoCloud cloud={cloud} books={cloud} onBack={() => {}} onPile={() => {}} onOpen={() => {}} onClose={() => {}} />)
    expect(screen.getAllByRole('button', { name: /back to Someday$/ })).toHaveLength(10)
    fireEvent.click(screen.getByRole('button', { name: 'Show more (3 more)' }))
    expect(screen.getAllByRole('button', { name: /back to Someday$/ })).toHaveLength(13)
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search the let go books' }), { target: { value: 'g12' } })
    expect(screen.getAllByRole('button', { name: /back to Someday$/ })).toHaveLength(1)
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'nope' } })
    expect(screen.getByText('No let go book matches “nope”.')).toBeTruthy()
  })

  it('each line goes Back to Someday or To my pile', () => {
    const onBack = vi.fn()
    const onPile = vi.fn()
    render(<LetGoCloud cloud={cloud.slice(0, 2)} books={cloud} onBack={onBack} onPile={onPile} onOpen={() => {}} onClose={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: 'Move Title g00 back to Someday' }))
    expect(onBack).toHaveBeenCalledWith(cloud[0])
    fireEvent.click(screen.getByRole('button', { name: 'Move Title g01 to my pile' }))
    expect(onPile).toHaveBeenCalledWith(cloud[1])
  })
})

describe('the dream sky (T-0192)', () => {
  it('a first tap names the star and when the dream came true, a second opens the book', () => {
    const b = book('x', { title: 'Star Book' })
    const onShowBook = vi.fn()
    render(<DreamSky stars={[{ book: b, kind: 'gold', day: '2026-12-09' }]} onShowBook={onShowBook} />)
    const star = screen.getByRole('button', { name: /Star Book/ })
    expect(star.className).toContain('gold')
    fireEvent.click(star)
    expect(onShowBook).not.toHaveBeenCalled()
    expect(screen.getByRole('status').textContent).toContain('9 December 2026')
    fireEvent.click(screen.getByRole('button', { name: /tap again to open the book/ }))
    expect(onShowBook).toHaveBeenCalledWith('x')
  })
})

describe('the Someday corner (T-0192)', () => {
  it('shows the cloud count, the count line and this week’s dream; one swap a week', () => {
    const books = [...someday(5), gone('g1'), gone('g2')]
    render(<SomedayCorner books={books} onUpdate={() => {}} onShowBook={() => {}} today="2026-12-10" />)
    expect(screen.getByRole('button', { name: 'Let go cloud: 2 books' })).toBeTruthy()
    expect(screen.getByText('5 dreams on Someday · 0 came true this year')).toBeTruthy()
    const dream = dreamOfWeek(books, '2026-12-07')!
    expect(screen.getByText("This week's dream")).toBeTruthy()
    expect(screen.getByRole('button', { name: `Open ${dream.title}` })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Dream of another' }))
    expect(readDreams().swaps['2026-12-07']).toBe(dream.id)
    expect(screen.queryByRole('button', { name: `Open ${dream.title}` })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Dream of another' })).toBeNull()
  })

  it('Let go in Tidy saves the let-go patch; the cloud opens with its books', () => {
    const books = [...someday(3), gone('g1')]
    const onUpdate = vi.fn()
    render(<SomedayCorner books={books} onUpdate={onUpdate} onShowBook={() => {}} today="2026-12-10" />)
    fireEvent.click(screen.getByRole('button', { name: /Tidy Someday/ }))
    fireEvent.click(screen.getByRole('button', { name: '☁️ Let go' }))
    expect(onUpdate).toHaveBeenCalledWith('s00', { someday: { since: '2026-12-10', letGo: true } })
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    fireEvent.click(screen.getByRole('button', { name: 'Let go cloud: 1 book' }))
    fireEvent.click(screen.getByRole('button', { name: 'Move Title g1 back to Someday' }))
    expect(onUpdate).toHaveBeenLastCalledWith('g1', { someday: { since: '2026-12-01' } })
  })

  it('a dream started this week: "A dream came true ✨" once, and a gold star', () => {
    const shelf = someday(6)
    const dream = dreamOfWeek(shelf, '2026-12-07')!
    const books = shelf.map((b) => (b.id === dream.id ? { ...b, status: 'reading' as const, started: ['2026-12-09'] } : b))
    render(<SomedayCorner books={books} onUpdate={() => {}} onShowBook={() => {}} today="2026-12-10" />)
    expect(document.querySelector('.dream-true')!.textContent).toContain('A dream came true ✨')
    expect(screen.getByRole('button', { name: new RegExp(`^${dream.title}, a dream of the week`) }).className).toContain('gold')
    expect(screen.getByText('5 dreams on Someday · 1 came true this year')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Lovely' }))
    expect(readDreams().seen).toEqual([dream.id])
    expect(screen.queryByRole('button', { name: 'Lovely' })).toBeNull()
  })
})

describe('the Someday corner on a phone (T-0269)', () => {
  const real = window.matchMedia
  const screenWidth = (narrow: boolean) => {
    window.matchMedia = ((q: string) => ({ matches: narrow && q === PHONE_QUERY, media: q, onchange: null, addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false })) as typeof window.matchMedia
  }
  afterEach(() => {
    window.matchMedia = real
  })
  const corner = () => render(<SomedayCorner books={someday(3)} onUpdate={() => {}} onShowBook={() => {}} today="2026-12-10" />)

  it('starts folded on a narrow screen', () => {
    screenWidth(true)
    corner()
    expect(screen.getByRole('button', { name: 'Show the dream sky' }).getAttribute('aria-expanded')).toBe('false')
  })

  it('starts open on a wide screen', () => {
    screenWidth(false)
    corner()
    expect(screen.getByRole('button', { name: 'Fold the dream sky away' }).getAttribute('aria-expanded')).toBe('true')
  })

  it('her remembered choice wins over the screen width', () => {
    screenWidth(true)
    localStorage.setItem('hannas-reading-list:someday-sky-folded', '0')
    corner()
    expect(screen.getByRole('button', { name: 'Fold the dream sky away' })).toBeTruthy()
  })
})

describe('the dashboard’s dream line (T-0192)', () => {
  it('"☁️ This week’s dream: <title>", a tap goes to the Someday bookcase', () => {
    const books = someday(4)
    const onOpenSomeday = vi.fn()
    render(<PileCard books={books} onOpenSomeday={onOpenSomeday} />)
    const dream = dreamOfWeek(books, '2026-12-07')
    // the dashboard uses today's week; on any day there is one from these four
    expect(dreamShelf(books)).toHaveLength(4)
    const line = screen.getByRole('button', { name: /This week’s dream: Title s0/ })
    fireEvent.click(line)
    expect(onOpenSomeday).toHaveBeenCalled()
    expect(dream).toBeTruthy()
  })
})
