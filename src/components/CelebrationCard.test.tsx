import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'

vi.mock('./Confetti', () => ({ confetti: vi.fn() }))

const { CelebrationCard } = await import('./CelebrationCard')
const { confetti } = await import('./Confetti')

const at = (day: string, hour = 10) => new Date(`${day}T${String(hour).padStart(2, '0')}:00:00`)
const book = (over: Partial<Book>): Book => ({ id: 'b', title: 'A book', authors: [], color: '#333', status: 'read', addedAt: 0, pileFrom: '2026-12-01', pages: 100, ...over }) as Book

afterEach(() => {
  cleanup()
  localStorage.clear()
})

describe('the celebration days card', () => {
  it('stays hidden on an ordinary day', () => {
    const { container } = render(<CelebrationCard books={[]} settings={{}} now={at('2027-03-03')} />)
    expect(container.innerHTML).toBe('')
  })
  it("shows King's Day with its keepsake to find", () => {
    render(<CelebrationCard books={[]} settings={{}} now={at('2027-04-27')} />)
    expect(screen.getByRole('heading', { name: /King's Day/ })).toBeTruthy()
    expect(screen.getByText("Read today to find this year's keepsake.")).toBeTruthy()
  })
  it('gives the keepsake once she reads that day', () => {
    render(<CelebrationCard books={[book({ status: 'reading', readingLog: { '2027-04-27': 0.1 } })]} settings={{}} now={at('2027-04-27')} />)
    expect(screen.getByText('An orange ribbon')).toBeTruthy()
  })
  it('celebrates her birthday with her reading year, her present and confetti once', () => {
    const books = [book({ id: 'x', title: 'Loved', finished: ['2027-01-02'], rating: 5, pages: 321 })]
    render(<CelebrationCard books={books} settings={{ birthday: '05-14' }} now={at('2027-05-14')} />)
    expect(screen.getByText(/Since your last birthday: 1 book and 321 pages/)).toBeTruthy()
    expect(screen.getByText('A golden flight')).toBeTruthy()
    expect(confetti).toHaveBeenCalledTimes(1)
    cleanup()
    render(<CelebrationCard books={books} settings={{ birthday: '05-14' }} now={at('2027-05-14')} />)
    expect(confetti).toHaveBeenCalledTimes(1)
  })
  it('suggests a birthday book in the week before', () => {
    render(<CelebrationCard books={[book({ id: 'p', title: 'Pile book', status: 'want' })]} settings={{ birthday: '05-14' }} now={at('2027-05-11')} />)
    expect(screen.getByText(/Your birthday is in 3 days/)).toBeTruthy()
    expect(screen.getByText('Pile book')).toBeTruthy()
  })
  it('stays quiet for a switched-off birthday', () => {
    const { container } = render(<CelebrationCard books={[]} settings={{ birthday: '05-14', off: ['birthday'] }} now={at('2027-05-14')} />)
    expect(container.innerHTML).toBe('')
  })
  it('reads the Sint poem on 5 December and finds the shoe on the morning of the 6th', () => {
    const books = [book({ title: 'The Night Circus', finished: ['2027-03-01'], rating: 5, readingLog: { '2027-12-05': 0.2 } })]
    render(<CelebrationCard books={books} settings={{}} now={at('2027-12-05', 19)} />)
    expect(screen.getByText(/The Night Circus/)).toBeTruthy()
    cleanup()
    render(<CelebrationCard books={books} settings={{}} now={at('2027-12-06', 8)} />)
    expect(screen.getByText('Sinterklaas came by in the night: look in your shoe!')).toBeTruthy()
    expect(screen.getByText(/In your shoe/)).toBeTruthy()
  })
  it("says New Year on 1 January and keeps New Year's Eve for 31 December (UX review)", () => {
    render(<CelebrationCard books={[]} settings={{}} now={at('2028-01-01')} />)
    expect(screen.getByRole('heading', { name: /^New Year$/ })).toBeTruthy()
    expect(screen.getByText('Happy New Year! Fireworks for a fresh reading year.')).toBeTruthy()
    expect(screen.getByText(/Your reading year in one line: 2027:/)).toBeTruthy()
    cleanup()
    render(<CelebrationCard books={[]} settings={{}} now={at('2027-12-31')} />)
    expect(screen.getByRole('heading', { name: /New Year's Eve/ })).toBeTruthy()
  })
  it('links to the Celebrations collection in her albums (Hanna, 5 Dec 2026)', () => {
    render(<CelebrationCard books={[]} settings={{}} now={at('2027-04-27')} />)
    const asked: unknown[] = []
    const on = (e: Event) => asked.push((e as CustomEvent).detail)
    window.addEventListener('hrl:open-album', on)
    fireEvent.click(screen.getByRole('button', { name: /Celebrations collection.*in your albums/ }))
    window.removeEventListener('hrl:open-album', on)
    expect(asked).toEqual(['celebrations'])
  })
})
