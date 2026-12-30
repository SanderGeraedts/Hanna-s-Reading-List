import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import type { GamesState } from '#/lib/games'
import { cellsOf, packetItems, packetsEarned } from '#/lib/walledGarden'
import type { Book } from '#/lib/library'
import { GamesPage } from './GamesPage'

/** One tap opens one packet, and the second tap of a double one opens nothing more (T-0307, useSecondTap.ts). */

afterEach(cleanup)

const DAYS = ['2026-12-05', '2026-12-06', '2026-12-07']

function setup(books: Book[] = [], days = DAYS) {
  const state: { games: GamesState } = { games: {} }
  function Page() {
    const [games, setGames] = useState<GamesState>({})
    state.games = games
    return <GamesPage books={books} days={new Set(days)} games={games} onGamesChange={(f) => setGames((now) => f(now))} today="2026-12-07" game="garden" onOpen={() => {}} />
  }
  render(<Page />)
  const earned = packetsEarned(days, books)
  return {
    opened: () => state.games.garden?.o ?? 0,
    /** what lies on the board, and what the packets opened so far held */
    onBoard: () => cellsOf(state.games.garden).filter((c) => c !== null),
    inPackets: (n: number) => earned.slice(0, n).flatMap(packetItems),
  }
}
const button = () => screen.getByRole('button', { name: /Open (a|the golden) packet/ })
/** a real press: the browser counts it, and says where and when */
const press = (at: number, detail = 1) => {
  const e = new MouseEvent('click', { bubbles: true, cancelable: true, detail, clientX: 10, clientY: 10 })
  Object.defineProperty(e, 'timeStamp', { value: at })
  fireEvent(button(), e)
}

describe('"Open a packet" in the walled garden', () => {
  it('a double tap opens one packet, and the other packets wait in the basket', () => {
    const g = setup()
    press(1000)
    press(1200, 2)
    expect(g.opened()).toBe(1)
    expect(g.onBoard()).toEqual(g.inPackets(1))
    expect(screen.getByText('2 seed packets')).toBeTruthy()
  })

  it('a tap a moment later opens the next one, and nothing is lost', () => {
    const g = setup()
    press(1000)
    press(1200, 2)
    press(2000)
    expect(g.opened()).toBe(2)
    press(3000)
    expect(g.opened()).toBe(3)
    expect(g.onBoard()).toEqual(g.inPackets(3))
    expect(screen.getByText(/The basket is empty/)).toBeTruthy()
  })

  it('a double tap on the golden packet leaves the next one shut too', () => {
    const g = setup([{ id: 'b', title: 'Babel', authors: ['A'], color: '#88aacc', status: 'read', addedAt: 0, finished: ['2026-12-05'], pages: 200 }], DAYS.slice(1))
    expect(button().textContent).toBe('✨ Open the golden packet')
    press(1000)
    press(1200, 2)
    expect(g.opened()).toBe(1)
    expect(g.onBoard()).toEqual(g.inPackets(1))
  })

  it('the keyboard opens one packet per press', () => {
    const g = setup()
    press(1000, 0)
    press(1200, 0)
    expect(g.opened()).toBe(2)
  })
})
