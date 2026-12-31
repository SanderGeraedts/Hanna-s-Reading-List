import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { Book } from '#/lib/library'
import type { Holiday } from '#/lib/holidayStore'
import { PACK_PROGRESS_KEY, booksOfMonth, fillerCount, fits, hintFor, makeBox, markOf, packedMonths, progressKey, readPack } from '#/lib/packing'
import type { BoxPuzzle, Spot } from '#/lib/packing'
import { PackingGame } from './PackingGame'

/** More Packing on screen (Hanna, 9 Dec 2026, T-0182): Cosy or Tricky, the star, the tapes, the suitcase. */

const book = (id: string, finished: string[], pages = 200): Book => ({ id, title: `Book ${id}`, authors: ['A'], color: '#88aacc', status: 'read', addedAt: 0, finished, pages })

function Game({ books, holiday, today = '2026-12-07', start }: { books: Book[]; holiday?: Holiday; today?: string; start?: string[] }) {
  const [pack, setPack] = useState<string[] | undefined>(start)
  return (
    <>
      <PackingGame books={books} pack={pack} today={today} onChange={(f) => setPack((now) => f(now))} volume={0} holiday={holiday} />
      <pre data-testid="saved">{JSON.stringify(pack ?? null)}</pre>
    </>
  )
}
const saved = () => JSON.parse(screen.getByTestId('saved').textContent ?? 'null') as string[] | undefined
const enter = (el: Element) => fireEvent.keyDown(el, { key: 'Enter' })

/** Pack the box by keyboard along its solution (only the books when `booksOnly`). */
function packByKeyboard(box: BoxPuzzle, booksOnly = false) {
  const boxEl = screen.getByRole('button', { name: /^The (box|suitcase),/ })
  let cursor = { x: 0, y: 0 }
  for (const p of box.pieces) {
    if (booksOnly && p.kind !== 'book') continue
    const name = p.kind === 'book' ? `Book: ${p.label}` : p.label
    const piece = screen.getAllByRole('button').find((b) => {
      const l = b.getAttribute('aria-label') ?? ''
      return (l.startsWith(`${name},`) || l.startsWith(`${name} `)) && !l.includes('in the box')
    })!
    expect(piece).toBeTruthy()
    const s = box.solution[p.id]
    const size = piece.getAttribute('aria-label')!.match(/, (\d+) by (\d+)/)!
    if (Number(size[1]) !== p.w) fireEvent.keyDown(piece, { key: 'r' })
    enter(piece)
    while (cursor.x < s.x) (fireEvent.keyDown(boxEl, { key: 'ArrowRight' }), cursor.x++)
    while (cursor.x > s.x) (fireEvent.keyDown(boxEl, { key: 'ArrowLeft' }), cursor.x--)
    while (cursor.y < s.y) (fireEvent.keyDown(boxEl, { key: 'ArrowDown' }), cursor.y++)
    while (cursor.y > s.y) (fireEvent.keyDown(boxEl, { key: 'ArrowUp' }), cursor.y--)
    enter(boxEl)
  }
}

beforeEach(() => localStorage.removeItem(PACK_PROGRESS_KEY))
afterEach(cleanup)

const books = [book('a', ['2026-11-02'], 120), book('b', ['2026-11-12'], 520), book('c', ['2026-11-20'], 300), book('d', ['2026-11-22'], 90)]

describe('Cosy or Tricky (T-0182)', () => {
  it('a Tricky box: the knot, its odd shape, fragile things; packed whole it gets the knot and the star', () => {
    render(<Game books={books} />)
    fireEvent.click(screen.getByRole('button', { name: /Pack it November 2026/ }))
    expect(screen.getByRole('group', { name: 'How would you like to pack it?' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Tricky/ }))
    expect(screen.getByRole('button', { name: /^The box, .*an odd shape with a lamp in the corner/ })).toBeTruthy()
    expect(screen.getAllByRole('button').some((b) => /, fragile/.test(b.getAttribute('aria-label') ?? ''))).toBe(true)
    const box = makeBox(booksOfMonth(books, '2026-11'), '2026-11', { tricky: true })
    packByKeyboard(box)
    expect(screen.getByText('⭐ A perfect pack!')).toBeTruthy()
    expect(markOf(saved(), '2026-11')).toEqual({ tricky: true, star: true })
  })

  it('once every book is in the lid may close without the rest: packed, but no star', () => {
    render(<Game books={books} />)
    fireEvent.click(screen.getByRole('button', { name: /Pack it November 2026/ }))
    fireEvent.click(screen.getByRole('button', { name: /Cosy/ }))
    const box = makeBox(booksOfMonth(books, '2026-11'), '2026-11')
    expect(fillerCount(box)).toBeGreaterThan(0)
    expect(screen.queryByRole('button', { name: 'Close the lid' })).toBeNull()
    packByKeyboard(box, true)
    expect(screen.getByRole('status').textContent).toMatch(/pack the rest for a ⭐, or close the lid/)
    fireEvent.click(screen.getByRole('button', { name: 'Close the lid' }))
    expect(screen.getByText('Packed!')).toBeTruthy()
    expect(saved()).toEqual(['2026-11'])
    expect(markOf(saved(), '2026-11')).toEqual({})
  })

  it('Hint says so when nothing left fits anywhere, and still shows a spot when there is one (T-0314)', () => {
    const box = makeBox(booksOfMonth(books, '2026-11'), '2026-11')
    // every thing at the first spot it fits, the small ones first, until the rest has no room
    const placed: Record<string, Spot> = {}
    for (const p of [...box.pieces].sort((a, b) => a.w * a.h - b.w * b.h)) {
      for (let i = 0; i < box.w * box.h && !placed[p.id]; i++) for (const r of [false, true]) {
        const spot = { x: i % box.w, y: Math.floor(i / box.w), r }
        if (!placed[p.id] && fits(box, placed, p.id, spot)) placed[p.id] = spot
      }
    }
    expect(hintFor(box, placed)).toBeNull()
    const left = box.pieces.find((p) => !placed[p.id])!
    localStorage.setItem(PACK_PROGRESS_KEY, JSON.stringify({ [progressKey('2026-11', false)]: placed }))
    render(<Game books={books} />)
    fireEvent.click(screen.getByRole('button', { name: /Carry on November 2026/ }))
    fireEvent.click(screen.getByRole('button', { name: /Hint/ }))
    expect(screen.getByRole('status').textContent).toBe(`No room left for ${left.label}. Take something out and pack it another way.`)
    cleanup()
    localStorage.removeItem(PACK_PROGRESS_KEY)
    render(<Game books={books} />)
    fireEvent.click(screen.getByRole('button', { name: /Pack it November 2026/ }))
    fireEvent.click(screen.getByRole('button', { name: /Cosy/ }))
    fireEvent.click(screen.getByRole('button', { name: /Hint/ }))
    expect(screen.getByRole('status').textContent).toMatch(/the glowing outline shows where/)
  })

  it('a halfway Tricky box carries on as Tricky, without asking again', () => {
    localStorage.setItem(PACK_PROGRESS_KEY, JSON.stringify({ [progressKey('2026-11', true)]: { nothing: { x: 0, y: 0, r: false } } }))
    render(<Game books={books} />)
    fireEvent.click(screen.getByRole('button', { name: /Carry on November 2026/ }))
    expect(screen.queryByRole('group', { name: 'How would you like to pack it?' })).toBeNull()
    expect(screen.getByRole('button', { name: /an odd shape/ })).toBeTruthy()
  })
})

describe('the tape (T-0182)', () => {
  it('picked after packing, drawn in the attic, and re-taped from the attic', () => {
    render(<Game books={books} start={['2026-10']} />)
    fireEvent.click(screen.getByRole('button', { name: /Pack it November 2026/ }))
    fireEvent.click(screen.getByRole('button', { name: /Cosy/ }))
    packByKeyboard(makeBox(booksOfMonth(books, '2026-11'), '2026-11'))
    const pick = screen.getByRole('group', { name: 'Pick a tape for the box' })
    fireEvent.click(within(pick).getByRole('button', { name: 'Pink washi with dots' }))
    expect(markOf(saved(), '2026-11')).toEqual({ tape: 'dots', star: true })
    expect(within(pick).getByRole('button', { name: 'Pink washi with dots' }).getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: 'To the attic' }))
    const crate = screen.getByRole('button', { name: /^November 2026/ })
    expect(crate.className).toContain('pk-tape-dots')
    // an old box stays plain brown until she tapes it
    const old = screen.getByRole('button', { name: /^October 2026/ })
    expect(old.className).toContain('pk-tape-plain')
    fireEvent.click(old)
    fireEvent.click(within(screen.getByRole('group', { name: 'Re-tape the box' })).getByRole('button', { name: 'A twine bow' }))
    expect(markOf(saved(), '2026-10')).toEqual({ tape: 'twine' })
    expect(screen.getByRole('button', { name: /^October 2026/ }).className).toContain('pk-tape-twine')
  })
})

describe('the holiday suitcase (T-0182)', () => {
  const trip = [book('h1', ['2027-08-13'], 300), book('h2', ['2027-08-18'], 700), book('x', ['2027-07-02'])]
  const holiday: Holiday = { f: '2027-08-12', t: '2027-08-19' }

  it('waits after the holiday, packs with holiday things, and stands in the attic with its luggage tag', () => {
    render(<Game books={trip} holiday={holiday} today="2027-08-21" />)
    expect(screen.getByText('Holiday, 12–19 Aug 2027', { selector: 'strong' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Pack it Holiday, 12–19 Aug 2027/ }))
    fireEvent.click(screen.getByRole('button', { name: /Cosy/ }))
    const box = makeBox(trip.slice(0, 2), 's2027-08-12', { holiday: true })
    expect(screen.getByRole('button', { name: /^The suitcase,/ })).toBeTruthy()
    packByKeyboard(box)
    expect(readPack(saved()).cases).toEqual([{ f: '2027-08-12', l: '2027-08-19', star: true }])
    expect(packedMonths(saved())).toEqual([])
    // no tape for a suitcase
    expect(screen.queryByRole('group', { name: 'Pick a tape for the box' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '← Packing' }))
    expect(screen.queryByRole('button', { name: /Pack it Holiday/ })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /^Holiday, 12–19 Aug 2027/ }))
    expect(screen.getByRole('heading', { name: 'In the suitcase: Holiday, 12–19 Aug 2027' })).toBeTruthy()
    expect(screen.getByText('Book h2')).toBeTruthy()
    expect(screen.queryByText('Book x')).toBeNull()
  })

  it('no suitcase while the holiday is on, or with no book finished on it', () => {
    render(<Game books={trip} holiday={holiday} today="2027-08-15" />)
    expect(screen.queryByText(/Holiday, 12–19 Aug 2027/)).toBeNull()
    cleanup()
    render(<Game books={[book('x', ['2027-07-02'])]} holiday={holiday} today="2027-09-01" />)
    expect(screen.queryByText(/Holiday, 12–19 Aug 2027/)).toBeNull()
  })
})
