import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'
import type { ChoiceEvent } from '#/lib/creatures/choices'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const { FinishParty, HATCH_OPENS_MS } = await import('./FinishParty')
const { CreaturesProvider } = await import('./creatures/CreaturesContext')
const { useShelfPet } = await import('./creatures/useShelfPet')
const { OrderRow } = await import('./bookshop/BookshopCard')
const { deriveOrders } = await import('#/lib/bookshop/orders')
const { ORDER_TIP_FAST } = await import('#/lib/bookshop/numbers')
const { seriesEggId, seriesEggs } = await import('#/lib/creatures/seriesEggs')
const { ReadingTodayCard } = await import('./ReadingTodayCard')
const { WaitingCard } = await import('./WaitingCard')
const { freshSeriesEgg } = await import('./seriesEggSeen')

/**
 * Customer orders and series eggs in the app (T-0136 Done when 2): the shelf pet brings the order
 * note once and cheers when it is filled; the party names a filled order, a series egg's wobble,
 * and hatches the egg in the series party with one `hatch` event.
 */

const matchReduced = (reduce: boolean) => {
  window.matchMedia = ((query: string) => ({
    matches: reduce && query.includes('prefers-reduced-motion'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    onchange: null,
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia
}

const advance = (ms: number) => act(() => void vi.advanceTimersByTime(ms))
const card = () => document.querySelector('.finish-party')

const book = (id: string, over: Partial<Book> = {}): Book => ({ id, title: `Book ${id}`, authors: ['Someone'], color: '#333', status: 'want', addedAt: 0, ...over })

/** Read 0.09 of it a day for six days before orders start (29 Nov): 5 days left, so it is ordered on 29 Nov. */
const ordered = (over: Partial<Book> = {}) =>
  book('hobbit', {
    title: 'The Hobbit',
    status: 'reading',
    pages: 300,
    started: ['2026-11-23'],
    readingLog: Object.fromEntries(['23', '24', '25', '26', '27', '28'].map((d) => [`2026-11-${d}`, 0.09])),
    progress: 0.54,
    ...over,
  })
const finished = (b: Book, day: string): Book => ({ ...b, status: 'read', progress: 1, readCount: 1, finished: [day], readingLog: { ...b.readingLog, [day]: 0.46 } })

const welcome: ChoiceEvent = { id: 'w', at: new Date(2026, 10, 24, 9).getTime(), kind: 'hatch', egg: 'welcome', species: 'cat' }
const onShelf = { id: 's', at: new Date(2026, 10, 24, 10).getTime(), kind: 'shelf', key: 'shelf', pet: 'welcome' } as unknown as ChoiceEvent

function api(log: ChoiceEvent[], hatchEgg = vi.fn()) {
  return {
    choices: { log, hatch: () => {}, rename: () => {}, feed: () => {}, hatchEgg, record: () => {}, buy: () => false },
    seen: {},
    see: () => {},
    challenges: [],
    forceShiny: false,
    forceDuplicate: false,
  }
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 2, 12, 0))
  localStorage.clear()
  matchReduced(false)
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('the shelf pet and the order note', () => {
  function Probe({ books, log }: { books: Book[]; log: ChoiceEvent[] }) {
    const shows = useShelfPet(books, api(log))
    return (
      <p data-testid="pet" onClick={() => shows?.onCheered?.()}>
        {shows ? `note:${shows.note} cheer:${shows.cheer}` : 'none'}
      </p>
    )
  }
  const pet = () => screen.getByTestId('pet')

  it('brings the order note once (a hop while it holds the note), not again after a reload on the same device', () => {
    const view = render(<Probe books={[ordered()]} log={[welcome, onShelf]} />)
    expect(pet().textContent).toBe('note:true cheer:true')
    fireEvent.click(pet()) // the hop played
    view.unmount()
    render(<Probe books={[ordered()]} log={[welcome, onShelf]} />)
    expect(pet().textContent).toBe('note:true cheer:false')
  })

  it('cheers once when the order is filled, and holds no note after it', () => {
    // the note was brought on 29 Nov; filled yesterday, so no once-a-day finish cheer is due today
    const [open] = deriveOrders([ordered()], '2026-11-29')
    localStorage.setItem('hannas-reading-list:orders-brought', JSON.stringify([`${open.day}:${open.id}`]))
    const books = [finished(ordered(), '2026-12-01')]
    const view = render(<Probe books={books} log={[welcome, onShelf]} />)
    expect(pet().textContent).toBe('note:false cheer:true')
    fireEvent.click(pet())
    view.unmount()
    render(<Probe books={books} log={[welcome, onShelf]} />)
    expect(pet().textContent).toBe('note:false cheer:false')
  })
})

describe('the order row on the Bookshop card', () => {
  it('slides the pet in and glows once per order, and says who brought it; a reload does not replay it', () => {
    const [order] = deriveOrders([ordered()], '2026-12-02')
    const pip = { species: 'cat' as const, stage: 'baby' as const, shiny: false, name: 'Pip' }
    const view = render(<OrderRow order={order} today="2026-12-02" pet={pip} reduce={false} />)
    expect(document.querySelector('.bookshop-order.bring')).not.toBeNull()
    expect(screen.getByRole('status').textContent).toBe('Pip brought an order: The Hobbit.')
    expect(screen.getByRole('button', { name: 'Open The Hobbit' })).toBeTruthy()
    expect(document.querySelector('.order-second')!.textContent).toBe(`4 days left · +${ORDER_TIP_FAST} coins`)
    view.unmount()
    render(<OrderRow order={order} today="2026-12-02" pet={pip} reduce={false} />)
    expect(document.querySelector('.bookshop-order.bring')).toBeNull()
    expect(screen.getByRole('status').textContent).toBe('')
  })
})

describe('the party', () => {
  it('names the filled order in the earned line, first', () => {
    render(<FinishParty books={[finished(ordered(), '2026-12-01')]} log={[]} onDashboard selectedId={null} />)
    const line = card()!.querySelector('.party-line')!.textContent!
    expect(line.startsWith(`📦 Order filled! +${ORDER_TIP_FAST} coins`)).toBe(true)
  })

  /** A 3-book series started on 29 Nov (so it has a series egg): `read` books read, one a day. */
  const saga = (read: number): Book[] =>
    [1, 2, 3].map((n) => {
      const start = `2026-11-${28 + n}`.replace('2026-11-31', '2026-12-01')
      const end = ['2026-11-30', '2026-12-01', '2026-12-02'][n - 1]
      const b = book(`d${n}`, { title: `Dragon Saga ${n}`, series: 'Dragon Saga', seriesIndex: n, pages: 200, genres: ['Fantasy'] })
      if (n > read) return b
      // the earlier ones were rated already; the newest finish is today's party
      return { ...b, status: 'read' as const, readCount: 1, started: [start], finished: [end], readingLog: { [start]: 0.5, [end]: 0.5 }, ...(n < read && { ratingAsked: end }) }
    })

  it('"All caught up!" fans only the books that are out', () => {
    const books = saga(2).map((b) => (b.id === 'd3' ? { ...b, releaseDate: '2027-03-12' } : b))
    render(
      <CreaturesProvider value={api([welcome])}>
        <FinishParty books={books} log={[welcome]} onDashboard selectedId={null} />
      </CreaturesProvider>,
    )
    expect(card()!.textContent).toContain('All caught up!')
    expect(card()!.querySelectorAll('.party-fan-cover')).toHaveLength(2)
  })

  it("a middle book's party names the egg's wobble", () => {
    const books = saga(2)
    render(
      <CreaturesProvider value={api([welcome])}>
        <FinishParty books={books} log={[welcome]} onDashboard selectedId={null} />
      </CreaturesProvider>,
    )
    expect(card()!.textContent).toContain('🥚 Series egg wobbles (2 of 3)')
  })

  it('the last book hatches the series egg in the big party and writes one hatch event for it', () => {
    const hatchEgg = vi.fn()
    const books = saga(3)
    render(
      <CreaturesProvider value={api([welcome], hatchEgg)}>
        <FinishParty books={books} log={[welcome]} onDashboard selectedId={null} />
      </CreaturesProvider>,
    )
    expect(card()!.classList.contains('hatching')).toBe(true)
    expect(card()!.textContent).toContain('Series finished!')
    // the creature isn't given away before it pops up (T-0136 review)
    expect(card()!.textContent).not.toContain('🐣')
    expect(hatchEgg).not.toHaveBeenCalled()
    advance(HATCH_OPENS_MS + 10)
    expect(card()!.querySelector('.hatch-part')!.textContent).toMatch(/🐣 (It's an? |A shiny |Another )/)
    expect(hatchEgg).toHaveBeenCalledTimes(1)
    // the creature is saved in the hatch event, like the welcome egg's
    const species = seriesEggs(books, '2026-12-02')[0].species
    expect(hatchEgg).toHaveBeenCalledWith(seriesEggId('d1'), species)
    // ending it afterwards writes no second hatch
    act(() => void window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })))
    expect(card()).toBeNull()
    expect(hatchEgg).toHaveBeenCalledTimes(1)
  })

  it('ending the party early still hatches it, once', () => {
    const hatchEgg = vi.fn()
    render(
      <CreaturesProvider value={api([welcome], hatchEgg)}>
        <FinishParty books={saga(3)} log={[welcome]} onDashboard selectedId={null} />
      </CreaturesProvider>,
    )
    act(() => void window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })))
    advance(HATCH_OPENS_MS + 10)
    expect(hatchEgg).toHaveBeenCalledTimes(1)
  })
})

describe('on the dashboard (T-0136 review)', () => {
  it('Reading today shows the order as one line whose title opens the book', () => {
    const onShowBook = vi.fn()
    render(<ReadingTodayCard books={[ordered()]} onShowBook={onShowBook} onUpdate={() => {}} />)
    const row = document.querySelector('.bookshop-order.one-line')!
    expect(row.textContent).toContain('📦 Order: The Hobbit · 4 days left · +60 coins')
    fireEvent.click(row.querySelector('.order-title')!)
    expect(onShowBook).toHaveBeenCalledWith('hobbit')
  })

  it('Waiting for you shows a new series egg for 3 days, until Nice puts it away', () => {
    const egg = { id: 'm:segg-x', label: 'Dragon Saga', day: '2026-11-30' } as Parameters<typeof freshSeriesEgg>[0][number]
    expect(freshSeriesEgg([egg], '2026-12-02', [])?.label).toBe('Dragon Saga')
    expect(freshSeriesEgg([egg], '2026-12-03', [])).toBeNull()
    expect(freshSeriesEgg([egg], '2026-12-01', ['m:segg-x'])).toBeNull()
    const onDismiss = vi.fn()
    render(<WaitingCard toRate={[]} questions={[]} onUpdate={() => {}} onShowBook={() => {}} seriesEgg={{ label: 'Dragon Saga', onDismiss }} />)
    expect(screen.getByText('New series egg: Dragon Saga')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Nice: new series egg for Dragon Saga' }))
    expect(onDismiss).toHaveBeenCalled()
  })
})
