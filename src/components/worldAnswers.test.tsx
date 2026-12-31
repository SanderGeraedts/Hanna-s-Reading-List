import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'
import { comesUp, villagersOn } from '#/lib/worldAnswers'
import { readMark } from '#/lib/worldAnswersMark'
import { AquariumPage } from './AquariumPage'
import { BottomBar, HubTabs, PageTabs } from './PageTabs'
import { ValleyPage } from './ValleyPage'
import { VillagePage } from './VillagePage'
import { NookPage } from './nook/NookPage'
import { WorldAnswerContext, loadAnswers, useWorldAnswer } from './useWorldAnswer'

/** Her worlds answer a book she just finished (T-0295, D-0175): the scenes, the dot, and when she has seen it. */

vi.mock('#/lib/blanket/painter', () => ({ borrowPainter: () => ({ paint: () => Promise.reject(new Error('no yarn')), load: () => Promise.reject(new Error('no yarn')), close: () => {} }) }))

const plus = (day: string, n: number) => new Date(Date.parse(`${day}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10)
const read = (id: string, title: string, day: string, extra: Partial<Book> = {}): Book =>
  ({ id, title, authors: ['A'], color: '#5f8f8b', status: 'read', addedAt: 1, pages: 200, genres: ['Fiction'], started: [day], finished: [day], readingLog: { [day]: 1 }, ...extra }) as Book
const STREET = Array.from({ length: 60 }, (_, i) => read(`s${i}`, `Plain ${i}`, plus('2026-01-05', i * 5), { addedAt: i }))
const D = '2027-02-10'
const lucky = (title: string, day = D) => {
  let i = 0
  while (!comesUp(`b${i}`, day)) i++
  return read(`b${i}`, title, day)
}
const FOX = lucky('The Fox in the Snow')
const SEA = lucky('The Salt Island')
const TEA = lucky('The Tea Garden')

// (the app loads it after the page: a test of its own below)
beforeAll(() => loadAnswers())

let sight: { on: boolean; over: Element | null }
beforeEach(() => {
  localStorage.clear()
  vi.useFakeTimers()
  vi.setSystemTime(new Date(`${D}T12:00:00Z`))
  sight = { on: true, over: null }
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    return (this.classList.contains('answer') ? { left: 100, top: sight.on ? 100 : 5000, right: 200, bottom: sight.on ? 200 : 5100, width: 100, height: 100 } : { left: 0, top: 0, right: 1000, bottom: 700, width: 1000, height: 700 }) as DOMRect
  })
  document.elementFromPoint = () => sight.over ?? document.querySelector('.answer-button')
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
  delete (document as Partial<Document>).elementFromPoint
})

type Page = 'village' | 'aquarium' | 'nook' | 'valley' | 'dashboard'
/** The page she is on, with the tabs, as the app puts them together. */
function App({ books, view, ready = true, accountId = null, year }: { books: Book[]; view: Page; ready?: boolean; accountId?: string | null; year?: number }) {
  const worlds = useWorldAnswer({ books, ready, accountId, view })
  return (
    <WorldAnswerContext.Provider value={worlds}>
      <PageTabs view={view} onView={() => {}} onBookshop={() => {}} worldsDot={worlds.waiting !== null} />
      <HubTabs view="night" onView={() => {}} goldAt={worlds.waiting === 'nook' ? 'nook' : worlds.waiting && 'valley'} />
      {view === 'village' && <VillagePage books={books} today={plus(D, 0)} clock={{ day: D, hour: 13 }} year={year} />}
      {view === 'aquarium' && <AquariumPage books={books} goals={{}} />}
      {view === 'nook' && <NookPage books={books} now={new Date()} />}
      {view === 'valley' && <ValleyPage books={books} today={D} goals={{}} onOpen={() => {}} onVisit={() => {}} onDen={() => {}} />}
    </WorldAnswerContext.Provider>
  )
}
const dots = () => document.querySelectorAll('.gold-dot, .valley-gold-dot').length
const scene = () => document.querySelector<HTMLButtonElement>('.answer-button')
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms))

describe('the gold dot', () => {
  it('is on Worlds and on the tab inside it, spoken, and not the red one', () => {
    render(<App books={[...STREET, FOX]} view="dashboard" />)
    expect(dots()).toBe(2)
    expect(screen.getByRole('button', { name: 'Worlds, something small to see' })).toBeTruthy()
    expect(screen.getByRole('tab', { name: /Valley ?, something small to see/ })).toBeTruthy()
    expect(document.querySelector('.tab-dot')).toBeNull()
    // time alone never takes it away
    wait(120_000)
    expect(dots()).toBe(2)
  })
  it('stands at the nook for a cosy one, and nowhere without a book that fits', () => {
    const { rerender } = render(<App books={[TEA]} view="dashboard" />)
    expect(screen.getByRole('tab', { name: /Reading nook ?, something small to see/ })).toBeTruthy()
    rerender(<App books={[lucky('Letters')]} view="dashboard" />)
    expect(dots()).toBe(0)
    expect(screen.queryByText(/something small/)).toBeNull()
  })
  it('is on the phone’s bar too, and in More when Worlds is no tab of hers', () => {
    render(<BottomBar view="shelf" onView={() => {}} onBookshop={() => {}} worldsDot />)
    expect(screen.getByRole('button', { name: 'Worlds, something small to see' }).querySelector('.gold-dot')).not.toBeNull()
  })
  it('in the valley the village’s own name says it', () => {
    render(<App books={[...STREET, FOX]} view="valley" />)
    expect(screen.getByRole('button', { name: /^Village, .*, something small to see$/ })).toBeTruthy()
    expect(document.querySelectorAll('.valley-gold-dot')).toHaveLength(1)
  })
})

it('comes a moment after the page, whose first load has nothing of it', async () => {
  vi.resetModules()
  const fresh = await import('./useWorldAnswer')
  function Dot() {
    return <i>{fresh.useWorldAnswer({ books: [SEA], ready: true, accountId: null, view: 'dashboard' }).waiting}</i>
  }
  const { container } = render(<Dot />)
  expect(container.textContent).toBe('')
  vi.useRealTimers()
  await waitFor(() => expect(container.textContent).toBe('aquarium'))
})

describe('when she has seen it', () => {
  it('after a second on her screen: the dot goes, the scene stays that day, and never comes again', () => {
    const { unmount } = render(<App books={[...STREET, FOX]} view="village" />)
    wait(750)
    expect(dots()).toBeGreaterThan(0)
    wait(500)
    expect(dots()).toBe(0)
    expect(scene()).not.toBeNull()
    unmount()
    const again = render(<App books={[...STREET, FOX]} view="village" />)
    expect(scene()).not.toBeNull()
    expect(dots()).toBe(0)
    again.unmount()
    vi.setSystemTime(new Date(`${plus(D, 1)}T12:00:00Z`))
    render(<App books={[...STREET, FOX]} view="village" />)
    expect(scene()).toBeNull()
    expect(dots()).toBe(0)
  })
  it('not while it is further down, or under a window, or in a hidden tab', () => {
    sight.on = false
    render(<App books={[...STREET, FOX]} view="village" />)
    wait(5000)
    expect(dots()).toBeGreaterThan(0)
    sight = { on: true, over: document.body }
    wait(5000)
    expect(dots()).toBeGreaterThan(0)
    sight.over = null
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    wait(5000)
    expect(dots()).toBeGreaterThan(0)
    hidden.mockReturnValue(false)
    wait(1500)
    expect(dots()).toBe(0)
  })
  it('a press on it counts at once', () => {
    sight.on = false
    render(<App books={[...STREET, FOX]} view="village" />)
    fireEvent.click(scene()!)
    expect(dots()).toBe(0)
  })
  it('past midnight it stays until she leaves the page', () => {
    const { rerender } = render(<App books={[SEA]} view="aquarium" />)
    wait(1500)
    vi.setSystemTime(new Date(`${plus(D, 1)}T12:30:00Z`))
    wait(61_000)
    expect(scene()).not.toBeNull()
    rerender(<App books={[SEA]} view="dashboard" />)
    rerender(<App books={[SEA]} view="aquarium" />)
    expect(scene()).toBeNull()
  })
  it('is kept for each account, and waits until her books are in', () => {
    const { rerender } = render(<App books={[]} view="aquarium" ready={false} accountId="a" />)
    expect(dots()).toBe(0)
    rerender(<App books={[SEA]} view="aquarium" accountId="a" />)
    expect(scene()).not.toBeNull()
    wait(1500)
    expect(readMark('a').seen).toHaveLength(1)
    rerender(<App books={[SEA]} view="dashboard" accountId="b" />)
    expect(dots()).toBeGreaterThan(0)
  })
  it('a book she takes away while its scene is open takes the scene and the dot with it', () => {
    const { rerender } = render(<App books={[...STREET, FOX]} view="village" />)
    fireEvent.click(scene()!)
    rerender(<App books={[...STREET, { ...FOX, status: 'reading' }]} view="village" />)
    expect(scene()).toBeNull()
    expect(dots()).toBe(0)
    rerender(<App books={STREET} view="village" />)
    expect(scene()).toBeNull()
    expect(document.querySelector('.answer-words')).toBeNull()
    expect(dots()).toBe(0)
    // everyone is at home again
    expect(document.querySelectorAll('.vp-neighbour').length).toBe(villagersOn(STREET, undefined, D).length)
  })
})

describe('the village', () => {
  it('shows who reads at its door and a neighbour that came along, who is not at home as well', () => {
    render(<App books={[...STREET, FOX]} view="village" />)
    const at = villagersOn(STREET, undefined, D).find((v) => v.animal === 'fox')!
    expect(scene()!.closest<HTMLElement>('.vp-stop')!.dataset.stop).toBe(at.stop)
    expect(scene()!.getAttribute('aria-label')).toMatch(/^\w+ the fox, reading The Fox in the Snow to \w+$/)
    // two of them are out: the reader and the listener
    expect(document.querySelectorAll('.vp-neighbour').length).toBe(villagersOn(STREET, undefined, D).length - 2)
  })
  it('its words come on a press and go with Escape, a second press or a press elsewhere; the house stays a button of its own', () => {
    render(<App books={[...STREET, FOX]} view="village" />)
    const words = () => document.querySelector('.answer-words')?.textContent
    expect(words()).toBeUndefined()
    fireEvent.click(scene()!)
    expect(words()).toMatch(/is reading The Fox in the Snow to \w+\. They take their time\.$/)
    expect(scene()!.getAttribute('aria-expanded')).toBe('true')
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(words()).toBeUndefined()
    fireEvent.click(scene()!)
    fireEvent.click(scene()!)
    expect(words()).toBeUndefined()
    fireEvent.click(scene()!)
    fireEvent.pointerDown(document.body)
    expect(words()).toBeUndefined()
    // the host says hello without a second copy of itself, and its words close the hello
    const house = scene()!.closest('.vp-stop')!.querySelector<HTMLElement>('.vp-house')!
    fireEvent.click(house)
    expect(document.querySelector('.vp-hello')).not.toBeNull()
    expect(document.querySelector('.vp-hello .villager')).toBeNull()
    fireEvent.click(scene()!)
    expect(document.querySelector('.vp-hello')).toBeNull()
  })
  it('a door in last year’s street is still found in the new year; another year she picks stays as it is', () => {
    const { unmount } = render(<App books={[...STREET, FOX]} view="village" year={2027} />)
    expect(scene()).not.toBeNull()
    unmount()
    // the street of 2025, picked by itself: the fox lives in another one
    const older = Array.from({ length: 12 }, (_, i) => read(`l${i}`, `L ${i}`, plus('2025-03-01', i), { addedAt: i - 50 }))
    const fox = villagersOn([...older, ...STREET], undefined, D).find((v) => v.animal === 'fox')!
    render(<App books={[...older, ...STREET, FOX]} view="village" year={2025} />)
    const here = [...document.querySelectorAll<HTMLElement>('.vp-stop')].map((s) => s.dataset.stop)
    expect(here.length).toBeGreaterThan(1)
    expect(here).not.toContain(fox.stop)
    expect(scene()).toBeNull()
  })
})

describe('the aquarium', () => {
  it('her book lies on the sand of the newest tank and five fish look at it', () => {
    render(<App books={[...STREET, SEA]} view="aquarium" />)
    const tank = scene()!.closest<HTMLElement>('.aq-tank')!
    expect(tank.dataset.year).toBe('2027')
    // that tank has one fish yet: it looks, and the words say so
    fireEvent.click(scene()!)
    expect(screen.getByText('The Salt Island lies open on the sand. A fish came to look.')).toBeTruthy()
    expect(document.querySelectorAll('.aq-looks')).toHaveLength(1)
    cleanup()
    render(<App books={[...Array.from({ length: 12 }, (_, i) => read(`n${i}`, `N ${i}`, plus(D, -i - 1))), SEA]} view="aquarium" />)
    expect(document.querySelectorAll('.aq-looks')).toHaveLength(5)
    // a tap on it is no food
    fireEvent.click(scene()!)
    expect(document.querySelectorAll('.aq-flake')).toHaveLength(0)
    expect(screen.getByText('The Salt Island lies open on the sand. The fish came to look.')).toBeTruthy()
  })
  it('without such a book nothing is different', () => {
    render(<App books={STREET} view="aquarium" />)
    expect(document.querySelector('.answer, .aq-looks')).toBeNull()
  })
})

describe('the reading nook', () => {
  it('her book takes the place of the open one and the cat sleeps beside it', () => {
    render(<App books={[TEA]} view="nook" />)
    expect(scene()!.getAttribute('aria-label')).toBe('The Tea Garden, open on the daybed, the cat asleep beside it')
    expect(document.querySelectorAll('.nook-guest')).toHaveLength(2)
    expect(document.querySelector('.nook-room-pictures img[src*="open-book"]')).toBeNull()
    fireEvent.click(scene()!)
    expect(within(document.querySelector<HTMLElement>('.nook-answer')!).getByRole('status').textContent).toBe('The cat fell asleep beside The Tea Garden. It is warm there.')
  })
  it('and the room is as it was without one', () => {
    render(<App books={[lucky('Letters')]} view="nook" />)
    expect(document.querySelector('.nook-guest, .answer')).toBeNull()
    expect(document.querySelector('.nook-room-pictures img[src*="open-book"]')).not.toBeNull()
  })
})
