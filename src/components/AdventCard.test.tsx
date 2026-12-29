import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'
import { BATCH_2026 } from '#/lib/christmasBatches'
import type { ChristmasBatch } from '#/lib/christmasBatches'

vi.mock('./Confetti', () => ({ confetti: vi.fn() }))

const { AdventCard } = await import('./AdventCard')
const { ChristmasCollection } = await import('./ChristmasCollection')

/** The Advent calendar card and the Christmas collection on pinned books and a pinned clock (T-0146 Done when 2). */

const dec = (n: number, year = 2026) => `${year}-12-${String(n).padStart(2, '0')}`
const readOn = (...days: string[]): Book => ({
  id: 'b1',
  title: 'A book',
  authors: [],
  color: '#333',
  status: 'reading',
  addedAt: 0,
  pages: 10,
  readingLog: Object.fromEntries(days.map((d) => [d, 0.01])),
})
const at = (day: string) => new Date(`${day}T21:00:00`)

afterEach(cleanup)

describe('the Advent calendar card', () => {
  it('shows the right doors open for pinned books and a pinned date', () => {
    render(<AdventCard books={[readOn(dec(1), dec(2), dec(5))]} now={at(dec(6))} />)
    const doors = screen.getByRole('list', { name: 'Advent doors' })
    expect(within(doors).getAllByRole('button')).toHaveLength(5)
    expect(BATCH_2026.decorations[3].name).toBe('Gingerbread house')
    expect(screen.getByRole('button', { name: 'Door 4, open: Gingerbread house' })).toBeTruthy()
    expect(screen.getByLabelText('Door 6, waiting: read to open it')).toBeTruthy()
    expect(screen.getByLabelText('Door 7, opens on 7 December')).toBeTruthy()
    expect(screen.getByText('Read today to open door 6.')).toBeTruthy()
  })

  it('opening a door shows its decoration, fact and cookies', () => {
    render(<AdventCard books={[readOn(dec(4), dec(5))]} now={at(dec(5))} />)
    expect(screen.getByText('Door 5 is open! +5 🍪')).toBeTruthy()
    // the newest open door by default
    expect(screen.getByText(`Door 5 · ${BATCH_2026.decorations[4].name}`)).toBeTruthy()
    expect(screen.getByText(BATCH_2026.facts[4])).toBeTruthy()
    expect(screen.getByText('Now in your book room.')).toBeTruthy()
    // another open door, pressed
    const three = screen.getByRole('button', { name: `Door 3, open: ${BATCH_2026.decorations[2].name}` })
    fireEvent.click(three)
    expect(three.getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByText(`Door 3 · ${BATCH_2026.decorations[2].name}`)).toBeTruthy()
    expect(screen.getByText(BATCH_2026.facts[2])).toBeTruthy()
    expect(screen.getByText('for your creatures', { exact: false })).toBeTruthy()
  })

  it('door 24 adds the outfit with Dress up and the fully lit tree, and the batch line shows when due', () => {
    const dress = vi.fn()
    render(<AdventCard books={[readOn(dec(24))]} now={at(dec(24))} onDressUp={dress} />)
    expect(screen.getByText('A Christmas outfit for your creatures', { exact: false })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Dress up ›' }))
    expect(dress).toHaveBeenCalled()
    expect(screen.getByText('The tree is fully lit.')).toBeTruthy()
    expect(screen.getByText("You've opened every door! Ask for a new Christmas batch for next year.")).toBeTruthy()
  })

  it('no batch line before door 24, and the later-year line on an old batch', () => {
    render(<AdventCard books={[readOn(dec(23))]} now={at(dec(23))} />)
    expect(screen.queryByText(/Christmas batch/)).toBeNull()
    cleanup()
    render(<AdventCard books={[readOn(dec(1, 2027))]} now={at(dec(1, 2027))} />)
    expect(screen.getByText('Time to ask for a new Christmas batch!')).toBeTruthy()
  })

  it('shows from the first Advent Sunday with door 1 to come, not before', () => {
    render(<AdventCard books={[readOn('2026-11-29')]} now={at('2026-11-29')} />)
    expect(screen.getByText('Door 1 opens on 1 December.')).toBeTruthy()
    expect(screen.getByLabelText('Door 1, opens on 1 December')).toBeTruthy()
    expect(screen.queryAllByRole('button', { name: /^Door/ })).toHaveLength(0)
  })

  it('is not shown before the season, and says so when Seasonal decorations are off', () => {
    const { container } = render(<AdventCard books={[readOn(dec(1))]} now={at('2026-11-28')} />)
    expect(container.innerHTML).toBe('')
    cleanup()
    render(<AdventCard books={[readOn(dec(1))]} now={at(dec(1))} seasonal={false} />)
    expect(screen.getByText('Seasonal decorations are off in 🎨, so your room stays plain.')).toBeTruthy()
    expect(screen.getByText('In your Christmas collection.')).toBeTruthy()
  })
})

describe('the Christmas collection view', () => {
  const batch2027: ChristmasBatch = { ...BATCH_2026, year: 2027, decorations: BATCH_2026.decorations.map((x) => ({ ...x, id: x.id.replace('2026', '2027') })) }

  it('lists the decorations by year, newest first, found, still to find and not found', () => {
    const onClose = vi.fn()
    render(<ChristmasCollection books={[readOn(dec(1), dec(2), dec(3), dec(1, 2027))]} now={at(dec(5, 2027))} batches={[BATCH_2026, batch2027]} onClose={onClose} />)
    const headings = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)
    expect(headings).toEqual(['2027 · 1 of 24', '2026 · 3 of 24'])
    expect(screen.getByRole('button', { name: `${BATCH_2026.decorations[0].name}, 2027` })).toBeTruthy()
    expect(screen.getByRole('button', { name: `${BATCH_2026.decorations[2].name}, 2026` })).toBeTruthy()
    expect(screen.getByText('Door 2')).toBeTruthy()
    expect(screen.getAllByText('Not found')).toHaveLength(21)
    // a found tile shows its fact, and hides it again
    const tile = screen.getByRole('button', { name: `${BATCH_2026.decorations[1].name}, 2026` })
    fireEvent.click(tile)
    expect(screen.getByText('Door 2 · 2026')).toBeTruthy()
    expect(screen.getByText(BATCH_2026.facts[1])).toBeTruthy()
    fireEvent.click(tile)
    expect(screen.queryByText('Door 2 · 2026')).toBeNull()
    // Esc closes it
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(onClose).toHaveBeenCalled()
  })

  it('says where the first decoration is before her first December', () => {
    render(<ChristmasCollection books={[]} now={at('2026-11-29')} onClose={() => {}} />)
    expect(screen.getByText('Your first decoration is behind door 1, from 1 December.')).toBeTruthy()
  })

  it('opens from the card', () => {
    render(<AdventCard books={[readOn(dec(1))]} now={at(dec(1))} />)
    fireEvent.click(screen.getByRole('button', { name: 'Christmas collection (1) ›' }))
    expect(screen.getByRole('dialog', { name: 'Christmas collection' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
