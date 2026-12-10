import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useState } from 'react'
import type { Book } from '#/lib/library'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const { useSomedayWaiting, PileBalance } = await import('./Someday')
const { MINI_KEY } = await import('#/lib/miniTournament')

const at = (day: string) => new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), 12).getTime()
const book = (id: string, extra: Partial<Book> = {}): Book => ({
  id,
  title: `Title ${id}`,
  authors: ['Someone'],
  color: '#888888',
  status: 'want',
  addedAt: at('2026-05-01'),
  ...extra,
})

const TODAY = '2026-12-20'

/** a small dashboard: the books in state, Waiting for you's Someday part, and every patch */
function Host({ start, patches }: { start: Book[]; patches: Array<[string, Partial<Book>]> }) {
  const [books, setBooks] = useState(start)
  const update = (id: string, patch: Partial<Book>) => {
    patches.push([id, patch])
    setBooks((all) => all.map((b) => (b.id === id ? { ...b, ...patch } : b)))
  }
  const { node } = useSomedayWaiting(books, update, () => {}, TODAY)
  return <div>{node ?? <p>Nothing waiting.</p>}</div>
}

beforeEach(() => localStorage.clear())
afterEach(cleanup)

describe('Waiting for you: the Someday shelf (D-0133)', () => {
  it('asks "Still want it?" about a Storytel save after 2 weeks: Yes puts it on the pile', () => {
    const patches: Array<[string, Partial<Book>]> = []
    render(<Host start={[book('save', { addedAt: at('2026-12-03'), storytelId: 's', someday: { since: '2026-12-03', storytel: true } })]} patches={patches} />)
    expect(screen.getByText('Still want it?')).toBeTruthy()
    expect(screen.getByText(/You saved it on Storytel 2 weeks ago/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Yes, put Title save on my pile' }))
    expect(patches[0]).toEqual(['save', { pileFrom: TODAY, someday: undefined }])
    expect(screen.queryByText('Still want it?')).toBeNull()
  })

  it('Yes on a full pile asks which pile book goes back to Someday (D-0138)', () => {
    const patches: Array<[string, Partial<Book>]> = []
    const pile = Array.from({ length: 15 }, (_, i) => book(`p${i}`, { addedAt: at('2026-12-04') }))
    render(<Host start={[...pile, book('save', { addedAt: at('2026-12-03'), storytelId: 's', someday: { since: '2026-12-03', storytel: true } })]} patches={patches} />)
    expect(screen.getByText(/Your pile is full \(Pile 15 \/ 15\)/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Yes, put Title save on my pile' }))
    // nothing moves until she picks
    expect(patches).toEqual([])
    expect(screen.getByText('Your pile is full: 15 of 15.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Send Title p3 back to Someday' }))
    expect(patches).toEqual([
      ['p3', { someday: { since: TODAY }, upNext: undefined }],
      ['save', { pileFrom: TODAY, someday: undefined }],
    ])
    expect(screen.queryByText('Your pile is full: 15 of 15.')).toBeNull()
  })

  it('the mini tournament winner on a full pile gets the swap question; keeping it on Someday moves nothing', () => {
    const patches: Array<[string, Partial<Book>]> = []
    const finished = book('done', { status: 'read', readCount: 1, finished: ['2026-12-19'], ratingAsked: '2026-12-19', pileFrom: '2026-12-01' })
    const pile = Array.from({ length: 16 }, (_, i) => book(`p${i}`, { addedAt: at('2026-12-04') }))
    render(<Host start={[finished, ...pile, ...['a', 'b', 'c', 'd'].map((id) => book(id))]} patches={patches} />)
    fireEvent.click(screen.getByRole('button', { name: 'Play' }))
    for (let i = 0; i < 3; i++) fireEvent.click(document.querySelectorAll<HTMLButtonElement>('.tournament-pair .tournament-book')[0])
    expect(patches).toEqual([])
    // over the cap, said plainly
    expect(screen.getByText(/Your pile has 16 of 15\. A swap keeps it at 16/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /^Keep Title . on Someday$/ }))
    expect(patches).toEqual([])
  })

  it('No lets it go: it stays on Someday and is not asked again', () => {
    const patches: Array<[string, Partial<Book>]> = []
    render(<Host start={[book('save', { addedAt: at('2026-12-03'), storytelId: 's', someday: { since: '2026-12-03', storytel: true } })]} patches={patches} />)
    fireEvent.click(screen.getByRole('button', { name: 'No, let Title save go' }))
    expect(patches[0][1].someday).toEqual({ since: '2026-12-03', storytel: true, letGo: true })
    expect(screen.getByText('Nothing waiting.')).toBeTruthy()
  })

  it('after a rated finish, plays a mini tournament of 4 Someday books; the winner joins the pile', () => {
    const patches: Array<[string, Partial<Book>]> = []
    const finished = book('done', { status: 'read', readCount: 1, finished: ['2026-12-19'], ratingAsked: '2026-12-19', pileFrom: '2026-12-01' })
    const pool = ['a', 'b', 'c', 'd', 'e'].map((id) => book(id))
    render(<Host start={[finished, ...pool]} patches={patches} />)
    expect(screen.getByText(/Pick a book from Someday for your pile\?/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Play' }))
    expect(screen.getByRole('dialog', { name: 'Someday tournament' })).toBeTruthy()
    // three matches: two semi-finals and the final
    for (let i = 0; i < 3; i++) fireEvent.click(document.querySelectorAll<HTMLButtonElement>('.tournament-pair .tournament-book')[0])
    expect(patches).toHaveLength(1)
    expect(patches[0][1]).toEqual({ pileFrom: TODAY, someday: undefined })
    expect(screen.getByText(/It’s on your pile now/)).toBeTruthy()
    expect(localStorage.getItem(MINI_KEY)).toBe('done:2026-12-19')
  })

  it('Not now skips it for this finish', () => {
    const finished = book('done', { status: 'read', readCount: 1, finished: ['2026-12-19'], ratingAsked: '2026-12-19', pileFrom: '2026-12-01' })
    render(<Host start={[finished, book('a'), book('b')]} patches={[]} />)
    fireEvent.click(screen.getByRole('button', { name: 'Not now: the Someday tournament' }))
    expect(screen.getByText('Nothing waiting.')).toBeTruthy()
    expect(localStorage.getItem(MINI_KEY)).toBe('done:2026-12-19')
  })
})

describe('the balance under the pile', () => {
  it('shows added against read this month and how full the pile is (D-0138)', () => {
    const shelf = [book('hand', { addedAt: at('2026-12-04') }), book('u', { upNext: 1, status: 'read', started: ['2026-12-05'], finished: ['2026-12-08'] })]
    const { container } = render(<PileBalance books={shelf} today={TODAY} />)
    expect(container.textContent).toContain('1 added to your pile')
    expect(container.textContent).toContain('1 read from your pile')
    expect(container.textContent).toContain('In balance')
    expect(container.textContent).toContain('Pile 1 / 15')
    expect(container.textContent).not.toMatch(/token/i)
  })
})
