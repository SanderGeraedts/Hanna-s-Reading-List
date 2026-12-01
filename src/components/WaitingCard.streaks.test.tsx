import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'

const { WaitingCard } = await import('./WaitingCard')

/** Skip days and holiday mode in "Waiting for you" (30 November 2026). */

afterEach(cleanup)

const book = (id: string): Book => ({ id, title: `Book ${id}`, authors: [], color: '#888', status: 'want', addedAt: 0 })

describe('skip days and holiday mode in "Waiting for you"', () => {
  it('offers the repair kindly: Repair or Not now', () => {
    const onRepair = vi.fn()
    const onNotNow = vi.fn()
    render(
      <WaitingCard
        toRate={[]}
        questions={[]}
        onUpdate={() => {}}
        onShowBook={() => {}}
        repair={{ line: 'Repair Tuesday? 🛡️ · 3 left', note: 'A skip day keeps your streak going.', onRepair, onNotNow }}
      />,
    )
    expect(screen.getByText('Repair Tuesday? 🛡️ · 3 left')).toBeTruthy()
    expect(screen.queryByText('Nothing waiting.')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Repair' }))
    fireEvent.click(screen.getByRole('button', { name: 'Not now' }))
    expect(onRepair).toHaveBeenCalledOnce()
    expect(onNotNow).toHaveBeenCalledOnce()
  })

  it('shows the holiday goal and her holiday reads, which open the book', () => {
    const onShowBook = vi.fn()
    render(
      <WaitingCard
        toRate={[]}
        questions={[]}
        onUpdate={() => {}}
        onShowBook={onShowBook}
        holiday={{ line: '🏖️ Holiday · 1 of 3 books', note: 'Holiday time.', reads: [book('a'), book('b')] }}
      />,
    )
    expect(screen.getByText('🏖️ Holiday · 1 of 3 books')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Open Book b' }))
    expect(onShowBook).toHaveBeenCalledWith('b')
  })
})
