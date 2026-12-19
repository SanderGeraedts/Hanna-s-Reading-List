import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { hexToHsl } from './library'
import { LETTERS } from './alphabet'
import { SCARF_INK, YARN_CREAM, azScarf, contrast, softYarn, stitchInk } from './azScarf'

/** The knitted scarf of the title A–Z plan (T-0249). */

const TODAY = '2026-12-19'
let n = 0
const read = (title: string, finished: string[], over: Partial<Book> = {}): Book => ({
  id: `b${++n}`,
  title,
  authors: ['Someone'],
  color: '#7b2d26',
  status: 'read',
  addedAt: 0,
  finished,
  ...over,
})

/** a book for every letter, finished one a week from 5 January, Z first */
const alphabet = (count = 26) =>
  [...LETTERS]
    .reverse()
    .slice(0, count)
    .map((l, i) => read(`${l}${l.toLowerCase()} book`, [`2026-${String(1 + Math.floor(i / 4)).padStart(2, '0')}-${String(5 + (i % 4) * 7).padStart(2, '0')}`]))

describe('azScarf', () => {
  it('knits one stripe per finished title letter, in the order the letters were finished', () => {
    const books = [
      read('Nettle', ['2026-03-02']),
      read('Circe', ['2026-01-10']),
      read('The Tide', ['2026-02-01']), // D-0144: an article title counts for the next word, T
      read('Apple', ['2026-02-01']), // the same day as The Tide: A before T
      read('Ash', ['2026-05-01']), // A again: counted once
      read('Bedtime', ['2026-01-01'], { sleepRead: true }), // a sleep read never counts
      read('Older', ['2025-06-01']), // another year
      read('Reading', [], { status: 'reading' }),
    ]
    const s = azScarf(books, 2026, TODAY)
    expect(s.stripes.map((x) => x.letter)).toEqual(['C', 'A', 'T', 'N'])
    expect(s.stripes.map((x) => x.day)).toEqual(['2026-01-10', '2026-02-01', '2026-02-01', '2026-03-02'])
    expect(s.finished).toBe(false)
    expect(s.finishedOn).toBeUndefined()
  })

  it('keeps the day a letter was first done, and the colour of the book she picked for it', () => {
    const first = read('Moss', ['2026-02-01'], { color: '#1f4e5f' })
    const picked = read('Meadow', ['2026-06-01'], { color: '#c9a227', alphabetPicks: ['title:2026:M'] })
    const s = azScarf([read('Zinc', ['2026-03-01']), picked, first], 2026, TODAY)
    expect(s.stripes.map((x) => x.letter)).toEqual(['M', 'Z'])
    expect(s.stripes[0].book.id).toBe(picked.id)
    expect(s.stripes[0].day).toBe('2026-02-01')
    expect(s.stripes[0].yarn).toBe(softYarn('#c9a227'))
  })

  it('a past year keeps its own scarf; a year with nothing finished has no stripes', () => {
    const books = [read('Ember', ['2025-04-01']), read('Fern', ['2026-04-01'])]
    expect(azScarf(books, 2025, TODAY).stripes.map((x) => x.letter)).toEqual(['E'])
    expect(azScarf(books, 2027, TODAY).stripes).toEqual([])
  })

  it('is finished at 26 letters, with the day of the 26th, and not at 25', () => {
    const all = azScarf(alphabet(26), 2026, TODAY)
    expect(all.stripes).toHaveLength(26)
    expect(all.finished).toBe(true)
    expect(all.finishedOn).toBe(all.stripes.at(-1)!.day)
    expect(all.stripes[0].letter).toBe('Z')
    const almost = azScarf(alphabet(25), 2026, TODAY)
    expect(almost.stripes).toHaveLength(25)
    expect(almost.finished).toBe(false)
    expect(almost.finishedOn).toBeUndefined()
  })

  it('a book without a colour gives a cream stripe', () => {
    const s = azScarf([read('Quill', ['2026-01-02'], { color: '' }), read('Rowan', ['2026-01-03'], { color: undefined as unknown as string })], 2026, TODAY)
    expect(s.stripes.map((x) => x.yarn)).toEqual([YARN_CREAM, YARN_CREAM])
    expect(s.stripes[0].ink).toBe(SCARF_INK)
  })
})

describe('softYarn', () => {
  const covers = ['#7b2d26', '#1f4e5f', '#2f5d3a', '#c9a227', '#5a3d80', '#b85c38', '#2d4a7a', '#8a3b5c', '#4e6b3c', '#a3485a', '#3b6e6e', '#d08a4a', '#6c4a8c', '#9b7b2f', '#2c3e50', '#b07aa1', '#ff0000', '#0000ff', '#000000', '#336']

  it('is lighter and less saturated than the cover', () => {
    for (const c of covers) {
      const [, s0, l0] = hexToHsl(c.length === 4 ? `#${[...c.slice(1)].map((x) => x + x).join('')}` : c)
      const [, s1, l1] = hexToHsl(softYarn(c))
      expect(l1, c).toBeGreaterThan(l0)
      expect(s1, c).toBeLessThan(s0 || 1)
    }
  })

  it('follows the cover: different covers give different yarn', () => {
    expect(softYarn('#7b2d26')).not.toBe(softYarn('#1f4e5f'))
    expect(softYarn('#7b2d26')).not.toBe(YARN_CREAM)
  })

  it('stitches every letter at 3:1 or more, with ink or cream picked by contrast', () => {
    for (let r = 0; r < 256; r += 51)
      for (let g = 0; g < 256; g += 51)
        for (let b = 0; b < 256; b += 51) {
          const cover = `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`
          const yarn = softYarn(cover)
          const ink = stitchInk(yarn)
          expect(contrast(ink, yarn), cover).toBeGreaterThanOrEqual(3)
          const other = ink === SCARF_INK ? YARN_CREAM : SCARF_INK
          expect(contrast(ink, yarn)).toBeGreaterThanOrEqual(contrast(other, yarn))
        }
  })

  it('a broken colour is cream', () => {
    expect(softYarn('red')).toBe(YARN_CREAM)
    expect(softYarn(undefined)).toBe(YARN_CREAM)
  })
})
