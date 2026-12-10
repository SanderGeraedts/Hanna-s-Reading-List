import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const { PileSwap } = await import('./PileSwap')
const { PileMeter } = await import('./Someday')

const at = (day: string) => new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), 12).getTime()
const book = (id: string, extra: Partial<Book> = {}): Book => ({ id, title: `Title ${id}`, authors: ['Someone'], color: '#888888', status: 'want', addedAt: at('2026-12-04'), ...extra })
const pile = (n: number) => Array.from({ length: n }, (_, i) => book(`p${i}`))

afterEach(cleanup)

describe('the pile meter (D-0138)', () => {
  it('says "Pile 12 / 15" and fills to match', () => {
    const { container } = render(<PileMeter books={pile(12)} />)
    const meter = screen.getByRole('meter', { name: 'Your pile: 12 of 15 books' })
    expect(meter.textContent).toBe('Pile 12 / 15')
    expect(meter.className).toBe('pile-meter')
    expect(container.querySelector<HTMLElement>('.pile-meter-bar > span')!.style.width).toBe('80%')
  })

  it('shows full at 15 and over above it, with the bar capped', () => {
    render(<PileMeter books={pile(15)} />)
    expect(screen.getByRole('meter').className).toBe('pile-meter full')
    cleanup()
    const { container } = render(<PileMeter books={pile(18)} />)
    expect(screen.getByRole('meter').textContent).toBe('Pile 18 / 15')
    expect(screen.getByRole('meter').className).toBe('pile-meter over')
    expect(container.querySelector<HTMLElement>('.pile-meter-bar > span')!.style.width).toBe('100%')
  })
})

describe('the swap question (D-0138)', () => {
  it('lists the pile, Up next last, and swaps the one she picks', () => {
    const books = [book('q', { upNext: 1 }), ...pile(14), book('dream', { addedAt: at('2026-03-01') })]
    const onSwap = vi.fn()
    render(<PileSwap books={books} incoming={books.at(-1)!} onSwap={onSwap} onClose={() => {}} />)
    expect(screen.getByText('Your pile is full: 15 of 15.')).toBeTruthy()
    const choices = screen.getAllByRole('button', { name: /back to Someday$/ })
    expect(choices).toHaveLength(15)
    expect(choices.at(-1)!.getAttribute('aria-label')).toBe('Send Title q back to Someday')
    fireEvent.click(screen.getByRole('button', { name: 'Send Title p2 back to Someday' }))
    expect(onSwap).toHaveBeenCalledWith(books[3])
  })

  it('keeping it on Someday moves nothing', () => {
    const books = [...pile(15), book('dream', { addedAt: at('2026-03-01') })]
    const onSwap = vi.fn()
    const onClose = vi.fn()
    render(<PileSwap books={books} incoming={books.at(-1)!} onSwap={onSwap} onClose={onClose} />)
    fireEvent.click(screen.getByRole('button', { name: 'Keep Title dream on Someday' }))
    expect(onClose).toHaveBeenCalled()
    expect(onSwap).not.toHaveBeenCalled()
  })
})

describe('usePileJoin (D-0138)', () => {
  it('runs what waits on the swap (Up next adds the book) only after she swaps', async () => {
    const { usePileJoin } = await import('./PileSwap')
    const { useState } = await import('react')
    const then = vi.fn()
    const dream = book('dream', { addedAt: at('2026-03-01') })
    function Host() {
      const [books, setBooks] = useState([...pile(15), dream])
      const join = usePileJoin(books, (id, patch) => setBooks((all) => all.map((b) => (b.id === id ? { ...b, ...patch } : b))), '2026-12-10')
      return (
        <div>
          <button onClick={() => join.ask(dream, then)}>ask</button>
          {join.node}
        </div>
      )
    }
    vi.useFakeTimers()
    render(<Host />)
    fireEvent.click(screen.getByRole('button', { name: 'ask' }))
    expect(then).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Send Title p0 back to Someday' }))
    vi.runAllTimers()
    vi.useRealTimers()
    expect(then).toHaveBeenCalledTimes(1)
  })
})
