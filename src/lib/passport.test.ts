import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { mergeBooks } from './merge'
import {
  NOT_IN_PASSPORT,
  autoStamp,
  chosenStamp,
  countrySuggestions,
  inAPassport,
  ownChoices,
  passportFelt,
  passportOf,
  passportPages,
  passportSummary,
  passportViews,
  passportYears,
  stampDate,
  stampLabel,
  stampOf,
  stampShape,
  stampTilt,
} from './passport'

let n = 0
const book = (over: Partial<Book> = {}): Book => ({
  id: `b${++n}`,
  title: `Book ${n}`,
  authors: ['A'],
  color: '#aa5533',
  status: 'read',
  addedAt: 1,
  ...over,
})

describe('stampOf: which stamp a book gets', () => {
  it('maps places to a country (cities and regions too)', () => {
    expect(stampOf({ places: ['Paris (France)'] })).toEqual({ kind: 'country', name: 'France' })
    expect(stampOf({ places: ['London (England)'] })).toEqual({ kind: 'country', name: 'United Kingdom' })
    expect(stampOf({ places: ['Kyoto'] })).toEqual({ kind: 'country', name: 'Japan' })
  })

  it('takes the first country when there are two', () => {
    expect(stampOf({ places: ['Italy', 'France'] })).toEqual({ kind: 'country', name: 'Italy' })
  })

  it('a made-up world wins over a real country (Hanna)', () => {
    expect(stampOf({ places: ['London (England)', 'Hogwarts School of Witchcraft and Wizardry (Imaginary place)'] })).toEqual({ kind: 'land', name: 'Hogwarts' })
    expect(stampOf({ places: ['England', 'Narnia'] })).toEqual({ kind: 'land', name: 'Narnia' })
    expect(stampOf({ places: ['Velaris (Imaginary place)'] })).toEqual({ kind: 'land', name: 'Velaris' })
  })

  it('no place or no known place is no stamp', () => {
    expect(stampOf({})).toBeNull()
    expect(stampOf({ places: [] })).toBeNull()
    expect(stampOf({ places: ['4 Privet Drive'] })).toBeNull()
  })

  it('her choice wins; "-" takes it out; the choice is read as a map country or a land', () => {
    expect(stampOf({ places: ['France'], passportPlace: 'Spain' })).toEqual({ kind: 'country', name: 'Spain' })
    expect(stampOf({ places: ['France'], passportPlace: NOT_IN_PASSPORT })).toBeNull()
    expect(stampOf({ places: ['France'], passportPlace: 'narnia' })).toEqual({ kind: 'land', name: 'narnia' })
    expect(chosenStamp('  united kingdom ')).toEqual({ kind: 'country', name: 'United Kingdom' })
    expect(chosenStamp('')).toBeNull()
    // back to automatic: the field gone
    expect(autoStamp({ places: ['France'] })).toEqual({ kind: 'country', name: 'France' })
  })
})

describe('passportOf', () => {
  it('counts each book once per year at its first finish there, in order of the first stamp', () => {
    const a = book({ title: 'A', places: ['France'], finished: ['2027-05-01', '2027-03-12'] })
    const b = book({ title: 'B', places: ['Paris'], finished: ['2027-04-02'] })
    const c = book({ title: 'C', places: ['Japan'], finished: ['2027-02-01'], sleepRead: true })
    const d = book({ title: 'D', places: ['Narnia (Imaginary place)'], finished: ['2027-06-01'] })
    const e = book({ title: 'E', places: ['narnia'], finished: ['2027-07-01'] })
    const f = book({ title: 'F', places: [], finished: ['2027-01-05'] })
    const g = book({ title: 'G', places: ['France'], finished: ['2026-12-30'] })
    const h = book({ title: 'H', places: ['Italy'], finished: ['2027-08-01'], passportPlace: NOT_IN_PASSPORT })
    const w = book({ title: 'W', places: ['Peru'], finished: ['2027-08-01'], wish: true })
    const p = passportOf([a, b, c, d, e, f, g, h, w], 2027)
    expect(p.countries.map((s) => [s.name, s.first, s.books.map((x) => x.title)])).toEqual([
      ['Japan', '2027-02-01', ['C']],
      ['France', '2027-03-12', ['A', 'B']],
    ])
    expect(p.lands.map((s) => [s.name, s.books.map((x) => x.title)])).toEqual([['Narnia', ['D', 'E']]])
    expect(p.unplaced.map((x) => x.title)).toEqual(['F'])
    expect(p.stamped).toBe(5)
    expect(passportSummary(p)).toBe('2 countries · 5 books · 1 imaginary land')
    // a book finished in two years is in both passports
    const twice = book({ places: ['Spain'], finished: ['2027-01-02', '2028-01-02'] })
    expect(passportOf([twice], 2027).countries[0].name).toBe('Spain')
    expect(passportOf([twice], 2028).countries[0].first).toBe('2028-01-02')
  })

  it('changing the choice moves the stamp at once', () => {
    const a = book({ places: ['France'], finished: ['2027-03-01'] })
    expect(passportOf([{ ...a, passportPlace: 'Spain' }], 2027).countries.map((s) => s.name)).toEqual(['Spain'])
    expect(passportOf([{ ...a, passportPlace: 'Oz' }], 2027).lands.map((s) => s.name)).toEqual(['Oz'])
  })

  it('is empty on 1 January: one dashed empty stamp page', () => {
    const p = passportOf([book({ places: ['France'], finished: ['2026-12-31'] })], 2027)
    expect(passportSummary(p)).toBe('0 countries · 0 books · 0 imaginary lands')
    expect(passportPages(p).map((x) => x.kind)).toEqual(['cover', 'first', 'stamps', 'back'])
    expect(passportPages(p)[2]).toMatchObject({ empty: 'first-use' })
  })
})

describe('pages and views', () => {
  const books = ['France', 'Spain', 'Italy', 'Japan', 'Peru'].map((c, i) => book({ places: [c], finished: [`2027-0${i + 1}-01`] }))
  const lands = ['Narnia', 'Oz', 'Hogwarts'].map((l) => book({ places: [`${l} (Imaginary place)`], finished: ['2027-09-01'] }))

  it('two stamps per page, Imaginary lands at the back', () => {
    const pages = passportPages(passportOf([...books, ...lands], 2027))
    expect(pages.map((p) => p.kind)).toEqual(['cover', 'first', 'stamps', 'stamps', 'stamps', 'lands', 'lands', 'back'])
  })

  it('only made-up worlds: "No countries yet"', () => {
    const pages = passportPages(passportOf(lands, 2027))
    expect(pages[2]).toMatchObject({ kind: 'stamps', empty: 'no-countries' })
  })

  it('one page per view on a phone; cover, spreads and back cover on a wide screen', () => {
    expect(passportViews(8, false)).toHaveLength(8)
    expect(passportViews(8, true)).toEqual([[0], [1, 2], [3, 4], [5, 6], [7]])
    expect(passportViews(5, true)).toEqual([[0], [1, 2], [3], [4]])
  })
})

describe('years, shapes and words', () => {
  it('no passport before 2027; one per year from then', () => {
    expect(passportYears('2026-12-24')).toEqual([])
    expect(passportYears('2027-01-01')).toEqual([2027])
    expect(passportYears('2028-01-03')).toEqual([2027, 2028])
  })

  it('the shape and tilt stay the same for a name', () => {
    expect(stampShape('France')).toBe(stampShape('France'))
    expect(['circle', 'oval', 'rect', 'hex']).toContain(stampShape('Japan'))
    expect(['star', 'cloud']).toContain(stampShape('Narnia', 'land'))
    const t = stampTilt('France')
    expect(t).toBe(stampTilt('France'))
    expect(Math.abs(t)).toBeLessThanOrEqual(6)
  })

  it('dates, long names and the felt colour', () => {
    expect(stampDate('2027-03-12')).toBe('12 MAR 2027')
    expect(stampLabel({ places: ['Bosnia and Herz.'] })).toBe('Bosnia and Herzegovina')
    expect(stampLabel({ places: [] })).toBeNull()
    const p = passportOf([book({ places: ['France'], finished: ['2027-03-01'] })], 2027)
    expect(passportFelt(p)).toMatch(/^#[0-9a-f]{6}$/)
    expect(passportFelt(p)).toBe(passportFelt(p))
  })

  it('the picker: own places first, map countries for the search', () => {
    expect(ownChoices({ places: ['Paris (France)', 'Narnia'] })).toEqual([
      { value: 'France', label: 'France', kind: 'country' },
      { value: 'Narnia', label: 'Narnia ✨', kind: 'land' },
    ])
    expect(countrySuggestions('fra')[0]).toEqual({ value: 'France', label: 'France', kind: 'country' })
    expect(countrySuggestions('herzeg')[0].value).toBe('Bosnia and Herz.')
    expect(countrySuggestions('')).toEqual([])
  })

  it('the book panel row shows for books finished in 2027 or later', () => {
    expect(inAPassport({ finished: ['2026-12-31'] })).toBe(false)
    expect(inAPassport({ finished: ['2026-05-01', '2027-01-01'] })).toBe(true)
    expect(inAPassport({})).toBe(false)
  })
})

describe('saving (D-0002)', () => {
  it('a book saved before the field still gets its stamp; merging keeps her choice', () => {
    const old = JSON.parse(JSON.stringify(book({ places: ['France'], finished: ['2027-02-02'] }))) as Book
    expect('passportPlace' in old).toBe(false)
    expect(passportOf([old], 2027).countries[0].name).toBe('France')
    const keep = book({ title: 'Same' })
    const other = book({ title: 'Same', passportPlace: 'Spain' })
    expect(mergeBooks(keep, other).passportPlace).toBe('Spain')
  })
})

describe('place to country: the map\'s short names', () => {
  it('reads the full names of the map\'s short ones', () => {
    expect(stampOf({ places: ['Sarajevo (Bosnia and Herzegovina)'] })).toEqual({ kind: 'country', name: 'Bosnia and Herz.' })
    expect(stampOf({ places: ['Dominican Republic'] })).toEqual({ kind: 'country', name: 'Dominican Rep.' })
  })
})
