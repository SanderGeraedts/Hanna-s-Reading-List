import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { Book } from '#/lib/library'
import { NookPage } from './NookPage'

/** 🛋️ The Reading nook page (T-0254): the pick of three, placing and swapping, evening, past corners. */

const KEY = 'hannas-reading-list:nook:guest'
const fin = (n: number, day: string, pages = 50): Book => ({ id: `b${n}`, title: `B${n}`, authors: [], color: '#000', status: 'read', addedAt: 1, editedAt: 1, pages, finished: [day] })
/** three finished books in 2027: three pieces */
const THREE = [fin(1, '2027-02-01'), fin(2, '2027-03-01'), fin(3, '2027-04-01')]
const MAY = new Date(2027, 4, 12, 10, 0)

// the yarn stays away here, as when she is offline
vi.mock('#/lib/blanket/painter', () => ({ borrowPainter: () => ({ paint: () => Promise.reject(new Error('no yarn')), load: () => Promise.reject(new Error('no yarn')), close: () => {} }) }))
/** a dev preview, as devPreview.ts lends it */
const lent = (name?: string) => void ((window as unknown as Record<string, unknown>).__hrlDevPreview = name)

afterEach(() => {
  lent(undefined)
  cleanup()
  localStorage.clear()
})

/** Her dog on the bed: the one that isn't in a spot. */
const onBed = (c: HTMLElement) => c.querySelector('[data-slug="her-dog"]')
const pictures = (c: ParentNode = document) => [...c.querySelectorAll<HTMLImageElement>('.nook-place img')].map((i) => i.getAttribute('src')!.replace(/^\/nook\/|\.webp.*$/g, ''))
const saved = () => JSON.parse(localStorage.getItem(KEY) ?? 'null')

describe('the Reading nook page', () => {
  it('before 1 January 2027 the room is there with nothing to do in it, and the bed has the plain blanket', () => {
    render(<NookPage books={THREE} now={new Date(2026, 11, 24, 10)} />)
    expect(screen.getByText('Your reading nook opens on 1 January 2027.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /^Chair:/ })).toBeNull()
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByRole('img', { name: 'Your reading nook' })).toBeTruthy()
    expect(document.querySelector('.nook-bed-blanket')).toBeTruthy()
    expect(document.querySelector('.nook-basket-picture')).toBeNull()
  })

  it('on 1 January 2027 with nothing read: the 12 spots in order, free or with the room\'s own thing, then the bed and the basket', () => {
    render(<NookPage books={[]} now={new Date(2027, 0, 1, 10)} />)
    expect(screen.getByText(/Nothing of yours in your 2027 nook yet\. Finish a book, read 300 pages or read on 3 days/)).toBeTruthy()
    const spots = within(screen.getByRole('group', { name: 'Your 2027 reading nook' })).getAllByRole('button')
    expect(spots.map((b) => b.getAttribute('aria-label'))).toEqual([
      'Chair: empty',
      'Cushion: empty',
      'Blanket: empty',
      "Rug: the room's own rug",
      "Lamp: the room's own lamp",
      "Side table: the room's own tea and books",
      'Window sill: empty',
      'Wall picture: empty',
      'Wall hanging: empty',
      'Wall shelf: empty',
      "Floor by the chair: the room's own books",
      'Ceiling: empty',
      'A plain cream blanket. Open it big',
      'Your wool basket, no books in progress. Open it',
    ])
    expect(screen.getByText('Next piece: 300 more pages, 3 more reading days, or finish a book.')).toBeTruthy()
  })

  it('pick 1 of 3: the same three after a reload, Later keeps nothing, a kept piece goes into its spot and is saved', () => {
    const { unmount } = render(<NookPage books={THREE} now={MAY} />)
    expect(screen.getByText('2027 · 0 pieces · 3 to pick')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '✨ Pick a piece (3 waiting)' }))
    const first = screen.getAllByRole('button', { name: /^Keep / }).map((b) => b.getAttribute('aria-label'))
    expect(first).toHaveLength(3)
    fireEvent.click(screen.getByRole('button', { name: 'Later' }))
    expect(saved()).toBeNull()
    unmount()

    render(<NookPage books={THREE} now={MAY} />)
    fireEvent.click(screen.getByRole('button', { name: '✨ Pick a piece (3 waiting)' }))
    const again = screen.getAllByRole('button', { name: /^Keep / })
    expect(again.map((b) => b.getAttribute('aria-label'))).toEqual(first)
    fireEvent.click(again[0])
    // the next three straight away, with Done for now
    expect(screen.getByText('2 more to pick')).toBeTruthy()
    expect(screen.getAllByRole('button', { name: /^Keep / })).toHaveLength(3)
    fireEvent.click(screen.getByRole('button', { name: 'Done for now' }))
    const kept = saved()
    expect(kept.y['2027']).toMatch(/^.\|/)
    // its spot now names it
    const name = first[0]!.replace(/^Keep /, '').replace(/, for the .*$/, '')
    expect(screen.getByRole('button', { name: new RegExp(`: ${name}$`) })).toBeTruthy()
    expect(screen.getByText(/is in the /)).toBeTruthy()
    expect(screen.getByText('2027 · 1 piece · 2 to pick')).toBeTruthy()
  })

  it('a second piece for a full spot goes to the Basket; tapping the spot swaps it and the old one goes back', () => {
    // a rocking chair in the chair, a beanbag kept too (in the Basket)
    localStorage.setItem(KEY, JSON.stringify({ at: 5, y: { 2027: '02|0-----------' } }))
    render(<NookPage books={THREE} now={MAY} />)
    expect(screen.getByRole('button', { name: 'Chair: rocking chair' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Beanbag, for the chair' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Chair: rocking chair' }))
    expect(screen.getByText('Rocking chair is here now')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Put in beanbag' }))
    expect(screen.getByRole('button', { name: 'Chair: beanbag' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Rocking chair, for the chair' })).toBeTruthy()
    expect(saved().y['2027']).toBe('02|2-----------')
    // Leave empty
    fireEvent.click(screen.getByRole('button', { name: 'Chair: beanbag' }))
    fireEvent.click(screen.getByRole('button', { name: 'Leave empty' }))
    expect(screen.getByRole('button', { name: 'Chair: empty' })).toBeTruthy()
    expect(screen.getByText('The chair is empty')).toBeTruthy()
  })

  it("a free spot with the room's own thing says so, and gets it back", () => {
    // a floor lamp of hers stands there
    localStorage.setItem(KEY, JSON.stringify({ at: 5, y: { 2027: 'k|----k-------' } }))
    render(<NookPage books={THREE} now={MAY} />)
    expect(pictures()).toContain('tall-day-floor-lamp')
    expect(pictures()).not.toContain('tall-day-own-lamp')
    fireEvent.click(screen.getByRole('button', { name: 'Lamp: floor lamp' }))
    fireEvent.click(screen.getByRole('button', { name: "Put the room's own lamp back" }))
    expect(screen.getByText("The room's own lamp is back")).toBeTruthy()
    expect(saved().y['2027']).toBe('k|------------')
    expect(pictures()).toContain('tall-day-own-lamp')
    fireEvent.click(screen.getByRole('button', { name: "Lamp: the room's own lamp" }))
    expect(screen.getByText("The room's own lamp is here now")).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Put in floor lamp' }))
    fireEvent.click(screen.getByRole('button', { name: "Side table: the room's own tea and books" }))
    expect(screen.getByText("The room's own tea and books are here now")).toBeTruthy()
  })

  it('the room is finished from the first day: its own things and nothing outlined, in one light only', () => {
    render(<NookPage books={[]} now={MAY} />)
    expect(pictures()).toEqual(['view-spring-day', 'tall-day-room', 'tall-day-own-lamp', 'tall-day-own-table', 'tall-day-open-book', 'tall-day-own-rug', 'tall-day-own-floor'])
    expect(document.querySelectorAll('.nook-spot-plus')).toHaveLength(0)
  })

  it('Arrange shows every free place and rests the bed and the basket, until Done or Escape', () => {
    localStorage.setItem(KEY, JSON.stringify({ at: 5, y: { 2027: '0|0-----------' } }))
    render(<NookPage books={THREE} now={MAY} />)
    const arrange = screen.getByRole('button', { name: '🪑 Arrange' })
    const bed = screen.getByRole('button', { name: /Open it big$/ }) as HTMLButtonElement
    expect(arrange.getAttribute('aria-pressed')).toBe('false')
    fireEvent.click(arrange)
    expect(screen.getByText('Arranging. 11 free places.')).toBeTruthy()
    expect(screen.getByText('Tap a place to put something there.')).toBeTruthy()
    expect(document.querySelectorAll('.nook-spot-plus')).toHaveLength(11)
    expect(bed.disabled).toBe(true)
    const done = screen.getByRole('button', { name: '✓ Done' })
    expect(done.getAttribute('aria-pressed')).toBe('true')
    // the second press of a double tap doesn't undo the first
    fireEvent.click(done, { detail: 2 })
    expect(screen.getByRole('button', { name: '✓ Done' })).toBeTruthy()
    // closing a sheet stays in arranging
    fireEvent.click(screen.getByRole('button', { name: 'Chair: rocking chair' }))
    fireEvent.click(screen.getByRole('button', { name: 'Leave empty' }))
    expect(document.querySelectorAll('.nook-spot-plus')).toHaveLength(12)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.getByText('Done arranging.')).toBeTruthy()
    expect(document.querySelectorAll('.nook-spot-plus')).toHaveLength(0)
    expect(bed.disabled).toBe(false)
  })

  it('a piece in the Basket shows only its own spot, and then goes into it', async () => {
    localStorage.setItem(KEY, JSON.stringify({ at: 5, y: { 2027: '05|0-----------' } }))
    render(<NookPage books={THREE} now={MAY} />)
    const piece = screen.getByRole('button', { name: 'Heart cushion, for the cushion' })
    piece.focus()
    fireEvent.click(piece)
    expect([...document.querySelectorAll('.nook-spot.placing')].map((b) => b.getAttribute('aria-label'))).toEqual(['Cushion: empty'])
    fireEvent.click(screen.getByRole('button', { name: 'Put in heart cushion' }))
    expect(document.querySelector('.nook-spot.placing')).toBeNull()
    expect(saved().y['2027']).toBe('05|05----------')
    // it has left the Basket, so she goes on where it stands
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cushion: heart cushion' })))
  })

  it("when the room's picture doesn't come it is asked for once more, then the pieces have their names and she is told", () => {
    localStorage.setItem(KEY, JSON.stringify({ at: 5, y: { 2027: '0|0-----------' } }))
    render(<NookPage books={THREE} now={MAY} />)
    const room = () => document.querySelector<HTMLImageElement>('.nook-room-walls')!
    const first = room().getAttribute('src')
    fireEvent.error(room())
    expect(room().getAttribute('src')).not.toBe(first)
    expect(screen.queryByText(/The pictures didn't load/)).toBeNull()
    fireEvent.error(room())
    expect(screen.getByText("The pictures didn't load, so your nook is plain for now.")).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Chair: rocking chair' }).textContent).toBe('Rocking chair')
  })

  it("the Basket's pictures wait for the room, and come after a while when the room doesn't", async () => {
    vi.useFakeTimers({ now: MAY })
    const width = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(358)
    localStorage.setItem(KEY, JSON.stringify({ at: 5, y: { 2027: '05|0-----------' } }))
    const waiting = () => document.querySelectorAll('.nook-basket img').length
    try {
      const { unmount } = render(<NookPage books={THREE} />)
      await act(async () => void (await vi.advanceTimersByTimeAsync(1000)))
      expect(waiting()).toBe(0)
      for (const img of document.querySelectorAll('.nook-place img')) fireEvent.load(img)
      await act(async () => void (await vi.advanceTimersByTimeAsync(10)))
      expect(waiting()).toBe(1)
      unmount()
      render(<NookPage books={THREE} />)
      await act(async () => void (await vi.advanceTimersByTimeAsync(4900)))
      expect(waiting()).toBe(0)
      await act(async () => void (await vi.advanceTimersByTimeAsync(200)))
      expect(waiting()).toBe(1)
    } finally {
      width.mockRestore()
      vi.useRealTimers()
    }
  })

  it('a name in the right half of a plain room runs on to the left, inside the room', () => {
    localStorage.setItem(KEY, JSON.stringify({ at: 5, y: { 2027: '05|05----------' } }))
    render(<NookPage books={THREE} now={MAY} />)
    const room = () => document.querySelector<HTMLImageElement>('.nook-room-walls')!
    fireEvent.error(room())
    fireEvent.error(room())
    const spot = (name: string) => screen.getByRole('button', { name }).className
    expect(spot('Chair: rocking chair')).toMatch(/ named at-right$/)
    expect(spot('Cushion: heart cushion')).toMatch(/ named$/)
  })

  it('no place in the room is raised by hover, focus or a press: it would take the presses of what lies over it', () => {
    const css = readFileSync(join(__dirname, '..', '..', 'styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, of]) => /\.nook-[a-z-]*(tap|spot)\b/.test(of) && /:(hover|focus|active)/.test(of))
    expect(rules.length).toBeGreaterThan(1)
    for (const [, of, what] of rules) expect(what, of.trim()).not.toMatch(/z-index/)
  })

  it('on a computer asks for the pictures of the wide room only', () => {
    const width = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1088)
    const set = vi.spyOn(HTMLImageElement.prototype, 'setAttribute')
    try {
      render(<NookPage books={[]} now={MAY} />)
      const asked = set.mock.calls.filter(([name]) => name === 'src').map(([, src]) => src)
      expect(asked.some((s) => s.includes('/wide-day-room'))).toBe(true)
      expect(asked.filter((s) => s.includes('/tall-'))).toEqual([])
    } finally {
      width.mockRestore()
      set.mockRestore()
    }
  })

  it('at 17:00 the day stays until every picture of the evening is there', async () => {
    vi.useFakeTimers({ now: new Date(2027, 4, 12, 16, 59, 30) })
    const width = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(358)
    try {
      render(<NookPage books={[]} />)
      expect(pictures().every((s) => !s.includes('evening'))).toBe(true)
      act(() => void vi.advanceTimersByTime(60_000))
      const [day, evening] = [...document.querySelectorAll('.nook-room-light')]
      expect([day.className, evening.className]).toEqual([expect.stringContaining('day now'), expect.stringContaining('evening next')])
      const imgs = [...evening.querySelectorAll('img')]
      for (const img of imgs.slice(1)) fireEvent.load(img)
      await act(async () => void (await vi.advanceTimersByTimeAsync(2000)))
      expect(evening.className).not.toContain('over')
      fireEvent.load(imgs[0])
      await act(async () => void (await vi.advanceTimersByTimeAsync(10)))
      expect(evening.className).toContain('over')
      await act(async () => void (await vi.advanceTimersByTimeAsync(700)))
      expect(pictures().every((s) => !s.includes('-day'))).toBe(true)
    } finally {
      width.mockRestore()
      vi.useRealTimers()
    }
  })

  it('from 17:00 the corner is in its evening look', () => {
    const { container, unmount } = render(<NookPage books={THREE} now={new Date(2027, 4, 12, 16, 59)} />)
    expect(container.querySelector('.nook-room.evening')).toBeNull()
    unmount()
    const evening = render(<NookPage books={THREE} now={new Date(2027, 4, 12, 17, 0)} />)
    expect(evening.container.querySelector('.nook-room.evening')).not.toBeNull()
  })

  it('a full corner says so, and the pick button and the Next piece line go', () => {
    const all = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWX'
    localStorage.setItem(KEY, JSON.stringify({ at: 5, y: { 2027: `${all}|05afkpuzEJOT` } }))
    render(<NookPage books={THREE} now={MAY} />)
    expect(screen.getByText('Your corner has every piece of 2027 🧶')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Pick a piece/ })).toBeNull()
    expect(screen.queryByText(/^Next piece/)).toBeNull()
  })

  it("in the first days of January last year's waiting picks can still be made; past corners show large, read only", () => {
    localStorage.setItem(KEY, JSON.stringify({ at: 5, y: { 2027: '0|0-----------' } }))
    const { unmount } = render(<NookPage books={THREE} now={new Date(2028, 0, 3, 10)} />)
    expect(screen.getByText('2028 · 0 pieces')).toBeTruthy()
    expect(screen.getByRole('button', { name: '✨ 2 pieces waiting from 2027' })).toBeTruthy()
    unmount()
    render(<NookPage books={THREE} now={new Date(2028, 0, 10, 10)} />)
    expect(screen.queryByRole('button', { name: /waiting from 2027/ })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /Your 2027 corner: rocking chair\. Show it large/ }))
    expect(screen.getByRole('img', { name: 'Your 2027 corner: rocking chair.' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /^Chair:/ })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '← Back to 2028' }))
    expect(screen.getByRole('button', { name: 'Chair: empty' })).toBeTruthy()
  })

  it('the daybed opens the blanket with her days, and its link opens the Blankets album', () => {
    const asked: unknown[] = []
    const on = (e: Event) => asked.push((e as CustomEvent).detail)
    window.addEventListener('hrl:open-album', on)
    render(<NookPage books={[{ ...fin(1, '2027-05-10', 300), readingLog: { '2027-05-09': 0.1, '2027-05-10': 0.2 } }]} now={MAY} />)
    fireEvent.click(screen.getByRole('button', { name: /Open it big$/ }))
    const dialog = screen.getByRole('dialog', { name: 'Your 2027 blanket' })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Days' }))
    expect(within(dialog).getByText('2 days with reading')).toBeTruthy()
    expect(within(dialog).getByText('B1 · 60 pages, finished ⭐')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Blankets: in your albums' }))
    window.removeEventListener('hrl:open-album', on)
    expect(asked).toEqual(['blankets'])
  })

  it('a past corner shows the blanket of its year, without the basket or the dog', () => {
    render(<NookPage books={[...THREE, { ...fin(4, '2027-04-01'), id: 'now', status: 'reading', finished: undefined }]} now={new Date(2028, 0, 10, 10)} />)
    expect(screen.getByText('🛏️ 2027 blanket · 3 squares')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Your 2027 corner.*Show it large/ }))
    expect(screen.getByRole('button', { name: 'Your 2027 blanket, 3 squares. Open it big' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /wool basket/ })).toBeNull()
  })

  it('her dog is on the bed, but not while her earned Sleeping dog lies by the chair, and its spot says so', () => {
    lent('nook-blanket-year')
    const year = render(<NookPage books={[]} now={MAY} />)
    expect(screen.getByRole('button', { name: 'Your 2027 blanket, 43 squares. Luna lies on it. Open it big' })).toBeTruthy()
    expect(onBed(year.container)).toBeTruthy()
    year.unmount()
    lent('nook-blanket-dog')
    const { container } = render(<NookPage books={[]} now={MAY} />)
    expect(screen.getByRole('button', { name: 'Your 2027 blanket, 43 squares. Open it big' })).toBeTruthy()
    expect(onBed(container)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /^Floor by the chair: sleeping dog/i }))
    expect(screen.getByText("While your dog sleeps here, she isn't on the daybed.")).toBeTruthy()
    lent(undefined)
  })
})
