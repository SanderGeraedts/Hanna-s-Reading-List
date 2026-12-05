import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'
import { PileTournament } from './PileTournament'

const book = (id: string): Book => ({ id, title: `Book ${id}`, authors: ['A'], color: '#888888', status: 'want', addedAt: 0 })

afterEach(cleanup)

describe('the Someday tournament from the Someday bookcase (5 Dec 2026)', () => {
  it('lets her choose, says it costs a token, and names the winner on her pile with one token less', () => {
    const onWinner = vi.fn()
    render(<PileTournament choices={['a', 'b', 'c', 'd'].map(book)} someday={{ tokens: 3 }} onWinner={onWinner} onOpen={() => {}} onClose={() => {}} />)
    expect(screen.getByRole('heading', { name: /Someday tournament/ })).toBeTruthy()
    expect(screen.getByText(/joins your pile and uses a token · 🎟️ 3 tokens left/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Start the tournament' }))
    // three matches for four books: always pick the left one
    for (let i = 0; i < 3; i++) fireEvent.click(screen.getAllByRole('button', { name: /Book/ })[0])
    expect(onWinner).toHaveBeenCalledTimes(1)
    expect(screen.getByText(/It’s on your pile now · 🎟️ 2 tokens left/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Another tournament' })).toBeTruthy()
  })

  it('needs 4 Someday books', () => {
    render(<PileTournament choices={['a', 'b'].map(book)} someday={{ tokens: 3 }} onWinner={() => {}} onOpen={() => {}} onClose={() => {}} />)
    expect(screen.getByText('You need at least 4 books on Someday.')).toBeTruthy()
  })
})
