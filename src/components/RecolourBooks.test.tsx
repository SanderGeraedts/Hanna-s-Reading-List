import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { Book } from '#/lib/library'
import { DEFAULT_ROOM } from '#/lib/room'
import { RecolourBooks, forgetLastRecolour } from './RecolourBooks'
import { RoomPanel } from './RoomPanel'

afterEach(() => {
  cleanup()
  forgetLastRecolour()
})

const book = (id: string, over: Partial<Book> = {}): Book => ({ id, title: `Book ${id}`, authors: [], color: '#111111', status: 'want', addedAt: 0, ...over })
const shelf = [book('a', { coverUrl: '/a' }), book('b', { coverUrl: '/b', color: '#222222', accent: '#333333' }), book('c', { coverUrl: '/c' }), book('d')]
const analyses: Record<string, { color: string; main: string; accent?: string }> = {
  '/a': { color: '#aaaaaa', main: '#a00000', accent: '#00a000' },
  '/b': { color: '#bbbbbb', main: '#222222', accent: '#333333' },
  '/c': { color: '#cccccc', main: '#c00000' },
}
const analyse = vi.fn(async (url: string) => analyses[url] ?? null)

describe('Redo colours from covers (BOOKS A, D-0027)', () => {
  it('changes nothing until she has seen before and after and says so', async () => {
    const onRecolour = vi.fn()
    render(<RecolourBooks books={shelf} onRecolour={onRecolour} analyse={analyse} />)
    fireEvent.click(screen.getByRole('button', { name: 'Redo colours from covers' }))
    const preview = await screen.findByRole('group', { name: 'New colours from the covers' })
    // only the books whose colours would change: a and c (b already has its cover's colours, d has no cover)
    expect(within(preview).getByText(/2 books get new colours/)).toBeTruthy()
    expect(within(preview).getAllByRole('button', { pressed: false })).toHaveLength(2)
    expect(onRecolour).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Use the new colours' }))
    expect(onRecolour).toHaveBeenCalledWith([
      ['a', { color: '#a00000', accent: '#00a000' }],
      ['c', { color: '#c00000', accent: undefined }],
    ])
  })

  it('tapping a book keeps its own colours', async () => {
    const onRecolour = vi.fn()
    render(<RecolourBooks books={shelf} onRecolour={onRecolour} analyse={analyse} />)
    fireEvent.click(screen.getByRole('button', { name: 'Redo colours from covers' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Book a: gets the new colours' }))
    expect(screen.getByRole('button', { name: 'Book a: keeps its own colours' }).getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: 'Use the new colours (1)' }))
    expect(onRecolour).toHaveBeenCalledWith([['c', { color: '#c00000', accent: undefined }]])
  })

  it('Keep my colours changes nothing', async () => {
    const onRecolour = vi.fn()
    render(<RecolourBooks books={shelf} onRecolour={onRecolour} analyse={analyse} />)
    fireEvent.click(screen.getByRole('button', { name: 'Redo colours from covers' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Keep my colours' }))
    expect(onRecolour).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Redo colours from covers' })).toBeTruthy()
  })

  it('undo puts every book back, also after closing and opening the panel again', async () => {
    const onRecolour = vi.fn()
    const view = render(<RecolourBooks books={shelf} onRecolour={onRecolour} analyse={analyse} />)
    fireEvent.click(screen.getByRole('button', { name: 'Redo colours from covers' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Use the new colours' }))
    view.unmount()
    render(<RecolourBooks books={shelf} onRecolour={onRecolour} analyse={analyse} />)
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(onRecolour).toHaveBeenLastCalledWith([
      ['a', { color: '#111111', accent: undefined }],
      ['c', { color: '#111111', accent: undefined }],
    ])
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull()
  })

  it('a cover that cannot be read keeps its colours; no covers at all: the button explains', async () => {
    const onRecolour = vi.fn()
    render(<RecolourBooks books={[book('x', { coverUrl: '/broken' })]} onRecolour={onRecolour} analyse={analyse} />)
    fireEvent.click(screen.getByRole('button', { name: 'Redo colours from covers' }))
    await waitFor(() => expect(screen.getByText("Every book already has its cover's colours.")).toBeTruthy())
    cleanup()
    render(<RecolourBooks books={[book('y')]} onRecolour={onRecolour} analyse={analyse} />)
    expect((screen.getByRole('button', { name: 'Redo colours from covers' }) as HTMLButtonElement).disabled).toBe(true)
    expect(screen.getByText(/None of your books has a cover picture yet/)).toBeTruthy()
  })

  it('sits in the room panel\'s Books group, only when the page can save the colours', () => {
    render(<RoomPanel room={DEFAULT_ROOM} onRoom={() => {}} onClose={() => {}} books={shelf} onRecolour={() => {}} />)
    expect(within(screen.getByRole('group', { name: 'Books' })).getByRole('button', { name: 'Redo colours from covers' })).toBeTruthy()
    cleanup()
    render(<RoomPanel room={DEFAULT_ROOM} onRoom={() => {}} onClose={() => {}} books={shelf} />)
    expect(screen.queryByRole('button', { name: 'Redo colours from covers' })).toBeNull()
  })
})

describe('the redo preview reads at a glance (UX review)', () => {
  it('says Now → From the cover above the pairs, and ticks a kept book', async () => {
    render(<RecolourBooks books={shelf} onRecolour={() => {}} analyse={analyse} />)
    fireEvent.click(screen.getByRole('button', { name: 'Redo colours from covers' }))
    const preview = await screen.findByRole('group', { name: 'New colours from the covers' })
    expect(preview.textContent).toMatch(/Now\s*→\s*From the cover/)
    expect(within(preview).queryByText('✓ kept')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Book a: gets the new colours' }))
    expect(within(screen.getByRole('button', { name: 'Book a: keeps its own colours' })).getByText('✓ kept')).toBeTruthy()
  })
})
