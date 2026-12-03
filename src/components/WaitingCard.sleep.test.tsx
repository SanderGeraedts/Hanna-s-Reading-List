import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'
import { sleepAsks } from '#/lib/sleepSeries'
import { WaitingCard } from './WaitingCard'

/** Sleep reads in Waiting for you (Hanna, 3 December 2026): a stars-only finish card, and "Make this a sleep read?". */

const book = (id: string, over: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: [],
  color: '#335',
  status: 'read',
  readCount: 1,
  finished: ['2026-12-01'],
  addedAt: 0,
  ...over,
})

afterEach(cleanup)

describe('sleep reads in Waiting for you', () => {
  it('a sleep read’s finish card asks only for stars', () => {
    const b = book('s', { sleepRead: true })
    render(<WaitingCard toRate={[b]} sleepIds={new Set(['s'])} questions={[]} onUpdate={() => {}} onShowBook={() => {}} />)
    expect(screen.getByText('Stars')).toBeTruthy()
    expect(screen.queryByText('Stickers')).toBeNull()
    expect(screen.queryByText('Spice')).toBeNull()
  })

  it('asks "Make this a sleep read?" with Yes and No', () => {
    const b = book('t', { readCount: 3, finished: ['2026-01-01', '2026-05-01', '2026-09-01'] })
    const onAnswer = vi.fn()
    render(<WaitingCard toRate={[]} questions={[]} sleepAsk={{ ask: sleepAsks([b])[0], onAnswer }} onUpdate={() => {}} onShowBook={() => {}} />)
    expect(screen.getByText(/Make this a sleep read\?/)).toBeTruthy()
    expect(screen.queryByText('Nothing waiting.')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'No' }))
    expect(onAnswer).toHaveBeenCalledWith(false)
  })
})
