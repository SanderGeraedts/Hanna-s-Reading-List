import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import type { Book } from '#/lib/library'
import { fitTop } from '../sweetshop/yearShop'
import { MacaronsPage, labelSpot } from './MacaronsPage'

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
    render(<MacaronsPage books={BOOKS} now={NOW} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Macarons · 2026' })).toBeTruthy()
    expect(macarons().map((m) => m.getAttribute('aria-label'))).toEqual(['Piranesi', 'Circe', 'Sleepy Seas'])
    expect(screen.queryByText('Finish a book for your first macaron')).toBeNull()
    expect(screen.queryByRole('button', { name: /Later year/ })).toBeNull()
  })

  it('says in words what a face says, and keeps the title as the name; nothing for a plain face', () => {
    const books = [
      fin('Plain', ['2026-01-01']),
      fin('Best', ['2026-01-02'], { rating: 5 }),
      fin('Long', ['2026-01-03'], { pages: 700 }),
      fin('Both', ['2026-01-04'], { pages: 700, rating: 5 }),
      fin('Night', ['2026-01-05'], { pages: 700, rating: 5, sleepRead: true }),
      fin('Series', ['2026-01-06'], { series: 'Moon', seriesIndex: 1, sleepSeries: 'moon' }),
      fin('Next', [], { series: 'Moon', seriesIndex: 2 }),
    ]
    const { container } = render(<MacaronsPage books={books} now={NOW} />)
    const said = (name: string) => {
      const id = screen.getByRole('button', { name }).getAttribute('aria-describedby')
      return id && container.querySelector(`#${id}`)!.textContent
    }
    expect(['Plain', 'Best', 'Long', 'Both', 'Night', 'Series'].map(said)).toEqual([null, 'Five stars.', 'A long book.', 'Five stars. A long book.', 'Sleep read.', 'Sleep read.'])
    expect([...container.querySelectorAll('.macaron-toy')].every((t) => t.getAttribute('aria-hidden') === 'true')).toBe(true)
  })

  it('has no glitter any more: not on a sleep read, not in its label, not in the styles (T-0303)', () => {
    render(<MacaronsPage books={BOOKS} now={NOW} />)
    fireEvent.click(screen.getByRole('button', { name: 'Sleepy Seas' }))
    expect(document.querySelector('[class*="glitter"], .sweet-twinkle')).toBeNull()
    const files = [...['MacaronsPage', 'MacaronPlain', 'MacaronToy', 'GiftBoxes'].map((f) => `src/components/macarons/${f}.tsx`), 'src/styles.css']
    for (const f of files) expect(readFileSync(f, 'utf8'), f).not.toMatch(/macaron-glitter/)
    // the Sweet shop keeps its twinkle
    expect(readFileSync('src/styles.css', 'utf8')).toMatch(/\.sweet-twinkle \{/)
  })

  it('what stands lower on the page lies in front, and the open one before all; Tab goes by finish day', () => {
    const { container } = render(<MacaronsPage books={Array.from({ length: 40 }, (_, i) => fin(`b${i}`, [`2026-01-${String((i % 28) + 1).padStart(2, '0')}`]))} now={NOW} />)
    const all = [...container.querySelectorAll<HTMLElement>('.macaron')]
    const foot = (e: HTMLElement) => parseFloat(e.style.top)
    const order = [...all].sort((a, b) => Number(a.style.zIndex) - Number(b.style.zIndex))
    for (const [i, e] of order.entries()) if (i) expect(foot(e)).toBeGreaterThanOrEqual(foot(order[i - 1]) - 0.01)
    fireEvent.click(order[0])
    expect(Number(order[0].style.zIndex)).toBeGreaterThan(Math.max(...order.slice(1).map((e) => Number(e.style.zIndex))))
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

  it.each([[568, 320], [667, 375], [844, 390], [900, 480], [1024, 600], [900, 619]])('in a low window (%i x %i) the label is the pop-up from the bottom, clear of the page’s tabs (UX send-back)', (w, h) => {
    const [width, height] = [window.innerWidth, window.innerHeight]
    try {
      ;[window.innerWidth, window.innerHeight] = [w, h]
      render(<MacaronsPage books={BOOKS} now={NOW} />)
      fireEvent.click(screen.getByRole('button', { name: 'Circe' }))
      const popup = screen.getByRole('dialog', { name: 'Circe' })
      expect(popup.tagName).toBe('DIALOG')
      expect(popup.closest('.sweet-label')).toBeNull()
    } finally {
      ;[window.innerWidth, window.innerHeight] = [width, height]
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

  it('beside a macaron the label slides up until its foot is in the window (T-0303)', () => {
    expect(fitTop({ left: 0, top: 200 }, 220, 900, 340)).toBe(340 - 220 - 8)
    expect(fitTop({ left: 0, top: 60 }, 220, 900, 340)).toBe(60)
    // under a macaron too, and never past the page's top
    expect(fitTop({ left: 0, top: 200, under: { top: 130, bottom: 190 } }, 220, 900, 340)).toBe(340 - 220 - 8)
    expect(fitTop({ left: 0, top: 200 }, 220, 900, 100)).toBe(8)
  })

  it('the label never goes higher than 8 px under the page’s tabs, wherever it stands; those win from the window’s bottom (UX send-back)', () => {
    expect(fitTop({ left: 0, top: 300 }, 220, 900, 700, 260)).toBe(300)
    expect(fitTop({ left: 0, top: 200 }, 220, 900, 700, 260)).toBe(268)
    // above its macaron, at the foot of the page
    expect(fitTop({ left: 0, top: 850, under: { top: 400, bottom: 840 } }, 220, 900, 900, 260)).toBe(268)
    expect(fitTop({ left: 0, top: 300 }, 220, 900, 400, 260)).toBe(268)
    // a page that isn't scrolled begins below the tabs: a tall label may stand over its top edge
    expect(fitTop({ left: 0, top: 200 }, 435, 900, 424, -17)).toBe(-9)
    expect(fitTop({ left: 0, top: -30 }, 220, 900, 700, -17)).toBe(8)
  })

  it('measures the tabs when the label opens, on the page as it is scrolled then', () => {
    const [width, height, measure] = [window.innerWidth, window.innerHeight, Element.prototype.getBoundingClientRect]
    const rect = (left: number, top: number, w: number, h: number) => ({ left, top, width: w, height: h, right: left + w, bottom: top + h, x: left, y: top, toJSON: () => ({}) }) as DOMRect
    try {
      ;[window.innerWidth, window.innerHeight] = [1280, 720]
      // the page is scrolled 300 up under the tabs, and the macaron is close under those
      Element.prototype.getBoundingClientRect = function () {
        if (this.matches('.hub-tabs')) return rect(500, 114, 240, 44)
        if (this.matches('.macaron')) return rect(620, 160, 40, 36)
        if (this.matches('.macaron-frame')) return rect(380, -200, 520, 700)
        return rect(24, -300, 1232, 900)
      }
      render(
        <>
          <div className="hub-tabs" />
          <MacaronsPage books={BOOKS} now={NOW} />
        </>,
      )
      const page = document.querySelector('.macaron-page')!
      // the scene cuts off its cloth at the page's edge, but never the label
      expect(document.querySelector('.macaron-scene > .macaron-frame')).toBeTruthy()
      Object.defineProperty(page, 'clientHeight', { value: 900 })
      fireEvent.click(screen.getByRole('button', { name: 'Circe' }))
      expect(document.querySelector('.sweet-label')!.closest('.macaron-scene')).toBeNull()
      expect(document.querySelector<HTMLElement>('.sweet-label')!.style.top).toBe(`${158 + 300 + 8}px`)
    } finally {
      ;[window.innerWidth, window.innerHeight] = [width, height]
      Element.prototype.getBoundingClientRect = measure
    }
  })

  it('an empty year shows the empty stand with its tag', () => {
    render(<MacaronsPage books={[fin('Klara', ['2024-03-03'])]} now={NOW} />)
    expect(screen.getByRole('heading', { name: 'Macarons · 2026' })).toBeTruthy()
    expect(macarons()).toHaveLength(0)
    expect(screen.getByText('Finish a book for your first macaron')).toBeTruthy()
  })
})
