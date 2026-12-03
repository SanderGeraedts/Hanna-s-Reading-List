import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'
import { badges } from '#/lib/badges'
import { constellationsOf } from '#/lib/stars/constellations'
import { NightSkyCard, YearSkies, skyDots, useStarWaiting } from './StarSky'
import { windowStarPieces } from './CosyExtras'

afterEach(cleanup)

const addDays = (day: string, n: number) => {
  const d = new Date(`${day}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
const nights = (from: string, n: number) => Array.from({ length: n }, (_, i) => addDays(from, i))

const sleepy = (id: string, days: string[], over: Partial<Book> = {}): Book => ({
  id,
  title: `Sleep ${id}`,
  authors: [],
  color: '#335',
  status: 'reading',
  addedAt: 0,
  sleepRead: true,
  readingLog: Object.fromEntries(days.map((d) => [d, 0.1])),
  ...over,
})

function Waiting({ books, today, onShowBook = () => {} }: { books: Book[]; today: string; onShowBook?: (id: string) => void }) {
  return <div data-testid="waiting">{useStarWaiting(books, onShowBook, today).node}</div>
}

describe('the night sky on the Garden page', () => {
  it('shows the season sky with "3 of 5 · Auriga", and a constellation’s story on a tap', () => {
    const books = [sleepy('a', nights('2026-12-01', 5))]
    render(<NightSkyCard books={books} today="2026-12-05" />)
    expect(screen.getByRole('heading', { name: /Your winter sky/ })).toBeTruthy()
    expect(screen.getByText('3 of 5 · Auriga')).toBeTruthy()
    // Canis Minor is finished: it is on the star map
    fireEvent.click(screen.getByRole('button', { name: 'Canis Minor: its story' }))
    expect(screen.getByText(/The Little Dog trots/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Open Sleep a' })).toBeTruthy()
  })

  it('stays away without any sleep-read nights', () => {
    const { container } = render(<NightSkyCard books={[sleepy('a', [], { sleepRead: false })]} today="2026-12-05" />)
    expect(container.innerHTML).toBe('')
  })
})

describe('in Waiting for you', () => {
  it('shows "You finished Canis Minor!" the morning after, with its books, and not the day after that', () => {
    const books = [sleepy('a', ['2026-12-01']), sleepy('b', ['2026-12-02'])]
    const onShowBook = vi.fn()
    const { rerender } = render(<Waiting books={books} today="2026-12-03" onShowBook={onShowBook} />)
    expect(screen.getByText('✨ You finished Canis Minor!')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Open Sleep b' }))
    expect(onShowBook).toHaveBeenCalledWith('b')
    rerender(<Waiting books={books} today="2026-12-04" onShowBook={onShowBook} />)
    expect(screen.getByTestId('waiting').innerHTML).toBe('')
  })

  it('shows "Your autumn sky" on the first day of winter', () => {
    render(<Waiting books={[sleepy('a', nights('2026-09-01', 4))]} today="2026-12-01" />)
    expect(screen.getByText('Your autumn sky')).toBeTruthy()
    expect(screen.getByText(/4 stars · 1 of 7 constellations/)).toBeTruthy()
  })
})

describe('the year story and the room window', () => {
  it('draws the four season skies side by side', () => {
    render(<YearSkies books={[sleepy('a', ['2026-01-10', '2026-07-10'])]} year={2026} today="2026-12-31" />)
    const group = screen.getByRole('group', { name: 'Your 2026 star skies' })
    expect(group.querySelectorAll('figure')).toHaveLength(4)
    expect(screen.getByRole('img', { name: 'Winter sky' })).toBeTruthy()
  })

  it('puts the season’s stars in the window: lit ones bright, the rest faint', () => {
    const winter = constellationsOf('winter').map((c, i) => ({ c, nights: i === 0 ? ['2026-12-01'] : [], year: 2026 }))
    const dots = skyDots(winter)
    expect(dots).toHaveLength(winter.reduce((n, l) => n + l.c.stars.length, 0))
    expect(dots.filter((d) => d.lit)).toHaveLength(1)
    const pieces = windowStarPieces(dots, (u, v) => [u, v, 0])
    expect(pieces.filter((p) => p.color === '#fff6dc')).toHaveLength(1)
    for (const p of pieces) {
      expect(p.position![0]).toBeGreaterThanOrEqual(0)
      expect(p.position![0]).toBeLessThanOrEqual(1)
    }
  })
})

describe('season sky badges (part 15)', () => {
  it('earns "Autumn sky complete" when every autumn constellation is lit, and not before', () => {
    const total = constellationsOf('autumn').reduce((n, c) => n + c.stars.length, 0)
    const got = (books: Book[]) => badges(books, '2026-11-30').find((b) => b.id === 'sky-autumn')
    expect(got([sleepy('a', nights('2026-09-01', total - 1))])?.earned).toBe(false)
    expect(got([sleepy('a', nights('2026-09-01', total))])).toMatchObject({ earned: true, name: 'Autumn sky complete', on: addDays('2026-09-01', total - 1) })
  })
})
