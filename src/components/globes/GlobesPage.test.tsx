import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'
import { GlobesPage } from './GlobesPage'

const book = (over: Partial<Book> = {}): Book => ({ id: 'a', title: 'A book', authors: ['A'], color: '#333', status: 'reading', addedAt: 1, ...over })

const motion = (reduce: boolean) =>
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (q: string) => ({ matches: q.includes('reduce') ? reduce : false, media: q, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList,
  )

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('the ❄️ Snow globes page (T-0222)', () => {
  it("shows this winter's globe with its count line, hint and the room button", () => {
    motion(false)
    render(<GlobesPage books={[book({ readingLog: { '2026-12-02': 0.1, '2026-12-03': 0.1 } })]} today="2026-12-14" />)
    expect(screen.getByRole('heading', { name: '❄️ Snow globes' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Winter 2026–27' })).toBeTruthy()
    expect(screen.getByText('2 of 60 days of snow')).toBeTruthy()
    expect(screen.getByText('Tap, drag or tilt your phone to shake it.')).toBeTruthy()
    const globe = screen.getByRole('button', { name: 'Shake the snow globe' })
    expect(globe.getAttribute('aria-describedby')).toBeTruthy()
    expect(document.getElementById(globe.getAttribute('aria-describedby')!)!.textContent).toBe('Winter 2026–27 snow globe: a cottage and a skater and 2 small pieces. 2 of 60 days of snow.')
    expect(screen.getByRole('button', { name: 'Open the globe room' })).toBeTruthy()
    // Enter (a click without a pointer) shakes without throwing
    fireEvent.click(globe, { detail: 0 })
  })

  it('a new season with no reading says so; reduced motion hides the hint', () => {
    motion(true)
    render(<GlobesPage books={[]} today="2027-03-02" />)
    expect(screen.getByText('A new globe for spring! Read today and the first petals fall.')).toBeTruthy()
    expect(screen.queryByText(/to shake it\./)).toBeNull()
    expect(screen.queryByRole('button', { name: 'Shake by tilting' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Shake the snow globe' })).toBeTruthy()
  })
})
