import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import type { Book } from '#/lib/library'
import type { Darts } from '#/lib/darts/store'
import { setDartsDay } from '#/lib/darts/store'
import { encodeWindows } from '#/lib/darts/tournaments'
import { addDaysIso } from '#/lib/darts/ical'
import { showCheckout } from '#/lib/darts/checkoutLive'
import { hinted, solved } from '#/lib/darts/checkoutStore'
import { TournamentsSlot } from './TournamentsSlot'
import type { DartsState } from './useDarts'

/** The darts season, part two, as Hanna meets it on the Darts tab. Made-up books only. */

const stateOf = (darts: Darts, today: string): DartsState => ({
  darts,
  save: vi.fn((_d: Darts) => true),
  notSent: false,
  byDay: {},
  finishes: [],
  game: null,
  today,
})
const book = (id: string, over: Partial<Book> = {}): Book =>
  ({ id, title: `Title ${id}`, authors: ['A'], status: 'want', addedAt: '2026-01-01', pileFrom: '2026-12-01', ...over }) as Book
const log = (from: string, n: number, per: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [addDaysIso(from, i), per]))

beforeEach(() => {
  localStorage.clear()
  showCheckout(undefined)
})
afterEach(() => cleanup())

const worlds = { code: 'w', start: '2026-12-11', end: '2027-01-03' }
const reading = book('r', { status: 'reading', pages: 6000, readingLog: log('2026-11-01', 70, 0.01) })
const pile = book('p', { genres: ['Fantasy'] })

function worldsDarts(): Darts {
  let d: Darts = { k: '2026-11-01', t: encodeWindows([worlds]) }
  for (const day of ['2026-11-26', '2026-12-11', '2026-12-13', '2026-12-15', '2026-12-17', '2026-12-19', '2027-01-03'])
    d = setDartsDay(d, day, true, '2026-11-20')
  return d
}

describe('the match programme', () => {
  it("on a darts day: tonight's tournament and round, the opponent, the genre with a pile book, the walk-on book and the checkout", () => {
    const onShowBook = vi.fn()
    render(<TournamentsSlot books={[reading, pile]} state={stateOf(worldsDarts(), '2026-12-11')} nick="Queen" worm="The Bookworm" onShowBook={onShowBook} />)
    const card = screen.getByRole('heading', { name: 'World Championship' }).closest('section')!
    expect(within(card).getByText("Tonight's programme")).toBeTruthy()
    expect(within(card).getByText('Last 32')).toBeTruthy()
    expect(within(card).getByText('Opponent')).toBeTruthy()
    expect(within(card).getByText(/^Fantasy/)).toBeTruthy()
    expect(within(card).getByText('Walk-on book')).toBeTruthy()
    fireEvent.click(within(card).getByRole('button', { name: 'Title r' }))
    expect(onShowBook).toHaveBeenCalledWith('r')
    expect(within(card).getByRole('button', { name: 'Solve it' })).toBeTruthy()
  })

  it('is not there on a day without darts', () => {
    render(<TournamentsSlot books={[reading]} state={stateOf(worldsDarts(), '2026-12-12')} nick="Queen" worm="The Bookworm" />)
    expect(screen.queryByText("Tonight's programme")).toBeNull()
  })
})

describe('rivals', () => {
  it('tapping a rival in the bracket opens their card with nickname, creature, place, titles and her record; Escape closes it', () => {
    render(<TournamentsSlot books={[reading]} state={stateOf(worldsDarts(), '2026-12-13')} nick="Queen" worm="The Bookworm" />)
    fireEvent.click(screen.getByText('Whole bracket'))
    const bracket = document.querySelector('.darts-bracket')!
    const rival = bracket.querySelector<HTMLButtonElement>('.darts-rival-btn')!
    fireEvent.click(rival)
    const card = screen.getByRole('dialog')
    expect(within(card).getByRole('heading').textContent).toMatch(/^The [A-Z][a-z]+ [A-Z][a-z]+$/)
    expect(within(card).getByText(rival.textContent!)).toBeTruthy()
    expect(within(card).getByText('Order of Merit')).toBeTruthy()
    expect(within(card).getByText('You against them')).toBeTruthy()
    expect(within(card).getByText('Titles')).toBeTruthy()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('a seeded bracket says her seed, or that she is unseeded', () => {
    render(<TournamentsSlot books={[reading]} state={stateOf(worldsDarts(), '2026-12-13')} nick="Queen" worm="The Bookworm" />)
    expect(screen.getByText(/^(You're seed \d+ by the Order of Merit|Unseeded this time)/)).toBeTruthy()
  })
})

describe('the season review and the career', () => {
  it('after the Worlds: the season in review, and the career with the synced puzzle record', () => {
    showCheckout(solved(hinted(solved(undefined, '2026-11-20', 2, [{ ring: 'D', n: 1 }]), '2026-12-01'), '2026-12-01', 4, [{ ring: 'D', n: 2 }]))
    render(<TournamentsSlot books={[reading]} state={stateOf(worldsDarts(), '2027-01-10')} nick="Queen" worm="The Bookworm" />)
    const review = screen.getByRole('heading', { name: 'Season 2026/27 in review' }).closest('section')!
    expect(within(review).getByText('Matches won')).toBeTruthy()
    expect(within(review).getByText('Checkout puzzles solved').nextElementSibling?.textContent).toBe('2')
    expect(within(review).getByText('Against The Bookworm')).toBeTruthy()
    const careerCard = screen.getByRole('heading', { name: 'Career' }).closest('section')!
    expect(within(careerCard).getByText('Checkout puzzles').nextElementSibling?.textContent).toBe('2 solved · 1 without a hint')
    expect(within(careerCard).getByText('Nine-darters')).toBeTruthy()
    expect(within(careerCard).getByText('Best runs')).toBeTruthy()
  })

  it('no review while the season runs', () => {
    render(<TournamentsSlot books={[reading]} state={stateOf(worldsDarts(), '2026-12-20')} nick="Queen" worm="The Bookworm" />)
    expect(screen.queryByText(/in review$/)).toBeNull()
    expect(screen.getByRole('heading', { name: 'Career' })).toBeTruthy()
  })
})
