import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import type { Book } from '#/lib/library'
import { NookPage } from './NookPage'

/** 🛋️ The Reading nook page (T-0254): the curtain, the pick of three, placing and swapping, evening, past corners. */

const KEY = 'hannas-reading-list:nook:guest'
const fin = (n: number, day: string, pages = 50): Book => ({ id: `b${n}`, title: `B${n}`, authors: [], color: '#000', status: 'read', addedAt: 1, editedAt: 1, pages, finished: [day] })
/** three finished books in 2027: three pieces */
const THREE = [fin(1, '2027-02-01'), fin(2, '2027-03-01'), fin(3, '2027-04-01')]
const MAY = new Date(2027, 4, 12, 10, 0)

afterEach(() => {
  cleanup()
  localStorage.clear()
})

const saved = () => JSON.parse(localStorage.getItem(KEY) ?? 'null')

describe('the Reading nook page', () => {
  it('before 1 January 2027 the bare room waits behind a curtain', () => {
    render(<NookPage books={THREE} now={new Date(2026, 11, 24, 10)} />)
    expect(screen.getByText('Your reading nook opens on 1 January 2027.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /^Chair:/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /Pick a piece/ })).toBeNull()
  })

  it('on 1 January 2027 with nothing read: an empty corner and the 12 spots, in order, each "<spot>: empty"', () => {
    render(<NookPage books={[]} now={new Date(2027, 0, 1, 10)} />)
    expect(screen.getByText(/Your 2027 corner is empty\. Finish a book, read 300 pages or read on 3 days/)).toBeTruthy()
    const spots = within(screen.getByRole('group', { name: 'Your 2027 reading nook' })).getAllByRole('button')
    expect(spots.map((b) => b.getAttribute('aria-label'))).toEqual([
      'Chair: empty',
      'Cushion: empty',
      'Blanket: empty',
      'Rug: empty',
      'Lamp: empty',
      'Side table: empty',
      'Window sill: empty',
      'Wall picture: empty',
      'Wall hanging: empty',
      'Wall shelf: empty',
      'Floor by the chair: empty',
      'Ceiling: empty',
    ])
    expect(screen.getByText('Next piece: 300 more pages, 3 more reading days, or finish a book.')).toBeTruthy()
  })

  it('pick 1 of 3: the same three after a reload, Later keeps nothing, a kept piece goes into its spot and is saved', () => {
    const { unmount } = render(<NookPage books={THREE} now={MAY} />)
    expect(screen.getByText('2027 · 0 pieces · 3 to pick')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '✨ Pick a piece (3 waiting)' }))
    const first = screen.getAllByRole('button', { name: /^Keep / }).map((b) => b.getAttribute('aria-label'))
    expect(first).toHaveLength(3)
    fireEvent.click(screen.getByRole('button', { name: 'Later' }))
    expect(saved()).toBeNull()
    unmount()

    render(<NookPage books={THREE} now={MAY} />)
    fireEvent.click(screen.getByRole('button', { name: '✨ Pick a piece (3 waiting)' }))
    const again = screen.getAllByRole('button', { name: /^Keep / })
    expect(again.map((b) => b.getAttribute('aria-label'))).toEqual(first)
    fireEvent.click(again[0])
    // the next three straight away, with Done for now
    expect(screen.getByText('2 more to pick')).toBeTruthy()
    expect(screen.getAllByRole('button', { name: /^Keep / })).toHaveLength(3)
    fireEvent.click(screen.getByRole('button', { name: 'Done for now' }))
    const kept = saved()
    expect(kept.y['2027']).toMatch(/^.\|/)
    // its spot now names it
    const name = first[0]!.replace(/^Keep /, '').replace(/, for the .*$/, '')
    expect(screen.getByRole('button', { name: new RegExp(`: ${name}$`) })).toBeTruthy()
    expect(screen.getByText(/is in the /)).toBeTruthy()
    expect(screen.getByText('2027 · 1 piece · 2 to pick')).toBeTruthy()
  })

  it('a second piece for a full spot goes to the Basket; tapping the spot swaps it and the old one goes back', () => {
    // a rocking chair in the chair, a beanbag kept too (in the Basket)
    localStorage.setItem(KEY, JSON.stringify({ at: 5, y: { 2027: '02|0-----------' } }))
    render(<NookPage books={THREE} now={MAY} />)
    expect(screen.getByRole('button', { name: 'Chair: rocking chair' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Beanbag, for the chair' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Chair: rocking chair' }))
    expect(screen.getByText('Rocking chair is here now')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Put in beanbag' }))
    expect(screen.getByRole('button', { name: 'Chair: beanbag' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Rocking chair, for the chair' })).toBeTruthy()
    expect(saved().y['2027']).toBe('02|2-----------')
    // Leave empty
    fireEvent.click(screen.getByRole('button', { name: 'Chair: beanbag' }))
    fireEvent.click(screen.getByRole('button', { name: 'Leave empty' }))
    expect(screen.getByRole('button', { name: 'Chair: empty' })).toBeTruthy()
    expect(screen.getByText('The chair is empty')).toBeTruthy()
  })

  it('from 17:00 the corner is in its evening look', () => {
    const { container, unmount } = render(<NookPage books={THREE} now={new Date(2027, 4, 12, 16, 59)} />)
    expect(container.querySelector('.nook-scene.evening')).toBeNull()
    unmount()
    const evening = render(<NookPage books={THREE} now={new Date(2027, 4, 12, 17, 0)} />)
    expect(evening.container.querySelector('.nook-scene.evening')).not.toBeNull()
  })

  it('a full corner says so, and the pick button and the Next piece line go', () => {
    const all = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWX'
    localStorage.setItem(KEY, JSON.stringify({ at: 5, y: { 2027: `${all}|05afkpuzEJOT` } }))
    render(<NookPage books={THREE} now={MAY} />)
    expect(screen.getByText('Your corner has every piece of 2027 🧶')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Pick a piece/ })).toBeNull()
    expect(screen.queryByText(/^Next piece/)).toBeNull()
  })

  it("in the first days of January last year's waiting picks can still be made; past corners show large, read only", () => {
    localStorage.setItem(KEY, JSON.stringify({ at: 5, y: { 2027: '0|0-----------' } }))
    const { unmount } = render(<NookPage books={THREE} now={new Date(2028, 0, 3, 10)} />)
    expect(screen.getByText('2028 · 0 pieces')).toBeTruthy()
    expect(screen.getByRole('button', { name: '✨ 2 pieces waiting from 2027' })).toBeTruthy()
    unmount()
    render(<NookPage books={THREE} now={new Date(2028, 0, 10, 10)} />)
    expect(screen.queryByRole('button', { name: /waiting from 2027/ })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /Your 2027 corner: rocking chair\. Show it large/ }))
    expect(screen.getByRole('img', { name: 'Your 2027 corner: rocking chair.' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /^Chair:/ })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '← Back to 2028' }))
    expect(screen.getByRole('button', { name: 'Chair: empty' })).toBeTruthy()
  })
  it('the daybed quilt: a square per reading day, a star on finish days, big on a tap with the day and what she read (T-0262)', () => {
    const books = [{ ...fin(1, '2027-05-10', 300), readingLog: { '2027-05-09': 0.1, '2027-05-10': 0.2 } }]
    render(<NookPage books={books} now={MAY} />)
    fireEvent.click(screen.getByRole('button', { name: '2027 quilt: 2 reading days, 1 star. Show the quilt big' }))
    const dialog = screen.getByRole('dialog', { name: '🛏️ Your 2027 quilt' })
    expect(within(dialog).getByText('Monday 10 May')).toBeTruthy()
    expect(within(dialog).getByText('B1 · 60 pages, finished ⭐')).toBeTruthy()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Day before' }))
    expect(within(dialog).getByText('B1 · 30 pages')).toBeTruthy()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Day before' }))
    expect(within(dialog).getByText('No reading this day')).toBeTruthy()
  })

  it('the quilt switches to cover colours, remembered on this device, and the daybed follows (T-0264)', () => {
    const books = [{ ...fin(1, '2027-05-10', 300), color: '#c03030', readingLog: { '2027-05-09': 0.1, '2027-05-10': 0.2 } }]
    const felt = '#ce6660' // #c03030 a third of the way to the fabric
    const daybed = () => screen.getByRole('button', { name: /Show the quilt big/ })
    const { unmount } = render(<NookPage books={books} now={MAY} />)
    expect(daybed().querySelector(`path[fill="${felt}"]`)).toBeNull()
    fireEvent.click(daybed())
    const dialog = screen.getByRole('dialog', { name: '🛏️ Your 2027 quilt' })
    const amount = within(dialog).getByRole('button', { name: 'How much I read' })
    expect(amount.getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cover colours' }))
    expect(within(dialog).getByRole('button', { name: 'Cover colours' }).getAttribute('aria-pressed')).toBe('true')
    expect(dialog.querySelector(`path[fill="${felt}"]`)).toBeTruthy()
    // the finish day keeps its stitched star
    expect(dialog.querySelector('path[fill="#fff6d8"]')).toBeTruthy()
    expect(localStorage.getItem('hrl-quilt-look')).toBe('covers')
    unmount()
    render(<NookPage books={books} now={MAY} />)
    expect(daybed().querySelector(`path[fill="${felt}"]`)).toBeTruthy()
  })

  it('before the nook opens there is no quilt', () => {
    render(<NookPage books={THREE} now={new Date(2026, 11, 24, 10)} />)
    expect(screen.queryByRole('button', { name: /quilt/ })).toBeNull()
  })
})
