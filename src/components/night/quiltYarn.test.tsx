import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import type { Job, Painted } from '#/lib/blanket/painter'
import type { Quilt, QuiltSquare } from '#/lib/night/quilt'
import { NIGHT_QUILT_PREVIEWS, nightQuiltDemo, nightQuiltPreview } from '#/lib/nightQuiltDemo'
import { NightPage } from './NightPage'
import { QuiltPicture, monthWords } from './QuiltPicture'

/** The crocheted sheep quilt (T-0302) on the page: its plain self until the yarn is painted, its months under it. */

const painter = vi.hoisted(() => ({ paint: vi.fn(), close: vi.fn() }))
vi.mock('#/lib/blanket/painter', () => ({ borrowPainter: () => painter }))

const square = (month: string, label: string, kinds: string): QuiltSquare => ({
  month,
  label,
  sheep: [...kinds].map((k, i) => ({ day: `${month}-${String(i + 1).padStart(2, '0')}`, kind: k === 'l' ? ('lilac' as const) : ('white' as const) })),
})
const quilt = (year: number, ...squares: QuiltSquare[]): Quilt => ({ year, squares, sheep: squares.reduce((n, s) => n + s.sheep.length, 0) })
const A = quilt(2026, square('2026-01', 'Jan', 'wwlw'), square('2026-02', 'Feb', 'w'), square('2026-03', 'Mar', ''))
const B = quilt(2025, square('2025-01', 'Jan', 'll'))

type Turn = { job: Job & { do: 'quilt' }; done: (p: Painted) => void; fail: (e: Error) => void }
let asked: Turn[]
const bitmap = () => ({ width: 960, height: 260, close: vi.fn() }) as unknown as ImageBitmap
const painted = (): Painted => ({ bitmap: bitmap(), x: -7, y: -7, side: 231, rim: 7 })

beforeEach(() => {
  asked = []
  painter.close.mockClear()
  painter.paint.mockImplementation((job: Turn['job']) => new Promise<Painted>((done, fail) => asked.push({ job, done, fail })))
  vi.stubGlobal('createImageBitmap', () => {})
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(328)
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ transferFromImageBitmap() {} } as never)
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const plain = (c: HTMLElement) => c.querySelector('.night-quilt-plain')
const yarn = (c: HTMLElement) => c.querySelector('.quilt-flat.there')

describe('the quilt in the album and the card', () => {
  it('is one picture with its name, and then its months as a list, for the eye and for a screen reader', () => {
    render(<QuiltPicture quilt={A} label="The 2026 quilt, 2026 · 3 squares · 5 sheep" />)
    expect(screen.getByRole('img', { name: 'The 2026 quilt, 2026 · 3 squares · 5 sheep' })).toBeTruthy()
    const months = screen.getAllByRole('listitem')
    expect(months.map((m) => m.querySelector('[aria-hidden]')?.textContent)).toEqual(['Jan · 4', 'Feb · 1', 'Mar · 0'])
    expect(months.map((m) => m.querySelector('.visually-hidden')?.textContent)).toEqual(['January, 4 sheep, 1 rare', 'February, 1 sheep', 'March, no sheep'])
    expect(monthWords(square('2026-12', 'Dec', 'l'))).toBe('December, 1 sheep, 1 rare')
  })

  it('shows the plain quilt at once, then the yarn over it, then only the yarn', async () => {
    const { container } = render(<QuiltPicture quilt={A} label="q" />)
    expect(plain(container)).toBeTruthy()
    expect(yarn(container)).toBeNull()
    await waitFor(() => expect(asked).toHaveLength(1))
    // 77 px a square at 390 (design §5), and exactly her sheep
    expect(asked[0].job.px).toBe(77 * Math.min(3, window.devicePixelRatio || 1))
    expect(asked[0].job.squares.map((s) => s.sheep.map((x) => x.kind))).toEqual(A.squares.map((s) => s.sheep.map((x) => x.kind)))
    await act(async () => asked[0].done(painted()))
    expect(yarn(container)).toBeTruthy()
    expect(plain(container)).toBeTruthy()
    await waitFor(() => expect(plain(container)).toBeNull())
    expect(container.querySelectorAll('.quilt-grass *').length).toBeLessThanOrEqual(15)
    // the painter is given back
    expect(painter.close).toHaveBeenCalledTimes(1)
  })

  it('keeps the plain quilt, without a word, when the yarn can’t come, and tries again at the next visit', async () => {
    const { container, unmount } = render(<QuiltPicture quilt={A} label="q" />)
    const before = container.textContent
    await waitFor(() => expect(asked).toHaveLength(1))
    await act(async () => asked[0].fail(new Error('night-light: offline')))
    expect(plain(container)).toBeTruthy()
    expect(yarn(container)).toBeNull()
    expect(container.textContent).toBe(before)
    unmount()
    render(<QuiltPicture quilt={A} label="q" />)
    await waitFor(() => expect(asked).toHaveLength(2))
  })

  it('never shows the yarn of one quilt with the sheep of another', async () => {
    const { container, rerender } = render(<QuiltPicture quilt={A} label="q" />)
    await waitFor(() => expect(asked).toHaveLength(1))
    rerender(<QuiltPicture quilt={B} label="q" />)
    // the first one's yarn comes late
    const late = painted()
    await act(async () => asked[0].done(late))
    expect(yarn(container)).toBeNull()
    expect(late.bitmap.close).toHaveBeenCalled()
    await waitFor(() => expect(asked).toHaveLength(2))
    await act(async () => asked[1].done(painted()))
    expect(yarn(container)).toBeTruthy()
    // back to the first: plain at once
    rerender(<QuiltPicture quilt={A} label="q" />)
    expect(yarn(container)).toBeNull()
    expect(plain(container)).toBeTruthy()
  })

  it('is not painted again when only her books changed', async () => {
    const { rerender } = render(<QuiltPicture quilt={A} label="q" />)
    await waitFor(() => expect(asked).toHaveLength(1))
    await act(async () => asked[0].done(painted()))
    rerender(<QuiltPicture quilt={structuredClone(A)} label="q" />)
    await new Promise((r) => setTimeout(r, 60))
    expect(asked).toHaveLength(1)
  })
})

describe('the quilt on the grass', () => {
  const page = (books = nightQuiltDemo('night-quilt')!.books) => render(<NightPage books={books} today="2027-12-30" />)
  const live = (c: HTMLElement) => c.querySelector('.night-stage-wrap .night-quilt-on-grass')!
  const copy = (c: HTMLElement) => c.querySelector('.night-share-scene .night-quilt-on-grass')!

  beforeEach(() => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ width: 1152, height: 800 } as DOMRect)
    vi.stubGlobal(
      'Image',
      class {
        src = ''
        decode = () => Promise.resolve()
      },
    )
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:yarn')
    vi.spyOn(URL, 'revokeObjectURL').mockReturnValue()
  })

  it('is plain at first and one picture once its yarn is there, over its shadow; the share copy stays small', async () => {
    const { container } = page()
    expect(plain(live(container) as HTMLElement)).toBeTruthy()
    expect(live(container).querySelector('image')).toBeNull()
    expect(live(container).querySelectorAll('*').length).toBeLessThanOrEqual(150)
    await waitFor(() => expect(asked).toHaveLength(1))
    // eleven months, a breath of moonlight, and a file: a drawing can't hold anything else
    expect(asked[0].job).toMatchObject({ do: 'quilt', onGrass: true, file: true })
    expect(asked[0].job.squares).toHaveLength(11)
    await act(async () => asked[0].done({ ...painted(), file: new Blob(['x']) }))
    await waitFor(() => expect(live(container).querySelector('image')?.getAttribute('href')).toBe('blob:yarn'))
    await waitFor(() => expect(plain(live(container) as HTMLElement)).toBeNull())
    for (const el of [live(container), copy(container)]) expect(el.querySelectorAll('*').length).toBeLessThanOrEqual(15)
    expect(live(container).lastElementChild?.tagName.toLowerCase()).toBe('image')
  })

  it('stays plain when the artwork can’t come', async () => {
    const { container } = page()
    await waitFor(() => expect(asked).toHaveLength(1))
    await act(async () => asked[0].fail(new Error('night-light: 404')))
    expect(plain(live(container) as HTMLElement)).toBeTruthy()
    expect(live(container).querySelector('image')).toBeNull()
  })
})

describe('the previews', () => {
  it('lend made-up nights, only when asked for', () => {
    expect(nightQuiltPreview()).toBeNull()
    expect(nightQuiltDemo(null)).toBeNull()
    for (const p of NIGHT_QUILT_PREVIEWS) expect(nightQuiltDemo(p)!.books.length).toBeGreaterThan(0)
    const kinds = nightQuiltDemo('night-quilt-kinds')!.quilt!
    expect(kinds.squares).toHaveLength(12)
    for (const s of kinds.squares) expect(new Set(s.sheep.map((x) => x.kind)).size).toBe(6)
  })
})
