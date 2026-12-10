import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'
import { PIECES_PER_COTTAGE } from '#/lib/cottage'
import { surpriseRoll } from '#/lib/surprise'
import { noteSuggestion, readWelcomed } from '#/lib/villagers'
import { CottageArt } from './CottageArt'
import { VillageAlbum } from './VillageAlbum'
import { VillageCard } from './VillageCard'

const TODAY = '2026-12-28'

const book = (id: string, extra: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: ['A'],
  color: '#cc4466',
  status: 'want',
  addedAt: 0,
  pileFrom: '2026-12-01',
  ...extra,
})
const done = (id: string, day: string, extra: Partial<Book> = {}) =>
  book(id, { status: 'read', started: [day], finished: [day], readingLog: { [day]: 10 }, ...extra })
const FIRST = Array.from({ length: 50 }, (_, i) => i).find(surpriseRoll)!
const finishes = (n: number) =>
  Array.from({ length: n }, (_, i) => done(`f${String(i).padStart(3, '0')}`, `2026-12-${String(5 + (i % 22)).padStart(2, '0')}`, { addedAt: i }))
const shelf = [...finishes(PIECES_PER_COTTAGE * (FIRST + 1)), book('p-old', { pileFrom: '2026-11-01' }), book('p-new', { pileFrom: '2026-12-10' })]

beforeEach(() => localStorage.clear())
afterEach(cleanup)

describe('the surprise building drawing', () => {
  it('looks like a cottage until 10 pieces, then the "Coming soon" sign goes up', () => {
    const surprise = { kind: 'windmill' as const, round: 0 }
    const nine = render(<CottageArt uid="a" palette={{ wall: '#fff', roof: '#f00', door: '#00f', trim: '#fff', flowers: ['#f00', '#0f0'], garden: 'tulips', tiles: 'scallop' }} pieces={9} ghostNext surprise={surprise} />)
    expect(nine.container.querySelector('.ck-soon')).toBeNull()
    expect(nine.container.querySelector('[class*="ck-windmill-"]')).toBeNull()
    // a cottage's 11th piece (smoke) is never drawn on a surprise plot
    cleanup()
    const ten = render(<CottageArt uid="b" palette={{ wall: '#fff', roof: '#f00', door: '#00f', trim: '#fff', flowers: ['#f00', '#0f0'], garden: 'tulips', tiles: 'scallop' }} pieces={10} ghostNext surprise={surprise} />)
    expect(ten.container.querySelector('.ck-soon')?.textContent).toContain('Coming soon:windmill!')
    expect(ten.container.querySelector('.ck-ghost.ck-windmill-hub')).not.toBeNull()
    expect(ten.container.querySelector('.ck-smoke')).toBeNull()
  })

  it('shows the villager, their taste and keepsakes in the village album', () => {
    const note = noteSuggestion(undefined, { day: '2026-12-27', v: FIRST, id: 'p-old' }, shelf)
    const read = shelf.map((b) => (b.id === 'p-old' ? done('p-old', '2026-12-28', { pileFrom: '2026-11-01' }) : b))
    const { container } = render(<VillageAlbum books={read} today={TODAY} suggestions={note} />)
    expect(screen.getByText('The bookshop')).toBeTruthy()
    expect(screen.getByText(/Olive the owl lives here · opened/)).toBeTruthy()
    expect(screen.getByText('Olive loves the book that has waited longest on your pile.')).toBeTruthy()
    expect(screen.getByText(/Olive left a little book in the window: for Book p-old/)).toBeTruthy()
    expect(container.querySelectorAll('.ck-keepsake')).toHaveLength(1)
    expect(container.querySelector('.villager-owl')).not.toBeNull()
  })
})

describe('VillageCard', () => {
  it('has no suggestion before the first villager', () => {
    render(<VillageCard books={[...finishes(5), book('p')]} today={TODAY} canNote onNote={vi.fn()} />)
    expect(screen.getByRole('heading', { name: 'Village' })).toBeTruthy()
    expect(screen.queryByRole('group', { name: /suggests a book/ })).toBeNull()
  })

  it('welcomes a new villager once, then shows the day’s suggestion above the village row', () => {
    const onNote = vi.fn()
    const onAddUpNext = vi.fn()
    const onShowBook = vi.fn()
    render(<VillageCard books={shelf} today={TODAY} canNote onNote={onNote} onAddUpNext={onAddUpNext} onShowBook={onShowBook} />)
    expect(screen.getByText('Olive the owl opened the bookshop!')).toBeTruthy()
    act(() => fireEvent.click(screen.getByRole('button', { name: 'Hello, Olive!' })))
    expect(screen.queryByText('Olive the owl opened the bookshop!')).toBeNull()
    expect(readWelcomed()).toBe(1)

    const bubble = screen.getByRole('group', { name: 'Olive the owl suggests a book' })
    expect(bubble.textContent).toContain('Book p-old')
    // noted once, as soon as it is safe
    expect(onNote).toHaveBeenCalledTimes(1)
    expect(onNote).toHaveBeenCalledWith({ day: TODAY, v: FIRST, id: 'p-old' })
    act(() => fireEvent.click(screen.getByRole('button', { name: 'Open Book p-old' })))
    expect(onShowBook).toHaveBeenCalledWith('p-old')
    act(() => fireEvent.click(screen.getByRole('button', { name: 'Add to Up next' })))
    expect(onAddUpNext.mock.calls[0][0].id).toBe('p-old')
    act(() => fireEvent.click(screen.getByRole('button', { name: 'Another one' })))
    expect(onNote).toHaveBeenLastCalledWith({ day: TODAY, v: FIRST, id: 'p-new' })
    // the village itself lives on its own page now: no row on the strip (T-0173)
    expect(document.querySelector('.village-row')).toBeNull()
  })

  it('is a slim strip: the plot’s progress and "Visit the village →" (T-0173)', () => {
    const onOpenVillage = vi.fn()
    // 5 pieces on the first plot
    render(<VillageCard books={[...finishes(5), book('p')]} today={TODAY} onOpenVillage={onOpenVillage} />)
    expect(screen.getByText(`Cottage 1: 5 of ${PIECES_PER_COTTAGE} pieces`)).toBeTruthy()
    expect(document.querySelector('.ck-svg')).toBeNull()
    act(() => fireEvent.click(screen.getByRole('button', { name: 'Visit the village →' })))
    expect(onOpenVillage).toHaveBeenCalledTimes(1)
  })

  it('tells of a building finished since this device last looked, without using up its wave on the page', () => {
    localStorage.setItem('cottage.seen', String(PIECES_PER_COTTAGE - 1))
    render(<VillageCard books={[...finishes(PIECES_PER_COTTAGE + 1), book('p')]} today={TODAY} />)
    expect(screen.getByRole('status').textContent).toContain('Cottage 1 is finished: visit the village to say hello!')
    expect(localStorage.getItem('cottage.seen')).toBe(String(PIECES_PER_COTTAGE - 1))
  })

  it('notes nothing by itself until her saved extras have been read', () => {
    const onNote = vi.fn()
    render(<VillageCard books={shelf} today={TODAY} onNote={onNote} />)
    expect(screen.getByRole('group', { name: /suggests a book/ })).toBeTruthy()
    expect(onNote).not.toHaveBeenCalled()
  })

  it('shows the noted book all day, with no "Another one" after the second', () => {
    let note = noteSuggestion(undefined, { day: TODAY, v: FIRST, id: 'p-old' }, shelf)
    note = noteSuggestion(note, { day: TODAY, v: FIRST, id: 'p-new' }, shelf)
    const queued = shelf.map((b) => (b.id === 'p-new' ? { ...b, upNext: 1 } : b))
    render(<VillageCard books={queued} today={TODAY} record={note} canNote onNote={vi.fn()} onAddUpNext={vi.fn()} />)
    const bubble = screen.getByRole('group', { name: /suggests a book/ })
    expect(bubble.textContent).toContain('Book p-new')
    expect(bubble.textContent).toContain('In Up next')
    expect(screen.queryByRole('button', { name: 'Another one' })).toBeNull()
  })
})

/** WCAG contrast of two #rrggbb colours */
const contrast = (a: string, b: string) => {
  const lum = (h: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl
  }
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m)
  return (x + 0.05) / (y + 0.05)
}

describe('the signs read well', () => {
  it('has enough contrast on the shop signs, the "Coming soon" board and the welcome card', () => {
    // shop sign ink on each trim colour
    for (const trim of ['#ffffff', '#fff8ee', '#fdf2f6']) expect(contrast('#5c4868', trim)).toBeGreaterThanOrEqual(4.5)
    // "Coming soon" ink on its board
    expect(contrast('#6b4a2c', '#f3dcb8')).toBeGreaterThanOrEqual(4.5)
    // the welcome card's text on lilac
    expect(contrast('#3d2f52', '#d9ccf2')).toBeGreaterThanOrEqual(4.5)
  })
})
