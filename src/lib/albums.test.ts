import { describe, expect, it } from 'vitest'
import {
  ALBUMS,
  ALBUM_IDS,
  SEEN_KEY,
  albumShelf,
  cleanSeen,
  countLine,
  fullness,
  isFresh,
  markAlbumSeen,
  readSeenAlbums,
  swipeTurn,
  turnPage,
  yearAlbums,
} from './albums'
import { albumYearCounts } from './albumYear'
import type { Book } from './library'

const memory = () => {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m }
}

describe('the albums', () => {
  it('are the fifteen (Special editions, T-0167, and Book post’s thank-you postcards last, T-0168), each with its own icon', () => {
    expect(ALBUMS.map((a) => a.id)).toEqual([...ALBUM_IDS])
    expect(ALBUMS).toHaveLength(15)
    expect(new Set(ALBUMS.map((a) => a.icon)).size).toBe(15)
    expect(ALBUM_IDS[ALBUM_IDS.indexOf('quilts') + 1]).toBe('blankets')
    expect([countLine('blankets', { have: 1 }), fullness('blankets', { have: 43 })]).toEqual(['1 square', 0.43])
    expect(ALBUMS.at(-2)).toMatchObject({ id: 'editions', name: 'Special editions' })
    expect(ALBUMS.at(-1)?.id).toBe('bookpost')
    expect(countLine('bookpost', { have: 3 })).toBe('3 postcards')
    expect(fullness('bookpost', { have: 12 })).toBe(1)
  })

  it('are as full as her share of all there is, or of a full album when open-ended', () => {
    expect(fullness('creatures', { have: 10, total: 40 })).toBe(0.25)
    expect(fullness('postcards', { have: 6 })).toBe(6 / 24)
    expect(fullness('postcards', { have: 99 })).toBe(1)
    expect(fullness('trophies', { have: 0 })).toBe(0)
    expect(fullness('trophies', undefined)).toBe(0)
  })

  it('say how full in words', () => {
    expect(countLine('creatures', { have: 12, total: 40 })).toBe('12 of 40 creatures')
    expect(countLine('postcards', { have: 1 })).toBe('1 postcard')
    expect(countLine('postcards', { have: 0 })).toBe('No postcards yet')
    expect(countLine('trophies', { have: 3 })).toBe('3 trophies')
  })
})

describe('the bow: something new since she last opened it', () => {
  it('shows on an album never opened once it holds something, and on one with more than when she looked', () => {
    expect(isFresh('stars', { have: 2 }, {})).toBe(true)
    expect(isFresh('stars', { have: 0 }, {})).toBe(false)
    expect(isFresh('stars', { have: 2 }, { stars: 2 })).toBe(false)
    expect(isFresh('stars', { have: 3 }, { stars: 2 })).toBe(true)
  })

  it('counts every rare sheep, not only each kind, when the album says so', () => {
    expect(isFresh('sheep', { have: 2, total: 4, mark: 7 }, { sheep: 6 })).toBe(true)
    expect(isFresh('sheep', { have: 2, total: 4, mark: 6 }, { sheep: 6 })).toBe(false)
  })

  it('goes once she opens the album, on this device', () => {
    const store = memory()
    expect(readSeenAlbums(store)).toEqual({})
    const seen = markAlbumSeen('postcards', 5, store)
    expect(seen).toEqual({ postcards: 5 })
    expect(JSON.parse(store.m.get(SEEN_KEY)!)).toEqual({ postcards: 5 })
    const shelf = albumShelf({ postcards: { have: 5 }, trophies: { have: 1 } }, readSeenAlbums(store))
    expect(shelf.find((a) => a.id === 'postcards')!.fresh).toBe(false)
    expect(shelf.find((a) => a.id === 'trophies')!.fresh).toBe(true)
    expect(shelf.find((a) => a.id === 'village')!.fresh).toBe(false)
  })

  it('never throws on blocked or odd storage', () => {
    const blocked = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
    }
    expect(readSeenAlbums(blocked)).toEqual({})
    expect(markAlbumSeen('stars', 2, blocked)).toEqual({ stars: 2 })
    expect(cleanSeen({ stars: 3.7, nope: 2, bingo: -1, quilts: 'x' })).toEqual({ stars: 3 })
    expect(cleanSeen([1, 2])).toEqual({})
  })
})

describe('turning the pages', () => {
  it('stays inside the album', () => {
    expect(turnPage(0, -1, 5)).toBe(0)
    expect(turnPage(0, 1, 5)).toBe(1)
    expect(turnPage(4, 1, 5)).toBe(4)
    expect(turnPage(0, 1, 1)).toBe(0)
  })

  it('turns on a sideways swipe, not on a tap or a scroll', () => {
    expect(swipeTurn(-80, 5)).toBe(1)
    expect(swipeTurn(80, 5)).toBe(-1)
    expect(swipeTurn(10, 0)).toBe(0)
    expect(swipeTurn(-60, 120)).toBe(0)
  })
})

describe('the year story shelf', () => {
  const day = (d: string, extra: Partial<Book> = {}): Book => ({
    id: d,
    title: `Book ${d}`,
    authors: ['A'],
    color: '#c46',
    status: 'read',
    addedAt: 0,
    rating: 5,
    started: [d],
    finished: [d],
    ...extra,
  })

  it('shows only the albums that got something that year, in shelf order', () => {
    const albums = yearAlbums({ village: { have: 1 }, creatures: { have: 3, total: 30 } })
    expect(albums.map((a) => a.id)).toEqual(['creatures', 'village'])
    expect(albums[0]).toMatchObject({ got: 3, full: 0.1, line: '3 of 30 creatures' })
  })

  it('counts a year from her books: a 5-star book is a souvenir that year, nothing in a year without books', () => {
    const books = [day('2025-03-04'), day('2026-02-02')]
    expect(albumYearCounts(books, 2025, '2026-12-05').souvenirs).toEqual({ have: 1 })
    expect(albumYearCounts(books, 2026, '2026-12-05').souvenirs).toEqual({ have: 1 })
    expect(albumYearCounts(books, 2024, '2026-12-05')).toEqual({})
  })

  it('count a constellation in the year of its sky, so two winters in one calendar year never count it twice (D-0176)', () => {
    const nights = ['2026-02-27', '2026-02-28', '2026-12-29', '2026-12-30', '2026-12-31']
    const sleep = { id: 's', title: 'Sleep', authors: [], color: '#335', status: 'reading', addedAt: 1, sleepRead: true, readingLog: Object.fromEntries(nights.map((d) => [d, 0.1])) } as Book
    expect(albumYearCounts([sleep], 2026, '2027-01-01').stars?.have).toBe(1)
    expect(albumYearCounts([sleep], 2027, '2027-01-01').stars?.have).toBe(1)
  })
})
