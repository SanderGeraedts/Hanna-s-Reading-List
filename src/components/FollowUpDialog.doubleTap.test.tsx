import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import type { Book } from '#/lib/library'
import { FollowUpDialog } from './FollowUpDialog'

/** The second tap of a double one on the questions after buying reaches nothing behind them (T-0308). */

afterEach(cleanup)

function setup(extra: Partial<Book> = {}) {
  const state = { behind: 0, down: 0 }
  function Page() {
    const [book, setBook] = useState<Book>({ id: 'w1', title: 'Babel', authors: ['R. F. Kuang'], color: '#1f5f6b', status: 'want', addedAt: 1, formats: ['paperback'], ...extra })
    const [open, setOpen] = useState(true)
    return (
      <>
        <button onPointerDown={() => state.down++} onClick={() => state.behind++}>
          Behind
        </button>
        {open && <FollowUpDialog book={book} onUpdate={(_id, patch) => setBook((b) => ({ ...b, ...patch }))} onClose={() => setOpen(false)} />}
      </>
    )
  }
  render(<Page />)
  opened = Math.max(opened, performance.now()) + 60_000
  return state
}

/** each page has a stretch of time of its own, so a tap on one is never the second tap of the one before */
let opened = 0
const fire = (el: Element, type: string, at: number, detail: number, x: number) => {
  // counted from the start of this page's own time, well after the questions came up
  const e = new MouseEvent(type, { bubbles: true, cancelable: true, detail, clientX: x, clientY: 10 })
  Object.defineProperty(e, 'timeStamp', { value: opened + at })
  fireEvent(el, e)
}
/** a real press: the finger goes down and up, and the browser counts it */
const press = (el: Element, at: number, { detail = 1, x = 10, up = at + 50 } = {}) => {
  fire(el, 'pointerdown', at, 0, x)
  fire(el, 'pointerup', up, 0, x)
  fire(el, 'click', up, detail, x)
}
const named = (name: string) => screen.getByRole('button', { name })
const closed = () => expect(screen.queryByRole('dialog')).toBeNull()

describe('a double tap on the questions after buying', () => {
  it.each(['Skip', 'Done', 'Close'])('on %s closes them and presses nothing behind', (name) => {
    const state = setup()
    press(named(name), 1000)
    closed()
    press(named('Behind'), 1200, { detail: 2 })
    expect(state).toEqual({ behind: 0, down: 0 })
    // a tap she means works as before
    press(named('Behind'), 2000)
    press(named('Behind'), 2100)
    expect(state).toEqual({ behind: 2, down: 2 })
  })

  it('on Next leaves the link step that comes up under it open, also when she taps on', () => {
    const state = setup({ formats: ['ebook'], price: 0 })
    const linkStep = () => screen.queryByLabelText('E-book link')
    press(named('Next'), 1000)
    press(named('Done'), 1200, { detail: 2 })
    press(named('Done'), 1400, { detail: 3 })
    expect(linkStep()).toBeTruthy()
    // a tap she means closes it, and the second tap of that one presses nothing behind
    press(named('Done'), 2100)
    closed()
    press(named('Behind'), 2300, { detail: 2 })
    expect(state).toEqual({ behind: 0, down: 0 })
  })

  it('after Next a quick tap elsewhere and the keyboard work at once', () => {
    setup({ formats: ['ebook'], price: 0 })
    press(named('Next'), 1000)
    press(named('Skip'), 1200, { x: 200 })
    closed()
    cleanup()
    setup({ formats: ['ebook'], price: 0 })
    press(named('Next'), 1000)
    fire(named('Done'), 'click', 1200, 0, 0)
    closed()
  })

  it('a second tap that begins in time and is held a little stays without effect', () => {
    const state = setup()
    press(named('Skip'), 1000)
    press(named('Behind'), 1450, { detail: 2, up: 1700 })
    expect(state).toEqual({ behind: 0, down: 0 })
  })

  it('a quick tap somewhere else works at once', () => {
    const state = setup()
    press(named('Skip'), 1000)
    press(named('Behind'), 1200, { x: 200 })
    expect(state).toEqual({ behind: 1, down: 1 })
  })

  it('the keyboard works at once', () => {
    const state = setup()
    press(named('Skip'), 1000)
    fire(named('Behind'), 'click', 1200, 0, 0)
    expect(state.behind).toBe(1)
  })
})
