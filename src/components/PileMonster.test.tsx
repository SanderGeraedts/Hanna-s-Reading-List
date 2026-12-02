import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { Book } from '#/lib/library'
import { readMonsterSeen, writeMonsterSeen } from '#/lib/pileMonster'
import { PileMonster } from './PileMonster'

const TODAY = '2026-12-02'

const book = (id: string, extra: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: ['A'],
  color: '#cc4466',
  status: 'want',
  addedAt: 0,
  pileFrom: '2026-12-01',
  ...extra,
})
const finished = (id: string) => book(id, { status: 'read', started: [TODAY], finished: [TODAY], readingLog: { [TODAY]: 20 } })

const monster = (c: HTMLElement) => c.querySelector('.pile-monster-btn') as HTMLElement

beforeEach(() => localStorage.clear())
afterEach(cleanup)

describe('PileMonster', () => {
  it('says how many books are left to munch, and plays nothing the first time', () => {
    const { container } = render(<PileMonster books={[book('a'), book('b'), finished('c')]} today={TODAY} />)
    expect(screen.getByText('2 books to munch')).toBeTruthy()
    expect(container.querySelector('.pm-munch')).toBeNull()
    expect(readMonsterSeen()).toMatchObject({ count: 2, finishes: 1 })
  })

  it('munches once after a finish from the pile, starting from the old size', () => {
    writeMonsterSeen({ count: 3, finishes: 0, joins: 0 })
    const books = [book('a'), book('b'), finished('c')]
    const { container } = render(<PileMonster books={books} today={TODAY} />)
    expect(container.querySelector('.pm-munch')).not.toBeNull()
    const startWidth = monster(container).style.width
    cleanup()
    // the next visit on this device: no munch again
    const again = render(<PileMonster books={books} today={TODAY} />)
    expect(again.container.querySelector('.pm-munch')).toBeNull()
    expect(parseInt(monster(again.container).style.width)).toBeLessThan(parseInt(startWidth))
  })

  it('gulps when a book joined the pile', () => {
    writeMonsterSeen({ count: 1, finishes: 0, joins: 0 })
    const { container } = render(<PileMonster books={[book('a'), book('b', { pileFrom: TODAY })]} today={TODAY} />)
    expect(container.querySelector('.pm-gulp')).not.toBeNull()
  })

  it('wiggles and burps pages when tapped', () => {
    const { container } = render(<PileMonster books={[book('a')]} today={TODAY} />)
    expect(screen.getByText('1 book to munch')).toBeTruthy()
    act(() => fireEvent.click(monster(container)))
    expect(container.querySelector('.pm-tap')).not.toBeNull()
    expect(screen.getByText('*burp*')).toBeTruthy()
  })

  it('is tiny and throws a party once when the pile is empty', () => {
    const { container } = render(<PileMonster books={[finished('c')]} today={TODAY} />)
    expect(container.querySelector('.mood-party')).not.toBeNull()
    expect(container.querySelector('.pm-confetti')).not.toBeNull()
    cleanup()
    const again = render(<PileMonster books={[finished('c')]} today={TODAY} />)
    expect(again.container.querySelector('.pm-confetti')).toBeNull()
  })

  it('gets sleepy after days without reading, without growing', () => {
    const books = [book('a'), book('b', { status: 'read', finished: ['2026-11-20'], readingLog: { '2026-11-20': 5 } })]
    const { container } = render(<PileMonster books={books} today={TODAY} />)
    expect(container.querySelector('.mood-sleepy')).not.toBeNull()
    expect(screen.getByLabelText(/very sleepy/)).toBeTruthy()
  })
})
