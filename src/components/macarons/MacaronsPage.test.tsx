import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import type { Book } from '#/lib/library'
import { MacaronsPage, fitTop, labelSpot } from './MacaronsPage'

/** 🧁 The Macarons page (T-0266): this year's cake stand, flipping years, the label card, the empty stand. */

const fin = (id: string, finished: string[], extra: Partial<Book> = {}): Book => ({ id, title: id, authors: ['A. Writer'], color: '#4f7cac', status: 'read', addedAt: 1, editedAt: 1, pages: 250, finished, ...extra })
const BOOKS = [
  fin('Circe', ['2026-06-02'], { rating: 4.5 }),
  fin('Piranesi', ['2026-02-01', '2026-11-01']),
  fin('Sleepy Seas', ['2026-08-08'], { sleepRead: true }),
  fin('Klara', ['2024-03-03']),
]
const NOW = new Date(2026, 11, 25, 12)

afterEach(cleanup)

const macarons = () => within(screen.getByRole('group', { name: /Macarons of/ })).queryAllByRole('button')

describe('the Macarons page', () => {
  it("opens on this year's cake stand: a macaron per finished book, oldest first, a re-read once", () => {
    const { container } = render(<MacaronsPage books={BOOKS} now={NOW} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Macarons · 2026' })).toBeTruthy()
    expect(macarons().map((m) => m.getAttribute('aria-label'))).toEqual(['Piranesi', 'Circe', 'Sleepy Seas'])
    expect(screen.queryByText('Finish a book for your first macaron')).toBeNull()
    expect(screen.queryByRole('button', { name: /Later year/ })).toBeNull()
    // only the sleep read sparkles and wears a moon
    expect(container.querySelectorAll('.macaron-moon')).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Sleepy Seas' }).querySelectorAll('.macaron-glitter').length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: 'Circe' }).querySelector('.macaron-glitter')).toBeNull()
  })

  it('the arrows flip to earlier years with a finish, and back', () => {
    render(<MacaronsPage books={BOOKS} now={NOW} />)
    fireEvent.click(screen.getByRole('button', { name: 'Earlier year: 2024' }))
    expect(screen.getByRole('heading', { name: 'Macarons · 2024' })).toBeTruthy()
    expect(macarons().map((m) => m.getAttribute('aria-label'))).toEqual(['Klara'])
    expect(screen.queryByRole('button', { name: /Earlier year/ })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Later year: 2026' }))
    expect(screen.getByRole('heading', { name: 'Macarons · 2026' })).toBeTruthy()
  })

  it('tapping a macaron lifts it and shows its label; "Open book" opens the book; Escape closes it', () => {
    const onShowBook = vi.fn()
    render(<MacaronsPage books={BOOKS} now={NOW} onShowBook={onShowBook} />)
    const circe = screen.getByRole('button', { name: 'Circe' })
    fireEvent.click(circe)
    expect(circe.className).toContain('is-open')
    const label = within(screen.getByRole('dialog', { name: 'Circe' }))
    expect(label.getByText('Finished 2 June 2026')).toBeTruthy()
    expect(label.getByText('★★★★½')).toBeTruthy()
    fireEvent.click(label.getByRole('button', { name: 'Open book' }))
    expect(onShowBook).toHaveBeenCalledWith('Circe')
    expect(screen.queryByRole('dialog')).toBeNull()
    fireEvent.click(circe)
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Circe' }), { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Sleepy Seas' }))
    expect(within(screen.getByRole('dialog', { name: 'Sleepy Seas' })).getByText('🌙 A sleep read')).toBeTruthy()
  })

  it('sits in the page container like the other pages', () => {
    const { container } = render(<MacaronsPage books={BOOKS} now={NOW} />)
    expect(container.firstElementChild?.className).toBe('dashboard')
    expect(container.querySelector('.dashboard > .macaron-page')).toBeTruthy()
  })

  it('on a wide screen the label stands next to the macaron; on a phone it is a pop-up like every other, with the page’s own colour (T-0292)', () => {
    const width = window.innerWidth
    try {
      window.innerWidth = 1024
      render(<MacaronsPage books={BOOKS} now={NOW} />)
      fireEvent.click(screen.getByRole('button', { name: 'Circe' }))
      const label = screen.getByRole('dialog', { name: 'Circe' })
      expect(label.tagName).not.toBe('DIALOG')
      expect(label.closest<HTMLElement>('.sweet-label')!.style.left).not.toBe('')
      expect(within(label).getByRole('button', { name: 'Open book' }).className).toBe('btn primary')
      cleanup()
      window.innerWidth = 375
      render(<MacaronsPage books={BOOKS} now={NOW} />)
      fireEvent.click(screen.getByRole('button', { name: 'Circe' }))
      const popup = screen.getByRole('dialog', { name: 'Circe' })
      expect(popup.tagName).toBe('DIALOG')
      expect(popup.closest('.sweet-label')).toBeNull()
      expect(popup.closest('[data-accent]')?.getAttribute('data-accent')).toBe('leaf')
      fireEvent.click(within(popup).getByRole('button', { name: 'Close' }))
      expect(screen.queryByRole('dialog')).toBeNull()
    } finally {
      window.innerWidth = width
    }
  })

  it('on a wide screen the label opens beside the macaron, on whichever side has room, never over it (UX send-back)', () => {
    const rect = (left: number, top: number, width: number, height: number) => ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) }) as DOMRect
    const page = document.createElement('div')
    page.className = 'macaron-page'
    const item = document.createElement('button')
    page.appendChild(item)
    page.getBoundingClientRect = () => rect(0, 0, 1200, 500)
    // a macaron left of centre: the label stands to its right
    item.getBoundingClientRect = () => rect(500, 300, 40, 30)
    const right = labelSpot(item)!
    expect(right.left).toBeGreaterThanOrEqual(540)
    expect(right.under).toBeUndefined()
    // a macaron near the right edge: the label stands to its left, clear of it
    item.getBoundingClientRect = () => rect(1000, 300, 40, 30)
    const left = labelSpot(item)!
    expect(left.left + 280).toBeLessThanOrEqual(1000)
    // a narrow page with no room either side: under it, or flipped above it when the page ends
    page.getBoundingClientRect = () => rect(0, 0, 600, 500)
    item.getBoundingClientRect = () => rect(280, 420, 40, 30)
    const under = labelSpot(item)!
    expect(under.under).toBeTruthy()
    expect(fitTop(under, 180, 500)).toBe(420 - 10 - 180)
  })

  it('with room beside the stand, the label stands outside it on the macaron’s side, covering no macaron', () => {
    const rect = (left: number, top: number, width: number, height: number) => ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) }) as DOMRect
    const page = document.createElement('div')
    page.className = 'macaron-page'
    const frame = document.createElement('div')
    frame.className = 'macaron-frame'
    const item = document.createElement('button')
    frame.appendChild(item)
    page.appendChild(frame)
    page.getBoundingClientRect = () => rect(0, 0, 1200, 600)
    frame.getBoundingClientRect = () => rect(340, 60, 520, 500)
    item.getBoundingClientRect = () => rect(620, 400, 40, 30)
    expect(labelSpot(item)!.left).toBe(860 + 10)
    item.getBoundingClientRect = () => rect(400, 400, 40, 30)
    expect(labelSpot(item)!.left + 280).toBe(340 - 10)
  })

  it('the label is always kept fully inside the page, top and bottom', () => {
    expect(fitTop({ left: 0, top: 400 }, 180, 500)).toBe(500 - 180 - 8)
    expect(fitTop({ left: 0, top: -40 }, 180, 500)).toBe(8)
  })

  it('an empty year shows the empty stand with its tag', () => {
    render(<MacaronsPage books={[fin('Klara', ['2024-03-03'])]} now={NOW} />)
    expect(screen.getByRole('heading', { name: 'Macarons · 2026' })).toBeTruthy()
    expect(macarons()).toHaveLength(0)
    expect(screen.getByText('Finish a book for your first macaron')).toBeTruthy()
  })
})
