import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'
import { PileTournament } from './PileTournament'

const book = (id: string): Book => ({ id, title: `Book ${id}`, authors: ['A'], color: '#888888', status: 'want', addedAt: 0 })

afterEach(cleanup)

describe('the Someday tournament from the Someday bookcase (5 Dec 2026)', () => {
  it('lets her choose, free, and names the winner on her pile (D-0138: no tokens)', () => {
    const onWinner = vi.fn()
    render(<PileTournament choices={['a', 'b', 'c', 'd'].map(book)} someday={{ room: true }} onWinner={onWinner} onOpen={() => {}} onClose={() => {}} />)
    expect(screen.getByRole('heading', { name: /Someday tournament/ })).toBeTruthy()
    expect(screen.getByText('The winner joins your pile, free.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Start the tournament' }))
    // three matches for four books: always pick the left one
    for (let i = 0; i < 3; i++) fireEvent.click(screen.getAllByRole('button', { name: /Book/ })[0])
    expect(onWinner).toHaveBeenCalledTimes(1)
    expect(screen.getByText(/It’s on your pile now/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Another tournament' })).toBeTruthy()
    expect(document.body.textContent).not.toMatch(/token/i)
  })

  it('on a full pile it says the winner asks which book makes room', () => {
    const onWinner = vi.fn()
    render(<PileTournament choices={['a', 'b', 'c', 'd'].map(book)} someday={{ room: false }} onWinner={onWinner} onOpen={() => {}} onClose={() => {}} />)
    expect(screen.getByText('Your pile is full: the winner asks which book makes room.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Start the tournament' }))
    for (let i = 0; i < 3; i++) fireEvent.click(screen.getAllByRole('button', { name: /Book/ })[0])
    expect(onWinner).toHaveBeenCalledTimes(1)
    expect(screen.getByText(/Your pile is full: pick which book goes back to Someday/)).toBeTruthy()
  })

  it('needs 4 Someday books', () => {
    render(<PileTournament choices={['a', 'b'].map(book)} someday={{ room: true }} onWinner={() => {}} onOpen={() => {}} onClose={() => {}} />)
    expect(screen.getByText('You need at least 4 books on Someday.')).toBeTruthy()
  })
})
