import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { useSwipePages } from './useSwipePages'

let phone = true
let reduce = false
beforeEach(() => {
  phone = true
  reduce = false
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduced-motion') ? reduce : phone }))
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  delete document.documentElement.dataset.swiped
})

function Probe({ view, onSwipe, enabled = true }: { view: string; onSwipe: (to: string) => void; enabled?: boolean }) {
  useSwipePages(view, onSwipe, enabled)
  return (
    <main>
      <p id="text">Some text</p>
      <canvas id="shelf" />
      <input id="slider" type="range" />
    </main>
  )
}

/** A one-finger touch event, as a phone sends it. */
function touch(type: string, target: Element, x: number, y: number, fingers = 1) {
  const e = new Event(type, { bubbles: true })
  const t = { clientX: x, clientY: y, target }
  Object.defineProperty(e, 'touches', { value: type === 'touchend' ? [] : Array.from({ length: fingers }, () => t) })
  Object.defineProperty(e, 'changedTouches', { value: [t] })
  target.dispatchEvent(e)
}

function swipe(target: Element, from: [number, number], to: [number, number], fingers = 1) {
  touch('touchstart', target, ...from, fingers)
  touch('touchmove', target, ...to, fingers)
  touch('touchend', target, ...to)
}

const el = (id: string) => document.getElementById(id)!

describe('swiping between Dashboard, Shelf and Darts on a phone (Hanna, 3 Dec 2026)', () => {
  it('a swipe to the left goes on to the next page, to the right back', () => {
    const onSwipe = vi.fn()
    const { rerender } = render(<Probe view="dashboard" onSwipe={onSwipe} />)
    swipe(el('text'), [300, 200], [150, 210])
    expect(onSwipe).toHaveBeenLastCalledWith('shelf')
    rerender(<Probe view="darts" onSwipe={onSwipe} />)
    swipe(el('text'), [100, 200], [260, 190])
    expect(onSwipe).toHaveBeenLastCalledWith('shelf')
    expect(onSwipe).toHaveBeenCalledTimes(2)
  })

  it('does nothing on other pages, on a computer, while switched off, or for a scroll', () => {
    const onSwipe = vi.fn()
    const { rerender } = render(<Probe view="calendar" onSwipe={onSwipe} />)
    swipe(el('text'), [300, 200], [150, 200])
    rerender(<Probe view="dashboard" onSwipe={onSwipe} enabled={false} />)
    swipe(el('text'), [300, 200], [150, 200])
    rerender(<Probe view="dashboard" onSwipe={onSwipe} />)
    // mostly up and down: a scroll
    swipe(el('text'), [300, 400], [220, 150])
    phone = false
    swipe(el('text'), [300, 200], [150, 200])
    expect(onSwipe).not.toHaveBeenCalled()
  })

  it('leaves a slider, a pinch and the 3D shelf alone, except from the edge of the screen', () => {
    const onSwipe = vi.fn()
    render(<Probe view="shelf" onSwipe={onSwipe} />)
    swipe(el('slider'), [300, 200], [150, 200])
    swipe(el('text'), [300, 200], [150, 200], 2)
    swipe(el('shelf'), [300, 200], [150, 200])
    expect(onSwipe).not.toHaveBeenCalled()
    swipe(el('shelf'), [window.innerWidth - 5, 200], [window.innerWidth - 160, 200])
    expect(onSwipe).toHaveBeenCalledWith('darts')
  })

  it('not while a sheet is open', () => {
    const onSwipe = vi.fn()
    render(<Probe view="dashboard" onSwipe={onSwipe} />)
    const sheet = document.createElement('div')
    sheet.setAttribute('aria-modal', 'true')
    document.body.append(sheet)
    swipe(el('text'), [300, 200], [150, 200])
    sheet.remove()
    expect(onSwipe).not.toHaveBeenCalled()
  })

  it('fades the page in, but not when she asked for less motion', () => {
    const onSwipe = vi.fn()
    render(<Probe view="dashboard" onSwipe={onSwipe} />)
    swipe(el('text'), [300, 200], [150, 200])
    expect(document.documentElement.dataset.swiped).toBe('left')
    delete document.documentElement.dataset.swiped
    reduce = true
    swipe(el('text'), [300, 200], [150, 200])
    expect(document.documentElement.dataset.swiped).toBeUndefined()
    expect(onSwipe).toHaveBeenCalledTimes(2)
  })
})
