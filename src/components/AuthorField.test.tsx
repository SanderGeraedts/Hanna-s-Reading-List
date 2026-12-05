import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import type { Book } from '#/lib/library'
import { AuthorField } from './AuthorField'

const book = (id: string, authors: string[]): Book => ({ id, title: id, authors, color: '#333', status: 'read', addedAt: 0 })
const books = [book('a', ['Sarah J. Maas']), book('b', ['Samantha Shannon'])]

function Harness() {
  const [v, setV] = useState('')
  return <AuthorField value={v} onChange={setV} books={books} />
}

afterEach(cleanup)

describe('AuthorField (4 Dec 2026)', () => {
  it('shows matching authors from her shelves while she types, and a tap fills one in', () => {
    render(<Harness />)
    const input = screen.getByLabelText('Author(s)') as HTMLInputElement
    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: 'sam' } })
    expect(screen.getByRole('list', { name: 'Authors on your shelves' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Samantha Shannon' }))
    expect(input.value).toBe('Samantha Shannon')
    expect(screen.queryByRole('list', { name: 'Authors on your shelves' })).toBeNull()
  })

  it('the names can be reached with Tab, and picking one goes back to the field (bug hunt, 5 December 2026)', () => {
    render(<Harness />)
    const input = screen.getByLabelText('Author(s)') as HTMLInputElement
    input.focus()
    fireEvent.change(input, { target: { value: 'sam' } })
    const name = screen.getByRole('button', { name: 'Samantha Shannon' })
    // Tab: the focus leaves the field for the first name; the list must stay
    fireEvent.blur(input, { relatedTarget: name })
    name.focus()
    expect(screen.getByRole('button', { name: 'Samantha Shannon' })).toBeTruthy()
    fireEvent.click(name)
    expect(input.value).toBe('Samantha Shannon')
    expect(document.activeElement).toBe(input)
    // leaving the field for somewhere else closes it
    fireEvent.change(input, { target: { value: 'sar' } })
    expect(screen.getByRole('list', { name: 'Authors on your shelves' })).toBeTruthy()
    fireEvent.blur(input, { relatedTarget: document.body })
    expect(screen.queryByRole('list', { name: 'Authors on your shelves' })).toBeNull()
  })

  it('shows nothing for a name that is not on her shelves', () => {
    render(<Harness />)
    const input = screen.getByLabelText('Author(s)')
    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: 'zz' } })
    expect(screen.queryByRole('list', { name: 'Authors on your shelves' })).toBeNull()
  })
})
