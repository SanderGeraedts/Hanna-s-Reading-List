import { describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { Book } from '#/lib/library'
import { PaperBoatsGame } from './PaperBoatsGame'

const book = (id: string, extra: Partial<Book> = {}): Book => ({ id, title: id, authors: ['A'], color: '#336699', status: 'want', addedAt: 0, ...extra })

describe('paper boats (T-0181)', () => {
  it('sails a boat per book she is reading and shows its title on a tap', () => {
    render(<PaperBoatsGame books={[book('Moby Dick', { status: 'reading', progress: 0.4 }), book('Done', { status: 'read', finished: ['2026-12-01'] })]} />)
    expect(screen.getByText(/1 boat sailing/)).toBeTruthy()
    const boat = screen.getByRole('button', { name: 'Moby Dick' })
    expect(screen.queryByText('Moby Dick')).toBeNull()
    fireEvent.click(boat)
    expect(screen.getByText('Moby Dick')).toBeTruthy()
    // the finished book is moored in the harbour
    expect(screen.getByRole('button', { name: 'Done' })).toBeTruthy()
  })
  it('also writes the tapped title under the stream, for a phone (T-0196)', () => {
    cleanup()
    render(<PaperBoatsGame books={[book('Moby Dick', { status: 'reading', progress: 0.4 }), book('Done', { status: 'read', finished: ['2026-12-01'] })]} />)
    expect(screen.queryByText('⛵ Moby Dick')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Moby Dick' }))
    expect(screen.getByText('⛵ Moby Dick')).toBeTruthy()
    // a boat in the harbour too, and a second tap puts it away
    fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    expect(screen.getByText('⛵ Done')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    expect(screen.queryByText(/^⛵/)).toBeNull()
  })
  it('says so kindly when nothing is sailing', () => {
    render(<PaperBoatsGame books={[]} />)
    expect(screen.getByText(/No boats on the water yet/)).toBeTruthy()
    expect(screen.getByText('Finished books moor here')).toBeTruthy()
  })
})
