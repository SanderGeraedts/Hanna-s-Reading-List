import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useCallback, useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const { statusPatch } = await import('#/lib/library')
const { BookPanel } = await import('./BookPanel')
const { ConfettiLayer } = await import('./Confetti')
const { FinishParty, PARTY_MS, SERIES_PARTY_MS, usePanelFinish } = await import('./FinishParty')
const { WaitingCard } = await import('./WaitingCard')
const { nextInSeries } = await import('#/lib/nextInSeries')
const { askedPatch } = await import('#/lib/ratingAsk')

/**
 * The finishing party in the app (T-0134 Done when 2): marking a series book Read plays the
 * party, then the rating, then the next-book offer; a tap jumps to the rating; reduced motion
 * draws no confetti; a finish that arrived while she was away plays once, on load.
 */


const matchReduced = (reduce: boolean) => {
  window.matchMedia = ((query: string) => ({
    matches: reduce && query.includes('prefers-reduced-motion'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    onchange: null,
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia
}

const wot = (n: number, over: Partial<Book> = {}): Book => ({
  id: `w${n}`,
  title: `Wheel of Time ${n}`,
  series: 'Wheel of Time',
  seriesIndex: n,
  authors: ['Robert Jordan'],
  color: '#335',
  status: 'want',
  addedAt: 0, pileFrom: '2026-12-01',
  ...over,
})
const readWot = (n: number) => wot(n, { status: 'read', readCount: 1, finished: ['2026-11-20'], ratingAsked: '2026-11-20' })

type Patch = Partial<Book> | ((b: Book) => Partial<Book>)

/** The shelf with the book panel open, wired the way the app wires it. */
function Shelf({ start, open }: { start: Book[]; open: string }) {
  const [books, setBooks] = useState(start)
  const [selectedId, setSelectedId] = useState<string | null>(open)
  const update = useCallback(
    (id: string, patch: Patch) => setBooks((list) => list.map((b) => (b.id === id ? { ...b, ...(typeof patch === 'function' ? patch(b) : patch) } : b))),
    [],
  )
  const selected = books.find((b) => b.id === selectedId) ?? null
  const finish = usePanelFinish(selected, books, [], update)
  return (
    <>
      <ConfettiLayer />
      <FinishParty books={books} log={[]} onDashboard={false} selectedId={selectedId} besidePanel={!!selected} />
      {selected && (
        <BookPanel
          key={selected.id}
          book={selected}
          onFace={() => {}}
          onStatus={(status) => {
            update(selected.id, statusPatch(selected, status))
            if (status === 'read' && selected.status !== 'read') finish.markedRead(selected.id)
          }}
          onProgress={() => {}}
          onUpdate={(patch) => update(selected.id, patch)}
          genreOptions={[]}
          onChangeCover={() => {}}
          shelf={books}
          onMerge={() => {}}
          onRemove={() => {}}
          onClose={() => setSelectedId(null)}
          {...(finish.next && {
            next: {
              offer: finish.next,
              onStart: () => {
                const offer = finish.next!
                if (offer.kind !== 'start') return
                update(offer.book.id, statusPatch(offer.book, 'reading'))
                setSelectedId(offer.book.id)
              },
              onAddWish: () => {},
            },
          })}
        />
      )}
      <p data-testid="asked">{books.filter((b) => b.ratingAsked).map((b) => b.id).join(',')}</p>
    </>
  )
}

const markRead = () => fireEvent.change(screen.getByRole('combobox', { name: 'Status' }), { target: { value: 'read' } })
const card = () => document.querySelector('.finish-party')
const ratingField = () => document.querySelector('[data-rating-for="w2"]')
const advance = (ms: number) => act(() => void vi.advanceTimersByTime(ms))

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 2, 12, 0))
  localStorage.clear()
  matchReduced(false)
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('marking a series book Read in the panel', () => {
  const shelf = () => [readWot(1), wot(2, { status: 'reading', started: ['2026-11-25'] }), wot(3), wot(4)]

  it('plays the party (confetti and the earned line), then shows the rating, then the next-book offer', () => {
    render(<Shelf start={shelf()} open="w2" />)
    expect(card()).toBeNull()
    markRead()
    expect(card()).not.toBeNull()
    expect(card()!.textContent).toContain('Finished!')
    expect(card()!.textContent).toContain('Wheel of Time 2')
    expect(card()!.textContent).toContain('📚 20 copies in your shop')
    expect(document.querySelectorAll('.confetti-bit').length).toBeGreaterThan(20)
    // read once by a screen reader, without taking focus
    expect(document.querySelector('p.visually-hidden[role="status"]')!.textContent).toMatch(/^Finished: Wheel of Time 2. 20 copies in your shop./)
    expect(card()!.contains(document.activeElement)).toBe(false)
    // the rating is there under it, and the next book
    expect(ratingField()).not.toBeNull()
    expect(screen.getByText('Next: Wheel of Time 3')).toBeTruthy()
    // it ends by itself, and the rating glows
    advance(PARTY_MS + 50)
    expect(card()).toBeNull()
    expect(ratingField()!.classList.contains('rating-glow')).toBe(true)
    // Start reading switches the panel to book 3; the finish waits for its finish card (3 Dec 2026)
    fireEvent.click(screen.getByRole('button', { name: 'Start reading Wheel of Time 3' }))
    expect(screen.getByRole('combobox', { name: 'Status' })).toHaveProperty('value', 'reading')
    expect(document.querySelector('#book-panel-title, .panel h2')?.textContent).toContain('Wheel of Time 3')
    expect(screen.getByTestId('asked').textContent).not.toContain('w2')
  })

  it('tapping the party jumps to the rating', () => {
    render(<Shelf start={shelf()} open="w2" />)
    markRead()
    fireEvent.click(card()!)
    expect(card()).toBeNull()
    advance(10)
    expect(ratingField()!.classList.contains('rating-glow')).toBe(true)
  })

  it('Escape ends it too, without closing the panel', () => {
    render(<Shelf start={shelf()} open="w2" />)
    markRead()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(card()).toBeNull()
    expect(ratingField()).not.toBeNull()
  })

  it('with prefers-reduced-motion: reduce no confetti is drawn, and the glow and the line show', () => {
    matchReduced(true)
    render(<Shelf start={shelf()} open="w2" />)
    markRead()
    expect(document.querySelectorAll('.confetti-bit')).toHaveLength(0)
    expect(card()!.classList.contains('still')).toBe(true)
    expect(card()!.textContent).toContain('📚 20 copies in your shop')
    advance(PARTY_MS + 50)
    expect(ratingField()!.classList.contains('rating-glow-still')).toBe(true)
  })

  it('the last book of a series gets the bigger party, with the covers fanned and for longer', () => {
    render(<Shelf start={[readWot(1), wot(2, { status: 'reading' })]} open="w2" />)
    markRead()
    expect(card()!.classList.contains('series')).toBe(true)
    expect(card()!.textContent).toContain('Series finished!')
    expect(document.querySelectorAll('.party-fan-cover')).toHaveLength(2)
    expect(document.querySelector('.confetti-burst.gold')).not.toBeNull()
    advance(PARTY_MS + 50)
    expect(card()).not.toBeNull()
    advance(SERIES_PARTY_MS - PARTY_MS)
    expect(card()).toBeNull()
    // the last book: no next-book offer
    expect(screen.queryByText(/^Next:/)).toBeNull()
  })

  it('a sleep read gets no party and no offer', () => {
    render(<Shelf start={[readWot(1), wot(2, { status: 'reading', sleepRead: true }), wot(3)]} open="w2" />)
    markRead()
    expect(card()).toBeNull()
    expect(screen.queryByText(/^Next:/)).toBeNull()
  })

  it('closing the panel after marking it Read leaves the finish to its finish card (3 December 2026)', () => {
    render(<Shelf start={shelf()} open="w2" />)
    markRead()
    fireEvent.click(screen.getByRole('button', { name: 'Put back on the shelf' }))
    expect(screen.getByTestId('asked').textContent).not.toContain('w2')
  })
})

describe('a finish that arrived while she was away', () => {
  const synced = () => [readWot(1), wot(2, { status: 'read', readCount: 1, finished: ['2026-12-01'] }), wot(3)]

  it('plays its party on load on the dashboard, once', () => {
    const view = render(<FinishParty books={synced()} log={[]} onDashboard selectedId={null} />)
    expect(card()!.textContent).toContain('Wheel of Time 2')
    advance(PARTY_MS + 50)
    expect(card()).toBeNull()
    view.unmount()
    // the next visit: remembered on this device, no replay
    render(<FinishParty books={synced()} log={[]} onDashboard selectedId={null} />)
    expect(card()).toBeNull()
  })

  it('waits for the dashboard when it is not today’s finish', () => {
    render(<FinishParty books={synced()} log={[]} onDashboard={false} selectedId={null} />)
    expect(card()).toBeNull()
  })

  it('plays one book at a time: the next once the first has been answered', () => {
    const books = [...synced(), wot(5, { title: 'Piranesi', series: undefined, seriesIndex: undefined, status: 'read', readCount: 1, finished: ['2026-12-02'] })]
    const view = render(<FinishParty books={books} log={[]} onDashboard selectedId={null} />)
    expect(card()!.textContent).toContain('Wheel of Time 2')
    advance(PARTY_MS + 50)
    expect(card()).toBeNull()
    // not answered yet: nothing more
    view.rerender(<FinishParty books={[...books]} log={[]} onDashboard selectedId={null} />)
    expect(card()).toBeNull()
    // answered (Done): Piranesi's party
    const answered = books.map((b) => (b.id === 'w2' ? { ...b, ...askedPatch(b) } : b))
    view.rerender(<FinishParty books={answered} log={[]} onDashboard selectedId={null} />)
    expect(card()!.textContent).toContain('Piranesi')
  })
})

describe('the next-book offer in Waiting for you', () => {
  function Waiting({ start }: { start: Book[] }) {
    const [books, setBooks] = useState(start)
    const [offers, setOffers] = useState<Array<{ book: Book; offer: NonNullable<ReturnType<typeof nextInSeries>> }>>([])
    const update = (id: string, patch: Partial<Book>) => setBooks((list) => list.map((b) => (b.id === id ? { ...b, ...patch } : b)))
    const toRate = books.filter((b) => b.status === 'read' && !b.ratingAsked)
    return (
      <WaitingCard
        toRate={toRate}
        questions={[]}
        onUpdate={update}
        onShowBook={() => {}}
        offers={offers}
        onAnswered={(b) => {
          const offer = nextInSeries(b, books, [])
          if (offer) setOffers((l) => [...l, { book: b, offer }])
          update(b.id, askedPatch(b))
        }}
        onOfferStart={(row) => {
          if (row.offer.kind === 'start') update(row.offer.book.id, statusPatch(row.offer.book, 'reading'))
          setOffers((l) => l.filter((r) => r !== row))
        }}
        onOfferClose={(row) => setOffers((l) => l.filter((r) => r !== row))}
      />
    )
  }

  it('Done turns the row into the next book, focused, and Start reading starts it', () => {
    render(<Waiting start={[readWot(1), wot(2, { status: 'read', readCount: 1, finished: ['2026-12-01'] }), wot(3)]} />)
    expect(document.querySelector('[data-rating-for="w2"]')).not.toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Save: Wheel of Time 2' }))
    expect(screen.getByText('Next: Wheel of Time 3')).toBeTruthy()
    const start = screen.getByRole('button', { name: 'Start reading Wheel of Time 3' })
    expect(document.activeElement).toBe(start)
    fireEvent.click(start)
    expect(screen.queryByText('Next: Wheel of Time 3')).toBeNull()
  })

  it('Not now only closes it', () => {
    render(<Waiting start={[readWot(1), wot(2, { status: 'read', readCount: 1, finished: ['2026-12-01'] }), wot(3)]} />)
    fireEvent.click(screen.getByRole('button', { name: 'Skip: Wheel of Time 2' }))
    fireEvent.click(screen.getByRole('button', { name: 'Not now' }))
    expect(screen.queryByText(/^Next:/)).toBeNull()
  })

  it('says "Next: Book 3" with Add to wishlist when book 3 is not on the shelf', () => {
    render(<Waiting start={[readWot(1), wot(2, { status: 'read', readCount: 1, finished: ['2026-12-01'] }), wot(4)]} />)
    fireEvent.click(screen.getByRole('button', { name: 'Save: Wheel of Time 2' }))
    expect(screen.getByText('Next: Book 3')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Add Book 3 of Wheel of Time to your wishlist' })).toBeTruthy()
  })
})

describe('the UX review’s fixes (T-0134 review after the build)', () => {
  it('only the title of an offer can be cut: "· on your wishlist" is its own part, outside the title', async () => {
    const { NextOfferView } = await import('./NextOffer')
    const wish = wot(3, { title: 'Words of Radiance, a very long title that will not fit', wish: true })
    render(<NextOfferView offer={{ kind: 'wished', book: wish, index: 3 }} onStart={() => {}} onAddWish={() => {}} onClose={() => {}} />)
    const title = document.querySelector('.next-offer-title')!
    const after = document.querySelector('.next-offer-after')!
    expect(title.textContent).toBe(`Next: ${wish.title}`)
    expect(after.textContent).toBe(' · on your wishlist')
    expect(title.contains(after)).toBe(false)
    cleanup()
    render(<NextOfferView offer={{ kind: 'later', book: wot(2), index: 2, date: '2027-03-03' }} onStart={() => {}} onAddWish={() => {}} onClose={() => {}} />)
    expect(document.querySelector('.next-offer-after')!.textContent).toBe(' comes out 3 March 2027')
  })

  it('each part of the earned line is kept whole', () => {
    render(<FinishParty books={[readWot(1), wot(2, { status: 'read', readCount: 1, finished: ['2026-12-01'] }), wot(3)]} log={[]} onDashboard selectedId={null} />)
    const parts = [...document.querySelectorAll('.party-line .party-part')].map((p) => p.textContent)
    expect(parts[0]).toBe('📚 20 copies in your shop')
    expect(document.querySelector('.party-line')!.textContent).toBe(parts.join(' · '))
  })

  it('the card is placed so it stays inside the window: no centring transform, no position that can go negative, at most a third of the height', async () => {
    const { readFileSync } = await import('node:fs')
    const css = readFileSync(`${process.cwd()}/src/styles.css`, 'utf8').replace(/\r\n/g, '\n')
    const block = css.slice(css.indexOf('/* ---- the finishing party (T-0134'), css.indexOf('/* reduced motion: no sliding or fanning'))
    const card = block.slice(block.indexOf('.finish-party {'), block.indexOf('}', block.indexOf('.finish-party {')))
    expect(card).toContain('left: 1rem;')
    expect(card).toContain('right: 1rem;')
    expect(card).toContain('max-height: 33vh;')
    expect(card).not.toMatch(/transform/)
    expect(block).not.toMatch(/translate\(-50%/)
    expect(block).not.toMatch(/left: calc\(\(100vw/)
    expect(block).toMatch(/\.finish-party\.beside-panel \{\n\s+right: calc\(340px \+ 2\.5rem\);/)
    expect(block).toContain('@media (max-height: 560px)')
  })
})
