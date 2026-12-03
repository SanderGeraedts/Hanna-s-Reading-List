import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'
import { rememberRecent } from '#/lib/recentBooks'
import { SearchBox } from './SearchBox'

/** To-do item 6: her last opened books, one tap away in the search. */

const book = (id: string, title: string): Book =>
  ({ id, title, authors: ['A Writer'], color: '#2e5a8a', status: 'want', addedAt: 1 }) as Book

const books = [book('a', 'Alpha'), book('b', 'Bravo'), book('c', 'Charlie')]

function show(onPick = vi.fn(), openId: string | null = null, shelf = books) {
  render(<SearchBox books={shelf} detectedSeries={new Map()} onPick={onPick} openId={openId} />)
  fireEvent.click(screen.getByRole('button', { name: 'Search the shelf' }))
  return onPick
}

const recentTitles = () =>
  Array.from(screen.queryByRole('list', { name: 'Recent' })?.querySelectorAll('strong') ?? []).map((s) => s.textContent)

beforeEach(() => localStorage.clear())
afterEach(cleanup)

describe('Recent in the search', () => {
  it('shows the last opened books, newest first, while the search is empty', () => {
    rememberRecent('a')
    rememberRecent('c')
    show()
    expect(recentTitles()).toEqual(['Charlie', 'Alpha'])
  })

  it('opens one with a tap', () => {
    rememberRecent('b')
    const onPick = show()
    fireEvent.click(screen.getByRole('button', { name: /Bravo/ }))
    expect(onPick).toHaveBeenCalledWith('b')
  })

  it('opens one with the arrow keys and Enter', () => {
    rememberRecent('a')
    rememberRecent('b')
    const onPick = show()
    const input = screen.getByRole('searchbox', { name: 'Search the shelf' })
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onPick).toHaveBeenCalledWith('a')
  })

  it('skips a removed book and the one open now, and hides while she types', () => {
    rememberRecent('gone')
    rememberRecent('a')
    rememberRecent('b')
    show(vi.fn(), 'b')
    expect(recentTitles()).toEqual(['Alpha'])
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search the shelf' }), { target: { value: 'char' } })
    expect(screen.queryByRole('list', { name: 'Recent' })).toBeNull()
  })

  it('shows nothing when no book was opened on this device', () => {
    show()
    expect(screen.queryByRole('list', { name: 'Recent' })).toBeNull()
  })
})
