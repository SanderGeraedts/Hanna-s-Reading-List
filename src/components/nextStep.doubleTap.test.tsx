import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'

/**
 * What comes up under the finger is not pressed by the second tap of a double one (T-0308): in Add a
 * book and in Quick update, where it answered a question or moved a book on by ten pages.
 */

vi.mock('#/server/openLibrary', () => ({ searchBooks: async () => [{ workKey: '/works/OL1W', title: 'Zebra Tales', authors: ['Ann Bee'] }], getWorkDetails: async () => null, getCoverChoices: async () => [], lookupIsbn: async () => null }))
vi.mock('#/server/storytel', () => ({
  forgetStorytelLogin: async () => ({ saved: false }),
  importStorytelLibrary: async () => [],
  storytelLoginStatus: async () => ({ saved: false }),
}))
vi.mock('./BarcodeScanner', () => ({ canScanBarcodes: () => false, BarcodeScanner: () => null }))

const { AddBookDialog } = await import('./AddBookDialog')
const { QuickUpdate } = await import('./QuickUpdate')

afterEach(cleanup)

const reading = (id: string): Book => ({ id, title: `Book ${id}`, authors: [], color: '#000', status: 'reading', addedAt: 1, pages: 400, progress: 0.5 })

/** each test has a stretch of time of its own, so a tap in one is never the second tap of the one before */
let opened = 0
beforeEach(() => {
  opened = Math.max(opened, performance.now()) + 60_000
})
/** a real press: the finger goes down and up, and the browser counts it */
const press = (el: Element, at: number, detail = 1, x = 10) => {
  for (const [type, time, n] of [['pointerdown', at, 0], ['pointerup', at + 50, 0], ['click', at + 50, detail]] as const) {
    const e = new MouseEvent(type, { bubbles: true, cancelable: true, detail: n, clientX: x, clientY: 10 })
    Object.defineProperty(e, 'timeStamp', { value: opened + time })
    fireEvent(el, e)
  }
}
const named = (name: string | RegExp) => screen.getByRole('button', { name })

describe('a double tap in Add a book', () => {
  function Page() {
    const [books, setBooks] = useState<Book[]>([])
    return (
      <AddBookDialog
        existing={books}
        onAdd={(b) => {
          const full: Book = { ...b, id: 'new', status: 'want', addedAt: 1 }
          setBooks([full])
          return full
        }}
        onUpdate={(_id, patch) => setBooks((l) => l.map((b) => ({ ...b, ...patch })))}
        onClose={() => {}}
        storytelLogin={{ saved: false }}
        onStorytelLogin={() => {}}
      />
    )
  }
  const add = () => {
    render(<Page />)
    fireEvent.click(screen.getByRole('tab', { name: 'Manual' }))
    fireEvent.change(screen.getByLabelText('Title *'), { target: { value: 'Zebra Tales' } })
    press(named('Add book'), 1000)
  }
  /** what a real second tap does: the browser folds a summary open unless the click is stopped */
  const stopped = (el: Element, at: number, detail: number) => {
    const e = new MouseEvent('click', { bubbles: true, cancelable: true, detail, clientX: 10, clientY: 10 })
    Object.defineProperty(e, 'timeStamp', { value: opened + at })
    return !fireEvent(el, e)
  }
  const result = async (tab: string, label: string) => {
    render(<Page />)
    fireEvent.click(screen.getByRole('tab', { name: tab }))
    fireEvent.change(screen.getByPlaceholderText('Title, author or both…'), { target: { value: 'zebra' } })
    press(await screen.findByRole('button', { name: label }, { timeout: 2000 }), 1000)
    return screen.findByText('📷 Take a photo')
  }

  it('on Add in the search results presses nothing in the cover step (T-0310)', async () => {
    const under = await result('Search', 'Add')
    expect(stopped(under, 1200, 2)).toBe(true)
    // and ‹ Back shows the results again, where its second tap chooses no book
    press(named(/Back/), 2100)
    press(named('Add'), 2300, 2)
    expect(screen.queryByText('📷 Take a photo')).toBeNull()
    press(named('Add'), 3200)
    expect(screen.queryByText('📷 Take a photo')).toBeTruthy()
  })

  it('on Add to wishlist leaves By hand folded, and a tap she means opens it (T-0310)', async () => {
    await result('Wishlist', 'Add to wishlist')
    expect(stopped(screen.getByText('By hand'), 1200, 2)).toBe(true)
    expect(stopped(screen.getByText('By hand'), 2100, 1)).toBe(false)
  })

  const asks = () => screen.queryByText('How I have it') !== null

  it('on Add book leaves the first question open', () => {
    add()
    expect(asks()).toBe(true)
    press(named(/^(Next|Done)$/), 1200, 2)
    expect(asks()).toBe(true)
    press(named(/^(Next|Done)$/), 2100)
    expect(asks()).toBe(false)
  })

  it('on Next leaves the step after it open', () => {
    add()
    press(named('Next'), 2000)
    expect(screen.queryByLabelText('Series name')).toBeTruthy()
    press(named(/^(Next|Done)$/), 2200, 2)
    expect(screen.queryByLabelText('Series name')).toBeTruthy()
    press(named(/^(Next|Done)$/), 3100)
    expect(screen.queryByLabelText('Series name')).toBeNull()
  })
})

describe('a double tap in Quick update', () => {
  const setup = (ids: string[]) => {
    const updates = vi.fn()
    render(<QuickUpdate books={ids.map(reading)} onUpdate={updates} onShowBook={() => {}} hidden={false} />)
    press(named('Quick update'), 1000)
    return updates
  }

  it('on 📖 moves nothing on, and a tap she means does', () => {
    const updates = setup(['a'])
    // − and + step as soon as the finger goes down, the others when it goes up
    press(named('Back one page'), 1200, 2)
    press(named('On ten pages'), 1400, 3)
    expect(updates).not.toHaveBeenCalled()
    press(named('On ten pages'), 2100)
    press(named('On ten pages'), 2200, 2)
    expect(updates).toHaveBeenCalledTimes(2)
  })

  it('on a book in the list moves nothing on', () => {
    const updates = setup(['a', 'b'])
    press(named(/Book a/), 1200, 2)
    expect(screen.queryByText('Reading now')).toBeTruthy()
    press(named(/Book a/), 2100)
    press(named('On ten pages'), 2300, 2)
    expect(updates).not.toHaveBeenCalled()
    press(named('On one page'), 2500, 1, 200)
    expect(updates).toHaveBeenCalledTimes(1)
  })
})
