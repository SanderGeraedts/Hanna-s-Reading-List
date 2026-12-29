import { describe, expect, it } from 'vitest'
import type { Book } from '../library'
import type { GardenPath, Stone } from './path'
import { countLine, dayRange, goldLabel, pathSentence } from './words'
import type { YearGarden } from './garden'

/** The path's few words (T-0135 Design §5, §6). */

const b = (title: string): Book => ({ id: title, title, authors: [], color: '#333', status: 'read', addedAt: 1 })
const stone = (day: string, books: string[], series?: string[]): Stone => ({
  day,
  color: '#333',
  book: b(books[0] ?? 'x'),
  marks: [{ kind: 'gold', books: books.map(b) }, ...(series ? [{ kind: 'lantern', series }] : [])],
})

describe('a gold stone’s name', () => {
  it('names the day and the book', () => {
    expect(goldLabel([stone('2026-03-03', ['The Hobbit'])])).toBe('Gold stone, 3 March: The Hobbit')
  })
  it('names both books of one day', () => {
    expect(goldLabel([stone('2026-03-03', ['The Hobbit', 'Dune'])])).toBe('Gold stone, 3 March: The Hobbit and Dune')
  })
  it('names the days of stones sharing a button', () => {
    expect(goldLabel([stone('2026-03-03', ['The Hobbit']), stone('2026-03-04', ['Dune'])])).toBe('Gold stones, 3 to 4 March: The Hobbit and Dune')
    expect(dayRange('2026-03-30', '2026-04-02')).toBe('30 March to 2 April')
  })
  it('adds a series finished that day', () => {
    expect(goldLabel([stone('2026-03-03', ['The Return of the King'], ['Middle-earth'])])).toBe(
      'Gold stone, 3 March: The Return of the King, series finished: Middle-earth',
    )
  })
})

describe('the counts line and the sentence', () => {
  const path = (n: number, gold = 0, lanterns = 0, benches = 0): GardenPath => ({
    year: 2026,
    stones: Array.from({ length: n }, (_, i) => ({ ...stone('2026-01-01', []), place: i })),
    gold,
    lanterns,
    benches,
  })
  const year = (plants: number, p?: GardenPath) => ({ plants: Array.from({ length: plants }), blooming: 0, path: p }) as unknown as YearGarden

  it('adds the stones to the counts line, or says only the stones in a year with no plants', () => {
    expect(countLine(year(48, path(212)))).toBe('48 plants · 0 in bloom · 212 stones')
    expect(countLine(year(0, path(1)))).toBe('1 stone')
    expect(countLine(year(3))).toBe('3 plants · 0 in bloom')
    expect(countLine(year(48, path(212)), false)).toBe('48 plants · 0 in bloom')
    // winter flowers everywhere by itself: the number would look wrong beside the picture
    expect(countLine(year(48, path(212)), true, 'winter')).toBe('48 plants · 212 stones')
  })

  it('says the path for a screen reader, leaving out parts with none', () => {
    expect(pathSentence(path(212, 31, 2), 9)).toBe('A path of 212 stones, 31 gold, 2 lanterns and 9 benches.')
    // the benches standing on the map, not one for every seven days in a row (T-0288)
    expect(pathSentence(path(344, 0, 0, 42), 1)).toBe('A path of 344 stones, 1 bench.')
    expect(pathSentence(path(344, 0, 0, 42))).toBe('A path of 344 stones.')
    expect(pathSentence(path(5, 1))).toBe('A path of 5 stones, 1 gold.')
    expect(pathSentence(path(1))).toBe('A path of 1 stone.')
    expect(pathSentence(undefined)).toBe('')
  })
})
