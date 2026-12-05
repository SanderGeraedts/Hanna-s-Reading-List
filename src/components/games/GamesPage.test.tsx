import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { Book } from '#/lib/library'
import type { GameId, GamesState } from '#/lib/games'
import { CELLS } from '#/lib/walledGarden'
import { PACK_PROGRESS_KEY, booksOfMonth, makeBox } from '#/lib/packing'
import { bakeName, recipeFor } from '#/lib/kitchen'
import { GamesPage } from './GamesPage'
import { gamesWaitingLine } from './GamesWaiting'

const book = (id: string, finished: string[], pages = 200): Book => ({ id, title: `Book ${id}`, authors: ['A'], color: '#88aacc', status: 'read', addedAt: 0, finished, pages })

const TODAY = '2026-12-07'

function Page({ start = {}, books = [], days = [], game: startGame = null }: { start?: GamesState; books?: Book[]; days?: string[]; game?: GameId | null }) {
  const [games, setGames] = useState<GamesState>(start)
  const [game, setGame] = useState<GameId | null>(startGame)
  const [room, setRoom] = useState<string | null>(null)
  return (
    <>
      <GamesPage
        books={books}
        days={new Set(days)}
        games={games}
        onGamesChange={(f) => setGames((now) => f(now))}
        today={TODAY}
        game={game}
        room={room}
        onOpen={(g, r) => {
          setGame(g)
          setRoom(r ?? null)
        }}
      />
      <pre data-testid="saved">{JSON.stringify(games)}</pre>
    </>
  )
}
const saved = () => JSON.parse(screen.getByTestId('saved').textContent ?? '{}') as GamesState
const enter = (el: Element) => fireEvent.keyDown(el, { key: 'Enter' })

beforeEach(() => localStorage.removeItem(PACK_PROGRESS_KEY))
afterEach(cleanup)

describe('the Games page (Hanna, 5 Dec 2026)', () => {
  it('a card per game, with a dot where something waits', () => {
    render(<Page books={[book('a', ['2026-11-10'])]} />)
    expect(screen.getByRole('heading', { name: '🎲 Games' })).toBeTruthy()
    const cards = screen.getAllByRole('button').map((b) => b.textContent ?? '')
    expect(cards.some((t) => t.includes('Tidy up'))).toBe(true)
    expect(cards.some((t) => t.includes('Walled garden'))).toBe(true)
    expect(screen.getByRole('button', { name: /^Packing/ }).textContent).toContain('1 month ready to pack')
    expect(within(screen.getByRole('button', { name: /^Packing/ })).getByRole('img', { name: 'something waits' })).toBeTruthy()
    expect(within(screen.getByRole('button', { name: /^Walled garden/ })).queryByRole('img', { name: 'something waits' })).toBeNull()
  })

  it('Tidy up opens inside Games, with a way back', () => {
    render(<Page />)
    fireEvent.click(screen.getByRole('button', { name: /^Tidy up/ }))
    expect(screen.getByRole('heading', { name: '🧹 Tidy up' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '← All games' }))
    expect(screen.getByRole('heading', { name: '🎲 Games' })).toBeTruthy()
  })

  it('the dashboard line points to Games', () => {
    let opened = false
    render(<>{gamesWaitingLine([book('a', ['2026-12-06'])], ['2026-12-06'], { tidy: { v: 2, o: ['library', 'nook', 'kitchen', 'bakery'], t: [] } }, TODAY, () => (opened = true))}</>)
    expect(screen.getByText('Something is waiting in Games')).toBeTruthy()
    expect(screen.getByText(/2 seed packets in the basket, 1 month ready to pack|seed packets in the basket/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Play ›' }))
    expect(opened).toBe(true)
  })
})

describe('the walled garden', () => {
  it('opens a packet from the basket onto the board', () => {
    render(<Page game="garden" days={['2026-12-05']} />)
    expect(screen.getByText(/1 seed packet/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '🌱 Open a packet' }))
    expect(saved().garden?.o).toBe(1)
    expect(screen.getByRole('status').textContent).toMatch(/^Out of the packet:/)
    expect(screen.getByText(/The basket is empty/)).toBeTruthy()
  })

  it('tap one thing, then its twin: they grow together', () => {
    const g = 'f0f0' + '--'.repeat(CELLS - 2)
    render(<Page game="garden" start={{ garden: { s: 1, o: 0, g, p: [] } }} />)
    fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 1: seed' }))
    fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 2: seed' }))
    expect(screen.getByRole('button', { name: 'Row 1, column 2: sprout' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Row 1, column 1: empty' })).toBeTruthy()
    expect(screen.getByRole('status').textContent).toBe('Two seeds grew into a sprout.')
  })

  it('the last of a chain is placed in the garden, with the keyboard too', () => {
    const g = 'e1e1' + '--'.repeat(CELLS - 2)
    render(<Page game="garden" start={{ garden: { s: 1, o: 0, g, p: [] } }} />)
    enter(screen.getByRole('button', { name: 'Row 1, column 1: chick' }))
    fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 1: chick' }))
    fireEvent.click(screen.getByRole('button', { name: 'Row 1, column 2: chick' }))
    expect(screen.getByRole('status').textContent).toBe('Two chicks grew into a hen! Place it in the garden.')
    fireEvent.click(screen.getByRole('button', { name: '🌳 Place the hen in the garden' }))
    expect(saved().garden?.p).toHaveLength(1)
    expect(saved().garden?.p[0]).toMatch(/^e2@/)
    const hen = screen.getByRole('button', { name: /^hen: drag/ })
    const before = saved().garden!.p[0]
    fireEvent.keyDown(hen, { key: 'ArrowRight' })
    expect(saved().garden!.p[0]).not.toBe(before)
  })
})

describe('packing', () => {
  const books = [book('a', ['2026-11-02'], 120), book('b', ['2026-11-12'], 520), book('c', ['2026-11-20'], 300)]

  it('packs a month by keyboard, puts the box in the attic and shows its books', () => {
    render(<Page game="pack" books={books} />)
    fireEvent.click(screen.getByRole('button', { name: /Pack it November 2026/ }))
    const box = makeBox(booksOfMonth(books, '2026-11'), '2026-11')
    const boxEl = screen.getByRole('button', { name: /^The box,/ })
    let cursor = { x: 0, y: 0 }
    for (const p of box.pieces) {
      const piece = screen.getAllByRole('button').find((b) => b.getAttribute('aria-label')?.startsWith(p.kind === 'book' ? `Book: ${p.label},` : `${p.label},`) && b.getAttribute('aria-label')?.includes('in the box') === false)!
      const s = box.solution[p.id]
      // turn it to the solution's way
      const turned = piece.getAttribute('aria-label')!.match(/, (\d+) by (\d+)/)!
      const sizeNow = { w: Number(turned[1]), h: Number(turned[2]) }
      if (sizeNow.w !== p.w) fireEvent.keyDown(piece, { key: 'r' })
      enter(piece)
      while (cursor.x < s.x) (fireEvent.keyDown(boxEl, { key: 'ArrowRight' }), cursor.x++)
      while (cursor.x > s.x) (fireEvent.keyDown(boxEl, { key: 'ArrowLeft' }), cursor.x--)
      while (cursor.y < s.y) (fireEvent.keyDown(boxEl, { key: 'ArrowDown' }), cursor.y++)
      while (cursor.y > s.y) (fireEvent.keyDown(boxEl, { key: 'ArrowUp' }), cursor.y--)
      enter(boxEl)
    }
    expect(screen.getByText('All packed.')).toBeTruthy()
    expect(saved().pack).toEqual(['2026-11'])
    fireEvent.click(screen.getByRole('button', { name: 'To the attic' }))
    fireEvent.click(screen.getByRole('button', { name: 'November 2026' }))
    expect(screen.getByRole('heading', { name: 'In the box: November 2026' })).toBeTruthy()
    expect(screen.getByText('Book b')).toBeTruthy()
  })

  it("a piece that doesn't fit slides back", () => {
    render(<Page game="pack" books={books} />)
    fireEvent.click(screen.getByRole('button', { name: /Pack it November 2026/ }))
    const boxEl = screen.getByRole('button', { name: /^The box,/ })
    const first = screen.getAllByRole('button').find((b) => /^(Book: |a )/.test(b.getAttribute('aria-label') ?? ''))!
    enter(first)
    // far right bottom: nothing but a single cell fits there
    for (let i = 0; i < 30; i++) fireEvent.keyDown(boxEl, { key: 'ArrowRight' })
    for (let i = 0; i < 30; i++) fireEvent.keyDown(boxEl, { key: 'ArrowDown' })
    enter(boxEl)
    expect(screen.getByRole('status').textContent).toMatch(/doesn't fit there\.$/)
    expect(saved().pack).toBeUndefined()
  })
})

describe('the kitchen', () => {
  it('bakes a book in five calm steps and writes it in her recipe book', () => {
    const b = book('k1', ['2026-12-06'])
    render(<Page game="kitchen" books={[b]} />)
    fireEvent.click(screen.getByRole('button', { name: new RegExp(`^Bake it ?: ${bakeName(b)}$`) }))
    for (const ing of recipeFor('k1').ingredients) fireEvent.click(screen.getByRole('button', { name: `+ ${ing}` }))
    fireEvent.click(screen.getByRole('button', { name: /^Next: stir it round/ }))
    for (let i = 0; i < 12; i++) fireEvent.click(screen.getByRole('button', { name: '🥄 Stir' }))
    fireEvent.click(screen.getByRole('button', { name: /^Next:/ }))
    const work = screen.getByRole('button', { name: /^(🫓 Roll|🫗 Pour)$/ })
    for (let i = 0; i < 4; i++) fireEvent.click(work)
    fireEvent.click(screen.getByRole('button', { name: /^Next: into the oven/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Into the oven' }))
    fireEvent.click(screen.getByRole('button', { name: '🧤 Take it out' }))
    fireEvent.click(screen.getByRole('button', { name: /^Next: decorate it/ }))
    fireEvent.click(screen.getByRole('radio', { name: /berry/ }))
    enter(screen.getByRole('button', { name: /tap to place a berry/ }))
    enter(screen.getByRole('button', { name: /tap to place a berry/ }))
    fireEvent.click(screen.getByRole('button', { name: "✓ It's ready" }))
    expect(saved().bakes).toHaveLength(1)
    expect(saved().bakes![0]).toMatch(/^[0-9a-z]{7}:b..b..$/)
    fireEvent.click(screen.getAllByRole('button', { name: '← Kitchen' })[0])
    expect(screen.getByText('Nothing to bake right now. Every book you finish brings a new bake.')).toBeTruthy()
    expect(screen.getByText(recipeFor('k1').name)).toBeTruthy()
    expect(screen.getByText(/^for/).textContent).toBe('for Book k1')
  })
})
