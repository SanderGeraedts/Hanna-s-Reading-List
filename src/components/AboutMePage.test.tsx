import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import type { Book } from '#/lib/library'
import type { SlowBooks } from '#/lib/slowBooksStore'
import { seriesGroups } from '#/lib/series'
import { AboutMePage } from './AboutMePage'
import { BookPanel } from './BookPanel'
import { peekWantedTab } from './bookPanelTab'
import { ReadingTodayCard } from './ReadingTodayCard'

/** 🪞 About me on the page, the hint in the book panel, the question in Reading today (T-0294). */

const DAY = 86_400_000
const add = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10)
let n = 0
const book = (over: Partial<Book> = {}): Book => ({ id: `b${n++}`, title: `Book ${n}`, authors: [`Author ${n}`], color: '#123456', status: 'want', addedAt: 1, ...over })
const read = (pages: number, pace: number, over: Partial<Book> = {}, end = '2026-06-30') => book({ status: 'read', readCount: 1, pages, started: [add(end, 1 - pages / pace)], finished: [end], ...over })
const many = (k: number, make: () => Book) => Array.from({ length: k }, make)
const normal = () => [...many(8, () => read(600, 20, { rating: 4.5 })), ...many(7, () => read(300, 60, { genres: ['Mystery'] })), ...many(8, () => read(300, 30, { rating: 4 }, '2025-06-30'))]

const page = (books: Book[], slow?: SlowBooks) => {
  const on = { show: vi.fn(), here: vi.fn(), update: vi.fn(), settings: vi.fn() }
  render(<AboutMePage books={books} groups={seriesGroups(books)} slow={slow} onShowBook={on.show} onOpenHere={on.here} onUpdate={on.update} onSettings={on.settings} />)
  return on
}
const text = () => document.body.textContent!

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-31T12:00:00') })
  localStorage.clear()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('the page', () => {
  it('says which books are slow and fast, and compares the years', () => {
    const on = page(normal())
    expect(text()).toContain('From 23 finished books. Sleep reads are left out.')
    expect(text()).toContain('You take your time with long books, and mysteries fly by.')
    expect(screen.getAllByRole('heading').map((h) => h.textContent)).toEqual(expect.arrayContaining(['About me', 'Books you take slowly', 'Books that fly by', 'This year next to last year']))
    expect(screen.getByText('Long books, 450 or more pages, from 8 books: 20 pages a day')).toBeTruthy()
    expect(text()).toContain('Nice to have one of these ready after a long book.')
    expect(text()).toContain('Up to 31 December in both years: 15 books in 2026, 8 in 2025')
    const slow = screen.getByRole('region', { name: 'Books you take slowly' })
    const covers = within(slow).getAllByRole('button', { name: /^Open / })
    expect(covers).toHaveLength(4)
    fireEvent.click(covers[0])
    expect(on.show).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole('button', { name: 'Change this in Settings' }))
    expect(on.settings).toHaveBeenCalled()
  })
  it('with 11 books only gets to know her; with 12 the page is there', () => {
    const shelf = [...many(6, () => read(600, 10)), ...many(6, () => read(300, 30))]
    page(shelf.slice(1))
    expect(text()).toContain('You have 11.')
    expect(screen.getByRole('progressbar', { name: 'Books so far' }).getAttribute('aria-valuenow')).toBe('11')
    expect(screen.queryByText('Books you take slowly')).toBeNull()
    cleanup()
    page(shelf)
    expect(screen.queryByText('Getting to know you as a reader')).toBeNull()
    expect(screen.getByText('Books you take slowly')).toBeTruthy()
    expect(text()).toContain('Up to 31 December: 0 in 2025 · 12 in 2026')
  })
  it('lists what is missing: ten first, a tap opens the book, a filled in book leaves', () => {
    const shelf = [...many(5, () => read(300, 30)), ...many(12, () => read(300, 30, { started: undefined }))]
    const on = page(shelf)
    expect(text()).toContain('You finished 17 books. 5 can be used and 12 are missing something.')
    const card = screen.getByRole('region', { name: '12 books missing something' })
    expect(within(card).getAllByRole('listitem')).toHaveLength(10)
    fireEvent.click(within(card).getByRole('button', { name: 'Show all 12' }))
    expect(within(card).getAllByRole('listitem')).toHaveLength(12)
    fireEvent.click(within(card).getAllByRole('button', { name: /No start date/ })[0])
    expect(on.here).toHaveBeenCalledTimes(1)
    expect(on.show).not.toHaveBeenCalled()
    expect(peekWantedTab()).toBe('reading')
    cleanup()
    page(shelf.map((b) => (b.id === on.here.mock.calls[0][0] ? { ...b, started: ['2026-06-01'] } : b)))
    expect(text()).toContain('6 can be used and 11 are missing something.')
  })
  it('the 12th book: the list stays where it is, and the focus goes back to it when the panel closes', () => {
    const shelf = [...many(11, () => read(300, 30)), read(300, 30, { started: undefined }), read(300, 30, { pages: undefined })]
    const at = (books: Book[], panelOpen: boolean) => <AboutMePage books={books} groups={seriesGroups(books)} slow={undefined} onShowBook={vi.fn()} onOpenHere={vi.fn()} onUpdate={vi.fn()} panelOpen={panelOpen} onSettings={vi.fn()} />
    const { rerender } = render(at(shelf, false))
    fireEvent.click(screen.getByRole('button', { name: /No page count/ }))
    expect(peekWantedTab()).toBe('more')
    fireEvent.click(screen.getByRole('button', { name: /No start date/ }))
    const filled = shelf.map((b) => (b.id === shelf[11].id ? { ...b, started: ['2026-06-01'] } : b))
    rerender(at(filled, true))
    expect(screen.queryByText('Getting to know you as a reader')).toBeNull()
    expect(screen.getByRole('heading', { name: '1 book missing something' })).toBeTruthy()
    rerender(at(filled, false))
    expect(document.activeElement).toBe(document.querySelector('.about-missing'))
  })
  it('suggests the first day in her calendar; nothing is saved until she says yes, and Undo takes it back', () => {
    const start = read(300, 30, { title: 'Circe', started: undefined, finished: ['2026-11-20'], progress: 1, readingLog: { '2026-11-08': 0.2, '2026-11-20': 0.3 } })
    const saved = vi.fn()
    function Shelf() {
      const [books, setBooks] = useState([start])
      const update = (id: string, patch: (b: Book) => Partial<Book>) => {
        saved()
        setBooks((all) => all.map((b) => (b.id === id ? { ...b, ...patch(b) } : b)))
      }
      return <AboutMePage books={books} groups={seriesGroups(books)} slow={undefined} onShowBook={vi.fn()} onOpenHere={vi.fn()} onUpdate={update} onSettings={vi.fn()} />
    }
    const clock = vi.spyOn(Event.prototype, 'timeStamp', 'get').mockReturnValue(1000)
    render(<Shelf />)
    expect(text()).toContain('First in your calendar on 8 November 2026, with 50% already read, so you began earlier')
    expect(saved).not.toHaveBeenCalled()
    const use = screen.getByRole('button', { name: 'Use as start date of Circe: 8 November 2026' })
    // a double tap is one yes, not a yes and an Undo
    fireEvent.click(use)
    fireEvent.click(use)
    expect(saved).toHaveBeenCalledTimes(1)
    expect(text()).toContain('You have 1.')
    expect(screen.getByRole('status').textContent).toContain('Circe: started on 8 November 2026.')
    // the row stays in its place, and the same button is now Undo
    expect(screen.getByRole('button', { name: 'Undo the start date of Circe' })).toBe(use)
    expect(text()).toContain('Started on 8 November 2026')
    clock.mockReturnValue(5000)
    fireEvent.click(use)
    expect(text()).toContain('You have none yet.')
    expect(screen.getByRole('button', { name: /^Use as start date of Circe/ })).toBeTruthy()
    clock.mockRestore()
  })
  it('a folded list stays open after a yes and an Undo', () => {
    const last = read(300, 30, { started: undefined, finished: ['2026-11-20'], progress: 1, readingLog: { '2026-11-08': 0.2 } })
    const all = [...normal(), last]
    const at = (books: Book[]) => <AboutMePage books={books} groups={seriesGroups(books)} slow={undefined} onShowBook={vi.fn()} onOpenHere={vi.fn()} onUpdate={vi.fn()} onSettings={vi.fn()} />
    const clock = vi.spyOn(Event.prototype, 'timeStamp', 'get').mockReturnValue(1000)
    const { rerender } = render(at(all))
    const open = () => document.querySelector<HTMLDetailsElement>('.about-fold')!.open
    fireEvent.click(screen.getByRole('button', { name: /^Use as start date/ }))
    rerender(at([...normal(), { ...last, started: ['2026-11-08'] }]))
    expect(screen.getByText('Nothing is missing any more')).toBeTruthy()
    expect(open()).toBe(true)
    clock.mockReturnValue(5000)
    fireEvent.click(screen.getByRole('button', { name: /^Undo the start date/ }))
    rerender(at(all))
    expect(open()).toBe(true)
    clock.mockRestore()
  })
  it('with enough books the list is folded; with nothing missing it is not there', () => {
    page([...normal(), read(300, 30, { pages: undefined })])
    expect(screen.getByText('1 book missing something').closest('details')!.open).toBe(false)
    cleanup()
    page(normal())
    expect(text()).not.toContain('missing something')
  })
  it('an empty shelf', () => {
    page([])
    expect(text()).toContain('You have none yet.')
  })
  it('few books with a start day, but two full years: the years show', () => {
    page([...many(8, () => read(300, 30, { started: undefined })), ...many(8, () => read(300, 30, { started: undefined }, '2025-06-30'))])
    expect(text()).toContain('Getting to know you as a reader')
    expect(text()).toContain('Book length: about the same')
    expect(text()).not.toContain('once both years')
  })
  it('on 1 January the last two whole years stand next to each other, named', () => {
    vi.setSystemTime(new Date('2027-01-01T09:00:00'))
    page(normal())
    expect(screen.getByRole('heading', { name: '2026 next to 2025' })).toBeTruthy()
    expect(text()).toContain('Both whole years: 15 books in 2026, 8 in 2025')
    expect(text()).toContain('2027 next to 2026 comes here by itself, once both have 8 finished books up to the same day.')
    expect(text()).not.toContain('This year next to last year')
  })
  it('on 1 January without two full years it does not say she read nothing last year', () => {
    vi.setSystemTime(new Date('2027-01-01T09:00:00'))
    page(normal().slice(0, 15))
    expect(text()).toContain('This shows up once both years have 8 finished books up to the same day.')
    expect(text()).toContain('Up to 1 January: 0 in 2026 · 0 in 2027')
  })
  it('the foot follows the switches', () => {
    page([], { h: 0, q: 0, u: 1 })
    expect(text()).toContain('Hints and questions are off.')
    cleanup()
    page([], { h: 0, u: 1 })
    expect(text()).toContain('You get a small question when a book lies still.')
  })
})

describe('the hint in the book panel', () => {
  const panel = (b: Book, shelf: Book[], hint = true) => {
    const onAbout = vi.fn()
    const nothing = () => {}
    render(
      <BookPanel book={b} onFace={nothing} onStatus={nothing} onProgress={nothing} onUpdate={nothing} genreOptions={[]} onChangeCover={nothing} shelf={[b, ...shelf]} onMerge={nothing} onRemove={nothing} onClose={nothing}
        {...(hint && { slowHint: { groups: seriesGroups([b, ...shelf]), onAbout } })}
      />,
    )
    return onAbout
  }
  it('stands under Status for a long book, and leads to About me', () => {
    const onAbout = panel(book({ pages: 700 }), normal())
    expect(screen.getByText('One to take slowly')).toBeTruthy()
    expect(text()).toContain('this one maybe 5 weeks. You often love them, with 4½ stars on average.')
    fireEvent.click(screen.getByRole('button', { name: 'See About me' }))
    expect(onAbout).toHaveBeenCalled()
  })
  it('not when she turned it off, not for another kind, not once she reads it', () => {
    panel(book({ pages: 700 }), normal(), false)
    panel(book({ pages: 300 }), normal())
    panel(book({ pages: 700, status: 'reading' }), normal())
    expect(screen.queryByText('One to take slowly')).toBeNull()
  })
})

describe('the question in Reading today', () => {
  const still = (id: string, over: Partial<Book> = {}) => book({ id, title: id, status: 'reading', pages: 400, progress: 0.3, started: ['2026-12-01'], readingLog: { '2026-12-05': 0.3 }, ...over })
  const other = () => book({ id: 'other', title: 'Other', status: 'reading', pages: 300, progress: 0.1, started: ['2026-12-01'], readingLog: { '2026-12-30': 0.1 } })
  let shelf: Book[] = []
  function Card({ first, ask = true }: { first: Book[]; ask?: boolean }) {
    const [books, setBooks] = useState(first)
    shelf = books
    return <ReadingTodayCard books={books} onShowBook={() => {}} onUpdate={(id, p) => setBooks((all) => all.map((b) => (b.id === id ? { ...b, ...(typeof p === 'function' ? p(b) : p) } : b)))} askStill={ask} />
  }
  const asked = () => screen.queryByRole('group', { name: / is lying still$/ })
  const get = (id: string) => shelf.find((b) => b.id === id)!
  const titles = () => [...document.querySelectorAll('.reading-row strong:first-child')].map((e) => e.textContent).filter((t) => t !== 'Still in the mood for this one?')

  it('stands under the book itself, on top, without a word about days', () => {
    render(<Card first={[other(), still('Winter')]} />)
    expect(asked()!.closest('li')!.textContent).toContain('Winter')
    expect(titles()).toEqual(['Winter', 'Other'])
    expect(asked()!.textContent).toBe('Still in the mood for this one?Putting it aside for a while is fine. Your place is kept.Keep it herePause it')
  })
  it('Pause it: paused with the progress kept, said, and the focus on its title', () => {
    render(<Card first={[other(), still('Winter'), still('Summer', { readingLog: { '2026-12-06': 0.1 } })]} />)
    fireEvent.click(screen.getByRole('button', { name: 'Pause it' }))
    expect(get('Winter')).toMatchObject({ status: 'paused', progress: 0.3, stillAsked: '2026-12-01' })
    expect(screen.getByText('Paused').getAttribute('role')).toBe('status')
    // "Paused: Winter" stands right below: only one of the two is seen
    expect(screen.getByText('Paused').className).toBe('visually-hidden')
    expect(document.activeElement?.textContent).toBe('Winter')
    // one at a time: the next one waits for another visit
    expect(asked()).toBeNull()
    cleanup()
    render(<Card first={shelf} />)
    expect(asked()!.getAttribute('aria-label')).toBe('Summer is lying still')
  })
  it('Keep it here only closes it, for good', () => {
    render(<Card first={[other(), still('Winter')]} />)
    fireEvent.click(screen.getByRole('button', { name: 'Keep it here' }))
    expect(get('Winter')).toMatchObject({ status: 'reading', stillAsked: '2026-12-01' })
    expect(screen.getByText('It stays on Reading.').className).not.toContain('visually-hidden')
    expect(titles()).toEqual(['Winter', 'Other'])
    cleanup()
    render(<Card first={shelf} />)
    expect(asked()).toBeNull()
  })
  it('reading on is an answer too, here or elsewhere', () => {
    render(<Card first={[other(), still('Winter')]} />)
    fireEvent.click(screen.getByRole('button', { name: 'Winter: 10 pages on' }))
    expect(asked()).toBeNull()
    expect(get('Winter').stillAsked).toBe('2026-12-01')
    expect(titles()).toEqual(['Winter', 'Other'])
    cleanup()
    // progress in the book panel after the question was shown; still again 10 days later
    render(<Card first={[other(), still('Winter')]} />)
    expect(asked()).toBeTruthy()
    cleanup()
    render(<Card first={[other(), still('Winter', { readingLog: { '2026-12-05': 0.3, '2026-12-15': 0.1 } })]} />)
    expect(asked()).toBeNull()
  })
  it('not with the switch off, and it works in a browser that refuses storage', () => {
    render(<Card first={[other(), still('Winter')]} ask={false} />)
    expect(asked()).toBeNull()
    cleanup()
    const real = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')!
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get: () => { throw new Error('refused') } })
    try {
      render(<Card first={[other(), still('Winter')]} />)
      expect(asked()).toBeTruthy()
    } finally {
      Object.defineProperty(globalThis, 'localStorage', real)
    }
  })
})
