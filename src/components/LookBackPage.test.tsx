import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'
import { WRAP_SEEN } from '#/lib/wrapup'
import { SEASON_STORY_SEEN } from '#/lib/seasonStory'
import { DEFAULT_ROOM } from '#/lib/room'

// no server: signed out, every server function mocked like the other page tests
vi.mock('#/server/shelf', () => ({
  loadShelf: async () => null,
  saveShelf: async () => ({ updated: 't' }),
  loadGoals: async () => ({}),
  saveGoal: async () => ({}),
  loadChallenges: async () => [],
  saveChallenges: async () => [],
}))
vi.mock('#/server/favourites', () => ({ loadFavourites: async () => ({ kept: false }), saveFavourites: async () => ({ kept: false }) }))

const { LookBackPage } = await import('./LookBackPage')

/**
 * 🎞️ Look back (T-0273): a card per way to look back, in the Design's order; each opens its pop-up
 * over the page and closing it gives the focus back to what opened it.
 */

const book = (b: Partial<Book> & { id: string }): Book => ({ title: b.id, authors: [], status: 'read', color: '#000', addedAt: 0, readCount: 1, ...b }) as Book

const BOOKS: Book[] = [
  book({ id: 'Piranesi', pages: 272, rating: 5, finished: ['2026-10-02'], readingLog: { '2026-10-02': 1 } }),
  book({ id: 'Circe', pages: 400, rating: 4, finished: ['2026-11-12'], readingLog: { '2026-11-12': 1 } }),
  book({ id: 'Dune', pages: 600, finished: ['2026-12-20'], readingLog: { '2026-12-20': 1 } }),
]

function show(today: string, books: Book[] = BOOKS, more: { onOpenPopup?: () => void; focusPopup?: boolean; replayBooks?: Book[] } = {}) {
  return render(
    <LookBackPage
      books={books}
      onShowBook={() => {}}
      onOpenPopup={more.onOpenPopup ?? (() => {})}
      focusPopup={more.focusPopup}
      replay={{ books: more.replayBooks ?? books, today, arrangement: null, wood: DEFAULT_ROOM.wood }}
      today={today}
    />,
  )
}

const card = (name: string | RegExp) => screen.getByRole('region', { name })
const titles = () => screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent?.replace(/\s+/g, ' ').trim())

beforeEach(() => {
  localStorage.clear()
  vi.useFakeTimers({ toFake: ['Date'] })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('the page on 28 December 2026', () => {
  it('has its heading, its line and the cards in order, without Predict', () => {
    vi.setSystemTime(new Date('2026-12-28T12:00:00'))
    show('2026-12-28')
    expect(screen.getByRole('heading', { level: 1, name: /Look back/ })).toBeTruthy()
    expect(screen.getByText('Your year so far, your stories and your wrap-ups, all in one place.')).toBeTruthy()
    expect(titles()).toEqual(['▶ Year so far', '✨ 2026 in books', '🗓️ Month wrap-ups', '🍂 Season stories', '📖 Pop-up book'])
    // the replay starts in 2027
    expect(card('Year so far').textContent).toContain('Starts on 1 January 2027.')
    expect(within(card('Year so far')).queryByRole('button')).toBeNull()
  })

  it('month chips run latest first, this month so far; season chips are ended seasons only', () => {
    show('2026-12-28')
    const months = within(card('Month wrap-ups')).getAllByRole('button').map((b) => b.querySelector('[aria-hidden]')?.textContent)
    expect(months).toEqual(['Dec so far', 'Nov', 'Oct'])
    expect(within(card('Month wrap-ups')).getByRole('button', { name: 'December 2026 wrap-up' })).toBeTruthy()
    const seasons = card('Season stories')
    expect(within(seasons).getAllByRole('button').map((b) => b.textContent)).toEqual(['🍂 Autumn 2026'])
    expect(seasons.textContent).toContain('❄️ Winter 2026–27 ends on 28 February; its story is ready on 1 March.')
    expect(card('Pop-up book').textContent).toContain('1 book this season')
  })
})

describe('before there is anything', () => {
  it('each card says so in the Design’s words, with its buttons disabled, not removed', () => {
    vi.setSystemTime(new Date('2027-02-10T12:00:00'))
    show('2027-02-10', [])
    const replay = card('Year so far')
    expect(replay.textContent).toContain('Your first book of the year starts the replay.')
    expect(within(replay).getByRole('button', { name: 'Play' }).getAttribute('aria-disabled')).toBe('true')
    const story = card('2027 in books')
    expect(story.textContent).toContain("No books finished in 2027 yet. The year's story starts with the first one.")
    for (const name of ['Play', 'Poster']) expect(within(story).getByRole('button', { name }).getAttribute('aria-disabled')).toBe('true')
    fireEvent.click(within(story).getByRole('button', { name: 'Play' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(card('Month wrap-ups').textContent).toContain('No month to look back on yet. Your January wrap-up is ready on 1 February.')
    const seasons = card('Season stories')
    expect(within(seasons).queryAllByRole('button')).toEqual([])
    expect(seasons.textContent).toContain('❄️ Winter 2026–27 ends on 28 February')
    expect(within(card('Pop-up book')).getByRole('button', { name: 'Open the pop-up book' }).getAttribute('aria-disabled')).toBeNull()
  })
})

describe('opening and closing', () => {
  it('a month chip opens its wrap-up; closing gives the focus back to the chip', () => {
    show('2026-12-28')
    const chip = screen.getByRole('button', { name: 'November 2026 wrap-up' })
    chip.focus()
    fireEvent.click(chip)
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByRole('heading', { name: /November 2026/ })).toBeTruthy()
    vi.useRealTimers()
    vi.useFakeTimers()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }))
    act(() => vi.runAllTimers())
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'November 2026 wrap-up' }))
  })

  it('a new wrap-up has the pink dot; opening it here marks it seen for Waiting for you', () => {
    vi.setSystemTime(new Date('2027-01-03T12:00:00'))
    show('2027-01-03')
    // in January the card opens on last year while December's wrap-up is new (UX review 6)
    expect((screen.getByRole('combobox', { name: 'Year of the wrap-ups' }) as HTMLSelectElement).value).toBe('2026')
    const chip = screen.getByRole('button', { name: /^December 2026 wrap-up/ })
    expect(within(chip).getByRole('img', { name: 'new' })).toBeTruthy()
    fireEvent.click(chip)
    expect(localStorage.getItem(WRAP_SEEN)).toBe('2026-12')
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(within(screen.getByRole('button', { name: /^December 2026 wrap-up/ })).queryByRole('img', { name: 'new' })).toBeNull()
  })

  it('a new season story has the dot and is marked seen when it closes; focus returns to its chip', () => {
    show('2026-12-05')
    const chip = screen.getByRole('button', { name: /🍂 Autumn 2026/ })
    expect(within(chip).getByRole('img', { name: 'new' })).toBeTruthy()
    chip.focus()
    fireEvent.click(chip)
    expect(screen.getByRole('dialog')).toBeTruthy()
    expect(localStorage.getItem(SEASON_STORY_SEEN)).toBeNull()
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(localStorage.getItem(SEASON_STORY_SEEN)).toBe('2026-autumn')
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /🍂 Autumn 2026/ }))
    expect(within(screen.getByRole('button', { name: /🍂 Autumn 2026/ })).queryByRole('img', { name: 'new' })).toBeNull()
  })

  it('🖼️ Poster opens the year story straight on its poster page; ▶ Play on its first', () => {
    vi.setSystemTime(new Date('2026-12-28T12:00:00'))
    show('2026-12-28')
    const story = card('2026 in books')
    expect(story.textContent).toContain('3 books · 1,272 pages')
    within(story).getByRole('button', { name: 'Poster' }).focus()
    fireEvent.click(within(story).getByRole('button', { name: 'Poster' }))
    expect(within(screen.getByRole('dialog', { name: '2026 in books' })).getByRole('heading', { name: 'Your 2026 poster' })).toBeTruthy()
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(document.activeElement).toBe(within(card('2026 in books')).getByRole('button', { name: 'Poster' }))
    fireEvent.click(within(card('2026 in books')).getByRole('button', { name: 'Play' }))
    expect(within(screen.getByRole('dialog', { name: '2026 in books' })).queryByRole('heading', { name: 'Your 2026 poster' })).toBeNull()
  })

  it('only the last four ended seasons show until Show earlier seasons', () => {
    show('2026-12-28', [book({ id: 'old', finished: ['2025-01-10'] })])
    const seasons = card('Season stories')
    expect(within(seasons).getAllByRole('button').map((b) => b.textContent)).toEqual(['🍂 Autumn 2026', '☀️ Summer 2026', '🌸 Spring 2026', '❄️ Winter 2025–26', 'Show earlier seasons'])
    fireEvent.click(within(seasons).getByRole('button', { name: 'Show earlier seasons' }))
    expect(within(seasons).getAllByRole('button').map((b) => b.textContent)).toEqual(['🍂 Autumn 2026', '☀️ Summer 2026', '🌸 Spring 2026', '❄️ Winter 2025–26', '🍂 Autumn 2025', '☀️ Summer 2025', '🌸 Spring 2025', '❄️ Winter 2024–25'])
  })

  it('Open the pop-up book goes to its page, and coming back puts the focus on it', () => {
    const onOpenPopup = vi.fn()
    show('2026-12-28', BOOKS, { onOpenPopup, focusPopup: true })
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Open the pop-up book' }))
    fireEvent.click(screen.getByRole('button', { name: 'Open the pop-up book' }))
    expect(onOpenPopup).toHaveBeenCalled()
  })
})

describe('▶ Year so far and 🔮 Predict in 2027', () => {
  it('Predict comes first in its window, with the dot; its steps open as a pop-up and Escape gives the focus back', () => {
    vi.setSystemTime(new Date('2027-01-05T12:00:00'))
    show('2027-01-05', [...BOOKS, book({ id: 'New', finished: ['2027-01-02'] })])
    expect(titles()[0]).toMatch(/^🔮 Predict your 2027/)
    const predict = card(/Predict your 2027/)
    expect(within(predict).getByRole('img', { name: 'new' })).toBeTruthy()
    expect(predict.textContent).toContain('Guess four things about your 2027. Sneak peek in July, answers on 31 December.')
    const open = within(predict).getByRole('button', { name: 'Make your guesses' })
    open.focus()
    fireEvent.click(open)
    const dialog = screen.getByRole('dialog', { name: 'Predict your 2027' })
    expect(within(dialog).getByRole('heading', { name: 'How many sleep reads will you finish?' })).toBeTruthy()
    vi.useRealTimers()
    vi.useFakeTimers()
    fireEvent.keyDown(dialog, { key: 'Escape' })
    act(() => vi.runAllTimers())
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Make your guesses' }))
  })

  it('the year so far plays from the first book, and closing gives the focus back to ▶ Play', () => {
    vi.setSystemTime(new Date('2027-01-05T12:00:00'))
    show('2027-01-20', [...BOOKS, book({ id: 'New', finished: ['2027-01-02'] })])
    const replay = card('Year so far')
    expect(replay.textContent).toContain('Watch your shelf grow: your year so far in about a minute.')
    expect(replay.textContent).toContain('1 book finished so far this year')
    const play = within(replay).getByRole('button', { name: 'Play' })
    expect(play.getAttribute('aria-disabled')).toBeNull()
    play.focus()
    fireEvent.click(play)
    const dialog = screen.getByRole('dialog', { name: 'Your 2027 so far' })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(within(card('Year so far')).getByRole('button', { name: 'Play' }))
  })
})

describe('the UX review’s fixes (T-0273 send-back)', () => {
  it('the wrap-up, replay and Predict pop-ups are drawn over the whole app, not inside the page’s layer', () => {
    vi.setSystemTime(new Date('2027-01-05T12:00:00'))
    show('2027-01-20', [...BOOKS, book({ id: 'New', finished: ['2027-01-02'] })])
    const opened = (name: string | RegExp) => {
      const dialog = screen.getByRole('dialog', { name })
      expect(dialog.closest('.dashboard'), String(name)).toBeNull()
      expect(dialog.parentElement).toBe(document.body)
      fireEvent.keyDown(dialog, { key: 'Escape' })
    }
    fireEvent.click(screen.getByRole('button', { name: 'January 2027 wrap-up' }))
    opened(/January 2027/)
    fireEvent.click(within(card('Year so far')).getByRole('button', { name: 'Play' }))
    opened('Your 2027 so far')
  })

  it('the Predict pop-up is over the whole app too, says its title once, and after sealing the focus goes to the Look back heading', () => {
    vi.setSystemTime(new Date('2027-01-05T12:00:00'))
    show('2027-01-05')
    fireEvent.click(screen.getByRole('button', { name: 'Make your guesses' }))
    const dialog = screen.getByRole('dialog', { name: 'Predict your 2027' })
    expect(dialog.closest('.dashboard')).toBeNull()
    expect(within(dialog).getAllByText(/Predict your 2027/)).toHaveLength(1)
    // one guess, three skipped, then seal them
    fireEvent.change(within(dialog).getByRole('spinbutton'), { target: { value: '12' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Guess' }))
    for (let i = 0; i < 3; i++) fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Skip' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Seal them' }))
    vi.useRealTimers()
    vi.useFakeTimers()
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'OK' }))
    act(() => vi.runAllTimers())
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Make your guesses' })).toBeNull()
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1, name: /Look back/ }))
  })

  it('the wrap-up takes the focus when it opens', () => {
    show('2026-12-28')
    fireEvent.click(screen.getByRole('button', { name: 'November 2026 wrap-up' }))
    expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true)
  })
})
