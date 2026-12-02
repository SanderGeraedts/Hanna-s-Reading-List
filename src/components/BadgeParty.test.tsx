import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import type { Book } from '#/lib/library'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))
const { BadgesCard, BadgeToasts, BADGE_SETTLED, PARTY_MS, SETTLE_MS } = await import('./NewBlocks')
const { ConfettiLayer } = await import('./Confetti')

/** The badge party and "Almost there" (Hanna, 2 Dec 2026). */

const KEY = 'hannas-reading-list:badge-party:local'
const read = (id: string, day: string, extra: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: [`Author ${id}`],
  color: '#888888',
  status: 'read',
  addedAt: Date.parse('2026-01-01'),
  finished: [day],
  readCount: 1,
  ...extra,
})
const four = ['01', '02', '03', '04'].map((m, i) => read(`b${i}`, `2026-${m}-10`))
const five = [...four, read('b4', '2026-05-10')]

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
  vi.setSystemTime(new Date('2026-12-02T12:00:00'))
  localStorage.clear()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  localStorage.clear()
})

describe('the badge party', () => {
  it('only records what is earned on the first look (no wave of old confetti)', () => {
    render(<BadgeToasts books={five} accountId={null} ready />)
    expect(screen.queryByRole('status')).toBeNull()
    expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual(expect.arrayContaining(['books-1', 'books-5']))
  })

  it('flies a new badge in with confetti, then settles it towards the Badges block, once', () => {
    localStorage.setItem(KEY, JSON.stringify(['books-1']))
    const settled: string[] = []
    const on = (e: Event) => settled.push((e as CustomEvent<{ id: string }>).detail.id)
    window.addEventListener(BADGE_SETTLED, on)
    render(
      <>
        <ConfettiLayer />
        <BadgeToasts books={five} accountId={null} ready />
      </>,
    )
    const party = screen.getByRole('status')
    expect(party.className).toContain('badge-party in')
    // 5 books is silver: the bigger party, with the gold confetti
    expect(party.className).toContain('big')
    expect(party.textContent).toContain('Silver badge unlocked!')
    expect(party.textContent).toContain('5 books')
    expect(document.querySelector('.confetti-burst.gold')).toBeTruthy()
    act(() => {
      vi.advanceTimersByTime(PARTY_MS)
    })
    expect(screen.getByRole('status').className).toContain('settle')
    act(() => {
      vi.advanceTimersByTime(SETTLE_MS)
    })
    expect(screen.queryByRole('status')).toBeNull()
    expect(settled).toEqual(['books-5'])
    window.removeEventListener(BADGE_SETTLED, on)
    // a new visit: nothing again
    cleanup()
    render(<BadgeToasts books={five} accountId={null} ready />)
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('a bronze badge gets the little party; a tap sends it on its way', () => {
    localStorage.setItem(KEY, JSON.stringify([]))
    render(
      <>
        <ConfettiLayer />
        <BadgeToasts books={[read('a', '2026-11-30', { title: 'Two words' })]} accountId={null} ready />
      </>,
    )
    const party = screen.getByRole('status')
    expect(party.textContent).toContain('First book')
    expect(party.className).not.toContain('big')
    expect(document.querySelector('.confetti-burst:not(.gold)')).toBeTruthy()
    fireEvent.click(party)
    expect(screen.getByRole('status').className).toContain('settle')
  })

  it('makes the landed medal glow in the Badges block', () => {
    render(<BadgesCard books={five} />)
    const medal = within(screen.getByRole('list', { name: 'Badges' })).getByRole('button', { name: '5 books, silver, unlocked' })
    expect(medal.className).not.toContain('just-earned')
    act(() => {
      window.dispatchEvent(new CustomEvent(BADGE_SETTLED, { detail: { id: 'books-5' } }))
    })
    expect(medal.className).toContain('just-earned')
    act(() => {
      vi.advanceTimersByTime(4000)
    })
    expect(medal.className).not.toContain('just-earned')
  })
})

describe('Almost there', () => {
  it('lists the closest badges with what is left, and opens a badge’s card on a tap', () => {
    render(<BadgesCard books={four} />)
    const list = screen.getByRole('heading', { name: 'Almost there' }).parentElement!
    const items = within(list).getAllByRole('button')
    expect(items.length).toBeGreaterThan(0)
    expect(items.length).toBeLessThanOrEqual(3)
    expect(items[0].textContent).toContain('5 books')
    expect(items[0].textContent).toContain('1 more book')
    fireEvent.click(items[0])
    expect(within(document.getElementById('badges-card')!).getByRole('heading', { name: '5 books' })).toBeTruthy()
  })

  it('is not there when nothing has been started', () => {
    render(<BadgesCard books={[]} />)
    expect(screen.queryByRole('heading', { name: 'Almost there' })).toBeNull()
  })
})
