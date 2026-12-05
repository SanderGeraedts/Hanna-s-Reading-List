import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { Book } from '#/lib/library'
import { SomedayMove, SomedayToSleep } from './Someday'

const book = (id: string): Book => ({ id, title: `Book ${id}`, authors: ['Someone'], color: '#333', status: 'want', addedAt: 0, someday: { since: '2026-12-01' } })

afterEach(cleanup)

describe('Someday books to the Sleep bookcase (5 Dec 2026)', () => {
  it('moves only the ticked books, all at once', () => {
    const onMove = vi.fn()
    const onClose = vi.fn()
    render(<SomedayToSleep books={[book('a'), book('b'), book('c')]} onMove={onMove} onClose={onClose} />)
    const go = screen.getByRole('button', { name: 'Move to Sleep' }) as HTMLButtonElement
    expect(go.disabled).toBe(true)
    fireEvent.click(screen.getByRole('checkbox', { name: /Book a/ }))
    fireEvent.click(screen.getByRole('checkbox', { name: /Book c/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Move 2 to Sleep' }))
    expect(onMove).toHaveBeenCalledWith(['a', 'c'])
    expect(onClose).toHaveBeenCalled()
  })

  it('says so when Someday is empty', () => {
    render(<SomedayToSleep books={[]} onMove={() => {}} onClose={() => {}} />)
    expect(screen.getByText('There are no books on Someday right now.')).toBeTruthy()
  })

  it('a Someday book has its own Move to Sleep button; a pile book does not', () => {
    const onSleep = vi.fn()
    render(<SomedayMove book={book('a')} onSomeday tokens={2} onMove={() => {}} onSleep={onSleep} />)
    fireEvent.click(screen.getByRole('button', { name: 'Move Book a to Sleep' }))
    expect(onSleep).toHaveBeenCalled()
    cleanup()
    render(<SomedayMove book={book('a')} onSomeday={false} tokens={2} onMove={() => {}} onSleep={onSleep} />)
    expect(screen.queryByRole('button', { name: 'Move Book a to Sleep' })).toBeNull()
  })
})
