import { describe, expect, it, vi } from 'vitest'
import { GLIDE_ARRIVED, GLIDE_CAP_MS, pickFromSearch, searchGlide } from './searchGlide'

/** T-0243: a pick in shelf search glides the shelf to the book, then it comes out as on a tap. */

function setup({ onCase = ['a', 'b'], reduced = false } = {}) {
  let t = 1000
  const open = vi.fn()
  const jump = vi.fn()
  const aimAt = vi.fn((id: string) => onCase.includes(id))
  const g = searchGlide({ aimAt, jump, open, reduced: () => reduced, now: () => t })
  return { g, open, jump, aimAt, wait: (ms: number) => (t += ms) }
}

describe('the glide after a search pick', () => {
  it('waits until the view has arrived, then takes the book out', () => {
    const { g, open, aimAt } = setup()
    expect(g.pick('a')).toBe(true)
    expect(aimAt).toHaveBeenCalledWith('a')
    g.frame(0.8)
    g.frame(0.2)
    expect(open).not.toHaveBeenCalled()
    g.frame(GLIDE_ARRIVED / 2)
    expect(open).toHaveBeenCalledExactlyOnceWith('a')
    g.frame(0)
    expect(open).toHaveBeenCalledOnce()
  })

  it('takes the book out after 900 ms at most, wherever the view is', () => {
    const { g, open, wait } = setup()
    g.pick('a')
    wait(GLIDE_CAP_MS - 1)
    g.frame(1)
    expect(open).not.toHaveBeenCalled()
    wait(1)
    g.frame(1)
    expect(open).toHaveBeenCalledWith('a')
  })

  it('takes it out at once when it is already in view', () => {
    const { g, open } = setup()
    g.pick('b')
    g.frame(0)
    expect(open).toHaveBeenCalledWith('b')
  })

  it('with reduced motion jumps there and takes it out at once', () => {
    const { g, open, jump } = setup({ reduced: true })
    expect(g.pick('a')).toBe(true)
    expect(jump).toHaveBeenCalledOnce()
    expect(open).toHaveBeenCalledWith('a')
    expect(g.pending()).toBeNull()
  })

  it('lets a newer pick during the glide win', () => {
    const { g, open } = setup()
    g.pick('a')
    g.pick('b')
    g.frame(0)
    expect(open).toHaveBeenCalledExactlyOnceWith('b')
  })

  it('does not glide to a book that is not on the bookcase in view', () => {
    const { g, open } = setup()
    expect(g.pick('elsewhere')).toBe(false)
    g.frame(0)
    expect(open).not.toHaveBeenCalled()
  })
})

describe('a waiting pick is dropped (tester send-back)', () => {
  it('never comes out after the shelf stopped being drawn, even when it is drawn again', () => {
    const { g, open, wait } = setup()
    g.pick('a')
    g.frame(0.5)
    // she switches to the Dashboard: the scene pauses and drops the pick
    g.cancel()
    wait(2000)
    // back on the Bookshelf, frames run again with the view arrived and the cap long past
    g.frame(0)
    g.frame(1)
    expect(open).not.toHaveBeenCalled()
    expect(g.pending()).toBeNull()
  })

  it('gives way to a book she taps on the shelf during the glide', () => {
    const { g, open, wait } = setup()
    g.pick('a')
    g.selected('b')
    wait(GLIDE_CAP_MS)
    g.frame(0)
    expect(open).not.toHaveBeenCalled()
  })

  it('is dropped when the open book is closed another way (Escape)', () => {
    const { g, open } = setup()
    g.pick('a', true)
    // the pick's own close of the open book keeps it waiting
    g.selected(null)
    expect(g.pending()).toBe('a')
    // the book comes out as planned and the scene sees its own pick open: nothing to drop
    g.frame(0)
    g.selected('a')
    expect(open).toHaveBeenCalledExactlyOnceWith('a')

    const second = setup()
    second.g.pick('a', true)
    second.g.selected(null)
    second.g.selected('b')
    second.g.selected(null)
    second.g.frame(0)
    expect(second.open).not.toHaveBeenCalled()
  })

  it('without a book open, any change of the open book drops it', () => {
    const { g, open } = setup()
    g.pick('a')
    g.selected(null)
    g.frame(0)
    expect(open).not.toHaveBeenCalled()
  })

  it('a pick after a dropped one still glides and comes out', () => {
    const { g, open } = setup()
    g.pick('a')
    g.cancel()
    g.pick('b')
    g.frame(0)
    expect(open).toHaveBeenCalledExactlyOnceWith('b')
  })
})

describe('the page side of a search pick', () => {
  it('opens a book that is not on the bookcase in view directly, without a glide', () => {
    const open = vi.fn()
    const { g, jump } = setup()
    pickFromSearch('elsewhere', { offShelf: false, glide: g.pick, open })
    expect(open).toHaveBeenCalledWith('elsewhere')
    expect(jump).not.toHaveBeenCalled()
  })

  it('opens directly from another page', () => {
    const open = vi.fn()
    const glide = vi.fn(() => true)
    pickFromSearch('a', { offShelf: true, glide, open })
    expect(glide).not.toHaveBeenCalled()
    expect(open).toHaveBeenCalledWith('a')
  })

  it('leaves the opening to the glide for a book on the bookcase', () => {
    const open = vi.fn()
    const { g } = setup()
    pickFromSearch('a', { offShelf: false, glide: g.pick, open })
    expect(open).not.toHaveBeenCalled()
    expect(g.pending()).toBe('a')
  })

  it('opens directly while the shelf is not drawn yet', () => {
    const open = vi.fn()
    pickFromSearch('a', { offShelf: false, glide: null, open })
    expect(open).toHaveBeenCalledWith('a')
  })
})
