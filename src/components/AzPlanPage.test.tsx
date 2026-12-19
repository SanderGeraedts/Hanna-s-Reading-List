import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'
import { AzPlanPage } from './AzPlanPage'
import { AlphabetCard } from './AlphabetCard'

/** The title A–Z plan page (T-0248). */

const book = (id: string, title: string, over: Partial<Book> = {}): Book => ({
  id,
  title,
  authors: ['Someone'],
  color: '#335',
  status: 'want',
  addedAt: 0,
  pileFrom: '2026-12-01',
  pages: 300,
  ...over,
})

let addDone: ((b: Book | null) => void) | null = null

function Page({ start, year = 2027 }: { start: Book[]; year?: number }) {
  const [books, setBooks] = useState(start)
  const update = (id: string, patch: Partial<Book>) => setBooks((list) => list.map((b) => (b.id === id ? { ...b, ...patch } : b)))
  return (
    <>
      <AzPlanPage
        books={books}
        year={year}
        onYear={() => {}}
        onBack={() => {}}
        onShowBook={() => {}}
        onUpdate={update}
        onAddBook={(done) => {
          addDone = (b) => {
            if (b) setBooks((list) => [...list, b])
            done(b)
          }
        }}
      />
      <pre data-testid="books">{JSON.stringify(books)}</pre>
    </>
  )
}
const saved = (id: string): Book => (JSON.parse(screen.getByTestId('books').textContent!) as Book[]).find((b) => b.id === id)!
/** a real click focuses the button first; fireEvent.click alone doesn't */
const press = (el: HTMLElement) => {
  el.focus()
  fireEvent.click(el)
}
const tile = (letter: string) => screen.getAllByRole('listitem').find((el) => el.getAttribute('aria-label')!.startsWith(`${letter}:`))!

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-19T10:00:00'))
  addDone = null
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('the A–Z plan page', () => {
  it('shows 26 tiles, the summary and no start days before a plan', () => {
    render(<Page start={[book('nc', 'The Night Circus')]} />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('A–Z plan 2027')
    expect(screen.getAllByRole('listitem')).toHaveLength(26)
    expect(tile('N').getAttribute('aria-label')).toBe('N: nothing picked yet, 1 book to choose from')
    expect(tile('T').getAttribute('aria-label')).toBe('T: nothing picked yet, 1 book to choose from')
    expect(tile('X').getAttribute('aria-label')).toBe('X: nothing for X yet')
    expect(screen.getByText('Pick a book for a letter to start your 2027 plan.')).toBeTruthy()
    expect(screen.getByText('No start days yet.')).toBeTruthy()
    // no finished books: the guess
    expect(screen.getByText('about 30 pages a day')).toBeTruthy()
  })

  it('picks a book, tags it under its other letter, makes the plan and lists its day', () => {
    render(<Page start={[book('nc', 'The Night Circus')]} />)
    fireEvent.click(tile('N'))
    const panel = screen.getByRole('region', { name: 'A title with N' })
    expect(document.activeElement).toBe(within(panel).getByRole('heading', { name: 'A title with N' }))
    press(within(panel).getByRole('button', { name: /The Night Circus/ }))
    expect(saved('nc')).toMatchObject({ azPlan: '2027:N', titleLetter: 'N' })
    expect(screen.getByText('Picked The Night Circus for N.')).toBeTruthy()
    // the list went away: focus stays in the panel, on its heading, so Escape still closes it
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'A title with N' }))
    expect(tile('N').getAttribute('aria-label')).toBe('N: The Night Circus, about 10 days, no start day yet')
    // under T it is tagged
    fireEvent.click(tile('T'))
    expect(within(screen.getByRole('region', { name: 'A title with T' })).getByText('Picked for N')).toBeTruthy()

    press(screen.getByRole('button', { name: 'Make my plan' }))
    // N comes in the middle of the year: the 25 empty letters keep their slots around it
    expect(saved('nc').planned).toBe('2027-07-02')
    expect(screen.getByText('Planned 1 start day, 2 Jul to 2 Jul.')).toBeTruthy()
    // Make my plan went away: focus lands on the status line, not the page
    expect(document.activeElement).toBe(screen.getByText('Planned 1 start day, 2 Jul to 2 Jul.'))
    expect(tile('N').getAttribute('aria-label')).toBe('N: The Night Circus, about 10 days, starts 2 July')
    expect(screen.queryByRole('button', { name: 'Make my plan' })).toBeNull()
    const days = screen.getByRole('region', { name: 'Start days' })
    expect(within(days).getByText('Fri 2 Jul')).toBeTruthy()
    expect(within(days).getAllByText('Nothing planned')).toHaveLength(11)
  })

  it('a pick from Swap keeps focus on the panel heading, and Escape still closes the panel', () => {
    render(<Page start={[book('c', 'Circe', { azPlan: '2027:C', planned: '2027-02-01' }), book('cl', 'Cloud Cuckoo Land')]} />)
    fireEvent.click(tile('C'))
    const panel = screen.getByRole('region', { name: 'A title with C' })
    press(within(panel).getByRole('button', { name: 'Swap' }))
    press(within(panel).getByRole('button', { name: /Cloud Cuckoo Land/ }))
    expect(saved('cl').azPlan).toBe('2027:C')
    const heading = screen.getByRole('heading', { name: 'A title with C' })
    expect(document.activeElement).toBe(heading)
    fireEvent.keyDown(heading, { key: 'Escape' })
    expect(screen.queryByRole('region', { name: 'A title with C' })).toBeNull()
    expect(document.activeElement).toBe(tile('C'))
  })

  it('Re-plan moves focus to the status line, and September reads "Sep"', () => {
    // behind: planned for a day already gone, so Re-plan shows
    vi.setSystemTime(new Date('2027-09-20T10:00:00'))
    render(<Page start={[book('c', 'Circe', { azPlan: '2027:C', planned: '2027-09-01' })]} />)
    expect(within(screen.getByRole('region', { name: 'Start days' })).getByText('Wed 1 Sep')).toBeTruthy()
    press(screen.getByRole('button', { name: 'Re-plan' }))
    const line = document.activeElement as HTMLElement
    expect(line.tagName).toBe('P')
    expect(line.textContent).toMatch(/^Moved 1 start day, from today to \d+ \w{3}\.$/)
    expect(line.textContent).not.toContain('Sept')
  })

  it('Remove from plan empties the tile and its day; Escape closes the panel onto its tile', () => {
    render(<Page start={[book('c', 'Circe', { azPlan: '2027:C', planned: '2027-02-01' })]} />)
    fireEvent.click(tile('C'))
    const panel = screen.getByRole('region', { name: 'A title with C' })
    expect(within(panel).getByText(/Starts Mon 1 Feb/)).toBeTruthy()
    fireEvent.click(within(panel).getByRole('button', { name: 'Remove from plan' }))
    expect(saved('c').azPlan).toBeUndefined()
    expect(saved('c').planned).toBeUndefined()
    expect(screen.getByText('Removed Circe from your plan.')).toBeTruthy()
    expect(tile('C').getAttribute('aria-label')).toBe('C: nothing picked yet, 1 book to choose from')
    fireEvent.keyDown(screen.getByRole('region', { name: 'A title with C' }), { key: 'Escape' })
    expect(screen.queryByRole('region', { name: 'A title with C' })).toBeNull()
    expect(document.activeElement).toBe(tile('C'))
  })

  it('an empty letter offers Add a book; the new book joins the plan when its title counts', () => {
    render(<Page start={[]} />)
    fireEvent.click(tile('X'))
    const panel = screen.getByRole('region', { name: 'A title with X' })
    expect(within(panel).getByText('Nothing for X yet')).toBeTruthy()
    fireEvent.click(within(panel).getByRole('button', { name: 'Add a book' }))
    act(() => addDone!(book('x', 'Xenia')))
    expect(saved('x').azPlan).toBe('2027:X')
    expect(screen.getByText('Added Xenia to your plan for X.')).toBeTruthy()
    act(() => addDone!(null))
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'A title with X' }))

    fireEvent.click(tile('Y'))
    fireEvent.click(within(screen.getByRole('region', { name: 'A title with Y' })).getByRole('button', { name: 'Add a book' }))
    act(() => addDone!(book('h', 'Hidden Ways')))
    expect(saved('h').azPlan).toBeUndefined()
    expect(screen.getByText("Added Hidden Ways to your pile. Its title doesn't start with Y.")).toBeTruthy()
  })
})

describe('📝 Plan on the A–Z card', () => {
  const books = [book('nc', 'The Night Circus', { status: 'read', readCount: 1, finished: ['2026-03-03'] })]

  it('is on Titles only, and not on the dashboard copy', () => {
    const onPlan = vi.fn()
    const { unmount } = render(<AlphabetCard books={books} onShowBook={() => {}} onUpdate={() => {}} year={2026} onPlan={onPlan} />)
    fireEvent.click(screen.getByRole('button', { name: 'Plan the title A–Z for 2027' }))
    expect(onPlan).toHaveBeenCalledWith(2027)
    fireEvent.click(screen.getByRole('button', { name: 'Authors' }))
    expect(screen.queryByRole('button', { name: /Plan the title/ })).toBeNull()
    unmount()
    render(<AlphabetCard books={books} onShowBook={() => {}} onUpdate={() => {}} year={2026} onPlan={onPlan} compact />)
    expect(screen.queryByRole('button', { name: /Plan the title/ })).toBeNull()
  })

  it('offers "Count it for T instead" on a done article title', () => {
    const onUpdate = vi.fn()
    render(<AlphabetCard books={books} onShowBook={() => {}} onUpdate={onUpdate} year={2026} />)
    fireEvent.click(screen.getByRole('listitem', { name: 'N: The Night Circus' }))
    expect(screen.getByText(/The Night Circus counts for N\./)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Count it for T instead' }))
    expect(onUpdate).toHaveBeenCalledWith('nc', { titleLetter: 'T' })
  })
})

describe('the A–Z plan page send-back (T-0248)', () => {
  it('a bad year opens the usual plan year, and a pick saves that year', () => {
    for (const bad of [2027.5, Number('abc'), 1999, 99999]) {
      const { unmount } = render(<Page start={[book('a', 'Atlas')]} year={bad} />)
      expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('A–Z plan 2027')
      unmount()
    }
    render(<Page start={[book('a', 'Atlas')]} year={2027.5} />)
    fireEvent.click(tile('A'))
    press(within(screen.getByRole('region', { name: 'A title with A' })).getByRole('button', { name: /Atlas/ }))
    expect(saved('a').azPlan).toBe('2027:A')
  })

  it('in December this year is read-only, like a past year', () => {
    render(<Page start={[book('c', 'Circe', { azPlan: '2026:C', planned: '2026-12-28' }), book('cl', 'Cloud Cuckoo Land')]} year={2026} />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('A–Z plan 2026')
    expect(screen.queryByRole('button', { name: 'Re-plan' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Make my plan' })).toBeNull()
    fireEvent.click(tile('C'))
    const panel = screen.getByRole('region', { name: 'A title with C' })
    expect(within(panel).queryByRole('button', { name: 'Swap' })).toBeNull()
    expect(within(panel).queryByRole('button', { name: 'Remove from plan' })).toBeNull()
  })

  it('a book out after the plan year is not offered, and a stale pick gets an honest line, not Re-plan', () => {
    render(
      <Page
        start={[book('l', 'Lighthouse', { releaseDate: '2028-03-01' }), book('a', 'Atlas', { azPlan: '2027:A', planned: '2027-02-01' })]}
      />,
    )
    expect(tile('L').getAttribute('aria-label')).toBe('L: nothing for L yet')
    cleanup()
    render(
      <Page
        start={[
          book('l', 'Lighthouse', { releaseDate: '2028-03-01', azPlan: '2027:L' }),
          book('a', 'Atlas', { azPlan: '2027:A', planned: '2027-02-01' }),
        ]}
      />,
    )
    expect(screen.getByText('Lighthouse comes out in 2028, after your 2027 plan.')).toBeTruthy()
    expect(screen.queryByText(/no start day yet\./)).toBeNull()
    expect(screen.queryByRole('button', { name: 'Re-plan' })).toBeNull()
    // the tile and its panel give the reason, not a bare "No start day yet"
    expect(tile('L').getAttribute('aria-label')).toBe('L: Lighthouse, about 10 days, comes out in 2028')
    fireEvent.click(tile('L'))
    const panel = screen.getByRole('region', { name: 'A title with L' })
    expect(within(panel).getByText(/Comes out in 2028/)).toBeTruthy()
    expect(within(panel).queryByText(/No start day yet/)).toBeNull()
  })

  it('in a closed year an empty letter reads "Nothing yet", not Pick, even with books to choose from', () => {
    const start = [book('a', 'Atlas'), book('c', 'Circe', { azPlan: '2026:C', planned: '2026-12-28' })]
    for (const [now, year] of [
      ['2026-12-19T10:00:00', 2026], // this year, from 1 December
      ['2026-06-01T10:00:00', 2025], // a past year
    ] as const) {
      vi.setSystemTime(new Date(now))
      render(<Page start={start} year={year} />)
      expect(tile('A').getAttribute('aria-label')).toBe(`A: nothing read for A in ${year}`)
      expect(within(tile('A')).getByText('Nothing yet')).toBeTruthy()
      expect(within(tile('A')).queryByText('Pick')).toBeNull()
      fireEvent.click(tile('A'))
      expect(within(screen.getByRole('region', { name: 'A title with A' })).getByText(`Nothing for A in ${year}.`)).toBeTruthy()
      cleanup()
    }
  })
})
