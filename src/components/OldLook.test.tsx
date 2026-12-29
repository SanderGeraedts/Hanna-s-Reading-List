import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { Book } from '#/lib/library'
import { BarFill, Cover } from './common'
import { createPortal } from 'react-dom'
import { OldLook, ViewLook, useLookAttr } from './OldLook'
import { COUNT_MS, useCountUp } from './useCountUp'

const book = (b: Partial<Book>) => ({ id: 'b', title: 'The Hobbit', authors: [], color: '#335577', status: 'want', addedAt: 1, ...b }) as Book
const paper = (el: React.ReactElement) => render(el).container.firstElementChild as HTMLElement

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('the old walnut cards (D-0149)', () => {
  /** a pop-up that leaves its view, as FollowUpDialog and the cover picker do */
  const Popup = () => createPortal(<div role="dialog" {...useLookAttr()} />, document.body)
  it.each([
    ['garden', 'walnut'],
    ['darts', 'walnut'],
    ['stats', null],
    [null, null],
  ])('the view %s is wholly one look, with the pop-ups opened from it', (view, look) => {
    render(
      <ViewLook view={view}>
        <p>words</p>
        <Popup />
      </ViewLook>,
    )
    expect(screen.getByText('words').closest('[data-look]')?.getAttribute('data-look') ?? null).toBe(look)
    expect(screen.getByRole('dialog').getAttribute('data-look')).toBe(look)
  })
  it('go round one thing on a paper page too', () => {
    render(<OldLook>story</OldLook>)
    expect(screen.getByText('story').dataset.look).toBe('walnut')
  })
})

describe('covers', () => {
  it('are the full stored picture, never a thumbnail, with their place kept from the known shape', () => {
    const img = paper(<Cover small book={book({ coverUrl: '/api/cover/id/12?size=S', coverAspect: 1 })} />)
    expect(img.getAttribute('src')).toBe('/api/cover/id/12?size=L')
    expect(img.className).toContain('paper-cover')
    expect(img.style.getPropertyValue('--cover-shape')).toBe('1')
  })
  it('without a picture, or when it fails: the spine colour, with the title only where it fits', () => {
    expect(paper(<Cover small book={book({})} />).textContent).toBe('')
    cleanup()
    const titled = paper(<Cover small titled book={book({})} />)
    expect(titled.textContent).toBe('The Hobbit')
    expect(titled.className).toContain('blank')
    cleanup()
    const { container } = render(<Cover book={book({ coverUrl: '/gone.jpg' })} />)
    fireEvent.error(container.querySelector('img')!)
    expect(container.querySelector('img')).toBeNull()
    expect(container.querySelector('.blank')!.textContent).toBe('The Hobbit')
  })
})

it('a bar is gold only at 100%', () => {
  expect(render(<BarFill pct={99} />).container.querySelector('.full')).toBeNull()
  expect(render(<BarFill pct={100} />).container.querySelector('.full')).toBeTruthy()
})

describe('the number that counts up', () => {
  function Count({ value, series, still }: { value: number; series?: string; still?: boolean }) {
    return <b>{useCountUp(value, series, still)}</b>
  }
  /** a clock of frames, and whether she asked for less movement */
  function frames(reduce: boolean) {
    let now = 0
    let next: FrameRequestCallback | null = null
    vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => ((next = f), 1))
    vi.stubGlobal('cancelAnimationFrame', () => (next = null))
    vi.stubGlobal('matchMedia', () => ({ matches: reduce, addEventListener() {}, removeEventListener() {} }))
    return (ms: number) =>
      act(() => {
        now += ms
        const f = next
        next = null
        f?.(now)
      })
  }
  afterEach(() => vi.restoreAllMocks())

  it('counts from the old to the new when it changes, never when it first shows; a new day starts at 0', () => {
    const tick = frames(false)
    const run = (ms: number) => {
      for (let t = 0; t < ms; t += 40) tick(40)
    }
    const { container, rerender } = render(<Count value={84} series="yesterday" />)
    expect(container.textContent).toBe('84')
    rerender(<Count value={10} series="today" />)
    expect(container.textContent).toBe('0')
    // a page that was busy first still shows the whole count
    tick(3000)
    expect(container.textContent).toBe('0')
    tick(3000)
    expect(Number(container.textContent)).toBeGreaterThan(0)
    expect(Number(container.textContent)).toBeLessThan(10)
    run(COUNT_MS)
    expect(container.textContent).toBe('10')
    rerender(<Count value={20} series="today" />)
    expect(container.textContent).toBe('10')
    run(COUNT_MS + 40)
    expect(container.textContent).toBe('20')
  })
  it('is there at once with reduced motion, and while the shelf still loads', () => {
    frames(true)
    const a = render(<Count value={1} />)
    a.rerender(<Count value={50} />)
    expect(a.container.textContent).toBe('50')
    frames(false)
    const b = render(<Count value={1} still />)
    b.rerender(<Count value={50} />)
    expect(b.container.textContent).toBe('50')
  })
})
