import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'
import type { GardenScene } from '#/lib/garden/mapThings'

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
vi.mock('#/server/creatures', () => ({ loadCreatures: async () => ({ kept: false }), saveCreatures: async () => ({ kept: false }) }))

// what is on the painting: the canvas itself says nothing
const painted: GardenScene[] = []
vi.mock('#/lib/garden/mapThings', async (original) => {
  const real = await original<typeof import('#/lib/garden/mapThings')>()
  return {
    ...real,
    gardenScene: (...a: Parameters<typeof real.gardenScene>) => {
      const scene = real.gardenScene(...a)
      painted.push(scene)
      return scene
    },
  }
})

// how often what moves was worked out: every time the whole garden is painted again
const moves = { n: 0 }
vi.mock('#/lib/garden/gardenMoves', async (original) => {
  const real = await original<typeof import('#/lib/garden/gardenMoves')>()
  return { ...real, gardenMovers: (...a: Parameters<typeof real.gardenMovers>) => (moves.n++, real.gardenMovers(...a)) }
})

const { GardenPage } = await import('./GardenPage')
const { GardenCard } = await import('./GardenCard')
const { CreaturesProvider } = await import('./creatures/CreaturesContext')
const { useGarden } = await import('./garden/useGarden')

/**
 * The Garden tab and its block (T-0061 Done when 2, T-0063, T-0065, T-0288): a plant for every finished
 * book, none for one she put aside, one for a re-read, the card behind a plant and a gold stone,
 * the small jobs in the garden itself (T-0289) and the empty garden. happy-dom paints nothing, so what is on the painting is read from
 * the scene the painter gets; what she can do is read from the page.
 */

const TODAY = '2026-09-15'
const LOG_KEY = 'hannas-reading-list:creatures:local'

let next = 0
const book = (over: Partial<Book> = {}): Book => ({
  id: `b${next++}`,
  title: `Book ${next}`,
  authors: [],
  color: '#333',
  status: 'read',
  addedAt: next,
  ...over,
})
const finished = (day: string, over: Partial<Book> = {}): Book => book({ finished: [day], readingLog: { [day]: 0.4 }, ...over })

beforeAll(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(`${TODAY}T12:00:00`))
})
afterAll(() => vi.useRealTimers())
beforeEach(() => {
  localStorage.clear()
  next = 0
})
afterEach(cleanup)

const page = async (el: React.ReactElement) => {
  painted.length = 0
  const view = render(<CreaturesProvider accountId={null}>{el}</CreaturesProvider>)
  // the places are worked out in short goes after the page is there
  if (view.container.querySelector('.garden-map-frame')) await waitFor(() => expect(view.container.querySelector('[data-ready]')).toBeTruthy())
  return view
}
const tab = (books: Book[]) => page(<GardenPage books={books} />)
const scene = () => painted[painted.length - 1]
const standing = (name: string | RegExp) => scene().things.filter((t) => (typeof name === 'string' ? t.name === name : name.test(t.name)))

function Block({ books }: { books: Book[] }) {
  const { garden } = useGarden(books)
  return <GardenCard garden={garden} onOpen={() => {}} />
}

const savedLog = (): Array<Record<string, unknown>> => JSON.parse(localStorage.getItem(LOG_KEY) ?? '[]')
const plantButton = (title: string) => screen.getByRole('button', { name: new RegExp(`, ${title}, finished`) })

describe('the Garden tab', () => {
  it('shows one plant for every finished book', async () => {
    const { container } = await tab([
      finished('2026-03-02', { title: 'Spring book', genres: ['Romance'], pages: 300 }),
      finished('2026-04-05', { title: 'Oak book', genres: ['Fantasy'], pages: 700 }),
    ])
    expect(screen.getByRole('heading', { level: 1, name: 'Valley garden' })).toBeTruthy()
    expect(plantButton('Spring book').getAttribute('aria-label')).toContain('Rose')
    expect(plantButton('Oak book').getAttribute('aria-label')).toContain('Oak')
    expect(container.querySelector('.garden-line')!.textContent).toMatch(/^2 plants( · |$)/)
  })

  it('doesn’t paint the garden again for a change to a book that shows nowhere in it', async () => {
    const one = finished('2026-03-02', { title: 'One' })
    const two = finished('2026-04-02', { title: 'Two' })
    const view = await tab([one, two])
    const n = moves.n
    expect(n).toBeGreaterThan(0)
    const again = (books: Book[]) => view.rerender(<CreaturesProvider accountId={null}><GardenPage books={books} /></CreaturesProvider>)
    again([{ ...one, description: 'Found on the web' }, two])
    await new Promise((r) => setTimeout(r, 80))
    expect(moves.n).toBe(n)
    again([one, two, finished('2026-05-02', { title: 'Three' })])
    await waitFor(() => expect(moves.n).toBeGreaterThan(n))
  })

  it('shows no plant for a book she put aside without finishing', async () => {
    await tab([finished('2026-03-02', { title: 'Finished' }), book({ title: 'Put aside', status: 'dnf', progress: 0.3 })])
    expect(plantButton('Finished')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Put aside/ })).toBeNull()
  })

  it('shows one plant, bigger, for a book she has read twice', async () => {
    await tab([finished('2026-03-02', { title: 'Again', finished: ['2026-03-02', '2026-06-02'], readCount: 2 })])
    const label = plantButton('Again').getAttribute('aria-label')!
    expect(label).toContain('read twice')
    expect(document.querySelector('.garden-line')!.textContent).toMatch(/^1 plant( · |$)/)
  })

  it('marks a sleep read as night-blooming', async () => {
    await tab([finished('2026-03-02', { title: 'Night book', sleepRead: true })])
    expect(plantButton('Night book').getAttribute('aria-label')).toContain('night-blooming')
  })

  it('says the season and describes the garden for a screen reader', async () => {
    const { container } = await tab([finished('2026-03-02', { title: 'A book' })])
    // the sentence now says the day's weather too (D-0083 §1)
    expect(container.textContent).toContain('Your 2026 garden in autumn, with ')
  })

  it('is a garden with its gate and greenhouse, and one line, when nothing is finished', async () => {
    await tab([book({ status: 'reading' })])
    expect(document.querySelector('.garden-line')!.textContent).toMatch(/^Finish a book and the first plant appears\./)
    expect(standing('posts')).toHaveLength(1)
    expect(screen.getByRole('button', { name: /Open the greenhouse/ })).toBeTruthy()
    // one year: no arrows
    expect(within(screen.getByRole('group', { name: 'Garden year' })).queryAllByRole('button')).toEqual([])
    expect(screen.queryByRole('list', { name: /corner/ })).toBeNull()
  })

  it('paints the garden on one canvas, silent for a screen reader', async () => {
    const { container } = await tab([finished('2026-03-02')])
    const canvas = container.querySelectorAll('.garden-canvas-map')
    expect(canvas).toHaveLength(1)
    expect(canvas[0].getAttribute('aria-hidden')).toBe('true')
  })

  it('stands each plant in the corner of the season she finished the book in, December with winter', async () => {
    await tab([
      finished('2026-03-02', { title: 'In March' }),
      finished('2026-07-02', { title: 'In July' }),
      finished('2026-01-02', { title: 'In January' }),
      finished('2026-09-02', { title: 'In September' }),
    ])
    const inside = (name: string) => within(screen.getByRole('list', { name })).getAllByRole('button').map((b) => b.getAttribute('aria-label'))
    expect(inside('Spring corner, 1 plant')[0]).toMatch(/, In March, finished 2 March/)
    expect(inside('Summer corner, 1 plant')[0]).toMatch(/, In July, finished 2 July/)
    expect(inside('Winter corner, 1 plant')[0]).toMatch(/, In January, finished 2 January/)
    expect(inside('Autumn corner, 1 plant')[0]).toMatch(/, In September, finished 2 September/)
  })

  it('goes to the year before with a small arrow and back, says so, and stays at an end', async () => {
    await tab([finished('2026-03-02', { title: 'This year' }), finished('2024-03-02', { title: 'Older' })])
    expect(plantButton('This year')).toBeTruthy()
    const end = screen.getByRole('button', { name: 'No newer garden' })
    expect(end.getAttribute('aria-disabled')).toBe('true')
    fireEvent.click(end)
    expect(plantButton('This year')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Garden of 2024' }))
    await waitFor(() => expect(plantButton('Older')).toBeTruthy())
    expect(screen.queryByRole('button', { name: /, This year/ })).toBeNull()
    expect(screen.getByRole('status').textContent).toBe('Garden of 2024')
    expect(screen.getByRole('button', { name: 'No older garden' }).getAttribute('aria-disabled')).toBe('true')
    // the jobs belong to this year's garden
    expect(screen.queryByRole('group', { name: 'Today in the garden' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Garden of 2026' }))
    await waitFor(() => expect(plantButton('This year')).toBeTruthy())
  })

  it('has the garden of books without a day as the last one before the years', async () => {
    await tab([finished('2026-03-02', { title: 'This year' }), book({ title: 'Long ago', readCount: 1 })])
    fireEvent.click(screen.getByRole('button', { name: 'Earlier garden' }))
    await waitFor(() => expect(screen.getByRole('button', { name: /, Long ago/ })).toBeTruthy())
    expect(document.querySelector('.garden-year')!.textContent).toBe('Earlier')
  })

  it('has nothing round the garden but the arrows, one line, Share and the album (T-0289 Design §1)', async () => {
    const { container } = await tab([finished('2026-03-02', { title: 'This year' }), finished('2024-03-02', { title: 'Older' })])
    const outside = [...container.querySelectorAll('.garden-page button, .garden-page input, .garden-page a')].filter((b) => !b.closest('.garden-map'))
    expect(outside.map((b) => b.getAttribute('aria-label') ?? b.textContent)).toEqual(['Garden of 2024', 'No newer garden', 'Share a picture of your 2026 garden', 'Garden album: in your albums'])
    expect(container.querySelectorAll('.dash-card')).toHaveLength(1)
    expect(container.querySelectorAll('h1, h2, h3')).toHaveLength(1)
  })

  it('opens on the valley’s year, and on this year for one she has no garden of', async () => {
    const books = [finished('2026-03-02', { title: 'This year' }), finished('2024-03-02', { title: 'Older' })]
    const view = await page(<GardenPage books={books} initialYear={2024} />)
    expect(plantButton('Older')).toBeTruthy()
    view.unmount()
    await page(<GardenPage books={books} initialYear={2011} />)
    expect(plantButton('This year')).toBeTruthy()
  })
})

describe('the card behind a plant (D-0071 §3, T-0288 Design §8)', () => {
  it('says which book it is and where it stands, and closes again', async () => {
    await tab([finished('2026-03-02', { title: 'Peek at me', authors: ['A. Writer'], genres: ['Romance'], pages: 300 })])
    fireEvent.click(plantButton('Peek at me'))
    const peek = screen.getByRole('group', { name: 'Peek at me' })
    expect(within(peek).getByText('A. Writer')).toBeTruthy()
    expect(within(peek).getByText(/^Rose · finished 2 March/)).toBeTruthy()
    expect(within(peek).getByText('1 of 1 in Spring')).toBeTruthy()
    fireEvent.click(within(peek).getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('group', { name: 'Peek at me' })).toBeNull()
  })

  it('closes with Escape and gives the focus back to the plant', async () => {
    await tab([finished('2026-03-02', { title: 'Keys' })])
    fireEvent.click(plantButton('Keys'))
    const card = screen.getByRole('group', { name: 'Keys' })
    expect(document.activeElement).toBe(card)
    fireEvent.keyDown(card, { key: 'Escape' })
    expect(screen.queryByRole('group', { name: 'Keys' })).toBeNull()
    expect(document.activeElement).toBe(plantButton('Keys'))
  })

  it('opens the book', async () => {
    const shown: string[] = []
    await page(<GardenPage books={[finished('2026-03-02', { id: 'the-book', title: 'Mine' })]} onShowBook={(id) => shown.push(id)} />)
    fireEvent.click(plantButton('Mine'))
    // opened with Enter the card shows its focus ring
    expect(screen.getByRole('group', { name: 'Mine' }).className).toContain('by-key')
    fireEvent.click(screen.getByRole('button', { name: 'Open book' }))
    expect(shown).toEqual(['the-book'])
  })

  it('never saves anything: a plant cannot be moved', async () => {
    await tab([finished('2026-03-02', { title: 'Fixed' }), finished('2026-03-03', { title: 'Also fixed' })])
    fireEvent.click(plantButton('Fixed'))
    fireEvent.click(plantButton('Also fixed'))
    expect(savedLog()).toHaveLength(0)
  })
})

describe('the card comes into view (T-0288, sent back by the tester)', () => {
  // happy-dom lays nothing out: the header, the bar and the card get the places they have on a phone
  // browser with its bars, 390 x 664, and `card` is where the card opens
  const place = { card: [0, 0], bar: 58, button: false, reduce: false }
  const moved: ScrollToOptions[] = []
  const box = (top: number, bottom: number) => ({ left: 0, right: 390, width: 390, top, bottom, height: bottom - top, x: 0, y: top, toJSON: () => ({}) })
  beforeEach(() => {
    Object.assign(place, { card: [0, 0], bar: 58, button: false, reduce: false })
    moved.length = 0
    const own = HTMLElement.prototype.getBoundingClientRect
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (this.matches('.garden-peek')) return box(place.card[0], place.card[1])
      if (this.matches('.dashboard')) return box(0, 664)
      if (this.matches('.topbar')) return box(0, 94)
      if (this.matches('.bottom-bar')) return box(664 - place.bar, 664)
      if (this.matches('.quick-fab')) return { ...box(538, 590), left: place.button ? 16 : 400, right: place.button ? 68 : 452 }
      return own.call(this)
    })
    vi.spyOn(HTMLElement.prototype, 'scrollBy').mockImplementation((o) => void moved.push(o as ScrollToOptions))
    vi.spyOn(window, 'matchMedia').mockImplementation((q) => ({ matches: place.reduce && q.includes('reduce'), media: q, addEventListener: () => {}, removeEventListener: () => {} }) as unknown as MediaQueryList)
  })
  afterEach(() => void vi.restoreAllMocks())
  const garden = () =>
    page(
      <>
        <header className="topbar" />
        <GardenPage books={[finished('2026-04-01', { title: 'One' }), finished('2026-04-03', { title: 'Two' })]} />
        <nav className="bottom-bar" />
        <button className="quick-fab" />
      </>,
    )

  it('from above the screen and from behind the bar, just as far as it takes', async () => {
    await garden()
    // the tester's own number: the card lay at -124 to 89 while the header ends at 94
    place.card = [-124, 89]
    fireEvent.click(plantButton('One'))
    expect(moved).toEqual([{ top: -124 - 94 - 12, behavior: 'smooth' }])
    // the next one is behind the bar
    place.card = [460, 673]
    fireEvent.click(screen.getByRole('button', { name: 'Next plant' }))
    expect(moved.slice(1)).toEqual([{ top: 673 - 606 + 12, behavior: 'smooth' }])
    // in view: nothing moves, and closing moves nothing either
    place.card = [94, 606]
    fireEvent.click(screen.getByRole('button', { name: 'Next plant' }))
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(moved).toHaveLength(2)
    expect(document.activeElement).toBe(plantButton('One'))
  })

  it('again for the same plant when she has scrolled its card away', async () => {
    await garden()
    place.card = [200, 413]
    fireEvent.click(plantButton('One'))
    expect(moved).toHaveLength(0)
    place.card = [-124, 89]
    fireEvent.click(plantButton('One'))
    expect(moved).toHaveLength(1)
  })

  it('for a gold stone too, and at once with reduced motion', async () => {
    place.reduce = true
    place.card = [-60, 131]
    await garden()
    fireEvent.click(screen.getByRole('button', { name: 'Gold stone, 1 April: One' }))
    fireEvent.click(screen.getByRole('button', { name: 'Next gold stone' }))
    expect(moved).toEqual([1, 2].map(() => ({ top: -60 - 94 - 12, behavior: 'instant' })))
  })

  it('with its title first where it is taller than the room there is', async () => {
    await garden()
    place.card = [300, 900]
    fireEvent.click(plantButton('One'))
    expect(moved).toEqual([{ top: 300 - 94, behavior: 'smooth' }])
  })

  it('clear of the round Quick update button where that lies over its corner', async () => {
    place.button = true
    place.card = [380, 593]
    await garden()
    fireEvent.click(plantButton('One'))
    expect(moved).toEqual([{ top: 593 - 538 + 12, behavior: 'smooth' }])
  })

  it('down to the edge of the screen where no bar is shown', async () => {
    place.bar = 0
    place.card = [451, 664]
    await garden()
    fireEvent.click(plantButton('One'))
    expect(moved).toHaveLength(0)
  })
})

describe('sixty plants in one corner', () => {
  const sixty = () => Array.from({ length: 60 }, (_, i) => finished(`2026-0${6 + (i % 3)}-${String((i % 28) + 1).padStart(2, '0')}`, { title: `T${i}`, genres: [['Fantasy', 'Romance', 'Poetry'][i % 3]], pages: 90 + (i % 5) * 150 }))
  const list = () => within(screen.getByRole('list', { name: 'Summer corner, 60 plants' })).getAllByRole('button')

  it('reaches every one with ›, and comes back to the first', async () => {
    await tab(sixty())
    fireEvent.click(list()[0])
    const title = () => document.querySelector('.garden-peek-title')!.textContent!
    const first = title()
    const seen = new Set<string>()
    for (let i = 0; i < 60; i++) {
      seen.add(title())
      expect(document.querySelector('.garden-peek-foot')!.textContent).toContain(`${i + 1} of 60 in Summer`)
      // straight from the page: asking by role sixty times over takes seconds
      fireEvent.click(document.querySelector('[aria-label="Next plant"]')!)
    }
    expect(seen.size).toBe(60)
    expect(title()).toBe(first)
    fireEvent.click(screen.getByRole('button', { name: 'Plant before' }))
    expect(screen.getByText('60 of 60 in Summer')).toBeTruthy()
  })

  it('opens every one with a tap on its heart, on a phone', async () => {
    const media = vi.spyOn(window, 'matchMedia').mockImplementation((q) => ({ matches: false, media: q, addEventListener: () => {}, removeEventListener: () => {} }) as unknown as MediaQueryList)
    const { container } = await tab(sixty())
    const stage = container.querySelector('.garden-map-inner')!
    stage.getBoundingClientRect = () => ({ left: 0, top: 0, width: 332, height: 636, right: 332, bottom: 636, x: 0, y: 0, toJSON: () => ({}) })
    for (const b of list()) {
      const at = b as HTMLElement
      fireEvent.click(stage, { clientX: (parseFloat(at.style.left) / 100) * 332, clientY: (parseFloat(at.style.top) / 100) * 636 })
      expect(at.getAttribute('aria-expanded'), at.getAttribute('aria-label')!).toBe('true')
    }
    media.mockRestore()
  })

  it('is one tab stop, walked with the arrows, Home and End', async () => {
    await tab(sixty())
    const all = list()
    expect(all.filter((b) => b.tabIndex === 0)).toEqual([all[0]])
    all[0].focus()
    fireEvent.keyDown(all[0], { key: 'ArrowRight' })
    expect(document.activeElement).toBe(all[1])
    fireEvent.keyDown(all[1], { key: 'End' })
    expect(document.activeElement).toBe(all[59])
    expect(all.filter((b) => b.tabIndex === 0)).toEqual([all[59]])
    fireEvent.keyDown(all[59], { key: 'Home' })
    expect(document.activeElement).toBe(all[0])
  })
})

describe('what her reading brought stands there by itself (D-0156)', () => {
  const many = (n: number, year = '2026') => Array.from({ length: n }, (_, i) => finished(`${year}-0${1 + (i % 8)}-${String((i % 28) + 1).padStart(2, '0')}`))

  it('puts everything she unlocked in every year’s garden, once, with nothing to place or take away', async () => {
    await tab([...many(20), ...many(6, '2024')])
    const all = ['fence', 'birdbath', 'pond']
    for (const name of all) expect(standing(name), name).toHaveLength(1)
    expect(screen.queryByText(/Take away|at \d+ books/)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Garden of 2024' }))
    await waitFor(() => expect(scene().things.filter((t) => t.plant)).toHaveLength(6))
    for (const name of all) expect(standing(name), name).toHaveLength(1)
  })

  it('says once what has arrived since she last looked', async () => {
    const line = () => document.querySelector('.garden-line')!.textContent
    await tab(many(9))
    cleanup()
    next = 0
    await tab(many(10))
    expect(line()).toBe('10 plants · A bench now stands in the garden.')
    cleanup()
    next = 0
    await tab(many(10))
    expect(line()).not.toContain('now stands')
  })
})

describe('the small jobs in the garden itself (T-0289, D-0156)', () => {
  const group = () => screen.getByRole('group', { name: 'Today in the garden' })
  const jobs = () => within(group()).getAllByRole('button').map((b) => b.getAttribute('aria-label')!)
  const job = (name: string | RegExp) => within(group()).getByRole('button', { name })
  const line = () => document.querySelector('.garden-line')!.textContent!
  let clock = 0
  beforeEach(() => {
    // a job right after another counts as the same tap: here each comes a second later
    vi.spyOn(performance, 'now').mockImplementation(() => (clock += 1000))
  })
  afterEach(() => vi.restoreAllMocks())
  const shelf = () => [finished('2026-03-02', { title: 'Beach Read', genres: ['Fantasy'], pages: 700 })]

  it('offers what can be done, each by its own name, and says so without a number', async () => {
    await tab(shelf())
    expect(jobs()).toEqual(expect.arrayContaining(['Sweep the path', 'Water the oak of Beach Read', 'Scatter seed for the birds', 'Something small is hidden here']))
    expect(jobs()).toHaveLength(5)
    const words = document.getElementById(group().getAttribute('aria-describedby')!)!.textContent!
    expect(words).not.toMatch(/\d/)
    // nothing on the page tells her to do any of it
    expect(line()).not.toMatch(/sweep|water|scatter|hidden|waiting|job/i)
  })

  it('lights each of them but the find, and the light goes with the job', async () => {
    const { container } = await tab(shelf())
    expect(container.querySelectorAll('.garden-job-glow')).toHaveLength(4)
    expect(job('Something small is hidden here').parentElement!.querySelector('.garden-job-glow')).toBeNull()
    fireEvent.click(job('Sweep the path'))
    expect(container.querySelectorAll('.garden-job-glow')).toHaveLength(3)
    expect(jobs()).not.toContain('Sweep the path')
    expect(screen.queryByText(/done today|swept today|✓/i)).toBeNull()
  })

  it.each([
    ['Sweep the path', 'g:k:sweep', 'The path is swept. A butterfly is following it.'],
    ['Water the oak of Beach Read', 'g:k:water', 'Watered. It has come into flower.'],
    ['Scatter seed for the birds', 'g:k:seed', 'Seed scattered. A bird has come down for it.'],
  ])('%s saves the same event as before and says what happened', async (name, key, says) => {
    await tab(shelf())
    fireEvent.click(job(name))
    expect(savedLog()).toHaveLength(1)
    expect(savedLog()[0]).toMatchObject({ kind: 'place', key, day: TODAY })
    expect(line()).toBe(says)
    expect(screen.getByRole('status').textContent).toBe(says)
  })

  it('brings the watered plant into flower and keeps it so for the day', async () => {
    await tab(shelf())
    expect(standing('tuft')).toHaveLength(0)
    fireEvent.click(job(/^Water the oak/))
    await waitFor(() => expect(standing('tuft')).toHaveLength(1))
    cleanup()
    next = 0
    await tab(shelf())
    expect(standing('tuft')).toHaveLength(1)
    expect(jobs()).not.toContain('Water the oak of Beach Read')
  })

  it('counts two quick taps on a place as one job', async () => {
    vi.spyOn(performance, 'now').mockReturnValue(5000)
    await tab(shelf())
    const sweep = job('Sweep the path')
    fireEvent.click(sweep)
    fireEvent.click(sweep)
    // the next one has the focus now: a second Enter doesn't do that one either
    fireEvent.click(within(group()).getAllByRole('button')[0])
    expect(savedLog()).toHaveLength(1)
  })

  it('is the first stop in the garden, walked with the arrows, and goes on to the next after a job', async () => {
    const { container } = await tab(shelf())
    const all = within(group()).getAllByRole('button')
    expect(container.querySelector('.garden-map button')).toBe(all[0])
    expect(all.map((b) => b.tabIndex)).toEqual([0, -1, -1, -1, -1])
    all[0].focus()
    fireEvent.keyDown(all[0], { key: 'ArrowRight' })
    expect(document.activeElement).toBe(all[1])
    const after = jobs()[2]
    fireEvent.click(all[1])
    expect(document.activeElement!.getAttribute('aria-label')).toBe(after)
    // a key held down isn't five jobs
    expect(fireEvent.keyDown(document.activeElement!, { key: 'Enter', repeat: true })).toBe(false)
    while (screen.queryByRole('group', { name: 'Today in the garden' })) fireEvent.click(within(group()).getAllByRole('button')[0])
    expect(document.activeElement!.hasAttribute('data-jobs-end')).toBe(true)
    expect(savedLog()).toHaveLength(5)
  })

  it('is there again the next day, with nothing owed', async () => {
    await tab(shelf())
    fireEvent.click(job('Sweep the path'))
    cleanup()
    next = 0
    vi.setSystemTime(new Date('2026-09-16T12:00:00'))
    await tab(shelf())
    expect(jobs()).toContain('Sweep the path')
    vi.setSystemTime(new Date(`${TODAY}T12:00:00`))
  })
})

describe('a little life (T-0289 Design §5)', () => {
  const many = () => Array.from({ length: 40 }, (_, i) => finished(`2026-0${1 + (i % 8)}-${String((i % 28) + 1).padStart(2, '0')}`, { genres: [['Fantasy', 'Romance', 'Poetry'][i % 3]], pages: 90 + (i % 5) * 150 }))
  const media = (reduced: boolean) =>
    vi.spyOn(window, 'matchMedia').mockImplementation((q) => ({ matches: q.includes('prefers-reduced-motion') && reduced, media: q, addEventListener: () => {}, removeEventListener: () => {} }) as unknown as MediaQueryList)
  afterEach(() => vi.restoreAllMocks())

  it('sways at most eight plants and has one visitor, which rest while a card is open or the page is hidden', async () => {
    media(false)
    const { container } = await tab(many())
    const sway = container.querySelectorAll('.garden-mover.sway')
    expect(sway.length).toBeGreaterThan(1)
    expect(sway.length).toBeLessThanOrEqual(8)
    expect(container.querySelectorAll('.garden-guest')).toHaveLength(1)
    const map = container.querySelector('.garden-map')!
    expect(map.hasAttribute('data-rest')).toBe(false)
    fireEvent.click(container.querySelector('[data-plant]')!)
    expect(map.hasAttribute('data-rest')).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(map.hasAttribute('data-rest')).toBe(false)
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    fireEvent(document, new Event('visibilitychange'))
    expect(map.hasAttribute('data-rest')).toBe(true)
  })

  it('stands still with reduced motion: nothing sways, and the visitor sits', async () => {
    media(true)
    const { container } = await tab(many())
    expect(container.querySelectorAll('.garden-mover')).toHaveLength(0)
    expect([...container.querySelectorAll('.garden-guest')].map((g) => g.classList.contains('still'))).toEqual([true])
  })
})

describe('the dashboard block', () => {
  it('shows this year’s garden, the counts, the season and the next unlock', () => {
    render(
      <CreaturesProvider accountId={null}>
        <Block books={[finished('2026-03-02', { title: 'A book' })]} />
      </CreaturesProvider>,
    )
    expect(screen.getByRole('heading', { name: 'Valley garden' })).toBeTruthy()
    expect(screen.getByText(/1 plant · \d+ in bloom/)).toBeTruthy()
    // the block says the season and the day's weather side by side (D-0083 §1)
    expect(screen.getByText(/🍂 Autumn · /)).toBeTruthy()
    expect(screen.getByText(/Next: a path at 5 books/)).toBeTruthy()
  })

  it('keeps out of the way when nothing is finished', () => {
    const { container } = render(
      <CreaturesProvider accountId={null}>
        <Block books={[book({ status: 'reading' })]} />
      </CreaturesProvider>,
    )
    expect(container.querySelector('.garden-block')).toBeNull()
  })

  it('is watched for its picture from the first plant on, also when the page was open before (T-0282)', () => {
    const watched: Element[] = []
    vi.stubGlobal('IntersectionObserver', class { observe(el: Element) { watched.push(el) } disconnect() {} })
    const page = (books: Book[]) => (
      <CreaturesProvider accountId={null}>
        <Block books={books} />
      </CreaturesProvider>
    )
    const { container, rerender, unmount } = render(page([book({ status: 'reading' })]))
    expect(watched).toEqual([])
    rerender(page([finished('2026-03-02', { title: 'A book' })]))
    expect(watched).toEqual([container.querySelector('.garden-block-stage')])
    unmount()
    vi.unstubAllGlobals()
  })
})

describe('the stepping-stone path (T-0135)', () => {
  const read = (days: string[], over: Partial<Book> = {}) => book({ status: 'reading', readingLog: Object.fromEntries(days.map((d) => [d, 0.1])), ...over })
  const everyDay = (from: string, n: number) => Array.from({ length: n }, (_, i) => new Date(Date.parse(from + 'T12:00:00Z') + i * 864e5).toISOString().slice(0, 10))
  const drawnDays = () => scene().stones.map((s) => s.day).sort()

  it('paints one stone per reading day of the year being looked at, and nothing on a missed day', async () => {
    const { container } = await tab([read(['2026-03-01', '2026-03-02', '2026-03-04', '2025-06-01']), finished('2026-03-06', { title: 'The Hobbit' })])
    expect(drawnDays()).toEqual(['2026-03-01', '2026-03-02', '2026-03-04', '2026-03-06'])
    expect(scene().stones.filter((s) => s.gold).map((s) => s.day)).toEqual(['2026-03-06'])
    // a missed day has no stone and nothing marks it: no gap mark, no count
    expect(container.textContent).not.toMatch(/missed|days in a row|streak/i)
    // switching to last year shows last year's path
    fireEvent.click(screen.getByRole('button', { name: 'Garden of 2025' }))
    await waitFor(() => expect(drawnDays()).toEqual(['2025-06-01']))
  })

  it('shows the book of a gold stone first, and from there opens its day; only gold stones are buttons', async () => {
    const opened: string[] = []
    await page(<GardenPage books={[read(['2026-03-01']), finished('2026-03-03', { title: 'The Hobbit' })]} onOpenDay={(day) => opened.push(day)} />)
    const path = screen.getByRole('list', { name: 'Path of 2026: 2 reading days, 1 gold stone' })
    expect(within(path).getAllByRole('button')).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: 'Gold stone, 3 March: The Hobbit' }))
    expect(opened).toEqual([])
    expect(screen.getByText('Finished 3 March')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Open day' }))
    expect(opened).toEqual(['2026-03-03'])
  })

  it('goes from one gold stone to the next, and round', async () => {
    await tab([finished('2026-04-01', { title: 'One' }), finished('2026-04-03', { title: 'Two' })])
    fireEvent.click(screen.getByRole('button', { name: 'Gold stone, 1 April: One' }))
    expect(screen.getByText('1 of 2 gold stones')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Next gold stone' }))
    expect(screen.getByText('Finished 3 April')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Next gold stone' }))
    expect(screen.getByText('Finished 1 April')).toBeTruthy()
  })

  it('names a lantern’s series in the button', async () => {
    await tab([
      read(everyDay('2026-01-01', 120)),
      book({ title: 'One', series: 'Ring', seriesIndex: 1, finished: ['2026-01-02'] }),
      book({ title: 'Two', series: 'Ring', seriesIndex: 2, finished: ['2026-04-09'] }),
    ])
    expect(screen.getByRole('button', { name: 'Gold stone, 9 April: Two, series finished: Ring' })).toBeTruthy()
  })

  it('is one tab stop, stepped with the arrow keys, Home and End', async () => {
    await tab([read(everyDay('2026-01-01', 240)), finished('2026-02-01', { title: 'First' }), finished('2026-05-01', { title: 'Second' }), finished('2026-08-01', { title: 'Third' })])
    const stones = within(screen.getByRole('list', { name: /^Path of 2026/ })).getAllByRole('button')
    expect(stones.map((b) => b.getAttribute('tabindex'))).toEqual(['-1', '-1', '0'])
    stones[2].focus()
    fireEvent.keyDown(stones[2], { key: 'ArrowLeft' })
    expect(document.activeElement).toBe(stones[1])
    fireEvent.keyDown(stones[1], { key: 'Home' })
    expect(document.activeElement).toBe(stones[0])
    fireEvent.keyDown(stones[0], { key: 'End' })
    expect(document.activeElement).toBe(stones[2])
  })

  it('shows a year with stones but no plants as a garden with its path, and says what a screen reader hears', async () => {
    await tab([read(['2026-01-05', '2026-01-06'])])
    expect(drawnDays()).toEqual(['2026-01-05', '2026-01-06'])
    expect(document.querySelector('.garden-line')!.textContent).toMatch(/^Finish a book and the first plant appears\./)
    expect(screen.getByText(/A path of 2 stones\./)).toBeTruthy()
  })

  it('says as many benches as stand by the path, not one for every seven days', async () => {
    await tab([read(everyDay('2026-01-01', 240))])
    // the bigger one is her own by the reading tree
    const units = standing('bench').map((t) => t.unit)
    const benches = units.filter((u) => u < Math.max(...units)).length
    expect(benches).toBe(8)
    expect(screen.getByText(/A path of 240 stones, 8 benches\./)).toBeTruthy()
  })


  it('leaves the dashboard block as it was: no path, no stones in its counts, and nothing for a year with only stones', () => {
    const { container } = render(
      <CreaturesProvider accountId={null}>
        <Block books={[finished('2026-03-02', { title: 'A book' }), read(['2026-03-05'])]} />
      </CreaturesProvider>,
    )
    expect(container.querySelector('.garden-path')).toBeNull()
    expect(screen.getByText(/^1 plant · \d+ in bloom$/)).toBeTruthy()
    cleanup()
    const only = render(
      <CreaturesProvider accountId={null}>
        <Block books={[read(['2026-03-05'])]} />
      </CreaturesProvider>,
    )
    expect(only.container.querySelector('.garden-block')).toBeNull()
  })
})

describe('counting sheep (TODO LIST part 11)', () => {
  const sleepy = (days: string[]) => book({ status: 'reading', sleepRead: true, readingLog: Object.fromEntries(days.map((d) => [d, 0.1])) })

  it('puts a sheep on the hill per sleep-read night; the counter, the album and the sky card are on the Night page now (4 Dec 2026)', async () => {
    const { container } = await tab([finished('2026-05-01'), sleepy(['2026-09-01', '2026-09-02', '2026-09-03'])])
    // the toy sheep's pictures (T-0276), and nothing said about them
    const pictures = standing(/^sheep-/).map((t) => t.picture!.src)
    expect(pictures).toHaveLength(3)
    for (const p of pictures) expect(p).toMatch(/^\/creatures\/sheep\/day-\w+-(awake|graze)\.webp\?v=/)
    expect(screen.queryByRole('heading', { name: '🐑 Counting sheep' })).toBeNull()
    expect(screen.queryByRole('list', { name: 'Rare sheep' })).toBeNull()
    expect(container.querySelector('.night-sky-card')).toBeNull()
  })

  it('makes the newest sheep jump the fence the next day, once on this device', async () => {
    const { container } = await tab([finished('2026-05-01'), sleepy(['2026-09-13', '2026-09-14'])])
    expect(container.querySelector('.garden-map-jumper')).toBeTruthy()
    expect(container.querySelector('.garden-line')?.textContent).toMatch(/jumped the fence for last night's sleep read/)
    cleanup()
    const again = await tab([finished('2026-05-01'), sleepy(['2026-09-13', '2026-09-14'])])
    expect(again.container.querySelector('.garden-map-jumper')).toBeNull()
  })

  it('has no hill and no counter without a sleep read', async () => {
    await tab([finished('2026-05-01')])
    expect(standing(/^(sheep-|fence)/)).toHaveLength(0)
    expect(screen.queryByRole('heading', { name: '🐑 Counting sheep' })).toBeNull()
  })
})
