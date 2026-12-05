import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import type { Book } from '#/lib/library'
import type { GamesState } from '#/lib/games'
import type { Post } from '#/lib/bookPost/store'
import { unpackWish, wishCtx, fittingBooks } from '#/lib/bookPost/wishes'
import { GamesPage } from './GamesPage'
import { bookPostDoneLines, gamesWaitingLine } from './GamesWaiting'

const TODAY = '2026-12-05'
const book = (id: string, more: Partial<Book> = {}): Book => ({ id, title: `Book ${id}`, authors: ['A'], color: '#88aacc', status: 'read', addedAt: 0, finished: ['2026-11-10'], pages: 200, ...more })
const BOOKS = [book('a', { genres: ['Mystery'], rating: 5 }), book('b', { pages: 600, genres: ['Fantasy'], spice: 0 }), book('c', { formats: ['audiobook'], finished: ['2026-07-02'] }), book('d', { status: 'want', finished: undefined })]

function Page({ start = {} }: { start?: GamesState }) {
  const [games, setGames] = useState<GamesState>(start)
  return (
    <>
      <GamesPage books={BOOKS} days={new Set()} games={games} onGamesChange={(f) => setGames((now) => f(now))} today={TODAY} game="post" onOpen={() => {}} />
      <pre data-testid="saved">{JSON.stringify(games)}</pre>
    </>
  )
}
const saved = () => (JSON.parse(screen.getByTestId('saved').textContent ?? '{}') as GamesState).post

afterEach(cleanup)

describe('Book post (Hanna, 5 Dec 2026, T-0168)', () => {
  it('names the first four friends, fills the corkboard, wraps a fitting book and posts it for a postcard', async () => {
    render(<Page />)
    expect(screen.getByRole('heading', { name: 'A letter at the post office!' })).toBeTruthy()
    expect((screen.getByRole('textbox', { name: 'Name' }) as HTMLInputElement).value).toBe('Rusty')
    fireEvent.change(screen.getByRole('textbox', { name: 'Name' }), { target: { value: 'Ginger' } })
    fireEvent.click(screen.getByRole('button', { name: 'That’s their name' }))
    for (let i = 0; i < 3; i++) fireEvent.click(screen.getByRole('button', { name: 'That’s their name' }))
    expect(saved()?.f).toEqual(['Ginger', 'Dot', 'Honey', 'Mittens'])

    expect(screen.getByRole('heading', { name: 'The corkboard' })).toBeTruthy()
    const board = saved()!.w!
    expect(board).toHaveLength(3)
    const wish = unpackWish(board[0])!
    const fits = fittingBooks(wish, wishCtx(BOOKS, TODAY)).map((b) => b.title)

    const cards = document.querySelectorAll<HTMLButtonElement>('.bp-card')
    expect(cards).toHaveLength(3)
    fireEvent.click(cards[0])
    expect(screen.getByRole('heading', { name: 'Which book will you send?' })).toBeTruthy()
    // only fitting books are offered, never one she hasn't finished
    const offered = [...document.querySelectorAll('.bp-book strong')].map((s) => s.textContent)
    expect(offered).toEqual(fits)
    expect(offered).not.toContain('Book d')
    fireEvent.click(document.querySelector<HTMLButtonElement>('.bp-book')!)

    expect(screen.getByRole('group', { name: 'Pick a paper' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'polka dots' }))
    expect(screen.getByRole('button', { name: 'polka dots' }).getAttribute('aria-pressed')).toBe('true')
    // the season's paper is always there
    expect(screen.getByRole('button', { name: /snowflakes and holly \(the season’s paper\)/ })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Next →' }))
    expect(screen.getByRole('group', { name: 'Pick string or a ribbon' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Next →' }))
    fireEvent.click(screen.getByRole('button', { name: 'Robin stamp' }))
    fireEvent.click(screen.getByRole('button', { name: 'Next →' }))
    fireEvent.click(screen.getByRole('button', { name: 'plum wax' }))
    fireEvent.click(screen.getByRole('button', { name: 'Next →' }))
    fireEvent.click(screen.getByRole('button', { name: 'Your parcel: post it in the red postbox' }))

    expect(saved()?.n).toBe(1)
    expect(saved()?.c).toHaveLength(1)
    expect(saved()!.c![0].slice(1, 5)).toBe('2011')
    const turn = await screen.findByRole('button', { name: /^Postcard from .* Turn it over$/ })
    fireEvent.click(turn)
    expect(screen.getByRole('button', { name: /Turn it back to the picture$/ }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByText(/Robin stamp, plum seal · 5 December 2026/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Back to the post office' }))
    expect(document.querySelectorAll('.bp-card')).toHaveLength(3)
    fireEvent.click(screen.getByRole('button', { name: '📬 Postcards (1)' }))
    expect(screen.getByRole('heading', { name: '📬 Your postcards' })).toBeTruthy()
  })

  it('swaps one wish a day', () => {
    render(<Page start={{ post: { n: 0, f: ['A', 'B', 'C', 'D'] } }} />)
    const before = saved()!.w!
    const swaps = screen.getAllByRole('button', { name: /^Swap/ })
    expect(swaps).toHaveLength(3)
    fireEvent.click(swaps[1])
    expect(saved()!.w![1]).not.toBe(before[1])
    expect(saved()!.s).toBe(TODAY)
    expect(screen.queryAllByRole('button', { name: /^Swap/ })).toHaveLength(0)
    expect(screen.getByText('You swapped a wish today. Another swap tomorrow.')).toBeTruthy()
  })

  it('a new friend who wrote for the first time asks for a name, and the dashboard says so', () => {
    const post: Post = { n: 3, f: ['A', 'B', 'C', 'D'] }
    render(<>{gamesWaitingLine([], [], { post }, TODAY, () => {})}</>)
    expect(screen.getByText(/A new friend wrote to you in Book post\./)).toBeTruthy()
    cleanup()
    render(<Page start={{ post }} />)
    expect(screen.getByRole('heading', { name: 'A new friend wrote to you!' })).toBeTruthy()
    expect((screen.getByRole('textbox', { name: 'Name' }) as HTMLInputElement).value).toBe('Pip')
  })

  it('a complete collection shows a line on the dashboard until Got it', () => {
    const got: string[] = []
    render(<>{bookPostDoneLines({ n: 30, f: ['A', 'B', 'C', 'D'] }, (id) => got.push(id))}</>)
    const line = screen.getByText('🎉 Every ribbon in Book post collected, time to ask for a new batch')
    fireEvent.click(within(line.closest('li')!).getByRole('button', { name: 'Got it' }))
    expect(got).toEqual(['ribbons'])
    cleanup()
    const { container } = render(<>{bookPostDoneLines({ n: 30, f: ['A', 'B', 'C', 'D'], g: 8 }, () => {})}</>)
    expect(container.textContent).toBe('')
  })
})
