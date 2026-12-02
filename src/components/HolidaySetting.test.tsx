import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'
import type { Holiday } from '#/lib/holidayStore'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const { HolidaySetting } = await import('./HolidaySetting')

/** Holiday mode in 🎨 (30 November 2026): dates, ending early, the goal and "Pack your books". */

afterEach(cleanup)

const TODAY = '2026-12-01'
const book = (id: string, extra: Partial<Book> = {}): Book => ({ id, title: `Book ${id}`, authors: [], color: '#888', status: 'want', addedAt: 0, pileFrom: '2026-12-01', ...extra })

/** the setting with a holiday kept in this test, as the extras would keep it */
function setup(start?: Holiday, books: Book[] = [book('light', { pages: 200 }), book('heavy', { pages: 800 })]) {
  let h = start
  const onChange = vi.fn((change: (now: Holiday | undefined) => Holiday | undefined) => {
    h = change(h)
    view.rerender(<HolidaySetting books={books} holiday={h} onChange={onChange} today={TODAY} />)
  })
  const view = render(<HolidaySetting books={books} holiday={h} onChange={onChange} today={TODAY} />)
  return { get: () => h, onChange }
}

describe('holiday mode in 🎨', () => {
  it('sets the dates, then shows the goal and the books to pack', () => {
    const s = setup()
    fireEvent.change(screen.getByLabelText('From'), { target: { value: '2026-12-10' } })
    fireEvent.change(screen.getByLabelText('To'), { target: { value: '2026-12-19' } })
    fireEvent.click(screen.getByRole('button', { name: 'Set holiday' }))
    expect(s.get()).toEqual({ f: '2026-12-10', t: '2026-12-19' })
    expect(screen.getByText('Your holiday starts in 9 days.', { exact: false })).toBeTruthy()
    expect(screen.getByRole('group', { name: 'Pack your books' })).toBeTruthy()
    // the light read comes first; ticking it packs it
    const boxes = screen.getAllByRole('checkbox')
    expect(boxes[0].closest('label')!.textContent).toContain('Book light')
    fireEvent.click(boxes[0])
    expect(s.get()?.p).toEqual(['light'])
  })

  it('her own goal is kept', () => {
    const s = setup({ f: '2026-12-10', t: '2026-12-19' })
    fireEvent.change(screen.getByRole('spinbutton'), { target: { value: '4' } })
    expect(s.get()?.g).toBe(4)
  })

  it('the goal box can be emptied and retyped one key at a time (tester, 30 November)', () => {
    const s = setup({ f: '2026-12-10', t: '2026-12-19' })
    const box = screen.getByRole('spinbutton') as HTMLInputElement
    fireEvent.change(box, { target: { value: '' } })
    expect(box.value).toBe('')
    fireEvent.change(box, { target: { value: '5' } })
    expect(box.value).toBe('5')
    expect(s.get()?.g).toBe(5)
    // left empty: the saved goal comes back
    fireEvent.change(box, { target: { value: '' } })
    fireEvent.blur(box)
    expect(box.value).toBe('5')
  })

  it('a holiday that is on can be ended early', () => {
    const s = setup({ f: '2026-11-28', t: '2026-12-05' })
    fireEvent.click(screen.getByRole('button', { name: 'End holiday now' }))
    expect(s.get()?.e).toBe(TODAY)
    // over: back to picking new dates
    expect(screen.getByRole('button', { name: 'Set holiday' })).toBeTruthy()
  })

  it('a long holiday is refused kindly', () => {
    setup()
    fireEvent.change(screen.getByLabelText('From'), { target: { value: '2026-12-10' } })
    fireEvent.change(screen.getByLabelText('To'), { target: { value: '2027-03-10' } })
    expect((screen.getByRole('button', { name: 'Set holiday' }) as HTMLButtonElement).disabled).toBe(true)
    expect(screen.getByText('A holiday is at most 60 days.')).toBeTruthy()
  })
})
