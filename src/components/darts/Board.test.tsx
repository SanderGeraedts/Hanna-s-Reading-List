import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const { DartboardCard } = await import('./Board')
const { DartsPackCard } = await import('./BoardGames')
const { RoomPanel } = await import('../RoomPanel')
const { DEFAULT_ROOM } = await import('#/lib/room')
const { BOARD_ORDER } = await import('#/lib/darts/board')

const book = (id: string, extra: Partial<Book> = {}): Book => ({ id, title: id, authors: ['A'], color: '#888', status: 'read', addedAt: 0, ...extra })

afterEach(cleanup)

describe('the Dartboard card', () => {
  const big = ['a', 'b', 'c'].map((id, i) => book(id, { pages: 450, finished: [`2026-03-0${i + 1}`] }))

  it('every segment is a button in clockwise order from 20, then the bull, with its label', () => {
    render(<DartboardCard books={big} sleep={new Set()} swaps={undefined} onSwap={() => {}} dart="#c8b6e2" today="2026-12-01" fromYear={2026} />)
    const labels = screen.getAllByRole('button').filter((b) => b.tagName.toLowerCase() === 'g').map((b) => b.getAttribute('aria-label'))
    expect(labels.map((l) => l!.split(':')[0])).toEqual([...BOARD_ORDER.map(String), 'Bull'])
    expect(labels).toContain('2: single, double, treble, scores 12')
    expect(labels).toContain('5: not hit yet')
    expect(screen.getByText(/^Score \d+$/)).toBeTruthy()
    expect(screen.getByText(/^Board \d+ · \d+ of 62 hit$/)).toBeTruthy()
  })

  it('a tap opens the goal sheet; swap only while no ring is reached, and it saves', () => {
    const onSwap = vi.fn()
    render(<DartboardCard books={big} sleep={new Set()} swaps={undefined} onSwap={onSwap} dart="#c8b6e2" today="2026-12-01" fromYear={2026} />)
    fireEvent.click(screen.getByLabelText('2: single, double, treble, scores 12'))
    expect(screen.getByText('Scores now: 12')).toBeTruthy()
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    expect(screen.queryByText('Swap this goal')).toBeNull()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByText('Scores now: 6')).toBeNull()

    fireEvent.click(screen.getByLabelText('5: not hit yet'))
    fireEvent.click(screen.getByText('Swap this goal'))
    const offers = screen.getByRole('group', { name: 'Pick another goal' }).querySelectorAll('button')
    expect(offers).toHaveLength(3)
    fireEvent.click(offers[0])
    expect(onSwap).toHaveBeenCalledTimes(1)
    expect(onSwap.mock.calls[0][0]['2026']).toHaveLength(21)
  })

  it('a past year is read-only', () => {
    render(<DartboardCard books={[]} sleep={new Set()} swaps={undefined} onSwap={() => {}} dart="#c8b6e2" today="2027-01-05" fromYear={2026} />)
    fireEvent.click(screen.getByLabelText('Previous year'))
    expect(screen.getByText('Dartboard 2026')).toBeTruthy()
    fireEvent.click(screen.getByLabelText('5: not hit yet'))
    expect(screen.queryByText('Swap this goal')).toBeNull()
  })
})

describe('the pack card and the look switch', () => {
  it('lists the six challenges with their dates', () => {
    render(
      <DartsPackCard
        pack={[
          { id: 'robin-hood', name: 'Robin Hood', rule: 'Finish 2 books on the same day', on: '2026-03-14' },
          { id: 'maximum', name: 'Maximum', rule: 'Read 3 × your usual day' },
        ]}
      />,
    )
    expect(screen.getByText('1 of 2 this year')).toBeTruthy()
    expect(screen.getByLabelText('Robin Hood, done 14 March')).toBeTruthy()
    expect(screen.getByLabelText('Maximum, not yet')).toBeTruthy()
  })

  it('🎨 has exactly one Darts look checkbox, only after the kick-off', () => {
    const onToggle = vi.fn()
    const { rerender } = render(<RoomPanel room={DEFAULT_ROOM} onRoom={() => {}} onClose={() => {}} />)
    expect(screen.queryByLabelText('Darts look')).toBeNull()
    rerender(<RoomPanel room={DEFAULT_ROOM} onRoom={() => {}} onClose={() => {}} darts={{ on: false, note: 'December: darts days from 14:00', onToggle }} />)
    expect(screen.getAllByLabelText('Darts look')).toHaveLength(1)
    expect(screen.getByText('December: darts days from 14:00')).toBeTruthy()
    fireEvent.click(screen.getByLabelText('Darts look'))
    expect(onToggle).toHaveBeenCalled()
  })
})

describe('review fixes (T-0151)', () => {
  it('the cabinet gets a colour for every wood, not its name', async () => {
    const { woodColour } = await import('../textures')
    for (const w of ['walnut', 'honey', 'whitewash', 'ebony', 'cherry'] as const) expect(woodColour(w)).toMatch(/^#[0-9a-f]{6}$/i)
  })

  it('the phone goal sheet ends above the page bar and the 📖 button, and scrolls inside; swap choices are one per row', async () => {
    const { readFileSync } = await import('node:fs')
    const css = readFileSync('src/styles.css', 'utf8')
    const phone = css.slice(css.indexOf('.dart-sheet-backdrop {\n    display: block') >= 0 ? css.indexOf('.dart-sheet-backdrop') : 0)
    expect(phone).toMatch(/\.dart-sheet \{[^}]*bottom: var\(--dart-sheet-gap\)[^}]*overflow-y: auto/)
    expect(css).toMatch(/--dart-sheet-gap: calc\(var\(--bottom-bar-h, 0px\) \+ var\(--tap\)/)
    expect(css).toMatch(/\.dart-sheet \.bingo-swap-list \{\s*grid-template-columns: minmax\(0, 1fr\)/)
  })
})
