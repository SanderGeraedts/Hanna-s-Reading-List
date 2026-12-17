import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import {
  BOX_SET,
  CD_CASE,
  EREADER,
  bookFinish,
  MAX_CASES,
  bookKind,
  caseCount,
  casesOf,
  cdCaseDims,
  isSoftcover,
  shelfKind,
  shelfPages,
  cdLook,
  isBoxSet,
  cdCount,
  coverRoughness,
  hasFoil,
  isClassic,
  isThin,
  paperAge,
  paperTint,
  spineInitial,
  wearLevel,
} from './bookLooks'
import { BOOK_HEIGHT, bookDims, computeLayout } from './shelfLayout'

const book = (over: Partial<Book> = {}): Book => ({ id: 'b1', title: 'A Book', authors: ['Ann'], color: '#336699', status: 'want', addedAt: 0, ...over })
const NOW = Date.UTC(2026, 10, 30)

describe('what stands on the shelf for a book (BOOKS A)', () => {
  it('a paper copy wins over Storytel and e-book', () => {
    expect(bookKind(book({ formats: ['paperback', 'storytel'] }))).toBe('paper')
    expect(bookKind(book({ formats: ['hardcover', 'ebook'] }))).toBe('paper')
    expect(bookKind(book({ formats: ['library'] }))).toBe('paper')
  })
  it('an e-book only is an e-reader; an audiobook or Storytel only is a CD case', () => {
    expect(bookKind(book({ formats: ['ebook'] }))).toBe('ereader')
    expect(bookKind(book({ formats: ['ebook', 'audiobook'] }))).toBe('ereader')
    expect(bookKind(book({ formats: ['storytel'] }))).toBe('cd')
    expect(bookKind(book({ formats: ['audiobook'] }))).toBe('cd')
    // a Storytel import from before formats counts as Storytel
    expect(bookKind(book({ storytelId: 'x' }))).toBe('cd')
  })
  it('a book without a format stays a paper book', () => {
    expect(bookKind(book())).toBe('paper')
    expect(bookKind(book({ formats: ['other'] }))).toBe('paper')
  })
})

describe('materials by format', () => {
  it('classics are leather: genre Classics or first published before 1950', () => {
    expect(isClassic(book({ genres: ['Classics'] }))).toBe(true)
    expect(isClassic(book({ year: 1813 }))).toBe(true)
    expect(isClassic(book({ year: 1950 }))).toBe(false)
    expect(bookFinish(book({ year: 1890, formats: ['paperback'] }))).toBe('leather')
  })
  it('hardcover a dust jacket, paperback gloss, library and borrowed a library cover', () => {
    expect(bookFinish(book({ formats: ['hardcover'] }))).toBe('jacket')
    expect(bookFinish(book({ formats: ['paperback'] }))).toBe('gloss')
    expect(bookFinish(book())).toBe('gloss')
    expect(bookFinish(book({ formats: ['borrowed'] }))).toBe('library')
    expect(bookFinish(book({ formats: ['library', 'hardcover'] }))).toBe('library')
  })
  it('CD cases are the shiniest, fabric e-reader cases the most matte', () => {
    const cd = coverRoughness(book({ formats: ['storytel'] }))
    const fabric = coverRoughness(book({ formats: ['ebook'] }))
    const paper = coverRoughness(book({ formats: ['paperback'] }))
    expect(cd).toBeLessThan(paper)
    expect(fabric).toBeGreaterThan(paper)
  })
})

describe('old paper', () => {
  it('yellows mostly by the year published, a little by how long she has had it', () => {
    const fresh = paperAge(book({ year: 2025, addedAt: NOW }), NOW)
    const old = paperAge(book({ year: 1960, addedAt: NOW }), NOW)
    const kept = paperAge(book({ year: 2025, addedAt: NOW - 10 * 365.25 * 86_400_000 }), NOW)
    expect(fresh).toBe(0)
    expect(old).toBeGreaterThan(0.6)
    expect(kept).toBeGreaterThan(0)
    expect(kept).toBeLessThan(old)
  })
  it('a wish is shop-new; a book without a year only ages with time', () => {
    expect(paperAge(book({ year: 1900, wish: true }), NOW)).toBe(0)
    expect(paperAge(book({ addedAt: NOW }), NOW)).toBe(0)
  })
  it('tints from white to a warm yellow', () => {
    expect(paperTint(0)).toBe('#ffffff')
    expect(paperTint(1)).toBe('#ecce96')
    expect(paperTint(5)).toBe('#ecce96')
  })
})

describe('wear', () => {
  it('none on an unread book or a wish, more with every read (sleep reads too)', () => {
    expect(wearLevel(book())).toBe(0)
    expect(wearLevel(book({ status: 'read', wish: true }))).toBe(0)
    const once = wearLevel(book({ status: 'read' }))
    const thrice = wearLevel(book({ status: 'read', readCount: 3 }))
    const sleep = wearLevel(book({ status: 'read', sleepRead: true }))
    expect(once).toBeGreaterThan(0)
    expect(thrice).toBeGreaterThan(once)
    expect(sleep).toBe(once)
    expect(wearLevel(book({ status: 'read', readCount: 40 }))).toBe(1)
  })
})

describe('thin books, foil and the initial', () => {
  it('a paper book under 120 pages is thin', () => {
    expect(isThin(book({ pages: 96 }))).toBe(true)
    expect(isThin(book({ pages: 120 }))).toBe(false)
    expect(isThin(book())).toBe(false)
    expect(isThin(book({ pages: 60, formats: ['storytel'] }))).toBe(false)
  })
  it('the initial skips a leading article', () => {
    expect(spineInitial('The Hobbit')).toBe('H')
    expect(spineInitial('a little life')).toBe('L')
    expect(spineInitial('Emma')).toBe('E')
    expect(spineInitial('"Quoted"')).toBe('Q')
    expect(spineInitial('')).toBe('?')
  })
  it('foil on fantasy, romance and romantasy', () => {
    expect(hasFoil(book({ genres: ['Fantasy'] }))).toBe(true)
    expect(hasFoil(book({ genres: ['Romantasy'] }))).toBe(true)
    expect(hasFoil(book({ genres: ['Romance'] }))).toBe(true)
    expect(hasFoil(book({ genres: ['Crime'] }))).toBe(false)
    expect(hasFoil(book())).toBe(false)
  })
})

describe('CD cases and e-readers on the shelf', () => {
  // CD/E-READER TAKE 2 (Hanna, 2 Dec) replaces 1 Dec's one case that grew fatter with the hours
  it('one case is a real jewel case: square-ish and thin (142 × 125 × 10 mm), shorter than the books', () => {
    expect(CD_CASE.w / CD_CASE.h).toBeCloseTo(142 / 125, 2)
    expect(CD_CASE.t / CD_CASE.h).toBeCloseTo(10 / 125, 2)
    expect(CD_CASE.h).toBeLessThan(BOOK_HEIGHT.min)
  })
  it('under 10 hours: several thin cases standing together, one per 3 hours (rounded up, at least 1)', () => {
    expect(cdCount(undefined)).toBe(1)
    expect(cdCount(620)).toBe(9)
    expect(caseCount(undefined)).toBe(1)
    expect(caseCount(60)).toBe(1)
    expect(caseCount(180)).toBe(1)
    expect(caseCount(181)).toBe(2)
    expect(caseCount(540)).toBe(3)
    expect(caseCount(600)).toBe(4)
    expect(cdCaseDims(undefined).t).toBe(CD_CASE.t)
    expect(cdCaseDims(300).t).toBeCloseTo(2 * CD_CASE.t)
    expect(cdCaseDims(600).t).toBeCloseTo(4 * CD_CASE.t)
    expect(cdCaseDims(600).h).toBe(CD_CASE.h)
    expect(casesOf(book({ formats: ['storytel'], minutes: 500 }))).toBe(3)
  })
  it('over 10 hours a box set as wide as the cases inside, still growing with the length', () => {
    expect(isBoxSet(600)).toBe(false)
    expect(isBoxSet(601)).toBe(true)
    const box = cdCaseDims(660)
    expect(box.h).toBe(BOX_SET.h)
    expect(box.t).toBeCloseTo(4 * CD_CASE.t + BOX_SET.card)
    expect(cdCaseDims(1500).t).toBeCloseTo(9 * CD_CASE.t + BOX_SET.card)
    expect(cdCaseDims(1500).t).toBeGreaterThan(cdCaseDims(900).t)
    expect(cdCaseDims(100_000).t).toBeCloseTo(MAX_CASES * CD_CASE.t + BOX_SET.card)
    expect(BOX_SET.h).toBeLessThan(0.24)
    expect(cdLook(book({ formats: ['storytel'], minutes: 620 }))).toBe('boxset')
    expect(cdLook(book({ formats: ['storytel'], minutes: 300 }))).toBe('case')
  })
  it('the shelf gives them their own sizes', () => {
    const cd = bookDims(book({ formats: ['storytel'], minutes: 420 }))
    expect(cd.w).toBe(CD_CASE.w)
    expect(cd.h).toBe(CD_CASE.h)
    expect(bookDims(book({ formats: ['storytel'], minutes: 720 })).h).toBe(BOX_SET.h)
    expect(bookDims(book({ formats: ['ebook'] }))).toEqual(EREADER)
  })
})

describe('off the Digital bookcase every book is a paper book (Hanna, 2 Dec)', () => {
  const audio = book({ formats: ['audiobook'], minutes: 600, pages: 600 })
  const ebook = book({ formats: ['ebook'], pages: 340 })
  it('e-books and audiobooks stand as paper books, paper books stay paper', () => {
    expect(shelfKind(audio, false)).toBe('paper')
    expect(shelfKind(ebook, false)).toBe('paper')
    expect(shelfKind(audio, true)).toBe('cd')
    expect(shelfKind(ebook, true)).toBe('ereader')
    expect(shelfKind(book({ formats: ['paperback', 'storytel'] }), false)).toBe('paper')
  })
  it('an audiobook as a book is as thick as its estimated pages: 10 hours is a ~340-page book', () => {
    expect(shelfPages(audio, false)).toBe(343)
    expect(shelfPages(audio, true)).toBe(600)
    const asBook = bookDims(audio, undefined, false)
    const paper = bookDims(book({ id: audio.id, formats: ['paperback'], pages: 343 }))
    expect(asBook).toEqual(paper)
    // an e-book as a book goes by its pages, like a paper book
    expect(bookDims(ebook, undefined, false)).toEqual(bookDims(book({ id: ebook.id, formats: ['paperback'], pages: 340 })))
  })
  it('a paperback look in the book colour: soft card cover, its own roughness, thin by estimated pages', () => {
    expect(isSoftcover(audio, false)).toBe(true)
    expect(isSoftcover(audio, true)).toBe(false)
    expect(coverRoughness(audio, false)).toBe(coverRoughness(book({ formats: ['paperback'] })))
    // 3 hours is ~103 estimated pages: a thin book
    expect(isThin(book({ formats: ['storytel'], minutes: 180 }), false)).toBe(true)
    expect(isThin(book({ formats: ['storytel'], minutes: 180 }), true)).toBe(false)
  })
})

describe('the CD look and the book look on the shelf', () => {
  it('the layout draws the digital look only when asked', () => {
    const audio = book({ id: 'a', formats: ['audiobook'], minutes: 400 })
    const digital = computeLayout([audio], { digital: true })
    const books = computeLayout([audio], { digital: false })
    expect(digital.dims.get('a')!.h).toBe(CD_CASE.h)
    expect(books.dims.get('a')!.h).toBeGreaterThanOrEqual(BOOK_HEIGHT.min)
  })
})

describe('the size mix', () => {
  const many = Array.from({ length: 300 }, (_, i) => book({ id: `b${i}`, title: `Book ${i}` }))
  it('spans pocket book to tall hardcover (about 1.5×), and fits under the shelf above', () => {
    const hs = many.map((b) => bookDims(b).h)
    expect(Math.max(...hs) / Math.min(...hs)).toBeGreaterThan(1.4)
    expect(Math.max(...hs)).toBeLessThanOrEqual(BOOK_HEIGHT.max)
    expect(BOOK_HEIGHT.max / BOOK_HEIGHT.min).toBeCloseTo(1.5, 5)
  })
  it('widths vary too when no cover shape is known; a known cover shape is kept', () => {
    const ratios = new Set(many.map((b) => Math.round((bookDims(b).w / bookDims(b).h) * 100)))
    expect(ratios.size).toBeGreaterThan(5)
    const d = bookDims(book({ coverAspect: 0.7 }))
    expect(d.w / d.h).toBeCloseTo(0.7, 6)
  })
  it('is the same every time for a book', () => {
    expect(bookDims(many[7])).toEqual(bookDims({ ...many[7] }))
  })
  it('keeps a series at one height and one width', () => {
    const series = [1, 2, 3].map((n) => book({ id: `s${n}`, title: `Saga ${n}`, series: 'Saga', seriesIndex: n }))
    const { dims } = computeLayout(series)
    expect(new Set(series.map((b) => dims.get(b.id)!.h)).size).toBe(1)
    expect(new Set(series.map((b) => dims.get(b.id)!.w)).size).toBe(1)
  })
})

describe('soft covers', () => {
  it('paperbacks and books without a format are soft; hardcovers, classics, CDs and e-readers are not', async () => {
    const { isSoftcover } = await import('./bookLooks')
    expect(isSoftcover(book({ formats: ['paperback'] }))).toBe(true)
    expect(isSoftcover(book())).toBe(true)
    expect(isSoftcover(book({ formats: ['library'] }))).toBe(true)
    expect(isSoftcover(book({ formats: ['library', 'hardcover'] }))).toBe(false)
    expect(isSoftcover(book({ formats: ['hardcover'] }))).toBe(false)
    expect(isSoftcover(book({ year: 1890 }))).toBe(false)
    expect(isSoftcover(book({ formats: ['storytel'] }))).toBe(false)
  })
})

describe('spine parts', () => {
  it('a series shares one band pattern and shows its number; a book on its own has the usual bands', async () => {
    const { spineParts } = await import('./bookLooks')
    const a = spineParts(book({ id: 'a' }), { key: 'saga', index: 2 })
    const b = spineParts(book({ id: 'b' }), { key: 'saga', index: 3 })
    expect(a.bands).toBe(b.bands)
    expect(a.seriesNumber).toBe(2)
    expect(b.seriesNumber).toBe(3)
    const solo = spineParts(book(), { key: '' })
    expect(solo.bands).toBe(0)
    expect(solo.seriesNumber).toBeUndefined()
  })
  it('a library label for library and borrowed books, a price tag on a wish, creases on a re-read paperback (T-0227: read once is fresh)', async () => {
    const { spineParts } = await import('./bookLooks')
    expect(spineParts(book({ formats: ['borrowed'], authors: ['Jane Austen'] })).label).toBe('AUS')
    expect(spineParts(book({ wish: true, price: 12.5 })).priceTag).toBe('€12.50')
    expect(spineParts(book({ price: 12.5 })).priceTag).toBeUndefined()
    expect(spineParts(book({ status: 'read', formats: ['paperback'] })).creases).toBe(0)
    expect(spineParts(book({ status: 'read', readCount: 3, formats: ['paperback'] })).creases).toBe(3)
    expect(spineParts(book({ status: 'read', readCount: 6, formats: ['paperback'] })).creases).toBe(9)
    expect(spineParts(book({ status: 'read', formats: ['hardcover'] })).creases).toBe(0)
  })
  it('the two-tone band only from a clean saved colour', async () => {
    const { spineParts } = await import('./bookLooks')
    expect(spineParts(book({ accent: '#AABBCC' })).accent).toBe('#aabbcc')
    expect(spineParts(book({ accent: 'red' as string })).accent).toBeUndefined()
    expect(spineParts(book()).accent).toBeUndefined()
  })
})

describe('the designed plain cover', () => {
  it('gets a small ornament by genre: sword, teacup, moon…', async () => {
    const { coverOrnament } = await import('./bookLooks')
    expect(coverOrnament(book({ genres: ['Fantasy'] }))).toBe('sword')
    expect(coverOrnament(book({ genres: ['Cozy'] }))).toBe('teacup')
    expect(coverOrnament(book({ genres: ['Horror'] }))).toBe('moon')
    expect(coverOrnament(book({ genres: ['Romance'] }))).toBe('heart')
    expect(coverOrnament(book({ genres: ['Crime'] }))).toBe('magnifier')
    expect(coverOrnament(book({ genres: ['Unknown', 'Classics'] }))).toBe('quill')
    expect(coverOrnament(book())).toBe('flourish')
    expect(coverOrnament(book({ sleepRead: true }))).toBe('moon')
  })
})
