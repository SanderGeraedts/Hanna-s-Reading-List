import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { StrictMode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { allFinishes, onTheHook } from '#/lib/blanket/finishes'
import type { Shown } from '#/lib/blanket/finishes'
import { seenKey } from '#/lib/blanket/seen'
import type { Book } from '#/lib/library'
import { writeDaysLook } from '#/lib/nookQuilt'
import { BasketDialog } from './BasketDialog'
import { TALL } from '#/lib/blanket/bedShape'
import { BasketButtons, WoolBasket } from './BedLayers'
import { BlanketDialog } from './BlanketDialog'

/** The granny blanket opened big and the wool basket (T-0293, §5, §6 and §10 of the design). The yarn itself never comes here: it stays away as when offline. */
const paint = vi.fn((_job: { do: string }) => Promise.reject(new Error('no yarn')))
vi.mock('#/lib/blanket/painter', () => ({ borrowPainter: () => ({ paint, load: () => Promise.reject(new Error('no yarn')), close: () => {} }) }))

/** How often a square's button was drawn. */
const named = vi.hoisted(() => ({ times: 0 }))
vi.mock('#/lib/blanket/words', async (original) => {
  const words = await original<typeof import('#/lib/blanket/words')>()
  return { ...words, squareName: (...a: Parameters<typeof words.squareName>) => (named.times++, words.squareName(...a)) }
})

const book = (id: string, more: Partial<Book> = {}): Book => ({ id, title: id, authors: ['Ann Author'], color: '#d8433f', status: 'read', addedAt: 1, editedAt: 1, ...more }) as Book
const TEN = Array.from({ length: 10 }, (_, i) => book(`Book ${i}`, { finished: [`2027-03-1${i}`], rating: 4.5 }))
const OLD = book('Old', { finished: ['2025-06-01', '2027-01-05'], sleepRead: true })
const UNDATED = book('Undated')
const BOOKS = [...TEN, OLD, UNDATED, book('Log', { status: 'reading', readingLog: { '2026-02-03': 0.1, '2027-04-01': 0.2 }, progress: 0.3 })]

const open = (books = BOOKS, first: Shown = 2027, kept?: ReadonlySet<string>) => {
  const [onShowBook, onClose] = [vi.fn(), vi.fn()]
  render(
    <StrictMode>
      <BlanketDialog books={books} all={allFinishes(books)} first={first} today="2027-05-12" kept={kept} onShowBook={onShowBook} onClose={onClose} />
    </StrictMode>,
  )
  return { onShowBook, onClose, list: () => within(screen.getByRole('list', { name: 'Squares, oldest first' })).getAllByRole('button') }
}

beforeEach(() => {
  paint.mockClear()
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(358)
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(500)
})
afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.restoreAllMocks()
})

describe('the blanket opened big', () => {
  it('a tap opens the right square, with all that is known; Open book opens it', () => {
    const { list, onShowBook, onClose } = open()
    expect(screen.getByText('11 squares, one for every book you finished')).toBeTruthy()
    expect(list().map((b) => b.getAttribute('aria-label')).slice(0, 2)).toEqual(['Old, finished 5 January 2027, sleep read', 'Book 0, finished 10 March 2027'])
    fireEvent.click(list()[0])
    const d = screen.getByRole('dialog', { name: 'Old' })
    for (const t of ['Ann Author', 'Finished 5 January 2027', 'Read for the 2nd time', 'Not rated', '🌙 A sleep read']) expect(within(d).getByText(t)).toBeTruthy()
    fireEvent.click(within(d).getByRole('button', { name: 'Open book' }))
    expect(onClose).toHaveBeenCalled()
    expect(onShowBook).toHaveBeenCalledWith('Old')
  })

  it('by keyboard: the arrows go through the squares, Back returns to the one she left', () => {
    const { list } = open()
    list()[0].focus()
    const key = (k: string) => fireEvent.keyDown(document.activeElement!, { key: k })
    key('ArrowRight')
    expect(document.activeElement).toBe(list()[1])
    key('ArrowDown')
    expect(document.activeElement).toBe(list()[8])
    expect(list().filter((b) => b.tabIndex === 0)).toEqual([list()[8]])
    // Enter on a button is a click without a finger
    fireEvent.click(document.activeElement!, { detail: 0 })
    expect(screen.getByRole('dialog', { name: 'Book 7' })).toBeTruthy()
    expect(screen.getByRole('img', { name: '4½ stars' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Back to the blanket' }))
    expect(document.activeElement).toBe(list()[8])
  })

  it('+ and − zoom and say which step', async () => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList)
    const { list } = open()
    expect((screen.getByRole('button', { name: 'Zoom out' }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }))
    expect(screen.getByRole('status').textContent).toBe('Zoomed in, step 2 of 5')
    for (let i = 0; i < 3; i++) fireEvent.keyDown(list()[0], { key: '+' })
    await waitFor(() => expect((screen.getByRole('button', { name: 'Zoom in' }) as HTMLButtonElement).disabled).toBe(true))
    fireEvent.keyDown(list()[0], { key: '0' })
    expect(screen.getByRole('status').textContent).toBe('Zoomed out, step 1 of 5')
  })

  it('a zoom step does not draw every square again, and the squares still open the right book', async () => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList)
    const { list } = open()
    const before = named.times
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }))
    // the settling after it is a task of its own
    await waitFor(() => expect((screen.getByRole('button', { name: 'Zoom out' }) as HTMLButtonElement).disabled).toBe(false))
    expect(named.times).toBe(before)
    fireEvent.click(list()[2], { detail: 0 })
    expect(screen.getByRole('dialog', { name: 'Book 1' })).toBeTruthy()
  })

  it('a drag is no tap', () => {
    const { list } = open()
    const b = list()[3]
    fireEvent.pointerDown(b, { isPrimary: true, button: 0, clientX: 100, clientY: 100, pointerType: 'mouse' })
    fireEvent.pointerMove(b, { isPrimary: true, clientX: 100, clientY: 80, pointerType: 'mouse' })
    fireEvent.pointerUp(b, { isPrimary: true })
    fireEvent.click(b, { detail: 1 })
    expect(screen.queryByRole('button', { name: 'Open book' })).toBeNull()
  })

  it('the years with finishes, newest first, and All years with the undated ones first; Days has no All years', () => {
    const { list } = open()
    const select = screen.getByRole('combobox', { name: 'Year' }) as HTMLSelectElement
    const options = () => [...select.options].map((o) => o.text)
    expect(options()).toEqual(['2027', '2025', 'All years'])
    fireEvent.change(select, { target: { value: 'all' } })
    expect(screen.getByRole('dialog', { name: 'All your blankets' })).toBeTruthy()
    expect(list()).toHaveLength(13)
    expect(list()[0].getAttribute('aria-label')).toBe('Undated, finished, no date')
    fireEvent.click(screen.getByRole('button', { name: 'Days' }))
    expect(options()).toEqual(['2027', '2026', '2025'])
    fireEvent.change(select, { target: { value: '2026' } })
    expect(screen.getByRole('dialog', { name: 'Your 2026 blanket' })).toBeTruthy()
  })

  it('an unfilled row ends in the loose thread, a full one not; there is never an empty square', () => {
    const { list } = open()
    expect(document.querySelector('.blanket-busy')).toBeTruthy()
    expect(list()).toHaveLength(11)
    cleanup()
    open(TEN.slice(0, 3))
    expect(document.querySelector('.blanket-busy')).toBeNull()
  })

  it('without the yarn the plain squares stay, can be tapped, and one line says so', async () => {
    vi.stubGlobal('createImageBitmap', () => {})
    const { list } = open()
    await waitFor(() => expect(screen.getByText("The yarn didn't load, so your squares are plain for now.")).toBeTruthy())
    fireEvent.click(list()[2])
    expect(screen.getByRole('dialog', { name: 'Book 1' })).toBeTruthy()
    vi.unstubAllGlobals()
  })

  it('stays where she was when her books change while it is open (a sync, a cover that was found)', async () => {
    const dialog = (books: Book[]) => <BlanketDialog books={books} all={allFinishes(books)} first={2027} today="2027-05-12" onClose={() => {}} />
    const { rerender } = render(dialog(TEN))
    const side = () => document.querySelector<HTMLElement>('.blanket-flat')!.style.getPropertyValue('--s')
    const pieces = () => paint.mock.calls.filter(([job]) => job.do === 'piece').length
    const start = side()
    fireEvent.keyDown(screen.getAllByRole('button', { name: /finished/ })[0], { key: '+' })
    // the zoom glides, and ends when the yarn of the new size is asked for
    const before = pieces()
    await waitFor(() => expect(pieces()).toBeGreaterThan(before))
    const zoomed = side()
    expect(parseFloat(zoomed)).toBeGreaterThan(parseFloat(start))
    const times = pieces()
    rerender(dialog(TEN.map((b) => ({ ...b, editedAt: 5, title: `${b.title}, revised` }))))
    expect(side()).toBe(zoomed)
    expect(pieces()).toBe(times)
    rerender(dialog(TEN.map((b) => ({ ...b, color: '#123456' }))))
    expect(side()).toBe(zoomed)
    expect(pieces()).toBeGreaterThan(times)
  })

  it('back from a square that was only partly in view nothing has moved, by finger and by mouse', async () => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList)
    const { list } = open()
    for (let i = 0; i < 2; i++) fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }))
    const scroller = document.querySelector<HTMLElement>('.blanket-scroll')!
    const flat = document.querySelector<HTMLElement>('.blanket-flat')!
    const side = flat.style.getPropertyValue('--s')
    for (const pointerType of ['touch', 'mouse']) {
      scroller.scrollTop = 60
      scroller.scrollLeft = 25
      const b = list()[0]
      // a finger gives the focus after it was let go, the mouse before
      fireEvent.pointerDown(b, { isPrimary: true, button: 0, pointerType })
      if (pointerType === 'mouse') b.focus()
      fireEvent.pointerUp(b, { isPrimary: true, pointerType })
      b.focus()
      fireEvent.click(b, { detail: 1 })
      // the browser forgets the place of what is hidden
      scroller.scrollTop = scroller.scrollLeft = 0
      fireEvent.click(screen.getByRole('button', { name: 'Back to the blanket' }))
      expect([scroller.scrollLeft, scroller.scrollTop], pointerType).toEqual([25, 60])
      expect(flat.style.getPropertyValue('--s')).toBe(side)
      expect(document.activeElement).toBe(b)
      b.blur()
    }
  })

  it('going into the details the focus goes to the title', () => {
    const { list } = open()
    list()[1].focus()
    fireEvent.click(list()[1], { detail: 0 })
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Book 0' }))
  })

  it('only the open blanket is squeezed to the height that is left: details scroll, so the large square is never cut off', () => {
    // no layout here, so the rule itself; measured in the browser at 390 x 664 and 320 x 568 (T-0293)
    const css = readFileSync(join(process.cwd(), 'src', 'styles.css'), 'utf8')
    const squeezed = [...css.matchAll(/([^{}]*blanket-dialog[^{}]*)\{([^}]*)\}/g)].filter(([, , rules]) => rules.includes('minmax(0, 1fr)'))
    expect(squeezed.map(([, name]) => name.split('*/').at(-1)!.trim())).toEqual(['.blanket-dialog > .dialog-body:has(> .blanket-open:not([hidden]))'])
  })

  it('keeps zoom, place and focus when a finish arrives, also while the details are open', async () => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList)
    const dialog = (books: Book[]) => <BlanketDialog books={books} all={allFinishes(books)} first={2027} today="2027-05-12" onClose={() => {}} />
    const later = (n: number) => Array.from({ length: n }, (_, i) => book(`Later ${i}`, { finished: ['2027-06-01'] }))
    const { rerender } = render(dialog(TEN))
    const scroller = document.querySelector<HTMLElement>('.blanket-scroll')!
    const side = () => document.querySelector<HTMLElement>('.blanket-flat')!.style.getPropertyValue('--s')
    const squares = () => within(screen.getByRole('list', { name: 'Squares, oldest first' })).getAllByRole('button')
    for (let i = 0; i < 2; i++) fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }))
    const zoomed = side()
    scroller.scrollTop = 40
    fireEvent.scroll(scroller)
    rerender(dialog([...TEN, ...later(1)]))
    expect(squares()).toHaveLength(11)
    expect([side(), scroller.scrollTop]).toEqual([zoomed, 40])
    // a hidden window has no size
    fireEvent.click(squares()[3], { detail: 0 })
    vi.mocked(Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth')!.get!).mockReturnValue(0)
    scroller.scrollTop = 0
    rerender(dialog([book('Before', { finished: ['2027-01-01'] }), ...TEN, ...later(8)]))
    vi.mocked(Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth')!.get!).mockReturnValue(358)
    fireEvent.click(screen.getByRole('button', { name: 'Back to the blanket' }))
    expect([side(), scroller.scrollTop]).toEqual([zoomed, 40])
    expect(document.activeElement).toBe(squares()[4])
    expect(squares().filter((b) => b.tabIndex === 0)).toEqual([squares()[4]])
  })

  it('from nine squares to ten the rows change, and it is the whole blanket again when it was', () => {
    const dialog = (books: Book[]) => <BlanketDialog books={books} all={allFinishes(books)} first={2027} today="2027-05-12" onClose={() => {}} />
    const { rerender } = render(dialog(TEN.slice(0, 9)))
    const side = () => document.querySelector<HTMLElement>('.blanket-flat')!.style.getPropertyValue('--s')
    expect(side()).toBe('110px')
    rerender(dialog(TEN))
    expect(side()).toBe('48px')
  })

  it.each(['refused', 'full'])('with storage %s it opens, and Cover colours holds for this visit', (how) => {
    const mine = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')!
    const full = { getItem: () => null, setItem: () => { throw new Error('full') } }
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get: () => { if (how === 'refused') throw new Error('refused'); return full } })
    try {
      const pressed = () => screen.getByRole('button', { name: 'Cover colours' }).getAttribute('aria-pressed')
      const { list } = open()
      expect(list()).toHaveLength(11)
      fireEvent.click(screen.getByRole('button', { name: 'Days' }))
      expect(pressed()).toBe('false')
      fireEvent.click(screen.getByRole('button', { name: 'Cover colours' }))
      expect(pressed()).toBe('true')
      cleanup()
      open()
      fireEvent.click(screen.getByRole('button', { name: 'Days' }))
      expect(pressed()).toBe('true')
    } finally {
      Object.defineProperty(globalThis, 'localStorage', mine)
      writeDaysLook('amount')
    }
  })

  it('nothing finished: a kind line and no controls', () => {
    open([])
    expect(screen.getByRole('dialog', { name: 'Your blanket' })).toBeTruthy()
    expect(screen.getByText('Finish a book and its square starts your blanket.')).toBeTruthy()
    expect(screen.queryByRole('combobox')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Zoom in' })).toBeNull()
  })
})

/** Seen before on this device: these books, each with its first finish. */
const seen = (books: Book[]) => localStorage.setItem(seenKey(null), JSON.stringify(Object.fromEntries(books.map((b) => [b.id, [1]]))))
const sewn = () => document.querySelectorAll('.blanket-sewn')
const said = () => within(document.querySelector<HTMLElement>('.blanket-window')!).getByRole('status').textContent

describe('sewing on', async () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())
  const wait = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)))

  it('a new square is sewn on once, in two seconds; until then its place is bare and the wool is away', async () => {
    seen(TEN.slice(0, 9))
    const { list } = open(TEN)
    expect(sewn()).toHaveLength(1)
    expect((sewn()[0] as HTMLElement).style.getPropertyValue('--c')).toBe('2')
    expect(document.querySelector('.blanket-busy')).toBeNull()
    await wait(1)
    expect(sewn()[0].className).toContain('sews')
    await wait(1900)
    expect(sewn()).toHaveLength(1)
    await wait(200)
    expect(sewn()).toHaveLength(0)
    expect(said()).toBe('Book 9 is sewn on')
    expect(list()).toHaveLength(10)
    cleanup()
    open(TEN)
    expect(sewn()).toHaveLength(0)
  })

  it('a tap or a key ends it, and does nothing else; the next tap opens a square', async () => {
    seen(TEN.slice(0, 7))
    const { list } = open(TEN)
    expect(sewn()).toHaveLength(3)
    fireEvent.pointerDown(list()[0], { isPrimary: true })
    await wait(1)
    expect(sewn()).toHaveLength(0)
    expect(said()).toBe('3 new squares are sewn on')
    fireEvent.click(list()[0], { detail: 1 })
    expect(screen.queryByRole('button', { name: 'Open book' })).toBeNull()
    fireEvent.pointerDown(list()[0], { isPrimary: true })
    fireEvent.click(list()[0], { detail: 1 })
    expect(screen.getByRole('button', { name: 'Open book' })).toBeTruthy()
    cleanup()
    seen(TEN.slice(0, 7))
    const again = open(TEN)
    again.list()[0].focus()
    fireEvent.keyDown(again.list()[0], { key: 'ArrowRight' })
    await wait(1)
    expect(sewn()).toHaveLength(0)
    expect(document.activeElement).toBe(again.list()[0])
    // closing it does close it
    cleanup()
    seen(TEN.slice(0, 7))
    const last = open(TEN)
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(last.onClose).toHaveBeenCalled()
  })

  it('of more than twelve new ones only the last twelve are sewn', async () => {
    seen([OLD])
    const many = Array.from({ length: 20 }, (_, i) => book(`Many ${i}`, { finished: [`2027-02-${String(i + 1).padStart(2, '0')}`] }))
    open(many)
    expect(sewn()).toHaveLength(12)
    await wait(1)
    await wait(2000)
    expect(said()).toBe('20 new squares are sewn on')
  })

  it('nothing is sewn the first time on a device, with storage out of reach, or under reduced motion, which still counts as seen', async () => {
    open(TEN)
    expect(sewn()).toHaveLength(0)
    cleanup()
    seen(TEN.slice(0, 9))
    const motion = vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList)
    open([...TEN, OLD])
    expect(sewn()).toHaveLength(0)
    expect(said()).toBe('')
    // a sleep read still has its sparkles
    expect(document.querySelectorAll('.yarn-sparkles > i').length).toBeGreaterThan(5)
    motion.mockRestore()
    cleanup()
    open([...TEN, OLD])
    expect(sewn()).toHaveLength(0)
    cleanup()
    localStorage.clear()
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => (k === seenKey(null) ? '{"Old":[1]}' : null),
      setItem: () => {
        throw new Error('full')
      },
    })
    open(TEN)
    expect(sewn()).toHaveLength(0)
    vi.unstubAllGlobals()
  })

  it('her very first square is sewn on when she had looked at the empty blanket before', async () => {
    open([])
    cleanup()
    open(TEN.slice(0, 1))
    expect(sewn()).toHaveLength(1)
  })
})

describe('the days', () => {
  const DAYS = [
    book('Circe', { finished: ['2027-05-10'], pages: 300, color: '#c03030', readingLog: { '2027-05-09': 0.1, '2027-05-10': 0.2, '2027-03-01': 0.05 } }),
    book('Dune', { status: 'reading', pages: 100, color: '#3050c0', readingLog: { '2027-05-09': 0.9, '2025-02-02': 0.1 } }),
  ]
  const KEPT = new Set(['2027-05-11'])
  const days = (books = DAYS, first: Shown = 2027) => {
    const o = open(books, first, KEPT)
    fireEvent.click(screen.getByRole('button', { name: 'Days' }))
    return o
  }
  const patches = () => within(screen.getByRole('list', { name: /^Days with reading in/ })).getAllByRole('button')
  const strip = () => document.querySelector('.blanket-day')!.textContent

  it('a patch for every day with reading in a month and for no other, in both colourings', () => {
    days()
    const names = ['Sunday 9 May, Circe, 30 pages, Dune, 90 pages', 'Monday 10 May, Circe, 60 pages, finished', 'Tuesday 11 May, You read']
    expect(screen.getByText('May 2027')).toBeTruthy()
    expect(screen.getByText('3 days with reading')).toBeTruthy()
    expect(patches().map((b) => b.getAttribute('aria-label'))).toEqual(names)
    expect(patches().map((b) => b.textContent)).toEqual(['9', '10', '11'])
    // the star of a finish, and the key of how much
    expect(patches().map((b) => !!b.querySelector('svg'))).toEqual([false, true, false])
    expect(screen.getByText(/Less/).textContent).toBe('LessMore')
    fireEvent.click(screen.getByRole('button', { name: 'Cover colours' }))
    expect(patches().map((b) => b.getAttribute('aria-label'))).toEqual(names)
    expect(screen.queryByText(/Less/)).toBeNull()
    expect(localStorage.getItem('hrl-quilt-look')).toBe('covers')
  })

  it('opens on the last day with reading; a tap or Enter picks another, the arrows only move', () => {
    days()
    expect(strip()).toBe('Tuesday 11 MayYou read')
    fireEvent.click(patches()[1])
    expect(strip()).toBe('Monday 10 MayCirce · 60 pages, finished ⭐')
    expect(patches().map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false'])
    patches()[2].focus()
    fireEvent.keyDown(patches()[2], { key: 'Home' })
    expect(document.activeElement).toBe(patches()[0])
    expect(patches().map((b) => b.tabIndex)).toEqual([0, -1, -1])
    expect(strip()).toContain('Monday 10 May')
  })

  it('the month arrows go only to months with reading, and stop at the ends', () => {
    days()
    const [before, after] = ['Month before', 'Month after'].map((name) => screen.getByRole('button', { name }) as HTMLButtonElement)
    expect(after.disabled).toBe(true)
    fireEvent.click(before)
    expect(screen.getByText('March 2027')).toBeTruthy()
    expect(screen.getByText('1 day with reading')).toBeTruthy()
    expect(strip()).toBe('Monday 1 MarchCirce · 15 pages')
    expect([before.disabled, after.disabled]).toEqual([true, false])
  })

  it('has no All years and no zoom; the year she picks stays, when it has a square', () => {
    days([...DAYS, OLD], 'all')
    const select = screen.getByRole('combobox', { name: 'Year' }) as HTMLSelectElement
    expect([...select.options].map((o) => o.text)).toEqual(['2027', '2025'])
    expect(select.value).toBe('2027')
    expect(screen.queryByRole('button', { name: 'Zoom in' })).toBeNull()
    fireEvent.change(select, { target: { value: '2025' } })
    expect(screen.getByText('June 2025')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Books' }))
    expect(screen.getByRole('dialog', { name: 'Your 2025 blanket' })).toBeTruthy()
    cleanup()
    // 2025 has a day but no square
    days()
    fireEvent.change(screen.getByRole('combobox'), { target: { value: '2025' } })
    fireEvent.click(screen.getByRole('button', { name: 'Books' }))
    expect(screen.getByText('1 square, for the book you finished')).toBeTruthy()
  })

  it('without a finished book her days can still be reached; without days there is a line', () => {
    days([DAYS[1]], 'all')
    expect(screen.getByRole('dialog', { name: 'Your 2027 blanket' })).toBeTruthy()
    expect(patches()).toHaveLength(2)
    fireEvent.click(screen.getByRole('button', { name: 'Books' }))
    expect(screen.getByText('Finish a book and its square starts your blanket.')).toBeTruthy()
    expect(screen.queryByRole('combobox')).toBeNull()
    cleanup()
    open([UNDATED], 'all')
    fireEvent.click(screen.getByRole('button', { name: 'Days' }))
    expect(screen.getByText('No reading days yet.')).toBeTruthy()
    expect(screen.queryByRole('combobox')).toBeNull()
  })
})

const READING = Array.from({ length: 6 }, (_, i) => book(`Reading ${i}`, { status: 'reading', progress: i === 1 ? 0 : 0.62, editedAt: 100 - i, readingLog: { [`2027-05-0${8 - i}`]: 0.1 } }))

describe('the wool basket', () => {
  it.each([
    [0, 'no books', 0],
    [1, '1 book', 1],
    [3, '3 books', 3],
    [6, '6 books', 3],
  ])('with %i books in progress its name counts them, and at most three can be tapped on the edge', (n, said, edge) => {
    const onBook = vi.fn()
    const books = READING.slice(0, n)
    const basket = { hook: onTheHook(books), waiting: [], layout: TALL, k: 1 / 3 }
    render(
      <>
        <WoolBasket {...basket} />
        <BasketButtons {...basket} onBook={onBook} />
      </>,
    )
    expect(screen.getByRole('button', { name: `Your wool basket, ${said} in progress. Open it` })).toBeTruthy()
    const squares = screen.queryAllByRole('button', { name: /^Reading/ })
    expect(squares).toHaveLength(edge)
    expect(document.querySelector('.nook-basket-more')?.textContent).toBe(n > 3 ? '+3' : undefined)
    if (!edge) return
    expect(squares[0].getAttribute('aria-label')).toBe('Reading 0, 62% read')
    fireEvent.click(squares[0])
    expect(onBook).toHaveBeenCalledWith('Reading 0')
  })

  it('every book in progress, its own step with the way back, and Open book', () => {
    const [onShowBook, onClose] = [vi.fn(), vi.fn()]
    render(<BasketDialog hook={onTheHook(READING)} waiting={[]} year={2027} onShowBook={onShowBook} onClose={onClose} />)
    expect(screen.queryByText('On the hook')).toBeNull()
    expect(screen.getAllByRole('button', { name: /^Reading/ })).toHaveLength(6)
    const second = screen.getByRole('button', { name: 'Reading 1, Just started' })
    second.focus()
    fireEvent.click(second)
    expect(screen.getByRole('dialog', { name: 'Reading 1' })).toBeTruthy()
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Reading 1' }))
    fireEvent.click(screen.getByRole('button', { name: 'Back to the basket' }))
    expect(document.activeElement).toBe(second)
    fireEvent.click(second)
    fireEvent.click(screen.getByRole('button', { name: 'Open book' }))
    expect(onShowBook).toHaveBeenCalledWith('Reading 1')
    expect(onClose).toHaveBeenCalled()
  })

  it('the first squares of the year wait in it, each with its details', () => {
    const three = allFinishes(TEN.slice(0, 3))
    render(<BasketDialog hook={onTheHook(READING.slice(0, 1))} waiting={three} year={2027} onClose={() => {}} />)
    expect(screen.getByText('3 of 12 squares. With 12 they become your 2027 blanket on the daybed.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Book 2, finished 12 March 2027' }))
    expect(screen.getByRole('dialog', { name: 'Book 2' })).toBeTruthy()
  })

  it('opens at the square she tapped, and says so when it is empty', () => {
    render(<BasketDialog hook={onTheHook(READING)} waiting={[]} year={2027} first="Reading 2" onClose={() => {}} />)
    expect(screen.getByRole('dialog', { name: 'Reading 2' })).toBeTruthy()
    cleanup()
    render(<BasketDialog hook={[]} waiting={[]} year={2027} onClose={() => {}} />)
    expect(screen.getByText('No book in progress. Start one and its square goes on the hook.')).toBeTruthy()
  })
})
