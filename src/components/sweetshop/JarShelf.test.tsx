import { readFileSync } from 'node:fs'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'

/** The Sweet shop's jars as pictures (T-0279, D-0169): plain first, painted when the pictures come, plain when they don't. */

const NOW = new Date(2026, 11, 25, 12)
const fin = (id: string, day: string, extra: Partial<Book> = {}): Book => ({ id, title: id, authors: [], color: '#4f7cac', status: 'read', addedAt: 1, editedAt: 1, pages: 250, finished: [day], ...extra })
const BOOKS = [fin('Circe', '2026-06-02'), fin('Piranesi', '2026-02-01', { color: '#b5838d', pages: 700 }), fin('Sleepy Seas', '2026-08-08', { sleepRead: true }), fin('Klara', '2024-03-03')]

let asked: { src: string; onload?: () => void; onerror?: () => void; naturalWidth: number; naturalHeight: number }[] = []
let put = 0
/** The canvases something was really painted in. */
let filled = new WeakSet<HTMLCanvasElement>()
const width = window.innerWidth
beforeEach(() => {
  vi.resetModules()
  asked = []
  put = 0
  filled = new WeakSet()
  vi.stubGlobal('Image', class {
    src = ''
    naturalWidth = 160
    naturalHeight = 480
    constructor() {
      asked.push(this)
    }
  })
  vi.stubGlobal('ImageData', class {
    data: Uint8ClampedArray
    constructor(public width: number, public height: number) {
      this.data = new Uint8ClampedArray(width * height * 4)
    }
  })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement) {
    const canvas = this
    return {
    drawImage() {},
    getImageData: (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    putImageData: () => {
      put++
      filled.add(canvas)
    },
  } as never
  } as never)
})
afterEach(() => {
  cleanup()
  window.innerWidth = width
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const files = () => asked.map((i) => i.src.replace(/^\/sweets\/|\?.*$/g, ''))
const answer = (how: 'onload' | 'onerror', which = /./) =>
  act(async () => {
    for (const i of asked.filter((x) => which.test(x.src))) i[how]?.()
    await new Promise((r) => setTimeout(r, 30))
  })
const shop = async (books = BOOKS) => {
  const { SweetShopPage } = await import('./SweetShopPage')
  return { SweetShopPage, ...render(<SweetShopPage books={books} now={NOW} />) }
}
const plain = () => document.querySelectorAll('.sweet-jar-plain').length
/** Jars that show a picture; a canvas nothing was painted in doesn't count. */
const pictures = () => [...document.querySelectorAll('.sweet-jar')].filter((j) => j.querySelector('img.sweet-jar-picture') || [...j.querySelectorAll('canvas')].some((c) => !c.closest('[hidden]') && filled.has(c))).length
/** Every jar shows something: its picture or its plain drawing. */
const allSeen = () => {
  const jars = [...document.querySelectorAll('.sweet-jar')]
  expect(plain() + pictures()).toBeGreaterThanOrEqual(jars.length)
  return jars.length
}

describe('the jars as pictures', () => {
  it('stand there plain, then painted; the day reads’ as canvases, the sleep read’s as it is, twinkling', async () => {
    const { container } = await shop()
    expect([plain(), pictures()]).toEqual([3, 0])
    await answer('onload')
    expect(pictures()).toBe(3)
    expect(put).toBe(2)
    expect(container.querySelector('.sweet-shop')!.className).toContain('is-painted')
    const sleepy = screen.getByRole('button', { name: 'Sleepy Seas' })
    expect(sleepy.querySelector('img.sweet-jar-picture')!.getAttribute('src')).toMatch(/^\/sweets\/sleep-M-\d\.webp\?v=/)
    expect(sleepy.querySelectorAll('.sweet-twinkle').length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: 'Circe' }).querySelector('.sweet-twinkle')).toBeNull()
    // the plain ones go once the pictures have come in
    await act(() => new Promise((r) => setTimeout(r, 260)))
    expect(plain()).toBe(0)
  })

  it('asks only for the pictures of the jars it shows', async () => {
    await shop()
    expect(files().filter((f) => /^(day|sleep)-/.test(f)).map((f) => f.replace(/-\d\.webp$/, '')).sort()).toEqual(['day-M', 'day-XL', 'sleep-M'])
    expect(files().filter((f) => f.startsWith('shadow-')).sort()).toEqual(['shadow-M.webp', 'shadow-XL.webp'])
  })

  it('a shelf far down asks for nothing and draws nothing until it comes near', async () => {
    const seen: ((e: { isIntersecting: boolean }[]) => void)[] = []
    vi.stubGlobal('IntersectionObserver', class {
      constructor(tell: (e: { isIntersecting: boolean }[]) => void) {
        seen.push(tell)
      }
      observe() {}
      disconnect() {}
    })
    window.innerWidth = 390
    const many = Array.from({ length: 100 }, (_, i) => fin(`b${i}`, `2026-01-${String((i % 28) + 1).padStart(2, '0')}`, { pages: i < 95 ? 250 : 700 }))
    await shop(many)
    expect(screen.getAllByRole('button').filter((b) => b.className.startsWith('sweet-jar'))).toHaveLength(100)
    const before = plain()
    expect(before).toBeGreaterThan(0)
    expect(before).toBeLessThan(60)
    act(() => seen.at(-1)!([{ isIntersecting: true }]))
    expect(plain()).toBe(before + 5)
  })

  describe('going there and back', () => {
    const year = (y: number, n: number) => Array.from({ length: n }, (_, i) => fin(`${y}-${i}`, `${y}-01-${String(i + 1).padStart(2, '0')}`, { pages: [120, 250, 400, 700][(i + y) % 4] }))
    const go = (to: RegExp) => fireEvent.click(screen.getByRole('button', { name: to }))

    it('another year and back: the jars of a shelf that was empty meanwhile are there', async () => {
      await shop([...year(2026, 25), ...year(2025, 3)])
      await answer('onload')
      expect(pictures()).toBe(25)
      for (let i = 0; i < 2; i++) {
        go(/Earlier year/)
        await answer('onload')
        expect([allSeen(), pictures()]).toEqual([3, 3])
        go(/Later year/)
        expect(allSeen()).toBe(25)
        await answer('onload')
        expect(pictures()).toBe(25)
      }
    })

    it('two full years, and back before the other one’s pictures are there', async () => {
      await shop([...year(2026, 9).map((b) => ({ ...b, pages: 120 })), ...year(2025, 9).map((b) => ({ ...b, pages: 700 }))])
      await answer('onload')
      expect(pictures()).toBe(9)
      go(/Earlier year/)
      expect([allSeen(), plain()]).toEqual([9, 9])
      go(/Later year/)
      expect([allSeen(), pictures()]).toEqual([9, 9])
      await answer('onload')
      expect(pictures()).toBe(9)
    })

    it('turning the phone and back', async () => {
      window.innerWidth = 390
      await shop(year(2026, 12))
      await answer('onload')
      expect(pictures()).toBe(12)
      for (const w of [844, 390, 844, 390]) {
        act(() => {
          window.innerWidth = w
          window.dispatchEvent(new Event('resize'))
        })
        expect(allSeen()).toBe(12)
        await answer('onload')
        expect(pictures()).toBe(12)
      }
    })
  })

  it('leaves out the middle bracket above the largest sleep read’s moon, which it would hide', async () => {
    const { container } = await shop(Array.from({ length: 27 }, (_, i) => fin(`b${i}`, `2026-01-${String(i + 1).padStart(2, '0')}`, { pages: 700, sleepRead: i === 13 })))
    expect([...container.querySelectorAll('.sweet-plank')].map((p) => p.className.includes('is-over-moon'))).toEqual([true, false, false])
  })

  it('the shop can’t be scrolled inside its own frame, by a focused jar low down', () => {
    expect(readFileSync('src/styles.css', 'utf8')).toMatch(/\n\.sweet-shop \{[^}]*overflow: clip;/)
  })

  it('stay plain when a picture doesn’t come, and can still be tapped', async () => {
    const { container } = await shop()
    await answer('onerror')
    expect([plain(), pictures()]).toEqual([3, 0])
    expect(container.querySelector('.sweet-shop')!.className).not.toContain('is-painted')
    fireEvent.click(screen.getByRole('button', { name: 'Circe' }))
    expect(screen.getByRole('dialog', { name: 'Circe' })).toBeTruthy()
  })

  it('a shelf changes as a whole: with one picture missing all its jars stay plain', async () => {
    await shop()
    await answer('onerror', /sleep-/)
    await answer('onload', /^(?!.*sleep-)/)
    expect([plain(), pictures()]).toEqual([3, 0])
  })

  it('is not painted again when her books are only made anew (T-0311), but is when a cover changes', async () => {
    const { SweetShopPage, rerender } = await shop()
    await answer('onload')
    expect(put).toBe(2)
    rerender(<SweetShopPage books={BOOKS.map((b) => ({ ...b }))} now={NOW} />)
    await answer('onload')
    expect(put).toBe(2)
    rerender(<SweetShopPage books={BOOKS.map((b) => (b.id === 'Circe' ? { ...b, color: '#6a994e' } : b))} now={NOW} />)
    await answer('onload')
    expect(put).toBeGreaterThan(2)
    expect(pictures()).toBe(3)
  })

  it('paints into an ordinary canvas from bare spots, never through an ImageBitmap (T-0311)', async () => {
    const bitmap = vi.fn()
    vi.stubGlobal('createImageBitmap', bitmap)
    await shop()
    await answer('onload')
    expect(pictures()).toBe(3)
    expect(bitmap).not.toHaveBeenCalled()
  })

  it.each([320, 360, 390, 639, 640, 768, 1024, 1280])('at %i px the jars stand free of each other', async (w) => {
    const { shopRoom } = await import('./SweetShopPage')
    const { per, unit } = shopRoom(w)
    // the page's edges (12 px on a phone, 24 px wide) and the shelf's own
    const room = w - (w < 640 ? 24 : 48) - 12 - 12 * unit
    expect(48 * unit).toBeLessThanOrEqual(room / per)
    if (w === 390) expect(unit).toBe(1.32)
    if (w === 1280) expect(unit).toBe(2)
  })
})
