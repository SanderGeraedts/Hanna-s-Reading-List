import { act, cleanup, render } from '@testing-library/react'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PACK_SHAPES } from '#/lib/gameArt/names'
import { FILLER } from '#/lib/packing'
import type { FillerKind, Piece } from '#/lib/packing'
import { CHAINS } from '#/lib/walledGarden'

/** The walled garden's things and what goes in the box, as pictures of round 3D toys (T-0280, D-0172). */

class SlowImage {
  static all: SlowImage[] = []
  onload: (() => void) | null = null
  onerror: (() => void) | null = null
  naturalWidth = 8
  naturalHeight = 8
  src = ''
  constructor() {
    SlowImage.all.push(this)
  }
}
const asked = () => SlowImage.all.map((i) => i.src.replace(/^\/games\/|\.webp.*$/g, ''))
const comes = (which: (src: string) => boolean = () => true) => act(() => SlowImage.all.filter((i) => which(i.src)).forEach((i) => i.onload?.()))

// what is in is remembered for the whole visit: every test starts a visit of its own
let art: typeof import('./GardenArt')
let packing: typeof import('./PackingGame')
beforeEach(async () => {
  vi.resetModules()
  SlowImage.all = []
  vi.stubGlobal('Image', SlowImage)
  art = await import('./GardenArt')
  packing = await import('./PackingGame')
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const toy = (root: Element) => root.querySelector('[data-toy]')?.getAttribute('data-toy')
const drawn = (root: Element) => root.querySelectorAll('[data-toy] :is(rect:not(.wg-grab), path, circle, ellipse)').length
const Garden = ({ codes }: { codes: string[] }) => (
  <svg>
    {codes.map((c, i) => (
      <art.GardenThing key={i} code={c} />
    ))}
  </svg>
)
const filler = (kind: FillerKind, w: number, h: number, more: Partial<Piece> = {}): Piece => ({ id: kind, kind, ...FILLER[kind], w, h, ...more })
const Pack = ({ piece, w = piece.w, h = piece.h }: { piece: Piece; w?: number; h?: number }) => (
  <svg>
    <packing.PieceArt piece={piece} w={w} h={h} />
  </svg>
)

describe('the walled garden’s things', () => {
  it('all 21 are drawn plainly first, and are pictures once those are in', () => {
    const codes = CHAINS.flatMap((c) => c.levels.map((_, i) => `${c.id}${i}`))
    expect(codes).toHaveLength(21)
    const { container } = render(<Garden codes={codes} />)
    const things = [...container.querySelectorAll('[data-toy]')]
    expect(things).toHaveLength(21)
    for (const t of things) {
      expect(t.getAttribute('data-toy')).toBe('plain')
      expect(t.querySelectorAll('path, circle, ellipse, rect').length).toBeGreaterThan(0)
    }
    // no felt and no stitches in the plain ones either
    expect(container.querySelector('[filter], [stroke-dasharray]')).toBeNull()
    expect(new Set(asked()).size).toBe(21)
    comes()
    expect(things.map((t) => t.getAttribute('data-toy'))).toEqual(codes.map(() => 'picture'))
    expect(drawn(container)).toBe(0)
  })

  it('are there after another page and back, and when the board is empty first and fills later', () => {
    const first = render(<Garden codes={[]} />)
    first.rerender(<Garden codes={['f0', 't0']} />)
    comes()
    expect(first.container.querySelectorAll('[data-toy=picture]')).toHaveLength(2)
    first.unmount()
    const back = render(<Garden codes={['f0', 't0']} />)
    // at once, and nothing is fetched again
    expect(back.container.querySelectorAll('[data-toy=picture]')).toHaveLength(2)
    expect(asked()).toEqual(['walled-f0', 'walled-t0'])
  })

  it('a picture that came while the page was away is there when she comes back', () => {
    const first = render(<Garden codes={['e2']} />)
    first.unmount()
    comes()
    expect(toy(render(<Garden codes={['e2']} />).container)).toBe('picture')
  })

  it('without a signal the plain drawing stays, and the picture comes once there is one', () => {
    const { container } = render(<Garden codes={['b1']} />)
    act(() => SlowImage.all[0].onerror?.())
    expect(toy(container)).toBe('plain')
    expect(drawn(container)).toBeGreaterThan(0)
    act(() => void window.dispatchEvent(new Event('online')))
    expect(asked()).toEqual(['walled-b1', 'walled-b1'])
    comes()
    expect(toy(container)).toBe('picture')
  })

  it('in the garden a thing stands with its feet on its spot, and has a button of at least 44 px on a phone', () => {
    const { container } = render(
      <svg>
        <art.GardenThing code="e2" view="tall" />
      </svg>,
    )
    comes()
    const [img, grab] = [container.querySelector('image')!, container.querySelector('.wg-grab')!]
    const of = (el: Element, k: string) => Number(el.getAttribute(k))
    expect(of(img, 'x')).toBeCloseTo(-of(img, 'width') / 2)
    expect(of(img, 'y')).toBeLessThan(0)
    expect(of(img, 'y') + of(img, 'height')).toBeGreaterThan(0)
    // the phone's picture is 7.2 units of 40 wide, on 366 px
    for (const k of ['width', 'height']) expect((of(grab, k) * 366) / 288).toBeGreaterThanOrEqual(44)
  })

  it('draws nothing for a code it doesn’t know', () => {
    expect(render(<Garden codes={['zz', 'constructor']} />).container.querySelector('[data-toy]')).toBeNull()
    expect(asked()).toEqual([])
  })
})

describe('the garden behind its wall', () => {
  it('is drawn plainly, in the same places, until its one picture is in; a phone gets its own', () => {
    for (const view of ['wide', 'tall'] as const) {
      SlowImage.all = []
      const { container } = render(
        <svg>
          <art.AreaBackdrop area="w" view={view} />
        </svg>,
      )
      const ground = () => container.querySelector('.wg-ground')!.getAttribute('data-ground')
      expect(ground()).toBe('plain')
      expect(container.querySelector('[filter], [stroke-dasharray]')).toBeNull()
      act(() => SlowImage.all[0].onerror?.())
      expect(ground()).toBe('plain')
      act(() => void window.dispatchEvent(new Event('online')))
      comes()
      expect(ground()).toBe('picture')
      expect(new Set(asked())).toEqual(new Set([`walled-garden-${view}`]))
      cleanup()
    }
  })
})

describe('the things to pack', () => {
  it('each kind has its own picture for every way it lies, and a plain drawing until then', () => {
    for (const kind of Object.keys(PACK_SHAPES) as FillerKind[])
      for (const [w, h] of PACK_SHAPES[kind]) {
        SlowImage.all = []
        const { container } = render(<Pack piece={filler(kind, w, h)} />)
        expect(toy(container), kind).toBe('plain')
        expect(drawn(container), kind).toBeGreaterThan(0)
        expect(asked()).toEqual([`pack-${kind}-${w}x${h}`])
        comes()
        const img = container.querySelector('image')!
        expect([img.getAttribute('width'), img.getAttribute('height')], kind).toEqual([`${w * 24}`, `${h * 24}`])
        cleanup()
      }
  })

  it('keeps the fragile glass and "this way up" on top, with a picture and without', () => {
    const { container } = render(<Pack piece={filler('globe', 1, 2, { fragile: true, upright: true })} />)
    const signs = () => [...container.querySelectorAll('.pk-fragile, .pk-upright')]
    for (const go of [() => {}, comes]) {
      go()
      expect(signs()).toHaveLength(2)
      for (const s of signs()) {
        expect(s.closest('[data-toy]')).toBeNull()
        expect(container.querySelector('[data-toy]')!.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      }
    }
    expect(toy(container)).toBe('picture')
    // a mug is neither
    expect(render(<Pack piece={filler('mug', 2, 2)} />).container.querySelector('.pk-fragile, .pk-upright')).toBeNull()
  })

  const book: Piece = { id: 'b', kind: 'book', label: 'A', colour: '#102030', accent: '#d04050', w: 4, h: 2 }

  it('a book is painted once in its colours, and turned it is a picture of its own', () => {
    const paint = vi.fn(() => 'data:image/png;base64,painted')
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage: () => {},
      getImageData: (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      putImageData: () => {},
    } as unknown as CanvasRenderingContext2D)
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation(paint)
    const { container, rerender } = render(<Pack piece={book} />)
    expect(toy(container)).toBe('plain')
    comes()
    expect(container.querySelector('image')!.getAttribute('href')).toContain('painted')
    rerender(<Pack piece={{ ...book }} />)
    expect(paint).toHaveBeenCalledTimes(1)
    rerender(<Pack piece={book} w={2} h={4} />)
    comes()
    expect(paint).toHaveBeenCalledTimes(2)
    expect(asked()).toEqual(['pack-book-4x2', 'pack-book-2x4'])
  })

  it('a browser that can’t paint keeps the plain book in its own colour', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    const { container } = render(<Pack piece={book} />)
    comes()
    expect(toy(container)).toBe('plain')
    expect(container.querySelector('rect[fill="#102030"]')).not.toBeNull()
  })
})

describe('the first load', () => {
  it('only the two games themselves reach the pictures', () => {
    const src = join(process.cwd(), 'src')
    const users = (readdirSync(src, { recursive: true }) as string[])
      .map((f) => f.replace(/\\/g, '/'))
      .filter((f) => /\.tsx?$/.test(f) && !f.includes('.test.') && !f.startsWith('lib/gameArt/') && readFileSync(join(src, f), 'utf8').includes('/gameArt/'))
    expect(users.sort()).toEqual(['components/games/GardenAreas.tsx', 'components/games/GardenArt.tsx', 'components/games/GardenGame.tsx', 'components/games/PackingGame.tsx'])
  })
})
