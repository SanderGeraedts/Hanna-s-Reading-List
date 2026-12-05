import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { useState } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import type { Extras } from '#/lib/extras'
import { addDays } from '#/lib/insightsMore'
import { HIGHLAND } from '#/lib/dog/routes'
import { DogContextProvider, useDogState } from './DogContext'
import type { DogApi } from './DogContext'
import { DogSheet } from './DogSheet'
import { DogLine } from './DogLine'
import { RouteMap, minDegreesAcross, placeLabels } from './DogWalks'

/** Her walks in the panel and the one dashboard line (T-0155 Design §1, §2, §5). Made-up names only. */
afterEach(() => {
  cleanup()
  localStorage.clear()
})

const today = localDay()
const yesterday = addDays(today, -1)
let api: DogApi
function Harness({ start = {}, books = [], onSave = () => {} }: { start?: Extras; books?: Book[]; onSave?: (x: Extras) => void }) {
  const [extras, setExtras] = useState<Extras>(start)
  const dog = useDogState({
    books,
    extras,
    saveExtras: (x) => {
      onSave(x)
      setExtras(x)
    },
    signedIn: false,
    ready: true,
  })
  api = dog
  return (
    <DogContextProvider value={dog}>
      <DogLine />
      <DogSheet />
    </DogContextProvider>
  )
}
const setIn = (place: string): Book => ({ id: place, title: place, authors: ['A'], color: '#333', status: 'read', addedAt: 0, finished: ['2026-01-02'], places: [place] })

describe('picking a route', () => {
  it('shows four cards, none chosen, Start inactive; a tap saves nothing; Start saves the route', () => {
    const save = vi.fn()
    render(<Harness start={{ dog: { n: 'Pip', d: today } }} onSave={save} />)
    act(() => api.openPanel(null))
    const panel = screen.getByRole('dialog', { name: 'Pip and you' })
    expect(within(panel).getByRole('heading', { name: 'Where shall we walk?' })).toBeTruthy()
    const cards = within(panel).getAllByRole('button', { pressed: false })
    expect(cards.map((c) => c.querySelector('strong')?.textContent)).toEqual(['Dutch coast', 'Camino de Santiago', 'West Highland Way', "Past your books' countries"])
    const scrolled = vi.fn()
    Element.prototype.scrollIntoView = scrolled
    const start = screen.getByRole('button', { name: 'Start this walk' }) as HTMLButtonElement
    expect(start.disabled).toBe(true)
    // no book set outside the Netherlands: the books' card is muted
    expect((cards[3] as HTMLButtonElement).disabled).toBe(true)
    expect(screen.getByText('Add where a book is set to walk this one.')).toBeTruthy()
    // Walks is the first thing under the head before a pick
    const groups = within(panel).getAllByRole('group').map((g) => g.getAttribute('aria-label'))
    expect(groups[0]).toBe('Walks')
    fireEvent.click(cards[2])
    expect(cards[2].getAttribute('aria-pressed')).toBe('true')
    expect(save).not.toHaveBeenCalled()
    fireEvent.click(start)
    expect(save.mock.calls.at(-1)![0].dog).toMatchObject({ r: 'h', s: yesterday })
    expect(screen.getByText(`Off we go! First stop: Drymen, 19 km.`)).toBeTruthy()
    // the walk moved below Tricks: it is scrolled into view, once
    expect(scrolled).toHaveBeenCalledTimes(1)
    expect(scrolled.mock.contexts[0]).toBe(screen.getByRole('group', { name: 'Walks' }))
  })

  it("offers her books' countries once a book is set abroad, and fixes them when picked", () => {
    const save = vi.fn()
    render(<Harness start={{ dog: { n: 'Pip', d: today } }} books={[setIn('Paris (France)'), setIn('Rome')]} onSave={save} />)
    act(() => api.openPanel(null))
    expect(screen.getByText('From home through the 2 countries your books are set in')).toBeTruthy()
    fireEvent.click(screen.getByText("Past your books' countries"))
    fireEvent.click(screen.getByRole('button', { name: 'Start this walk' }))
    expect(save.mock.calls.at(-1)![0].dog).toMatchObject({ r: 'b', b: 'NLFRIT' })
  })
})

describe('the dashboard line', () => {
  it('says Meet your dog before she has met her, and opens Meet your dog', () => {
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'Meet your dog' }))
    expect(screen.getByRole('dialog', { name: 'Meet your dog' })).toBeTruthy()
  })

  it('says Pick your first walk before a route, where next after a finish, else km and the next town', () => {
    const { unmount } = render(<Harness start={{ dog: { n: 'Pip', d: today } }} />)
    expect(screen.getByRole('button', { name: /^Pick your first walk/ }).textContent).toBe('🐾 Pick your first walk')
    unmount()
    const second = render(<Harness start={{ dog: { n: 'Pip', d: today, f: 'h' } }} />)
    expect(screen.getByRole('button', { name: /where next/ }).textContent).toBe('🐾 Pip: where next?')
    second.unmount()
    render(<Harness start={{ dog: { n: 'Pip', d: today, r: 's', s: yesterday, w: 3120 } }} />)
    const line = screen.getByRole('button', { name: 'Pip has walked 312 of 800 kilometres, next stop Frómista. Open Pip and you' })
    expect(line.textContent).toBe('🐾 Pip: 312 of 800 km · next: Frómista')
    fireEvent.click(line)
    expect(screen.getByRole('dialog', { name: 'Pip and you' })).toBeTruthy()
  })
})

describe('postcards', () => {
  it('shows a new one once, then it lives in the album', () => {
    const start = { dog: { n: 'Pip', d: today, r: 'h', s: yesterday, w: 200 } }
    const { unmount } = render(<Harness start={start} />)
    act(() => api.openPanel(null))
    expect(screen.getByText('A postcard from Drymen!')).toBeTruthy()
    expect(api.walk.unseen).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: 'Put in album' }))
    expect(screen.queryByText('A postcard from Drymen!')).toBeNull()
    // the album itself is on the 📚 Albums page now (Hanna, 5 Dec 2026): her panel links to it
    const album = screen.getByRole('group', { name: 'Postcards' })
    const asked: unknown[] = []
    const on = (e: Event) => asked.push((e as CustomEvent).detail)
    window.addEventListener('hrl:open-album', on)
    fireEvent.click(within(album).getByRole('button', { name: '1 postcard: in your albums' }))
    window.removeEventListener('hrl:open-album', on)
    expect(asked).toEqual(['postcards'])
    unmount()
    // the same device, later: it doesn't show again
    render(<Harness start={start} />)
    act(() => api.openPanel(null))
    expect(screen.queryByText('A postcard from Drymen!')).toBeNull()
    expect(api.walk.unseen).toHaveLength(0)
  })

  it('opening her panel with a new postcard scrolls it into view (also on a phone)', () => {
    const seen: Element[] = []
    const was = Element.prototype.scrollIntoView
    Element.prototype.scrollIntoView = function (this: Element) {
      seen.push(this)
    }
    try {
      render(<Harness start={{ dog: { n: 'Pip', d: today, r: 'h', s: yesterday, w: 200 } }} />)
      act(() => api.openPanel(null))
      expect(seen.some((el) => el.textContent?.includes('A postcard from Drymen!'))).toBe(true)
    } finally {
      Element.prototype.scrollIntoView = was
    }
  })

  it('says how many more wait when several towns were reached at once', () => {
    render(<Harness start={{ dog: { n: 'Pip', d: today, r: 'h', s: yesterday, w: 420 } }} />)
    act(() => api.openPanel(null))
    expect(screen.getByText('A postcard from Rowardennan!')).toBeTruthy()
    expect(screen.getByText('+2 more in your album')).toBeTruthy()
  })
})

describe('the finish', () => {
  it('has a party once with the badge, the trick and the scarf, then Where next?', () => {
    // settled earlier on this device without the finish; then the route was finished
    localStorage.setItem('hannas-reading-list:dog-finish-seen', JSON.stringify({ n: 0 }))
    render(<Harness start={{ dog: { n: 'Pip', d: today, f: 'h', s: yesterday } }} />)
    act(() => api.openPanel(null))
    expect(screen.getByText('You walked the whole West Highland Way together! 🎉')).toBeTruthy()
    expect(screen.getByText('🏔️ Highlander', { selector: '.walk-badge-chip' })).toBeTruthy()
    expect(screen.getByText('She learned Play dead.')).toBeTruthy()
    expect(screen.getByText('She wears her new scarf today.')).toBeTruthy()
    expect(api.walk.scarf).toBe('h')
    fireEvent.click(screen.getByRole('button', { name: 'Where next?' }))
    expect(screen.getByRole('heading', { name: 'Where next?' })).toBeTruthy()
    expect(screen.getByText('Walked ✓')).toBeTruthy()
    // the scarf stays for the day
    expect(api.walk.scarf).toBe('h')
  })
})

describe('the map', () => {
  it('never zooms closer than about 900 km across, even for the 150 km West Highland Way', async () => {
    const { container } = render(<RouteMap route={HIGHLAND} walked={300} reached={2} colours={['#fff', '#fff', '#000']} nextIndex={3} />)
    await waitFor(() => expect(container.querySelector('.walk-land')).toBeTruthy(), { timeout: 10_000 })
    const w = Number(container.querySelector('svg.walk-map')!.getAttribute('viewBox')!.split(' ')[2])
    expect(w).toBeGreaterThanOrEqual(minDegreesAcross(56.4) - 0.01)
    // about 900 km: 900 / (111.32 × cos 56.4°) ≈ 14.6° of longitude
    expect(minDegreesAcross(56.4)).toBeCloseTo(14.6, 0)
  })

  it('never puts a name on the marker or on another name; the next town gives way when crowded', () => {
    // start, next and finish a few pixels apart, the marker on the start
    const pts: Array<[number, number]> = [[100, 100], [104, 96], [108, 70]]
    const out = placeLabels(['Milngavie', 'Drymen', 'Fort William'], pts, [0, 2, 1], [100, 100], 1)
    expect(out.has(0)).toBe(true)
    expect(out.has(2)).toBe(true)
    const startY = out.get(0)!
    expect(startY - 11 >= 113 || startY + 2 <= 87).toBe(true)
    if (out.has(1)) expect(Math.abs(out.get(1)! - startY)).toBeGreaterThanOrEqual(13)
  })

  it("moves a town's name off the marker", () => {
    const { container } = render(<RouteMap route={HIGHLAND} walked={0} reached={0} colours={['#fff', '#fff', '#000']} nextIndex={1} blocked />)
    // straight line: one map unit is a pixel, the towns sit at y = 100, the marker covers 88-112
    const start = [...container.querySelectorAll('text')].find((t) => t.textContent === 'Milngavie')!
    expect(Number(start.getAttribute('y'))).toBeLessThanOrEqual(84)
    const far = [...container.querySelectorAll('text')].find((t) => t.textContent === 'Fort William')!
    expect(Number(far.getAttribute('y'))).toBe(92)
  })

  it('without the country shapes: a straight line with the town dots and the marker', () => {
    const { container } = render(<RouteMap route={HIGHLAND} walked={300} reached={2} colours={['#fff', '#fff', '#000']} nextIndex={3} blocked />)
    expect(container.querySelectorAll('.walk-land')).toHaveLength(0)
    expect(screen.getAllByRole('button')).toHaveLength(HIGHLAND.towns.length)
    expect(container.querySelector('.walk-marker')).toBeTruthy()
    expect(screen.getByText('Milngavie')).toBeTruthy()
    expect(screen.getByText('Fort William')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /^Balmaha · km 30/ }))
    expect(screen.getByText(/Balmaha · km 30/, { selector: 'p' })).toBeTruthy()
  })
})
