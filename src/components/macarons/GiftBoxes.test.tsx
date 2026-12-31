import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { Book } from '#/lib/library'
import { MacaronsPage } from './MacaronsPage'

/** 🎁 The gift boxes (T-0303, D-0165): the older macarons in front of the stand, one box per month. */

const NOW = new Date(2026, 11, 25, 12)
/** So many books each month: `January 1`, `January 2` ... */
const NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July']
const yearOf = (months: number[], y = 2026, extra: (k: number) => Partial<Book> = () => ({})): Book[] =>
  months.flatMap((n, m) =>
    Array.from({ length: n }, (_, k) => ({ id: `${y}-${m}-${k}`, title: `${NAMES[m]} ${k + 1}${y === 2026 ? '' : ` of ${y}`}`, authors: ['A. Writer'], color: '#4f7cac', status: 'read' as const, addedAt: 1, editedAt: 1, pages: 250, finished: [`${y}-${String(m + 1).padStart(2, '0')}-${String(k + 1).padStart(2, '0')}`], ...extra(k) })),
  )
const show = (books: Book[], onShowBook?: (id: string) => void) => render(<MacaronsPage books={books} now={NOW} onShowBook={onShowBook} />)
const table = () => screen.queryByRole('group', { name: 'Boxes with older macarons' })
const boxes = () => within(table()!).getAllByRole('button')
const names = (list: HTMLElement[]) => list.map((e) => e.getAttribute('aria-label'))
const onStand = () => within(screen.getByRole('group', { name: /Macarons of/ })).queryAllByRole('button')
const inBox = () => [...document.querySelectorAll<HTMLElement>('.mbox-pick')]

afterEach(cleanup)

describe('the boxes on the table', () => {
  it.each([0, 1, 20])('with %i books everything stands on the stand and there are no boxes', (n) => {
    show(yearOf([n]))
    expect(onStand()).toHaveLength(n)
    expect(table()).toBeNull()
  })

  it('from the 21st book on: a box per month, in month order, each named with what is in it', () => {
    show(yearOf([1, 15, 20]))
    expect(onStand()).toHaveLength(20)
    expect(names(boxes())).toEqual(['January: a box with 1 macaron', 'February: a box with 15 macarons'])
    // every macaron of the year is somewhere, and none is seen twice
    expect(new Set(names(onStand())).size).toBe(20)
  })

  it('shows at most nine in a box, and then says how many there are; a box is as deep as it is full', () => {
    const { container } = show(yearOf([1, 4, 9, 10, 15, 20]))
    const seen = boxes().map((b) => [b.querySelectorAll('.macaron-toy').length, b.querySelector('.mbox-tag')!.textContent])
    expect(seen).toEqual([[1, 'January'], [4, 'February'], [9, 'March'], [9, 'April · 10'], [9, 'May · 15']])
    const high = [...container.querySelectorAll('.mbox > svg:first-child')].map((s) => Number(s.getAttribute('viewBox')!.split(' ')[3]))
    expect(high[0]).toBeLessThan(high[1])
    expect(high[1]).toBeLessThan(high[2])
    expect(new Set(high.slice(2)).size).toBe(1)
  })

  it('the drawings say nothing to a screen reader; Tab goes from the stand to the boxes', () => {
    const { container } = show(yearOf([3, 20]))
    const box = boxes()[0]
    for (const part of box.children) expect(part.getAttribute('aria-hidden') ?? part.firstElementChild!.getAttribute('aria-hidden')).toBe('true')
    expect(box.getAttribute('aria-haspopup')).toBe('dialog')
    const order = [...container.querySelectorAll('.macaron-page button')].map((b) => b.className.split(' ')[0])
    expect(order).toEqual([...Array(20).fill('macaron'), 'mbox'])
  })

  it('an earlier year has its own last twenty on the stand and its own boxes', () => {
    show([...yearOf([12, 12], 2025), ...yearOf([2, 21])])
    expect(names(boxes())).toEqual(['January: a box with 2 macarons', 'February: a box with 1 macaron'])
    fireEvent.click(screen.getByRole('button', { name: 'Earlier year: 2025' }))
    expect(names(boxes())).toEqual(['January: a box with 4 macarons'])
    expect(onStand()).toHaveLength(20)
    fireEvent.click(boxes()[0])
    expect(screen.getByRole('dialog', { name: 'January 2025' })).toBeTruthy()
  })
})

describe('an opened box', () => {
  it('that a sync empties is closed for good: filled again later, it stays closed (T-0313)', () => {
    const page = (months: number[]) => <MacaronsPage books={yearOf(months)} now={NOW} />
    const { rerender } = render(page([2, 20]))
    fireEvent.click(boxes()[0])
    expect(screen.getByRole('dialog', { name: 'January 2026' })).toBeTruthy()
    rerender(page([0, 20]))
    expect(screen.queryByRole('dialog')).toBeNull()
    rerender(page([2, 20]))
    expect(names(boxes())).toEqual(['January: a box with 2 macarons'])
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('shows every macaron of it in finish order, says how many, and what a face says', () => {
    show(yearOf([15, 20], 2026, (k) => (k === 1 ? { rating: 5 } : k === 2 ? { sleepRead: true } : {})))
    fireEvent.click(boxes()[0])
    const dialog = screen.getByRole('dialog', { name: 'January 2026' })
    expect(dialog.getAttribute('data-accent')).toBe('leaf')
    expect(dialog.textContent).toContain('15 macarons in this box')
    expect(dialog.textContent).not.toContain('on the stand')
    expect(names(inBox())).toEqual(Array.from({ length: 15 }, (_, k) => `January ${k + 1}`))
    const said = inBox().map((b) => document.getElementById(b.getAttribute('aria-describedby') ?? '')?.textContent)
    expect(said.slice(0, 4)).toEqual([undefined, 'Five stars.', 'Sleep read.', undefined])
  })

  it('of a month that is split says how many are on the stand', () => {
    show(yearOf([8, 17]))
    fireEvent.click(boxes()[0])
    expect(document.querySelector('.mbox-note')!.textContent).toBe('5 macarons in this box, 3 more on the stand')
    expect(names(inBox())).toEqual(['January 1', 'January 2', 'January 3', 'January 4', 'January 5'])
    expect(names(onStand()).slice(0, 3)).toEqual(['January 6', 'January 7', 'January 8'])
  })

  it('a macaron in it shows its label in the same pop-up; ‹ goes back into the box; "Open book" opens the book', () => {
    const onShowBook = vi.fn()
    show(yearOf([2, 20]), onShowBook)
    fireEvent.click(boxes()[0])
    const dialog = screen.getByRole('dialog', { name: 'January 2026' })
    expect(within(dialog).queryByRole('button', { name: /Back/ })).toBeNull()
    fireEvent.click(inBox()[1])
    expect(screen.getByRole('dialog', { name: 'January 2' })).toBe(dialog)
    expect(within(dialog).getByText('Finished 2 January 2026')).toBeTruthy()
    expect(dialog.querySelector('.macaron-portrait')).toBeTruthy()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Back to the box of January' }))
    expect(screen.getByRole('dialog', { name: 'January 2026' })).toBe(dialog)
    expect(inBox()).toHaveLength(2)
    expect(within(dialog).queryByRole('button', { name: 'Open book' })).toBeNull()
    fireEvent.click(inBox()[0])
    fireEvent.click(within(dialog).getByRole('button', { name: 'Open book' }))
    expect(onShowBook).toHaveBeenCalledWith('2026-0-0')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('with the keyboard: the focus goes in, stays in at every step, and is on the box again after Escape', async () => {
    show(yearOf([2, 20]))
    const box = boxes()[0]
    box.focus()
    fireEvent.click(box)
    const dialog = screen.getByRole('dialog')
    expect(dialog.contains(document.activeElement)).toBe(true)
    inBox()[0].focus()
    fireEvent.click(inBox()[0])
    await waitFor(() => expect(document.activeElement?.textContent).toBe('January 1'))
    const back = within(dialog).getByRole('button', { name: 'Back to the box of January' })
    back.focus()
    fireEvent.click(back)
    await waitFor(() => expect(document.activeElement?.textContent).toBe('January 2026'))
    fireEvent.keyDown(dialog, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(box)
  })

  it.each([[1280, 900], [900, 540], [844, 390], [390, 844]])('is a pop-up over the page’s tabs in every window (%i x %i), and so is the label in it', (w, h) => {
    const [width, height] = [window.innerWidth, window.innerHeight]
    try {
      ;[window.innerWidth, window.innerHeight] = [w, h]
      show(yearOf([2, 20]))
      fireEvent.click(boxes()[0])
      expect(screen.getByRole('dialog').tagName).toBe('DIALOG')
      fireEvent.click(inBox()[0])
      expect(screen.getByRole('dialog', { name: 'January 1' }).tagName).toBe('DIALOG')
      expect(document.querySelector('.sweet-label')).toBeNull()
    } finally {
      ;[window.innerWidth, window.innerHeight] = [width, height]
    }
  })
})
