import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { DOG_POSES, GALLERY_DESK, GALLERY_PHONE, galleryCovers, galleryPictures, upNextPile } from './gallery'

const book = (id: string, over: Partial<Book> = {}): Book => ({ id, title: id, authors: [], color: '#333', status: 'read', addedAt: 1, ...over }) as Book

describe('the gallery wall covers (T-0239 Design §4)', () => {
  it('are her rated books with a cover, highest first, then the most recently finished; never wishes', () => {
    const books = [
      book('four-old', { rating: 4, coverUrl: 'a', finished: ['2025-01-01'] }),
      book('five', { rating: 5, coverUrl: 'b', finished: ['2024-05-01'] }),
      book('four-new', { rating: 4, coverUrl: 'c', finished: ['2025-01-01', '2026-11-30'] }),
      book('no-cover', { rating: 5 }),
      book('unrated', { coverUrl: 'd' }),
      book('wish', { rating: 5, coverUrl: 'e', wish: true }),
      book('half', { rating: 4.5, coverUrl: 'f' }),
    ]
    expect(galleryCovers(books, 3).map((b) => b.id)).toEqual(['five', 'half', 'four-new'])
    expect(galleryCovers(books, 1).map((b) => b.id)).toEqual(['five'])
    expect(galleryCovers([], 3)).toEqual([])
  })

  it('do not change from day to day (no daily shuffle)', () => {
    const books = [book('a', { rating: 4, coverUrl: 'x' }), book('b', { rating: 4, coverUrl: 'y' })]
    expect(galleryCovers(books, 3)).toEqual(galleryCovers([...books].reverse(), 3))
  })
})

describe('what each gallery frame shows', () => {
  const covers = [book('a', { rating: 5, coverUrl: 'x' }), book('b', { rating: 5, coverUrl: 'y' })]

  it('on a computer: five frames, covers in the cover slots and her dog in the others, each a different pose', () => {
    expect(GALLERY_DESK).toHaveLength(5)
    const all = galleryPictures(GALLERY_DESK, [...covers, book('c')], true)
    expect(all.map((p) => p.kind)).toEqual(['cover', 'cover', 'dog', 'cover', 'dog'])
    const poses = all.flatMap((p) => (p.kind === 'dog' ? [p.pose] : []))
    expect(new Set(poses).size).toBe(poses.length)
  })

  it('fewer covers: more dog; no covers: all dog, poses going round', () => {
    expect(galleryPictures(GALLERY_DESK, covers, true).map((p) => p.kind)).toEqual(['cover', 'cover', 'dog', 'dog', 'dog'])
    const none = galleryPictures(GALLERY_DESK, [], true)
    expect(none.every((p) => p.kind === 'dog')).toBe(true)
    expect(none.map((p) => (p.kind === 'dog' ? p.pose : ''))).toEqual([...DOG_POSES, DOG_POSES[0]])
  })

  it('no dog met yet: empty felt frames in the dog slots; no covers and no dog: all empty', () => {
    expect(galleryPictures(GALLERY_DESK, covers, false).map((p) => p.kind)).toEqual(['cover', 'cover', 'empty', 'empty', 'empty'])
    expect(galleryPictures(GALLERY_DESK, [], false).every((p) => p.kind === 'empty')).toBe(true)
  })

  it('on an upright phone: a cover and a dog side by side', () => {
    expect(galleryPictures(GALLERY_PHONE, covers, true).map((p) => p.kind)).toEqual(['cover', 'dog'])
    expect(galleryPictures(GALLERY_PHONE, [], true).map((p) => p.kind)).toEqual(['dog', 'dog'])
  })

  it('hangs clear of the mantel plant and a darts day’s bunting (y 1.05 to 1.47 from a centre at 1.26)', () => {
    for (const f of GALLERY_DESK) {
      expect(1.26 + f.y - f.h / 2).toBeGreaterThanOrEqual(1.05 - 0.005)
      expect(1.26 + f.y + f.h / 2).toBeLessThanOrEqual(1.47 + 0.005)
    }
  })
})

describe('the Up next pile', () => {
  it('is her first Up next books, number 1 first, at most the given number; finished and wished books are not in it', () => {
    const books = [
      book('third', { status: 'want', upNext: 3 }),
      book('first', { status: 'want', upNext: 1 }),
      book('done', { status: 'read', upNext: 2 }),
      book('second', { status: 'want', upNext: 2 }),
      book('fourth', { status: 'want', upNext: 4 }),
      book('fifth', { status: 'want', upNext: 5 }),
    ]
    expect(upNextPile(books, 4).map((b) => b.id)).toEqual(['first', 'second', 'third', 'fourth'])
    expect(upNextPile(books, 3).map((b) => b.id)).toEqual(['first', 'second', 'third'])
    expect(upNextPile([], 4)).toEqual([])
  })
})
