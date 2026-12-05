import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'
import type { GameId, GamesState } from '#/lib/games'
import { COLLECTIONS, PALETTE, UNLOCKS, bindBook, defaultDesign, readEdition, unlockName } from '#/lib/bookbinding'
import type { Bind } from '#/lib/bookbinding'
import { GamesPage } from './GamesPage'
import { bindingCompleteLines } from './GamesWaiting'

const book = (id: string, extra: Partial<Book> = {}): Book => ({ id, title: `Book ${id}`, authors: ['A'], color: '#88aacc', status: 'read', addedAt: 0, finished: ['2026-11-02'], ...extra })

function Page({ books, start = {}, game = 'bind', onSetColour }: { books: Book[]; start?: GamesState; game?: GameId | null; onSetColour?: (id: string, color: string) => void }) {
  const [games, setGames] = useState<GamesState>(start)
  const [open, setOpen] = useState<GameId | null>(game)
  return (
    <>
      <GamesPage books={books} days={new Set()} games={games} onGamesChange={(f) => setGames((now) => f(now))} today="2026-12-07" game={open} onOpen={setOpen} onSetColour={onSetColour} />
      <pre data-testid="saved">{JSON.stringify(games)}</pre>
    </>
  )
}
const saved = () => JSON.parse(screen.getByTestId('saved').textContent ?? '{}') as GamesState
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))

afterEach(cleanup)

/** Through the three steps with what is chosen; Bind it. */
function bindOne(colour = 'Plum') {
  click('Next: the cloth')
  click(colour)
  click('Next: finishing')
  click('Heart')
  click('Bind it')
}

describe('Bookbinding (Hanna, T-0167)', () => {
  it('is a card on Games after Packing, without a dot', () => {
    render(<Page books={[book('a')]} game={null} />)
    const names = screen.getAllByRole('button', { name: /^(Walled garden|Packing|Bookbinding)/ }).map((b) => b.textContent ?? '')
    expect(names.findIndex((t) => t.includes('Bookbinding'))).toBe(names.findIndex((t) => t.includes('Packing')) + 1)
    expect(within(screen.getByRole('button', { name: /^Bookbinding/ })).queryByRole('img', { name: 'something waits' })).toBeNull()
  })

  it('the binder suggests a finished book (never a wish); Another one shows another', () => {
    render(<Page books={[book('a'), book('w', { wish: true, status: 'want', finished: [] }), book('b')]} />)
    expect(screen.getByRole('heading', { name: 'The binder suggests…' })).toBeTruthy()
    const suggested = () => document.querySelector('.bb-book-name strong')?.textContent
    const first = suggested()
    expect(first).toMatch(/^Book [ab]$/)
    click('Another one')
    expect(suggested()).toMatch(/^Book [ab]$/)
    expect(suggested()).not.toBe(first)
    expect(screen.queryByText('Book w')).toBeNull()
  })

  it('one step at a time: the cloth, the finishing, then onto the special shelf, saved', () => {
    render(<Page books={[book('a')]} />)
    click('Next: the cloth')
    expect(screen.getByRole('heading', { name: 'The cloth' })).toBeTruthy()
    // the start: 8 colours and the book's own, linen only
    expect(screen.getByRole('button', { name: 'Its own colour' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Teal' })).toBeNull()
    expect(screen.getByText('🔒 8 more colours to unlock')).toBeTruthy()
    click('Plum')
    expect(screen.getByRole('button', { name: 'Plum' }).getAttribute('aria-pressed')).toBe('true')
    click('Next: finishing')
    expect(screen.getByRole('button', { name: 'Gold' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Moon' })).toBeNull()
    click('Heart')
    click('Bind it')
    expect(screen.getByRole('status').textContent).toContain('Bound! Book a is on your special shelf.')
    const b = saved().bind!
    expect(b.n).toBe(1)
    expect(readEdition(b.e[0])).toMatchObject({ colour: PALETTE.findIndex((p) => p.name === 'Plum'), emblem: 1 })
    expect(screen.getByRole('button', { name: 'Book a, the newest' })).toBeTruthy()
  })

  it('every second book a parcel: pick 1 of 3, and it is hers', () => {
    const start: GamesState = { bind: bindBook(undefined, 'x', defaultDesign(), 1) }
    render(<Page books={[book('a'), book('x')]} start={start} />)
    bindOne()
    expect(screen.getByRole('status').textContent).toContain('The binder has a parcel for you.')
    const parcels = within(screen.getByRole('region', { name: 'Parcels from the binder' })).getAllByRole('button')
    expect(parcels).toHaveLength(3)
    const name = parcels[0].textContent ?? ''
    fireEvent.click(parcels[0])
    expect(screen.queryByRole('region', { name: 'Parcels from the binder' })).toBeNull()
    expect(screen.getByRole('status').textContent).toContain('is yours now.')
    const u = saved().bind!.u
    const k = UNLOCKS.findIndex((_, i) => (u >> i) & 1)
    expect(name).toContain(unlockName(UNLOCKS[k]))
    expect(u).toBe(1 << k)
  })

  it('Use this colour on my shelf, and Back to old colour', () => {
    const onSetColour = vi.fn()
    function Live() {
      const [books, setBooks] = useState([book('a', { color: '#cc4466' })])
      return <Page books={books} start={{ bind: bindBook(undefined, 'a', { ...defaultDesign(), colour: 2 }, 1) }} onSetColour={(id, color) => (onSetColour(id, color), setBooks((bs) => bs.map((b) => (b.id === id ? { ...b, color } : b))))} />
    }
    render(<Live />)
    click('Book a, the newest')
    expect(screen.getByRole('img', { name: 'The front of Book a' })).toBeTruthy()
    click('Use this colour on my shelf')
    expect(onSetColour).toHaveBeenLastCalledWith('a', PALETTE[2].hex)
    expect(readEdition(saved().bind!.e[0])!.old).toBe('#cc4466')
    expect(screen.queryByRole('button', { name: 'Use this colour on my shelf' })).toBeNull()
    click('Back to old colour')
    expect(onSetColour).toHaveBeenLastCalledWith('a', '#cc4466')
    expect(readEdition(saved().bind!.e[0])!.old).toBeUndefined()
    expect(screen.queryByRole('button', { name: 'Back to old colour' })).toBeNull()
  })

  it('without a finished book, a kind word instead', () => {
    render(<Page books={[book('r', { status: 'reading', finished: [] })]} />)
    expect(screen.getByText(/Finish a book, then bring it to the bindery/)).toBeTruthy()
  })

  it('the dashboard line for a collection complete, until Got it', () => {
    const foils = UNLOCKS.map((x, k) => (x.kind === 'foil' ? 1 << k : 0)).reduce((a, c) => a | c, 0)
    const bind: Bind = { s: 1, n: 6, u: foils, e: [] }
    const got = vi.fn()
    expect(bindingCompleteLines(undefined, got)).toBeUndefined()
    render(<>{bindingCompleteLines(bind, got)}</>)
    expect(screen.getByText('Every foil in Bookbinding unlocked, time to ask for a new batch')).toBeTruthy()
    click('Got it')
    expect(got).toHaveBeenCalledWith(COLLECTIONS.findIndex((c) => c.kind === 'foil'))
    cleanup()
    expect(bindingCompleteLines({ ...bind, g: 1 << COLLECTIONS.findIndex((c) => c.kind === 'foil') }, got)).toBeUndefined()
  })
})
