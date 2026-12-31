import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import type { Book } from '#/lib/library'
import { moonPath } from './PlainJar'
import { SweetShopPage } from './SweetShopPage'

/** 🍭 The Sweet shop page (T-0265): this year's jars, flipping years, the label card, the empty shop. */

const fin = (id: string, day: string, extra: Partial<Book> = {}): Book => ({ id, title: id, authors: ['A. Writer'], color: '#4f7cac', status: 'read', addedAt: 1, editedAt: 1, pages: 250, finished: [day], ...extra })
const BOOKS = [
  fin('Circe', '2026-06-02', { rating: 4.5 }),
  fin('Piranesi', '2026-02-01'),
  fin('Sleepy Seas', '2026-08-08', { sleepRead: true }),
  fin('Klara', '2024-03-03'),
]
const NOW = new Date(2026, 11, 25, 12)

afterEach(cleanup)

const jars = () => within(screen.getByRole('group', { name: /Sweet jars of/ })).queryAllByRole('button')

describe('the Sweet shop page', () => {
  it("opens on this year's shop: a jar per finished book, in finish order", () => {
    render(<SweetShopPage books={BOOKS} now={NOW} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Sweet shop · 2026' })).toBeTruthy()
    expect(jars().map((j) => j.getAttribute('aria-label'))).toEqual(['Piranesi', 'Circe', 'Sleepy Seas'])
    expect(screen.queryByText('Finish a book to fill the first jar')).toBeNull()
    expect(screen.queryByRole('button', { name: /Later year/ })).toBeNull()
  })

  it('the arrows flip to earlier years with a finish, and back', () => {
    render(<SweetShopPage books={BOOKS} now={NOW} />)
    fireEvent.click(screen.getByRole('button', { name: 'Earlier year: 2024' }))
    expect(screen.getByRole('heading', { name: 'Sweet shop · 2024' })).toBeTruthy()
    expect(jars().map((j) => j.getAttribute('aria-label'))).toEqual(['Klara'])
    expect(screen.queryByRole('button', { name: /Earlier year/ })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Later year: 2026' }))
    expect(screen.getByRole('heading', { name: 'Sweet shop · 2026' })).toBeTruthy()
  })

  it('tapping a jar lifts it and shows its label; "Open book" opens the book; Escape closes it', () => {
    const onShowBook = vi.fn()
    render(<SweetShopPage books={BOOKS} now={NOW} onShowBook={onShowBook} />)
    const circe = screen.getByRole('button', { name: 'Circe' })
    fireEvent.click(circe)
    expect(circe.getAttribute('aria-expanded')).toBe('true')
    expect(circe.className).toContain('is-open')
    const label = screen.getByRole('dialog', { name: 'Circe' })
    expect(within(label).getByText('Finished 2 June 2026')).toBeTruthy()
    expect(within(label).getByText('A. Writer')).toBeTruthy()
    expect(within(label).getByLabelText('4½ stars').textContent).toBe('★★★★½')
    fireEvent.click(within(label).getByRole('button', { name: 'Open book' }))
    expect(onShowBook).toHaveBeenCalledWith('Circe')
    expect(screen.queryByRole('dialog')).toBeNull()
    fireEvent.click(circe)
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Circe' }), { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('one label at a time; tapping the jar again closes it', () => {
    render(<SweetShopPage books={BOOKS} now={NOW} />)
    fireEvent.click(screen.getByRole('button', { name: 'Circe' }))
    fireEvent.click(screen.getByRole('button', { name: 'Sleepy Seas' }))
    expect(screen.getAllByRole('dialog')).toHaveLength(1)
    expect(screen.getByRole('dialog', { name: 'Sleepy Seas' })).toBeTruthy()
    expect(screen.getByText('🌙 A sleep read')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Sleepy Seas' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('a sleep read has the moon lid and twinkling sweets', () => {
    const { container } = render(<SweetShopPage books={BOOKS} now={NOW} />)
    const sleepy = screen.getByRole('button', { name: 'Sleepy Seas' })
    expect(sleepy.querySelector('.sweet-lid-moon')).toBeTruthy()
    expect(sleepy.querySelectorAll('.sweet-twinkle').length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: 'Circe' }).querySelector('.sweet-lid-moon')).toBeNull()
    expect(container.querySelectorAll('linearGradient')).toHaveLength(1)
  })

  it('sits in the page container like the other pages (UX review: it was unreachable)', () => {
    const { container } = render(<SweetShopPage books={BOOKS} now={NOW} />)
    expect(container.firstElementChild?.className).toBe('dashboard')
    expect(container.querySelector('.dashboard > .sweet-shop')).toBeTruthy()
  })

  it('on a wide screen the label stands next to the jar; on a phone it is a pop-up like every other, with the page’s own colour (T-0292)', () => {
    const width = window.innerWidth
    try {
      render(<SweetShopPage books={BOOKS} now={NOW} />)
      fireEvent.click(screen.getByRole('button', { name: 'Circe' }))
      const label = screen.getByRole('dialog', { name: 'Circe' })
      expect(label.tagName).not.toBe('DIALOG')
      expect(label.closest<HTMLElement>('.sweet-label')!.style.left).not.toBe('')
      expect(within(label).getByRole('button', { name: 'Open book' }).className).toBe('btn primary')
      cleanup()
      window.innerWidth = 375
      render(<SweetShopPage books={BOOKS} now={NOW} />)
      fireEvent.click(screen.getByRole('button', { name: 'Circe' }))
      const popup = screen.getByRole('dialog', { name: 'Circe' })
      expect(popup.tagName).toBe('DIALOG')
      expect(popup.closest('.sweet-label')).toBeNull()
      expect(popup.closest('[data-accent]')?.getAttribute('data-accent')).toBe('pink')
      fireEvent.click(within(popup).getByRole('button', { name: 'Close' }))
      expect(screen.queryByRole('dialog')).toBeNull()
    } finally {
      window.innerWidth = width
    }
  })

  it.each([[667, 375], [844, 390], [1024, 600], [900, 619]])('in a low window (%i x %i) the label is the pop-up, clear of the page’s tabs (T-0303)', (w, h) => {
    const [width, height] = [window.innerWidth, window.innerHeight]
    try {
      ;[window.innerWidth, window.innerHeight] = [w, h]
      render(<SweetShopPage books={BOOKS} now={NOW} />)
      fireEvent.click(screen.getByRole('button', { name: 'Circe' }))
      expect(screen.getByRole('dialog', { name: 'Circe' }).tagName).toBe('DIALOG')
    } finally {
      ;[window.innerWidth, window.innerHeight] = [width, height]
    }
  })

  it.each([
    ['close under the tabs it moves down', 100, 158 + 8 - 100],
    ['in the middle it begins at the top of its shelf', 300, 0],
    ['low in the window it moves up', 600, 720 - 260 - 8 - 600],
  ])('beside a jar the label stays between the tabs and the window’s bottom: %s (T-0303)', (_, shelf, want) => {
    const [width, height, measure] = [window.innerWidth, window.innerHeight, Element.prototype.getBoundingClientRect]
    const rect = (top: number, h: number) => ({ left: 0, top, width: 900, height: h, right: 900, bottom: top + h, x: 0, y: top, toJSON: () => ({}) }) as DOMRect
    const card = vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(260)
    const page = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(1400)
    try {
      ;[window.innerWidth, window.innerHeight] = [1280, 720]
      Element.prototype.getBoundingClientRect = function () {
        return this.matches('.hub-tabs') ? rect(114, 44) : this.matches('.sweet-shelf-wrap') ? rect(shelf, 200) : rect(-300, 1400)
      }
      render(
        <>
          <div className="hub-tabs" />
          <SweetShopPage books={BOOKS} now={NOW} />
        </>,
      )
      fireEvent.click(screen.getByRole('button', { name: 'Circe' }))
      expect(document.querySelector<HTMLElement>('.sweet-label')!.style.top).toBe(`${want}px`)
    } finally {
      ;[window.innerWidth, window.innerHeight] = [width, height]
      Element.prototype.getBoundingClientRect = measure
      card.mockRestore()
      page.mockRestore()
    }
  })

  it("a sleep read's moon is a real crescent: its inner arc is flatter than the outer one, so it has an area", () => {
    // M0 -r A r r 0 1 0 0 r A R R 0 0 1 0 -r Z: with R ≤ r the inner arc retraces the outer half and nothing shows
    const m = /^M0 -4A4 4 0 1 0 0 4A([\d.]+) ([\d.]+) 0 0 1 0 -4Z$/.exec(moonPath(4))
    expect(m).not.toBeNull()
    expect(Number(m![1])).toBeGreaterThan(4)
  })

  it('gives a shelf as many equal places as jars fit on it, so they fill its width (T-0298)', () => {
    const { container } = render(<SweetShopPage books={[]} now={new Date(2026, 11, 29)} />)
    const per = window.innerWidth < 640 ? '5' : '9'
    for (const s of container.querySelectorAll<HTMLElement>('.sweet-shelf')) expect(s.style.getPropertyValue('--per-shelf')).toBe(per)
  })
  it('the empty-year sign hangs on the middle shelf', () => {
    const { container } = render(<SweetShopPage books={[]} now={NOW} />)
    const shelves = container.querySelectorAll('.sweet-shelf')
    expect(shelves[1].querySelector('.sweet-empty-sign')).toBeTruthy()
    expect(shelves[0].querySelector('.sweet-empty-sign')).toBeNull()
  })

  it('an empty year shows empty shelves and the sign', () => {
    const { container } = render(<SweetShopPage books={[fin('Klara', '2024-03-03')]} now={NOW} />)
    expect(screen.getByRole('heading', { name: 'Sweet shop · 2026' })).toBeTruthy()
    expect(jars()).toHaveLength(0)
    expect(screen.getByText('Finish a book to fill the first jar')).toBeTruthy()
    expect(container.querySelectorAll('.sweet-plank')).toHaveLength(3)
  })
})
