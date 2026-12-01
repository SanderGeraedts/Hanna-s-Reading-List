import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'
import type { ChoiceEvent } from '#/lib/creatures/choices'
import { deriveCreatures } from '#/lib/creatures/creature'
import { ShopCard } from './Shop'

/** The shop's tile for door 24's Christmas outfit (T-0146 Design, The Christmas outfit): tester's check of the words. */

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
const hatch = { id: 'h', at: new Date('2026-11-01T08:00:00').getTime(), kind: 'hatch', egg: 'welcome', species: 'cat' } as ChoiceEvent

function show(books: Book[], now: Date) {
  vi.setSystemTime(now)
  const c = deriveCreatures(books, [hatch], now)
  const pet = c.pets[0]
  const noop = () => {}
  render(
    <ShopCard
      c={c}
      category="outfits"
      onCategory={noop}
      dressPet={pet}
      current={pet}
      decorOn={() => false}
      actions={new Proxy({}, { get: () => noop }) as never}
      headingRef={{ current: null }}
    />,
  )
}

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('the Christmas outfit tile', () => {
  it('in December before door 24: "Behind door 24", greyed, with no Buy', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    show([readOn('2026-12-01')], new Date('2026-12-10T20:00:00'))
    const tile = screen.getByText('Christmas hat & scarf').closest('li')!
    expect(tile.textContent).toContain('Behind door 24')
    expect(tile.className).toContain('locked')
    expect(tile.querySelector('button')).toBeNull()
  })
  it('door 24 open: "Yours · door 24" and it can be worn', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    show([readOn('2026-12-24')], new Date('2026-12-24T20:00:00'))
    const tile = screen.getByText('Christmas hat & scarf').closest('li')!
    expect(tile.textContent).toContain('Yours · door 24')
    expect(tile.textContent).not.toContain('Behind door 24')
    expect(tile.textContent).not.toMatch(/Buy/)
    expect(tile.querySelector('button')?.textContent).toMatch(/^Put on /)
  })
  it('won last year: still listed in July as "Yours · door 24"', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    show([readOn('2026-12-24')], new Date('2027-07-01T12:00:00'))
    expect(screen.getByText('Christmas hat & scarf').closest('li')!.textContent).toContain('Yours · door 24')
  })
  it('outside December and not won: not listed', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    show([readOn('2026-12-23')], new Date('2027-07-01T12:00:00'))
    expect(screen.queryByText('Christmas hat & scarf')).toBeNull()
  })
})
