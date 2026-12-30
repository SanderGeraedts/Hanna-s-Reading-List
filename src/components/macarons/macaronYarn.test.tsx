import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { MacaronJob } from '#/lib/macaron/paintMacaron'
import type { Book } from '#/lib/library'
import { macaronDemoBooks } from '#/lib/macaronDemo'
import { MacaronsPage } from './MacaronsPage'

/** The macarons’ yarn (T-0303): plain ones at once, a whole year of yarn over them, and the large one in the label. */

const painter = vi.hoisted(() => ({ macaron: vi.fn(), close: vi.fn() }))
vi.mock('#/lib/blanket/painter', () => ({ borrowPainter: () => painter }))

const fin = (id: string, day: string, extra: Partial<Book> = {}): Book => ({ id, title: id, authors: [], color: '#4f7cac', status: 'read', addedAt: 1, editedAt: 1, pages: 250, finished: [day], ...extra })
const BOOKS = [fin('Circe', '2026-06-02'), fin('Long', '2026-07-02', { pages: 700, rating: 5 }), fin('Night', '2026-08-08', { sleepRead: true }), fin('Klara', '2024-03-03')]
const NOW = new Date(2026, 11, 25, 12)

type Turn = { job: MacaronJob; done: (p: ImageData) => void; fail: (e: Error) => void }
let asked: Turn[]
let put: ReturnType<typeof vi.fn>
const answer = async (turns = asked) => act(async () => turns.forEach((t) => t.done({ width: t.job.px, height: t.job.px } as ImageData)))

beforeEach(() => {
  asked = []
  put = vi.fn()
  painter.close.mockClear()
  painter.macaron.mockImplementation((job: Turn['job']) => new Promise<ImageData>((done, fail) => asked.push({ job, done, fail })))
  vi.stubGlobal('createImageBitmap', () => {})
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, right: 340, bottom: 400, width: 340, height: 400 } as DOMRect)
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(((kind: string) => (kind === '2d' ? { putImageData: put } : null)) as never)
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const stage = (c: HTMLElement) => c.querySelector<HTMLElement>('.macaron-stage')!
const plain = (c: HTMLElement) => stage(c).querySelectorAll('.macaron-plain').length
const yarn = (c: HTMLElement) => stage(c).querySelectorAll('.macaron-yarn canvas').length

describe('the stand', () => {
  it('shows plain macarons at once, then all the yarn together, then only the yarn', async () => {
    const { container } = render(<MacaronsPage books={BOOKS} now={NOW} />)
    expect([plain(container), yarn(container)]).toEqual([3, 0])
    await waitFor(() => expect(asked).toHaveLength(3))
    // as wide as they are shown, in device px, each with its own face
    expect(asked.map(({ job }) => [job.model, job.px, job.face.eyes, job.face.glasses])).toEqual([['stand', 34, 'open', false], ['stand', 48, 'happy', true], ['stand', 34, 'closed', false]])
    await answer(asked.slice(0, 2))
    expect(yarn(container)).toBe(0)
    await answer(asked.slice(2))
    await waitFor(() => expect(yarn(container)).toBe(3))
    expect(plain(container)).toBe(3)
    expect(stage(container).querySelectorAll('.is-new')).toHaveLength(3)
    await waitFor(() => expect(plain(container)).toBe(0))
    expect(stage(container).querySelectorAll('.is-new')).toHaveLength(0)
  })

  it('every macaron goes as bare spots into an ordinary see-through canvas: one stood on a black square on an iPhone (T-0311)', async () => {
    const { container } = render(<MacaronsPage books={BOOKS} now={NOW} />)
    await waitFor(() => expect(asked).toHaveLength(3))
    await answer()
    await waitFor(() => expect(yarn(container)).toBe(3))
    expect(put.mock.calls.map(([spots, x, y]) => [spots.width, x, y])).toEqual(asked.map((a) => [a.job.px, 0, 0]))
    // an opaque canvas would show black where nothing is painted
    for (const [kind, how] of vi.mocked(HTMLCanvasElement.prototype.getContext).mock.calls as unknown as [string, unknown][]) expect([kind, how]).toEqual(['2d', undefined])
  })

  it('another year is plain first; going back shows its yarn at once', async () => {
    const { container } = render(<MacaronsPage books={BOOKS} now={NOW} />)
    await waitFor(() => expect(asked).toHaveLength(3))
    await answer()
    await waitFor(() => expect(plain(container)).toBe(0))
    fireEvent.click(screen.getByRole('button', { name: 'Earlier year: 2024' }))
    expect([plain(container), yarn(container)]).toEqual([1, 0])
    await waitFor(() => expect(asked).toHaveLength(4))
    fireEvent.click(screen.getByRole('button', { name: 'Later year: 2026' }))
    expect([plain(container), yarn(container)]).toEqual([0, 3])
    // the yarn of the year she left comes late: nothing changes
    await answer(asked.slice(3))
    expect([plain(container), yarn(container)]).toEqual([0, 3])
  })

  it('keeps the plain ones, without a word, when one can’t come, and tries again at the next year', async () => {
    const { container } = render(<MacaronsPage books={BOOKS} now={NOW} />)
    const before = container.textContent
    await waitFor(() => expect(asked).toHaveLength(3))
    await answer(asked.slice(0, 2))
    await act(async () => asked[2].fail(new Error('macaron-stand-light: offline')))
    expect([plain(container), yarn(container)]).toEqual([3, 0])
    expect(container.textContent).toBe(before)
    fireEvent.click(screen.getByRole('button', { name: 'Earlier year: 2024' }))
    fireEvent.click(screen.getByRole('button', { name: 'Later year: 2026' }))
    await waitFor(() => expect(asked.length).toBeGreaterThanOrEqual(6))
  })

  it('is not painted again when something else of her books changed, and gives the painter back', async () => {
    const { rerender, unmount } = render(<MacaronsPage books={BOOKS} now={NOW} />)
    await waitFor(() => expect(asked).toHaveLength(3))
    await answer()
    rerender(<MacaronsPage books={structuredClone(BOOKS)} now={NOW} />)
    await new Promise((r) => setTimeout(r, 60))
    expect(asked).toHaveLength(3)
    expect(painter.close).not.toHaveBeenCalled()
    unmount()
    expect(painter.close).toHaveBeenCalledTimes(1)
  })

  it('with 100 books stays under its number of elements, plain and in yarn, and paints only what is seen', async () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(366)
    const { container } = render(<MacaronsPage books={macaronDemoBooks('macarons-100', 2026)} now={NOW} />)
    const count = (what: string) => container.querySelectorAll(`.macaron-page ${what}`).length
    // twenty on the stand; July has fifteen and May ten, of which nine are seen
    expect([plain(container), count('.mbox .macaron-plain')]).toEqual([20, 73])
    expect(count('*')).toBeLessThanOrEqual(1000)
    await waitFor(() => expect(asked).toHaveLength(93))
    // smaller in a box than on the stand
    expect(Math.max(...asked.slice(20).map(({ job }) => job.px))).toBeLessThan(Math.max(...asked.slice(0, 20).map(({ job }) => job.px)))
    await answer()
    await waitFor(() => expect(count('.macaron-plain')).toBe(0), { timeout: 3000 })
    expect([yarn(container), count('.mbox .macaron-yarn canvas')]).toEqual([20, 73])
    expect(count('*')).toBeLessThanOrEqual(1000)
  })

  it('an opened box is never half in yarn, however full the store is; and a phone held sideways stays within 8 MB', async () => {
    vi.stubGlobal('devicePixelRatio', 3)
    const inTray = (what: string) => document.querySelectorAll(`.mbox-tray ${what}`).length
    const bytes = () => asked.reduce((n, { job }) => n + job.px * job.px * 4, 0)
    const open = async (books: Book[], stage: number, table: number) => {
      vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, right: stage, bottom: 400, width: stage, height: 400 } as DOMRect)
      vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(table)
      render(<MacaronsPage books={books} now={NOW} />)
      await waitFor(() => expect(asked).toHaveLength(93))
      await answer()
      fireEvent.click(screen.getByRole('button', { name: 'July: a box with 15 macarons' }))
      await waitFor(() => expect(asked).toHaveLength(108))
      await answer(asked.slice(93))
      await waitFor(() => expect([inTray('.macaron-plain'), inTray('canvas')]).toEqual([0, 15]))
    }
    const books = macaronDemoBooks('macarons-100', 2026)
    await open(books, 520, 796)
    expect(bytes()).toBeLessThan(8 * 1024 * 1024)
    cleanup()
    asked = []
    // a hundred of the largest on a large sharp screen: more than the store may hold
    await open(books.map((b) => ({ ...b, pages: 700 })), 520, 1200)
    expect(bytes()).toBeGreaterThan(8 * 1024 * 1024)
  })

  it('an opened box is painted in its own size, all of it, and is there at once the second time', async () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(366)
    render(<MacaronsPage books={macaronDemoBooks('macarons-100', 2026)} now={NOW} />)
    await waitFor(() => expect(asked).toHaveLength(93))
    await answer()
    const inTray = (what: string) => document.querySelectorAll(`.mbox-tray ${what}`).length
    fireEvent.click(screen.getByRole('button', { name: 'July: a box with 15 macarons' }))
    expect(inTray('.macaron-plain')).toBe(15)
    await waitFor(() => expect(asked).toHaveLength(108))
    expect(new Set(asked.slice(93).map(({ job }) => job.px))).toEqual(new Set([46, 52, 58, 64]))
    await answer(asked.slice(93))
    await waitFor(() => expect([inTray('.macaron-plain'), inTray('canvas')]).toEqual([0, 15]))
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    fireEvent.click(screen.getByRole('button', { name: 'July: a box with 15 macarons' }))
    expect([inTray('.macaron-plain'), inTray('canvas')]).toEqual([0, 15])
    expect(asked).toHaveLength(108)
  })

  it('goes on painting an opened box when her books are made anew meanwhile (T-0311)', async () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(366)
    const books = () => macaronDemoBooks('macarons-100', 2026)
    const { rerender } = render(<MacaronsPage books={books()} now={NOW} />)
    await waitFor(() => expect(asked).toHaveLength(93))
    fireEvent.click(screen.getByRole('button', { name: 'July: a box with 15 macarons' }))
    await waitFor(() => expect(asked).toHaveLength(108))
    rerender(<MacaronsPage books={books()} now={NOW} />)
    await answer()
    await waitFor(() => expect(document.querySelectorAll('.mbox-tray canvas')).toHaveLength(15))
    expect(asked).toHaveLength(108)
  })
})

describe('the label', () => {
  const portrait = () => document.querySelector<HTMLElement>('.macaron-portrait')

  it('has the same macaron on top, large: plain until its own yarn is there, and hidden from a screen reader', async () => {
    render(<MacaronsPage books={BOOKS} now={NOW} />)
    await waitFor(() => expect(asked).toHaveLength(3))
    expect(asked.every(({ job }) => job.model === 'stand')).toBe(true)
    await answer()
    fireEvent.click(screen.getByRole('button', { name: 'Night' }))
    expect(portrait()!.getAttribute('aria-hidden')).toBe('true')
    expect(portrait()!.parentElement!.firstElementChild).toBe(portrait())
    expect(portrait()!.querySelector('.macaron-plain')).toBeTruthy()
    await waitFor(() => expect(asked).toHaveLength(4))
    const { model, px, face, colours } = asked[3].job
    expect([model, px]).toEqual(['card', window.innerWidth >= 640 ? 120 : 144])
    expect({ face, colours }).toEqual({ face: asked[2].job.face, colours: asked[2].job.colours })
    await answer(asked.slice(3))
    await waitFor(() => expect(portrait()!.querySelector('canvas')).toBeTruthy())
    await waitFor(() => expect(portrait()!.querySelector('.macaron-plain')).toBeNull())
  })

  it('is left out on a phone held sideways, and its artwork isn’t fetched', async () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('max-height'), addEventListener() {}, removeEventListener() {} }))
    render(<MacaronsPage books={BOOKS} now={NOW} />)
    await waitFor(() => expect(asked).toHaveLength(3))
    fireEvent.click(screen.getByRole('button', { name: 'Circe' }))
    expect(portrait()).toBeNull()
    expect(screen.getByRole('button', { name: 'Open book' })).toBeTruthy()
    await new Promise((r) => setTimeout(r, 60))
    expect(asked).toHaveLength(3)
  })
})
