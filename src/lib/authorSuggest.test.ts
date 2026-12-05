import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { authorSuggestions, pickAuthor, splitAuthors } from './authorSuggest'

const book = (id: string, authors: string[], over: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors,
  color: '#333',
  status: 'read',
  addedAt: 0,
  ...over,
})

const shelf = [
  book('1', ['Sarah J. Maas']),
  book('2', ['Sarah J. Maas']),
  book('3', ['Brandon Sanderson']),
  book('4', ['Rebecca Yarros']),
  book('5', ['Samantha Shannon'], { wish: true }),
  book('6', ['Gabriel García Márquez']),
]

describe('author suggestions from her shelves (4 Dec 2026)', () => {
  it('suggests names that start with what she types first, most books first', () => {
    expect(authorSuggestions(shelf, 'sa')).toEqual(['Sarah J. Maas', 'Samantha Shannon', 'Brandon Sanderson'])
  })

  it('matches the start of any word, ignoring accents and case', () => {
    expect(authorSuggestions(shelf, 'marq')).toEqual(['Gabriel García Márquez'])
    expect(authorSuggestions(shelf, 'YARR')).toEqual(['Rebecca Yarros'])
  })

  it('looks only at the part after the last comma and skips authors already typed', () => {
    expect(authorSuggestions(shelf, 'Sarah J. Maas, sa')).toEqual(['Samantha Shannon', 'Brandon Sanderson'])
    expect(splitAuthors('A, B , c')).toEqual({ before: ['A', 'B'], typing: 'c' })
  })

  it('shows nothing for an empty part or an exact match', () => {
    expect(authorSuggestions(shelf, '')).toEqual([])
    expect(authorSuggestions(shelf, 'Sarah J. Maas, ')).toEqual([])
    expect(authorSuggestions(shelf, 'rebecca yarros')).toEqual([])
  })

  it('picking a name replaces the part being typed', () => {
    expect(pickAuthor('Sarah J. Maas, sam', 'Samantha Shannon')).toBe('Sarah J. Maas, Samantha Shannon')
    expect(pickAuthor('bran', 'Brandon Sanderson')).toBe('Brandon Sanderson')
  })
})
