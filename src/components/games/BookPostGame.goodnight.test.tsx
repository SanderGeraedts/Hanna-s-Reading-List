import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import type { Book } from '#/lib/library'
import { MAX_POSTCARDS_ROOM, packPostcard } from '#/lib/bookPost/store'
import type { Post } from '#/lib/bookPost/store'
import { BookPostGame } from './BookPostGame'

afterEach(cleanup)

const TODAY = '2026-12-17'
const book = (id: string, extra: Partial<Book> = {}): Book => ({ id, title: `Book ${id}`, authors: ['A'], color: '#cc4466', status: 'reading', addedAt: 0, ...extra })
/** her four first post friends named, one thank-you postcard */
const POST: Post = { n: 1, f: ['Rusty', 'Puddle', 'Bramble', 'Mittens'], c: [packPostcard({ who: '1', paper: 0, ribbon: 0, stamp: 0, seal: 0, day: '2026-12-10', book: 'abcdefgh' })] }

const game = (books: Book[]) => render(<BookPostGame books={books} post={POST} today={TODAY} onChange={() => {}} volume={0} max={MAX_POSTCARDS_ROOM} />)

describe('goodnight postcards in Book post (T-0225)', () => {
  it("pins this week's goodnight postcard on the corkboard after the week's first sleep read; a tap turns it over", () => {
    game([book('s1', { sleepRead: true, readingLog: { '2026-12-15': 0.1 } })])
    expect(screen.getByText('🌙 Pinned this week: a goodnight postcard')).toBeTruthy()
    const card = screen.getByRole('button', { name: /^Goodnight postcard from .+\. Turn it over$/ })
    fireEvent.click(card)
    expect(screen.getByText('Goodnight!')).toBeTruthy()
    expect(screen.getByText(/your first sleep read of the week, 15 December/)).toBeTruthy()
    // it counts with her postcards, and hangs in the album with the thank-you one
    fireEvent.click(screen.getByRole('button', { name: '📬 Postcards (2)' }))
    const album = document.querySelector<HTMLElement>('.bp-album')!
    expect(within(album).getAllByRole('listitem')).toHaveLength(2)
    expect(album.querySelector('.gn-postcard')).toBeTruthy()
  })

  it('before the first sleep read of the week: a hint, and no card', () => {
    game([book('s1', { sleepRead: true, readingLog: { '2026-12-11': 0.1 } }), book('a1', { readingLog: { '2026-12-16': 0.3 } })])
    expect(screen.getByText('🌙 Your first sleep read of the week brings a goodnight postcard.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Goodnight postcard/ })).toBeNull()
    expect(screen.getByRole('button', { name: '📬 Postcards (1)' })).toBeTruthy()
  })
})
