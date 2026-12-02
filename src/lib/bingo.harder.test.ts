import { describe, expect, it, vi } from 'vitest'
import type { Book } from './library'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const { HARDER_FROM, SQUARE_IDS, SQUARE_LEVEL, bingoYear, cardSquares, levelOf } = await import('./bingo')
const { albumTitle, bingoAlbum } = await import('./bingoAlbum')
const { partyItems, partyNow } = await import('./challengeParty')

const avg = (ids: string[]) => ids.reduce((n, id) => n + levelOf(id), 0) / ids.length

describe('each new bingo card is a little harder (29 Nov 2026)', () => {
  it('gives every square a level', () => {
    for (const id of SQUARE_IDS) expect(SQUARE_LEVEL[id], id).toBeDefined()
  })

  it('leaves a card that started before the change exactly as it was', () => {
    for (const card of [1, 2, 3, 5]) {
      expect(cardSquares(2026, card, undefined, '2026-11-20')).toEqual(cardSquares(2026, card))
      // the first card of a year never changes
      expect(cardSquares(2027, 1, undefined, '2027-01-01')).toEqual(cardSquares(2027, 1))
    }
  })

  it('makes every later card at least as hard as the one before, with 16 different squares', () => {
    let before = 0
    for (let card = 2; card <= 9; card++) {
      const { squares, spare } = cardSquares(2026, card, undefined, HARDER_FROM)
      expect(squares).toHaveLength(16)
      expect(new Set(squares).size).toBe(16)
      expect(new Set([...squares, ...spare]).size).toBe(SQUARE_IDS.length)
      expect(squares.filter((id) => levelOf(id) === 3)).toHaveLength(Math.min(5, card - 1))
      expect(avg(squares)).toBeGreaterThanOrEqual(before)
      before = avg(squares)
    }
    // card 2 has exactly one hard square and is easier than card 6
    expect(avg(cardSquares(2026, 2, undefined, HARDER_FROM).squares)).toBeLessThan(
      avg(cardSquares(2026, 6, undefined, HARDER_FROM).squares),
    )
  })

  it('plays the harder card once a card fills from the change on, and the old one before it', () => {
    const full = (day: string): Book => ({
      id: 'x',
      title: 'X',
      authors: ['A'],
      color: '#888888',
      status: 'read',
      addedAt: 0,
      finished: [day],
      bingoCards: [{ year: 2026, card: 1, endsAt: `${day}|x|0`, squares: cardSquares(2026, 1).squares, ticks: {} }],
    })
    const after = bingoYear([full('2026-12-05')], 2026, '2026-12-06')
    expect(after.card).toBe(2)
    expect(after.squares.map((s) => s.id)).toEqual(cardSquares(2026, 2, undefined, HARDER_FROM).squares)
    const before = bingoYear([full('2026-11-20')], 2026, '2026-11-21')
    expect(before.squares.map((s) => s.id)).toEqual(cardSquares(2026, 2).squares)
  })

  it('is the same on every device: fixed by year and card', () => {
    expect(cardSquares(2027, 3, undefined, '2027-03-01')).toEqual(cardSquares(2027, 3, undefined, '2027-05-01'))
  })
})

const book = (id: string, extra: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: ['Someone'],
  color: '#888888',
  status: 'read',
  addedAt: 0,
  ...extra,
})

describe('the bingo album and the party', () => {
  // a remembered full card from 2025 and one from 2026
  const card = (year: number, n: number, bookId: string) => ({
    year,
    card: n,
    endsAt: `${year}-03-04|${bookId}|0`,
    squares: cardSquares(year, n).squares,
    ticks: { [cardSquares(year, n).squares[0]]: bookId },
  })
  const shelf = [
    book('a', { finished: ['2025-03-04'], bingoCards: [card(2025, 1, 'a')] }),
    book('b', { finished: ['2026-03-04'], bingoCards: [card(2026, 1, 'b')] }),
  ]

  it('keeps every full card of every year, oldest first, with the book that filled each square', () => {
    const album = bingoAlbum(shelf, '2026-12-02')
    expect(album.map((c) => c.key)).toEqual(['2025:1', '2026:1'])
    expect(album[1].squares).toHaveLength(16)
    expect(album[1].squares[0].book?.id).toBe('b')
    expect(album[1].squares[1].book).toBeUndefined()
    expect(albumTitle(album[1])).toBe('Card 1 · 2026 · full on 4 Mar')
    // the card being played is not in it
    expect(bingoYear(shelf, 2026, '2026-12-02').card).toBe(2)
  })

  it('parties once per device, and not on the first look', () => {
    const items = partyItems(shelf, '2026-12-02')
    expect(items.map((i) => i.id)).toEqual(['bingo:2025:1', 'bingo:2026:1'])
    // first look on a device: remember all, no party
    const first = partyNow(items, null)
    expect(first.show).toEqual([])
    expect(first.remember).toEqual(['bingo:2025:1', 'bingo:2026:1'])
    // a new full card later: party for that one only
    const later = partyNow(items, ['bingo:2025:1'])
    expect(later.show.map((i) => i.id)).toEqual(['bingo:2026:1'])
    expect(later.show[0].text).toMatch(/Bingo! Card 1 is full/)
    expect(partyNow(items, later.remember).show).toEqual([])
  })
})
