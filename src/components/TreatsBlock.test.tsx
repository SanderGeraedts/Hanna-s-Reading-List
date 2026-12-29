import { useState } from 'react'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'
import type { OwnChallenge } from '#/lib/ownChallenges'
import type { Extras, Treat } from '#/lib/extras'

vi.mock('#/server/shelf', () => ({
  loadShelf: async () => null,
  saveShelf: async () => ({ updated: 't' }),
  loadGoals: async () => null,
  saveGoal: async () => true,
  loadChallenges: async () => null,
  saveChallenges: async () => true,
}))
vi.mock('#/server/openLibrary', () => ({
  searchBooks: async () => [],
  getWorkDetails: async () => null,
  browseBooks: async () => [],
  lookupIsbn: async () => null,
  getPublishDate: async () => null,
  getCoverChoices: async () => [],
}))
vi.mock('#/server/creatures', () => ({
  loadCreatures: async () => ({ kept: false, events: [] }),
  saveCreatures: async () => ({ kept: false, events: [] }),
}))
vi.mock('#/server/favourites', () => ({
  loadFavourites: async () => ({ kept: false }),
  saveFavourites: async () => ({ kept: false }),
}))

const { TreatsBlock } = await import('./TreatsBlock')
const { ChallengesPage } = await import('./ChallengesPage')
const { Dashboard } = await import('./Dashboard')
const { WishRow } = await import('./WishRow')

/** Little rewards (T-0139, D-0107): the block, the hidden extras entry, Waiting for you and the wishlist. */

const at = (day: string) => new Date(`${day}T12:00:00`).getTime()
const made = (day: string) => `t${at(day).toString(36)}abcd`
const KEY = 'hannas-reading-list:own-challenges:local'

const book = (id: string, extra: Partial<Book> = {}): Book => ({
  id,
  title: `Book ${id}`,
  authors: ['A. Writer'],
  color: '#335577',
  status: 'read',
  addedAt: at('2026-01-01'),
  finished: ['2026-11-10'],
  ...extra,
})
const babel = book('babel', { title: 'Babel', finished: ['2026-11-20'] })
const shelf = [book('a'), book('b', { finished: ['2026-11-12'] }), babel, book('r', { title: 'Reading now', status: 'reading', finished: undefined })]

const fantasy: OwnChallenge = { id: 'c1', name: 'Fantasy year', target: 10, year: 2026, rule: 'any' }
const extrasEntry = (x: Extras) => ({ id: 'extras', name: 'Extras', target: 1, year: 2026, rule: 'any', kind: 'extras', ...x })

beforeAll(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-11-28T12:00:00'))
})
afterAll(() => vi.useRealTimers())
afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

/** The block on its own, with the extras kept in a little state of its own. */
function Harness({ start = {}, challenges = [fantasy], goals = {}, wishCount = 2, onOpen }: {
  start?: Extras
  challenges?: OwnChallenge[]
  goals?: Record<number, number>
  wishCount?: number
  onOpen?: () => void
}) {
  const [x, setX] = useState(start)
  return (
    <TreatsBlock
      books={shelf}
      challenges={challenges}
      extras={x}
      onExtras={setX}
      goals={goals}
      thisYear={2026}
      wishCount={wishCount}
      onOpenWishlist={onOpen}
    />
  )
}

const block = () => screen.getByRole('region', { name: 'Little rewards' })

describe('the Little rewards block', () => {
  it('starts with the wishlist book off, Add a treat and one muted line', () => {
    render(<Harness />)
    const b = block()
    expect(within(b).getByRole('heading', { name: /Little rewards/ })).toBeTruthy()
    expect(within(b).getByText('Wishlist book: off', { exact: false, selector: 'p' })).toBeTruthy()
    expect(within(b).getByText('Something nice for your reading.')).toBeTruthy()
    expect(within(b).getByRole('button', { name: '＋ Add a treat' })).toBeTruthy()
  })

  it('turns the wishlist book on, changes N, and turns it off', () => {
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'Turn on' }))
    const field = screen.getByLabelText('Every') as HTMLInputElement
    expect(document.activeElement).toBe(field)
    expect(field.value).toBe('5')
    fireEvent.change(field, { target: { value: '1' } })
    expect((screen.getByRole('button', { name: 'Save' }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.change(field, { target: { value: '3' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByText(/A wishlist book every 3 books/)).toBeTruthy()
    // counting from now: nothing yet
    expect(screen.getByText('0 of 3 · 3 to go')).toBeTruthy()
    expect(screen.getByRole('progressbar', { name: 'Next wishlist book' }).getAttribute('aria-valuemax')).toBe('3')
    expect(screen.getByText("First reads only. Sleep reads don't count.")).toBeTruthy()
    expect(screen.getByRole('status').textContent).toBe('Wishlist book: every 3 books.')
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Change' }))
    fireEvent.click(screen.getByRole('button', { name: 'Change' }))
    fireEvent.click(screen.getByRole('button', { name: 'Turn off' }))
    expect(screen.getByRole('button', { name: 'Turn on' })).toBeTruthy()
    expect(screen.getByRole('status').textContent).toBe('Wishlist book: off.')
  })

  it('a waiting wishlist book: the line, Open the wishlist, and the warning before turning off', () => {
    const onOpen = vi.fn()
    render(<Harness start={{ treatEvery: 2, treatsFrom: at('2026-11-01') }} onOpen={onOpen} />)
    expect(screen.getByText(/1 wishlist book to buy/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Open the wishlist ›' }))
    expect(onOpen).toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Change' }))
    expect(screen.getByText('Turning off drops 1 waiting book.')).toBeTruthy()
  })

  it('with an empty wishlist it says so and leaves the button out', () => {
    render(<Harness start={{ treatEvery: 2, treatsFrom: at('2026-11-01') }} wishCount={0} onOpen={() => {}} />)
    expect(screen.getByText(/Nothing on your wishlist yet/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Open the wishlist ›' })).toBeNull()
  })

  it('adds a treat of each kind in her own words', () => {
    render(<Harness goals={{ 2026: 40 }} />)
    const add = (text: string, kind: string, pick?: (form: HTMLElement) => void) => {
      fireEvent.click(screen.getByRole('button', { name: '＋ Add a treat' }))
      const form = screen.getByRole('form', { name: 'New treat' })
      const words = within(form).getByLabelText('Treat') as HTMLInputElement
      expect(document.activeElement).toBe(words)
      fireEvent.change(words, { target: { value: text } })
      fireEvent.change(within(form).getByLabelText('When I'), { target: { value: kind } })
      pick?.(form)
      fireEvent.click(within(form).getByRole('button', { name: 'Save' }))
      expect(screen.getByRole('status').textContent).toBe('Treat added.')
    }
    add('Spa day', 'series')
    add('Cake', 'streak', (f) => fireEvent.change(within(f).getByLabelText('Days'), { target: { value: '30' } }))
    add('Nail polish', 'book', (f) => {
      const which = within(f).getByLabelText('Which') as HTMLSelectElement
      // the book she is reading first, then A–Z
      expect([...which.options].map((o) => o.text).slice(0, 3)).toEqual(['Pick one…', 'Reading now', 'Babel'])
      expect((within(f).getByRole('button', { name: 'Save' }) as HTMLButtonElement).disabled).toBe(true)
      fireEvent.change(which, { target: { value: 'babel' } })
    })
    add('Dinner out', 'challenge', (f) => {
      const which = within(f).getByLabelText('Which') as HTMLSelectElement
      expect([...which.options].map((o) => o.text)).toEqual(['Pick one…', 'Fantasy year'])
      fireEvent.change(which, { target: { value: 'c1' } })
    })
    add('Concert', 'goal')
    const rows = within(block()).getAllByRole('listitem')
    expect(rows.map((r) => r.textContent)).toEqual([
      expect.stringContaining('Spa dayFinish a series'),
      expect.stringContaining('CakeRead 30 days in a row · 0 of 30'),
      expect.stringContaining('Nail polishFinish Babel'),
      expect.stringContaining('Dinner outFinish Fantasy year · 3 of 10'),
      expect.stringContaining('ConcertReach your 2026 goal · 3 of 40'),
    ])
  })

  it('with no challenges of her own it says so and cannot save; with no goal it can', () => {
    render(<Harness challenges={[]} />)
    fireEvent.click(screen.getByRole('button', { name: '＋ Add a treat' }))
    const form = screen.getByRole('form', { name: 'New treat' })
    fireEvent.change(within(form).getByLabelText('Treat'), { target: { value: 'Dinner' } })
    fireEvent.change(within(form).getByLabelText('When I'), { target: { value: 'challenge' } })
    expect(within(form).getByText('No challenges of your own yet.')).toBeTruthy()
    expect((within(form).getByRole('button', { name: 'Save' }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.change(within(form).getByLabelText('When I'), { target: { value: 'goal' } })
    expect(within(form).getByText('No goal set for 2026 yet.')).toBeTruthy()
    expect((within(form).getByRole('button', { name: 'Save' }) as HTMLButtonElement).disabled).toBe(false)
  })

  it('an earned treat: Earned, I had it, then Had it with Undo', () => {
    const spa: Treat = { id: made('2026-11-15'), text: 'Nail polish', on: 'book', value: 'babel' }
    render(<Harness start={{ treats: [spa] }} />)
    const row = within(block()).getByRole('listitem')
    expect(row.className).toContain('earned')
    expect(row.textContent).toContain('Finish Babel · 🎉 Earned')
    fireEvent.click(within(row).getByRole('button', { name: 'I had it: Nail polish' }))
    expect(row.textContent).toContain('✓ Had it')
    expect(screen.getByRole('status').textContent).toBe('Nail polish: had it.')
    const undo = within(row).getByRole('button', { name: 'Undo: Nail polish' })
    expect(document.activeElement).toBe(undo)
    fireEvent.click(undo)
    expect(row.textContent).toContain('🎉 Earned')
    expect(document.activeElement).toBe(within(row).getByRole('button', { name: 'I had it: Nail polish' }))
  })

  it('changes and removes a treat, asking first, with named buttons', async () => {
    const a: Treat = { id: made('2026-11-15'), text: 'Spa day', on: 'series' }
    const b: Treat = { id: made('2026-11-16'), text: 'Cake', on: 'streak', value: 7 }
    render(<Harness start={{ treats: [a, b] }} />)
    fireEvent.click(screen.getByRole('button', { name: 'Change Spa day' }))
    const form = screen.getByRole('form', { name: 'Change treat' })
    fireEvent.change(within(form).getByLabelText('Treat'), { target: { value: 'Spa weekend' } })
    fireEvent.click(within(form).getByRole('button', { name: 'Save' }))
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Change Spa weekend' }))
    fireEvent.click(screen.getByRole('button', { name: 'Remove Spa weekend' }))
    const question = screen.getByRole('dialog', { name: 'Remove the treat “Spa weekend”?' })
    // the first half second it takes no press (a double tap)
    await new Promise((r) => setTimeout(r, 520))
    fireEvent.click(within(question).getByRole('button', { name: 'Remove' }))
    expect(screen.queryByText('Spa weekend')).toBeNull()
    // focus: the next row's first button
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Change Cake' }))
  })

  it('at 9 treats a new one can still be added (D-0145)', () => {
    const treats: Treat[] = Array.from({ length: 9 }, (_, i) => ({ id: `t${(at('2026-11-01') + i).toString(36)}abcd`, text: `T${i}`, on: 'series' }))
    render(<Harness start={{ treats }} />)
    expect((screen.getByRole('button', { name: '＋ Add a treat' }) as HTMLButtonElement).disabled).toBe(false)
  })

  it('at 10 treats the add button is greyed out (D-0145; it was 7 while 🐨 Home was there)', () => {
    const treats: Treat[] = Array.from({ length: 10 }, (_, i) => ({ id: `t${(at('2026-11-01') + i).toString(36)}abcd`, text: `T${i}`, on: 'series' }))
    render(<Harness start={{ treats }} />)
    expect((screen.getByRole('button', { name: '＋ Add a treat' }) as HTMLButtonElement).disabled).toBe(true)
    expect(screen.getByText('10 treats is the most.')).toBeTruthy()
  })

  it('the 10 treats she already has all stay (D-0143), only no new one', () => {
    const treats: Treat[] = Array.from({ length: 10 }, (_, i) => ({ id: `t${(at('2026-11-01') + i).toString(36)}abcd`, text: `T${i}`, on: 'series' }))
    render(<Harness start={{ treats }} />)
    for (let i = 0; i < 10; i++) expect(screen.getByText(`T${i}`)).toBeTruthy()
    expect((screen.getByRole('button', { name: '＋ Add a treat' }) as HTMLButtonElement).disabled).toBe(true)
  })
})

describe('the extras entry is never a challenge', () => {
  const seed = () =>
    localStorage.setItem(
      KEY,
      JSON.stringify([
        extrasEntry({ treatEvery: 2, treatsFrom: at('2026-11-01'), treats: [{ id: made('2026-11-15'), text: 'Nail polish', on: 'book', value: 'babel' }] }),
      ]),
    )

  it('the Challenges page: no card, ring, Hidden chip or Arrange label for it, and the treat form leaves it out', () => {
    const rings = () => [...document.querySelectorAll('.challenge-ring')].map((r) => r.textContent)
    render(<ChallengesPage books={shelf} accountId={null} onShowBook={() => {}} onUpdate={() => {}} />)
    const before = rings()
    cleanup()
    seed()
    const { container } = render(<ChallengesPage books={shelf} accountId={null} onShowBook={() => {}} onUpdate={() => {}} />)
    expect(container.textContent).not.toContain('Extras')
    // the same rings as without it: the extras entry is no challenge
    expect(rings()).toEqual(before)
    expect(block()).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Arrange/ }))
    expect(container.textContent).not.toContain('Extras')
    fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    fireEvent.click(within(block()).getByRole('button', { name: '＋ Add a treat' }))
    fireEvent.change(screen.getByLabelText('When I'), { target: { value: 'challenge' } })
    expect(screen.getByText('No challenges of your own yet.')).toBeTruthy()
  })

  it('a challenge saved on the page keeps the extras, first in the list', () => {
    seed()
    render(<ChallengesPage books={shelf} accountId={null} onShowBook={() => {}} onUpdate={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: /New challenge/ }))
    const form = screen.getByRole('form', { name: 'New challenge' })
    fireEvent.change(within(form).getByLabelText('Name'), { target: { value: 'Mine' } })
    fireEvent.click(within(form).getByRole('button', { name: 'Save' }))
    const saved = JSON.parse(localStorage.getItem(KEY)!) as OwnChallenge[]
    expect(saved.map((c) => c.id)).toEqual(['extras', expect.stringMatching(/^c/)])
    expect(saved[0].treats).toHaveLength(1)
    expect(screen.getAllByRole('heading', { name: 'Mine' })).toHaveLength(1)
  })

  it('looking back at an earlier year has no Little rewards', () => {
    render(<ChallengesPage books={[...shelf, book('old', { finished: ['2025-03-01'] })]} accountId={null} onShowBook={() => {}} onUpdate={() => {}} />)
    expect(block()).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Previous year' }))
    expect(screen.queryByRole('region', { name: 'Little rewards' })).toBeNull()
  })

  it('the dashboard: no challenge row for it; the earned things wait once each, and Nice puts them away', async () => {
    seed()
    const { container } = render(<Dashboard books={shelf} onShowBook={() => {}} accountId={null} onUpdate={() => {}} onOpenWishlist={() => {}} />)
    await act(async () => {})
    expect(container.textContent).not.toContain('Extras')
    const waiting = screen.getByRole('region', { name: 'Waiting for you' })
    expect(within(waiting).getAllByText('You earned a wishlist book!')).toHaveLength(1)
    expect(within(waiting).getAllByText('Treat earned: Nail polish')).toHaveLength(1)
    expect(within(waiting).getByRole('button', { name: 'Open the wishlist ›' })).toBeTruthy()
    fireEvent.click(within(waiting).getByRole('button', { name: 'Nice: Nail polish' }))
    expect(within(waiting).queryByText('Treat earned: Nail polish')).toBeNull()
    // still earned: Nice only hid the line
    const saved = JSON.parse(localStorage.getItem(KEY)!) as OwnChallenge[]
    expect(saved[0].treats![0].had).toBeUndefined()
    fireEvent.click(within(waiting).getByRole('button', { name: 'Nice: wishlist book' }))
    expect(within(waiting).queryByText('You earned a wishlist book!')).toBeNull()
  })

  it('I had it from Waiting for you ticks the treat off', async () => {
    seed()
    render(<Dashboard books={shelf} onShowBook={() => {}} accountId={null} onUpdate={() => {}} />)
    await act(async () => {})
    fireEvent.click(screen.getByRole('button', { name: 'I had it: Nail polish' }))
    const saved = JSON.parse(localStorage.getItem(KEY)!) as OwnChallenge[]
    expect(saved[0].treats![0].had).toBe(1)
    expect(screen.queryByText('Treat earned: Nail polish')).toBeNull()
  })
})

describe('her challenges are never cut off by the treats', () => {
  const own = (n: number) => Array.from({ length: n }, (_, i) => ({ id: 'c' + i, name: 'Challenge ' + i, target: 3, year: 2026, rule: 'any' }))

  it('with treats saved, a 50th challenge cannot be added and the form says why', () => {
    localStorage.setItem(KEY, JSON.stringify([extrasEntry({ treatEvery: 2, treatsFrom: at('2026-11-01') }), ...own(49)]))
    render(<ChallengesPage books={shelf} accountId={null} onShowBook={() => {}} onUpdate={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: /New challenge/ }))
    const form = screen.getByRole('form', { name: 'New challenge' })
    fireEvent.change(within(form).getByLabelText('Name'), { target: { value: 'One more' } })
    expect(within(form).getByText('49 challenges is the most: your treats use one place.')).toBeTruthy()
    expect((within(form).getByRole('button', { name: 'Save' }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.submit(form)
    const saved = JSON.parse(localStorage.getItem(KEY)!) as OwnChallenge[]
    expect(saved).toHaveLength(50)
    expect(saved[0].kind).toBe('extras')
  })

  it('with 50 challenges of her own, a treat stays on this device and no challenge is dropped', () => {
    localStorage.setItem(KEY, JSON.stringify(own(50)))
    render(<ChallengesPage books={shelf} accountId={null} onShowBook={() => {}} onUpdate={() => {}} />)
    fireEvent.click(within(block()).getByRole('button', { name: '＋ Add a treat' }))
    const form = screen.getByRole('form', { name: 'New treat' })
    fireEvent.change(within(form).getByLabelText('Treat'), { target: { value: 'Spa day' } })
    fireEvent.click(within(form).getByRole('button', { name: 'Save' }))
    // the treat works here, and the block says why it is only here
    expect(within(block()).getByText('Spa day')).toBeTruthy()
    expect(within(block()).getByText('Saved on this device only: 50 challenges leave no room.')).toBeTruthy()
    const saved = JSON.parse(localStorage.getItem(KEY)!) as OwnChallenge[]
    expect(saved.map((c) => c.id)).toEqual(own(50).map((c) => c.id))
    expect(saved.some((c) => c.kind === 'extras')).toBe(false)
  })
})

describe('an open wish', () => {
  it('says how many treat books are waiting, above I bought it', () => {
    const wish = book('w', { wish: true, status: 'want', finished: undefined })
    const { rerender } = render(<WishRow book={wish} onBought={() => {}} onRemove={() => {}} treatBooks={1} />)
    expect(screen.getByText(/1 treat book to buy/)).toBeTruthy()
    rerender(<WishRow book={wish} onBought={() => {}} onRemove={() => {}} treatBooks={0} />)
    expect(screen.queryByText(/treat book/)).toBeNull()
  })
})
