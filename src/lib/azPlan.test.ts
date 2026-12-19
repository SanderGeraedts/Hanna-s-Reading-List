import { describe, expect, it, vi } from 'vitest'
import type { Book } from './library'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const { LETTERS } = await import('./alphabet')
const { daysFor, makePlan, pagePlanYear, pickPatches, planBooks, planChoices, planState, planYearFor, planYearOpen, readingPace, removePatch, statusLines, PACE_GUESS } = await import(
  './azPlan'
)

const book = (id: string, title: string, extra: Partial<Book> = {}): Book => ({
  id,
  title,
  authors: ['Someone'],
  color: '#888888',
  status: 'want',
  addedAt: 0,
  pileFrom: '2026-12-01',
  ...extra,
})

const TODAY = '2026-12-19'
// 30 books of 365 pages in the last 12 months: 30 pages a day
const finishes = Array.from({ length: 30 }, (_, i) =>
  book(`f${i}`, `Finished ${i}`, { status: 'read', readCount: 1, pages: 365, finished: [`2026-${String(1 + (i % 11)).padStart(2, '0')}-10`] }),
)

const TITLES: Record<string, string> = {
  B: 'Bright Future',
  G: 'Grisha One',
  R: 'Ruin and Rising',
  S: 'Siege and Storm',
}
/** 20 picks for A–T: long (600 pages) and short (150) books, a series G → S → R, B not out yet. */
function plan2027(): Book[] {
  const picks = LETTERS.slice(0, 20).map((l, i) =>
    book(`p${l}`, TITLES[l] ?? `${l}-title`, {
      azPlan: `2027:${l}`,
      pages: i % 2 ? 150 : 600,
      ...(l === 'B' && { releaseDate: '2027-06-10' }),
      ...(l === 'G' && { series: 'Grisha', seriesIndex: 1 }),
      ...(l === 'S' && { series: 'Grisha', seriesIndex: 2 }),
      ...(l === 'R' && { series: 'Grisha', seriesIndex: 3 }),
    }),
  )
  // her other planned books, from the Calendar
  const others = ['2027-01-01', '2027-01-02', '2027-03-15'].map((d, i) => book(`o${i}`, `Zz other ${i}`, { planned: d }))
  return [...finishes, ...picks, ...others]
}
const apply = (books: Book[], patches: Map<string, Partial<Book>>) => books.map((b) => ({ ...b, ...patches.get(b.id) }))

describe('the A–Z plan (T-0248)', () => {
  it('plans next year from 1 December', () => {
    expect(planYearFor('2026-11-30')).toBe(2026)
    expect(planYearFor('2026-12-01')).toBe(2027)
  })

  it('reads her pace from the last 12 months, with a guess when there is nothing to go on', () => {
    expect(readingPace(finishes, TODAY)).toMatchObject({ perDay: 30, guess: false, average: 365 })
    expect(readingPace([book('x', 'X')], TODAY)).toMatchObject({ perDay: PACE_GUESS, guess: true })
  })

  it('gives a longer book more days than a shorter one at the same pace', () => {
    const pace = readingPace(finishes, TODAY)
    expect(daysFor(book('l', 'Long', { pages: 600 }), pace)).toBe(20)
    expect(daysFor(book('s', 'Short', { pages: 150 }), pace)).toBe(5)
    // no pages: her average book
    expect(daysFor(book('n', 'None'), pace)).toBe(12)
  })

  it('Make my plan: 20 picks and 6 empty letters spread over 2027', () => {
    const books = plan2027()
    const made = makePlan(books, 2027, TODAY)
    const after = apply(books, made.patches)
    const picks = after.filter((b) => b.azPlan)
    expect(picks).toHaveLength(20)
    // every pick gets a day in 2027, the last on or before 31 December
    for (const b of picks) expect(b.planned! >= '2027-01-01' && b.planned! <= '2027-12-31').toBe(true)
    expect(made.moved).toBe(20)
    expect(made.to! <= '2027-12-31').toBe(true)
    // 26 slots: the 6 empty letters keep a slot, which is not saved
    expect(made.order).toHaveLength(26)
    expect(made.order.filter((s) => !s.bookId).map((s) => s.letter).sort()).toEqual(['U', 'V', 'W', 'X', 'Y', 'Z'])
    // never two planned starts on one day, her other planned books included
    const all = after.map((b) => b.planned).filter(Boolean)
    expect(new Set(all).size).toBe(all.length)
    // never two long books side by side
    for (let i = 1; i < made.order.length; i++) expect(made.order[i - 1].long && made.order[i].long).toBe(false)
    expect(made.order.filter((s) => s.long)).toHaveLength(10)
    // the series in order
    const day = (id: string) => after.find((b) => b.id === id)!.planned!
    expect(day('pG') < day('pS')).toBe(true)
    expect(day('pS') < day('pR')).toBe(true)
    // a book not out yet starts on or after its release
    expect(day('pB') >= '2027-06-10').toBe(true)
    // the days run in reading order
    expect(made.order.map((s) => s.day)).toEqual([...made.order.map((s) => s.day)].sort())
    // a long book gets more of the year than a short one: the gap to the next start
    const gaps = { long: [] as number[], short: [] as number[] }
    for (let i = 0; i < made.order.length - 1; i++) {
      const s = made.order[i]
      if (!s.bookId || s.bookId === 'pB') continue
      const gap = (Date.parse(made.order[i + 1].day) - Date.parse(s.day)) / 86_400_000
      ;(s.long ? gaps.long : gaps.short).push(gap)
    }
    const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length
    expect(mean(gaps.long)).toBeGreaterThan(mean(gaps.short))
    // the plan's state: made, on plan
    expect(statusLines(planState(after, 2027, TODAY), 2027)).toEqual({ lines: ['On plan ✓'], replan: false, make: false })
  })

  it('Re-plan after a book was started early moves only the books not yet started, from today on', () => {
    const planned = apply(plan2027(), makePlan(plan2027(), 2027, TODAY).patches)
    const late = planned.filter((b) => b.azPlan && b.planned! > '2027-05-01').sort((a, b) => a.planned!.localeCompare(b.planned!))[0]
    const early = { ...late, status: 'reading' as const, started: ['2027-02-20'] }
    const books = planned.map((b) => (b.id === early.id ? early : b))
    const today = '2027-03-01'
    const state = planState(books, 2027, today)
    expect(state.ahead.map((b) => b.id)).toEqual([early.id])
    // the books whose day passed before 1 March are behind: that line comes first
    expect(state.behind.length).toBeGreaterThan(0)
    expect(statusLines({ ...state, behind: [] }, 2027).lines).toEqual([`Ahead of plan: you started ${early.title} early.`])

    const re = makePlan(books, 2027, today)
    const after = apply(books, re.patches)
    // the started book isn't given a new day: its day is settled on the day she started it
    expect(after.find((b) => b.id === early.id)!.planned).toBe('2027-02-20')
    for (const b of after.filter((x) => x.azPlan && x.status === 'want')) {
      expect(b.planned! >= today && b.planned! <= '2027-12-31').toBe(true)
    }
    // other planned books (from the Calendar) don't move
    for (const id of ['o0', 'o1', 'o2']) expect(re.patches.has(id)).toBe(false)
    expect(statusLines(planState(after, 2027, today), 2027).lines).toEqual(['On plan ✓'])
  })

  it('removing a book clears its plan letter and its day', () => {
    expect(removePatch()).toEqual({ azPlan: undefined, planned: undefined })
    const books = apply(plan2027(), makePlan(plan2027(), 2027, TODAY).patches)
    const after = books.map((b) => (b.id === 'pC' ? { ...b, ...removePatch() } : b))
    expect(after.find((b) => b.id === 'pC')).toMatchObject({ azPlan: undefined, planned: undefined })
    expect(planBooks(after, 2027).has('C')).toBe(false)
  })

  it('a book picked after the plan has no day until Re-plan', () => {
    const books = apply(plan2027(), makePlan(plan2027(), 2027, TODAY).patches)
    const extra = book('u', 'Uprooted', { pages: 400 })
    const picked = apply([...books, extra], pickPatches([...books, extra], 2027, 'U', 'u'))
    expect(statusLines(planState(picked, 2027, TODAY), 2027)).toEqual({ lines: ['1 book has no start day yet.'], replan: true, make: false })
  })

  it('offers an article title under both letters, picks set its letter, and a move empties the other letter', () => {
    const nc = book('nc', 'The Night Circus')
    const books = [nc, book('w', 'Nevernight', { wish: true }), book('r', 'Nettle', { status: 'read', readCount: 1 }), book('soon', 'Nova', { published: '2027-03' })]
    expect(planChoices(books, 2027, 'T', TODAY).map((c) => c.book.id)).toEqual(['nc'])
    expect(planChoices(books, 2027, 'N', TODAY).map((c) => [c.book.id, c.tag?.kind])).toEqual([
      ['nc', undefined],
      ['w', 'wish'],
      ['soon', 'out'],
    ])
    const t = apply(books, pickPatches(books, 2027, 'T', 'nc'))
    expect(t.find((b) => b.id === 'nc')).toMatchObject({ azPlan: '2027:T', titleLetter: 'T' })
    expect(planChoices(t, 2027, 'N', TODAY)[0].tag).toEqual({ kind: 'picked', letter: 'T' })
    // picking it for N moves it: T is empty again, and its day goes
    const withDay = t.map((b) => (b.id === 'nc' ? { ...b, planned: '2027-02-01' } : b))
    const n = apply(withDay, pickPatches(withDay, 2027, 'N', 'nc'))
    expect(n.find((b) => b.id === 'nc')).toMatchObject({ azPlan: '2027:N', titleLetter: 'N', planned: undefined })
    expect([...planBooks(n, 2027).keys()]).toEqual(['N'])
  })

  it('says nothing is picked yet, and offers Make my plan once something is', () => {
    expect(statusLines(planState([], 2027, TODAY), 2027).lines).toEqual(['Pick a book for a letter to start your 2027 plan.'])
    expect(statusLines(planState([book('a', 'Atlas', { azPlan: '2027:A' })], 2027, TODAY), 2027)).toEqual({ lines: [], replan: false, make: true })
  })
})

/** The plan's rules, whatever the day: one planned start a day, never before release, never past 31 December. */
function expectRules(books: Book[], year: number, today: string) {
  const days = books.map((b) => b.planned).filter((d): d is string => !!d)
  expect(new Set(days).size).toBe(days.length)
  for (const b of books.filter((x) => x.azPlan?.startsWith(`${year}:`) && x.planned)) {
    expect(b.planned! >= today && b.planned! <= `${year}-12-31`).toBe(true)
    if (b.releaseDate) expect(b.planned! >= b.releaseDate).toBe(true)
  }
}

describe('the A–Z plan send-back (T-0248)', () => {
  it('only ever opens a real year, and never saves a plan with a bad one', () => {
    for (const bad of [2027.5, 'abc', 1999, 99999, '', undefined, NaN]) expect(pagePlanYear(bad, finishes, TODAY)).toBe(2027)
    expect(pagePlanYear(2026, finishes, TODAY)).toBe(2026)
    expect(pagePlanYear('2027', finishes, TODAY)).toBe(2027)
    expect(pagePlanYear(2028, finishes, TODAY)).toBe(2027)
    // back to the first year she finished a book
    const old = [...finishes, book('old', 'Old', { status: 'read', readCount: 1, finished: ['2019-05-01'] })]
    expect(pagePlanYear(2019, old, TODAY)).toBe(2019)
    expect(pagePlanYear(2018, old, TODAY)).toBe(2027)
    const a = [book('a', 'Atlas')]
    expect(pickPatches(a, 2027.5, 'A', 'a').size).toBe(0)
    expect(pickPatches(a, Number('abc'), 'A', 'a').size).toBe(0)
    expect(pickPatches(a, 2027, 'a', 'a').size).toBe(0)
    expect(pickPatches(a, 2027, 'A', 'a').get('a')).toEqual({ azPlan: '2027:A' })
  })

  it('in December this year is done: only next year can be changed', () => {
    expect(planYearOpen(2026, TODAY)).toBe(false)
    expect(planYearOpen(2027, TODAY)).toBe(true)
    expect(planYearOpen(2026, '2026-11-30')).toBe(true)
  })

  it('a book out after the plan year is not offered, and a stale pick says so with no Re-plan', () => {
    const later = book('l', 'Lighthouse', { releaseDate: '2028-03-01' })
    const books = [later, book('a', 'Atlas')]
    expect(planChoices(books, 2027, 'L', TODAY)).toEqual([])
    expect(planChoices(books, 2028, 'L', TODAY).map((c) => c.tag)).toEqual([{ kind: 'out', day: '2028-03-01' }])
    // picked before (or its release moved): Make my plan gives it no day, and the line is honest
    const picked = books.map((b) => ({ ...b, azPlan: b.id === 'l' ? '2027:L' : '2027:A' }))
    const made = makePlan(picked, 2027, TODAY)
    expect(made.unplaced).toEqual(['l'])
    const after = apply(picked, made.patches)
    const lines = statusLines(planState(after, 2027, TODAY), 2027)
    expect(lines).toEqual({ lines: ['Lighthouse comes out in 2028, after your 2027 plan.'], replan: false, make: false })
    // a day it had (planned before its release moved) goes at Re-plan
    const stale = picked.map((b) => (b.id === 'l' ? { ...b, planned: '2027-05-01' } : b))
    expect(makePlan(stale, 2027, TODAY).patches.get('l')).toEqual({ planned: undefined })
    // alone in the plan: no Make my plan that can't do anything
    expect(statusLines(planState([picked[0]], 2027, TODAY), 2027)).toEqual({ lines: ['Lighthouse comes out in 2028, after your 2027 plan.'], replan: false, make: false })
  })

  it('late in the year: A–E and Z out on 31 Dec never share a day or start before release (28 Dec 2027)', () => {
    const today = '2027-12-28'
    const picks = ['A', 'B', 'C', 'D', 'E', 'Z'].map((l) => book(`p${l}`, `${l}-title`, { azPlan: `2027:${l}`, pages: 300, ...(l === 'Z' && { releaseDate: '2027-12-31' }) }))
    const books = [...finishes, ...picks]
    const made = makePlan(books, 2027, today)
    const after = apply(books, made.patches)
    expectRules(after, 2027, today)
    // 4 days left for 6 books: 4 get a day, 2 don't, and the empty letters keep none
    expect(made.order.every((s) => s.bookId)).toBe(true)
    expect(after.filter((b) => b.azPlan && b.planned)).toHaveLength(4)
    expect(made.unplaced).toHaveLength(2)
    const s = statusLines(planState(after, 2027, today), 2027)
    expect(s.replan).toBe(false)
    expect(s.lines).toEqual([`No free day left in 2027 for ${made.unplaced.map((id) => id.slice(1)).sort().join(' and ')}.`])
  })

  it('late in the year: 4 picks with a series and a release, her other books on 29–31 Dec (27 Dec 2027)', () => {
    const today = '2027-12-27'
    const picks = [
      book('pG', 'Grisha One', { azPlan: '2027:G', series: 'Grisha', seriesIndex: 1 }),
      book('pS', 'Siege and Storm', { azPlan: '2027:S', series: 'Grisha', seriesIndex: 2 }),
      book('pR', 'Ruin', { azPlan: '2027:R', releaseDate: '2027-12-30' }),
      book('pA', 'Atlas', { azPlan: '2027:A' }),
    ]
    const others = ['2027-12-29', '2027-12-30', '2027-12-31'].map((d, i) => book(`o${i}`, `Other ${i}`, { planned: d }))
    const books = [...finishes, ...picks, ...others]
    const made = makePlan(books, 2027, today)
    const after = apply(books, made.patches)
    expectRules(after, 2027, today)
    // only 27 and 28 Dec are free: two books get them, R (out 30 Dec) can't
    expect(after.filter((b) => b.azPlan && b.planned).map((b) => b.planned).sort()).toEqual(['2027-12-27', '2027-12-28'])
    expect(made.unplaced).toContain('pR')
    const day = (id: string) => after.find((b) => b.id === id)!.planned
    if (day('pS')) expect(day('pG')! < day('pS')!).toBe(true)
    for (const id of ['o0', 'o1', 'o2']) expect(made.patches.has(id)).toBe(false)
    expect(statusLines(planState(after, 2027, today), 2027).replan).toBe(false)
  })

  it('real picks get the last days before empty letters do', () => {
    const today = '2027-12-29'
    const books = [...finishes, book('pY', 'Yarn', { azPlan: '2027:Y' }), book('pZ', 'Zoo', { azPlan: '2027:Z' })]
    const made = makePlan(books, 2027, today)
    expect(made.unplaced).toEqual([])
    expect(made.order.filter((s) => s.bookId)).toHaveLength(2)
    expect(made.order).toHaveLength(3)
    expectRules(apply(books, made.patches), 2027, today)
  })
})
