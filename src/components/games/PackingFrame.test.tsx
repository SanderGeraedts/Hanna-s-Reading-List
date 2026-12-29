import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'
import { PACK_PROGRESS_KEY } from '#/lib/packing'
import { GamesPage } from './GamesPage'

/** Packing in the new look (T-0296): one title at a time, and a double tap that chooses nothing. */

const books: Book[] = ['2026-11-02', '2026-11-12', '2026-11-20'].map((d, i) => ({ id: `b${i}`, title: `Book ${i}`, authors: ['A'], color: '#88aacc', status: 'read', addedAt: 0, finished: [d], pages: 200 }))
const page = () => render(<GamesPage books={books} days={new Set()} games={{}} onGamesChange={() => {}} today="2026-12-07" game="pack" onOpen={() => {}} />)
const titles = () => screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)

beforeEach(() => localStorage.removeItem(PACK_PROGRESS_KEY))
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('Packing in its frame', () => {
  it('a month is the title of its own page, with one way back', () => {
    page()
    expect(titles()).toEqual(['📦 Packing'])
    fireEvent.click(screen.getByRole('button', { name: /Pack it November 2026/ }))
    expect(titles()).toEqual(['📦 November 2026'])
    expect(screen.getAllByRole('button', { name: /^←/ }).map((b) => b.textContent)).toEqual(['← All months'])
    fireEvent.click(screen.getByRole('button', { name: /Cosy/ }))
    expect(titles()).toEqual(['📦 November 2026'])
    fireEvent.click(screen.getByRole('button', { name: '← All months' }))
    expect(titles()).toEqual(['📦 Packing'])
  })

  it('the second tap of a double one on "Pack it" picks neither Cosy nor Tricky', () => {
    page()
    fireEvent.click(screen.getByRole('button', { name: /Pack it November 2026/ }), { detail: 1, clientX: 300, clientY: 400 })
    const tricky = () => screen.getByRole('button', { name: /Tricky/ })
    // a press of a finger or a mouse has a count; it lands where "Pack it" was a moment ago
    fireEvent.click(tricky(), { detail: 1, clientX: 302, clientY: 399 })
    expect(screen.queryByRole('button', { name: /^The box,/ })).toBeNull()
    const later = performance.now() + 600
    vi.spyOn(Event.prototype, 'timeStamp', 'get').mockReturnValue(later)
    fireEvent.click(tricky(), { detail: 1, clientX: 302, clientY: 399 })
    expect(screen.getByRole('button', { name: /^The box,/ })).toBeTruthy()
  })
})
