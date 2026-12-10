import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { useState } from 'react'
import type { Book } from '#/lib/library'
import { pickBranch } from '#/lib/tree/choiceTree'
import type { Tree } from '#/lib/tree/store'
import { ChoiceTreePage } from './ChoiceTreePage'
import { FinishBonus } from './ChoiceOffer'

afterEach(cleanup)

const TODAY = '2026-12-10'
const book = (id: string, extra: Partial<Book> = {}): Book => ({ id, title: `Book ${id}`, authors: ['A'], color: '#cc4466', status: 'read', addedAt: 0, ...extra })
const finished = (n: number) => Array.from({ length: n }, (_, i) => book(`f${i}`, { readCount: 1, finished: [`2026-11-${String(1 + i).padStart(2, '0')}`], addedAt: i }))

/** The page with its state kept, as the app keeps it in the extras. */
function Harness({ books, start, canSave = true }: { books: Book[]; start?: Tree; canSave?: boolean }) {
  const [tree, setTree] = useState<Tree | undefined>(start)
  return (
    <>
      <ChoiceTreePage books={books} tree={tree} onChange={(f) => setTree((now) => f(now))} canSave={canSave} today={TODAY} />
      <output data-testid="saved">{JSON.stringify(tree ?? null)}</output>
    </>
  )
}
const saved = (): Tree | null => JSON.parse(screen.getByTestId('saved').textContent ?? 'null')

describe('the 🌳 Choice tree page (T-0190)', () => {
  it('keeps skipped choices waiting and picks one with a tap, offering the next pair at once', () => {
    render(<Harness books={finished(2)} />)
    expect(screen.getByRole('heading', { name: '🌳 Choice tree' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Choose your bonus · 2 waiting' })).toBeTruthy()
    const options = screen.getAllByRole('button', { name: /step 1 of 5/ })
    expect(options).toHaveLength(2)
    fireEvent.click(screen.getByRole('button', { name: /Garden path, step 1 of 5: An extra stone/ }))
    expect(saved()).toEqual({ '2026': 'p' })
    expect(document.querySelector('.tree-said')!.textContent).toContain('You picked an extra stone')
    // the next choice rotates: cookies and village
    expect(screen.getByRole('button', { name: /Cookies & creatures, step 1 of 5/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Village, step 1 of 5/ })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Village, step 1 of 5/ }))
    expect(saved()).toEqual({ '2026': 'pv' })
    expect(screen.queryByRole('heading', { name: /Choose your bonus/ })).toBeNull()
    expect(screen.getByText(/Book f1/)).toBeTruthy()
  })

  it('draws crowns and the tree in bloom, and asks nothing more', () => {
    render(<Harness books={finished(24)} start={{ '2026': 'pppppcccccvvvvvggggg' }} />)
    expect(document.querySelector('.tree-art')!.getAttribute('data-bloomed')).toBe('true')
    expect(screen.getByText(/In full bloom/)).toBeTruthy()
    expect(document.querySelectorAll('.tree-crown')).toHaveLength(4)
    expect(screen.queryByRole('heading', { name: /Choose your bonus/ })).toBeNull()
  })

  it('does not pick before her saved extras are read', () => {
    render(<Harness books={finished(1)} canSave={false} />)
    const option = screen.getAllByRole('button', { name: /step 1 of 5/ })[0] as HTMLButtonElement
    expect(option.disabled).toBe(true)
    fireEvent.click(option)
    expect(saved()).toBeNull()
  })
})

describe('Choose your bonus on the finish card (T-0190)', () => {
  function Card({ books, id, start }: { books: Book[]; id: string; start?: Tree }) {
    const [tree, setTree] = useState<Tree | undefined>(start)
    return (
      <>
        <FinishBonus tree={tree} books={books} book={books.find((b) => b.id === id)!} today={TODAY} onPick={(y, b) => setTree((now) => pickBranch(now, books, y, b, TODAY))} />
        <output data-testid="saved">{JSON.stringify(tree ?? null)}</output>
      </>
    )
  }

  it('offers two bonuses for a finish that waits, and says what she picked', () => {
    const books = finished(1)
    render(<Card books={books} id="f0" />)
    expect(screen.getByText('🌳 Choose your bonus')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Cookies & creatures/ }))
    expect(saved()).toEqual({ '2026': 'c' })
    expect(document.querySelector('.tree-offer-done')!.textContent).toContain('You picked extra cookies (+15 🍪)')
  })

  it('offers nothing for a sleep read or a finish already picked for', () => {
    const books = [...finished(1), book('s', { readCount: 1, finished: ['2026-11-20'], sleepRead: true })]
    render(<Card books={books} id="s" />)
    expect(screen.queryByText(/Choose your bonus/)).toBeNull()
    cleanup()
    render(<Card books={books} id="f0" start={{ '2026': 'p' }} />)
    expect(screen.queryByText(/Choose your bonus/)).toBeNull()
  })
})
