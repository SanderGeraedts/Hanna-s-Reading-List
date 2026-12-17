import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { Book } from '#/lib/library'
import { PracticeContext } from '../PracticeContext'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))
// each series has its own random instrument (Hanna, 3 December 2026): fixed here so the screens can be checked
vi.mock('#/lib/music/instruments', async (orig) => ({
  ...(await orig<typeof import('#/lib/music/instruments')>()),
  instrumentForSeries: (key: string) => (/dune/i.test(key) ? 'glockenspiel' : 'violin'),
}))

const { OrchestraPage } = await import('./OrchestraPage')
const { NightStage } = await import('./NightStage')
const { nightStage } = await import('#/lib/music/nightStage')

/** The 🎻 Orchestra tab (Hanna, 2 Dec 2026): stage, practice, concerts, who's in it, ▶ Play. */

const TODAY = '2026-12-02'
let n = 0
const series = (name: string, last: string, genres: string[]): Book[] =>
  [1, 2].map((i) => ({ id: `q${n++}`, title: `${name} ${i}`, authors: [], color: '#333', addedAt: n, series: name, seriesIndex: i, status: 'read' as const, finished: [i === 2 ? last : '2025-01-02'], genres }))
const started: Book[] = [
  { id: 'h1', title: 'Hobbit 1', authors: [], color: '#333', addedAt: 1, series: 'Hobbit', seriesIndex: 1, status: 'read', finished: ['2026-10-01'] },
  { id: 'h2', title: 'Hobbit 2', authors: [], color: '#333', addedAt: 2, series: 'Hobbit', seriesIndex: 2, status: 'want' },
]
const books = [...series('Dune', '2026-03-01', ['Science fiction']), ...series('Emma', '2026-04-01', ['Classics']), ...series('Old', '2025-05-01', ['Fantasy']), ...started]

const practice = (days: string[]) => ({ days: new Set(days), tick: vi.fn(), ready: true })

let made = 0
class FakeAudio {
  currentTime = 0
  state = 'running'
  destination = {}
  constructor() {
    made++
  }
  private node = () => ({ connect: (x: unknown) => x ?? this.node(), gain: { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {} } })
  createGain = () => this.node()
  createBiquadFilter = () => ({ ...this.node(), type: '', frequency: { value: 0 } })
  createOscillator = () => ({ ...this.node(), type: '', frequency: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, start() {}, stop() {} })
  resume = async () => {}
  close = async () => {}
}

beforeEach(() => {
  made = 0
  localStorage.clear()
  ;(window as unknown as { AudioContext: unknown }).AudioContext = FakeAudio
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const show = (days: string[] = ['2026-12-01']) =>
  render(
    <PracticeContext.Provider value={practice(days)}>
      <OrchestraPage books={books} today={TODAY} />
    </PracticeContext.Provider>,
  )

describe('the evening concert on the Night page (T-0234)', () => {
  it('is the same stage with a smaller heading, and still plays', () => {
    render(
      <PracticeContext.Provider value={practice(['2026-12-01'])}>
        <OrchestraPage embedded books={books} today={TODAY} />
      </PracticeContext.Provider>,
    )
    expect(screen.queryByRole('heading', { name: '🎻 Orchestra' })).toBeNull()
    expect(screen.getByRole('heading', { name: '🎻 Evening concert' })).toBeTruthy()
    expect(screen.getByText('You and 2 musicians')).toBeTruthy()
    expect(screen.getByRole('button', { name: '▶ Play' }).getAttribute('aria-pressed')).toBe('false')
  })
})

describe('the Orchestra tab', () => {
  it("shows the stage with her oboe and this year's musicians, who brought them and what brings the next", () => {
    const { container } = show()
    expect(screen.getByRole('heading', { name: '🎻 Orchestra' })).toBeTruthy()
    expect(screen.getByText('You and 2 musicians')).toBeTruthy()
    // the stage is the concert view from the year story (Hanna, 2 December), not a plain 3D stage
    expect(container.querySelector('.orchestra-stage [role="img"]')).toBeTruthy()
    expect(screen.getAllByText('Oboe · you').length).toBeGreaterThan(0)
    expect(screen.getByText('Glockenspiel · Dune')).toBeTruthy()
    expect(screen.getByText(/Brought by finishing the Emma series on 1 April/)).toBeTruthy()
    expect(screen.getByText('Finish Hobbit (1 book to go) and a violin joins.')).toBeTruthy()
  })

  it('has the practice tick and a month of practice days', () => {
    show(['2026-12-01', '2026-12-02'])
    expect(screen.getByRole('button', { name: 'Practised today' }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByLabelText('1, practised')).toBeTruthy()
    expect(screen.getByText('2 practice days in December')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Month before' }))
    expect(screen.getByText('November 2026')).toBeTruthy()
  })

  it("has this year's concert and programme, and earlier years to look back on", () => {
    show()
    expect(screen.getByRole('heading', { name: "This year's concert" })).toBeTruthy()
    expect(screen.getByRole('img', { name: /The year's concert: 2 musicians, from Dune, Emma.*\. Your orchestra: oboe \(you\), glockenspiel \(Dune\), violin \(Emma\)/ })).toBeTruthy()
    // the stage shows instruments, not figures (Hanna, 2 December)
    expect(document.querySelector('.orchestra-stage [data-place="her"][data-instrument="oboe"]')).not.toBeNull()
    expect(document.querySelector('.orchestra-stage .garden-musician')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '🎼 2025 · 1 musician' }))
    expect(screen.getByRole('heading', { name: 'The 2025 concert' })).toBeTruthy()
    expect(screen.getByText('Violin · Old')).toBeTruthy()
  })

  it('a new musician gets their concert once on this device, silently', () => {
    show()
    expect(screen.getByText('2 new musicians joined 🎵')).toBeTruthy()
    expect(made).toBe(0)
    cleanup()
    show()
    expect(screen.queryByText('2 new musicians joined 🎵')).toBeNull()
  })

  it('plays nothing by itself; ▶ Play plays the newest piece of the year and then stops, and nothing on the stage moves meanwhile', () => {
    vi.useFakeTimers()
    const { container } = show()
    expect(made).toBe(0)
    // two musicians this year: the orchestra knows Ode to Joy (Hanna, 5 December 2026)
    expect(container.querySelector('.orchestra-today')?.textContent).toBe('Newest piece: Ode to Joy · Ludwig van Beethoven')
    const play = screen.getByRole('button', { name: '▶ Play' })
    fireEvent.click(play)
    expect(made).toBe(1)
    expect(screen.getByRole('button', { name: '■ Stop' }).getAttribute('aria-pressed')).toBe('true')
    expect(container.querySelector('.orchestra-stage.orchestra-still')).toBeTruthy()
    expect(container.querySelector('.concert-slide.playing')).toBeNull()
    act(() => {
      vi.advanceTimersByTime(60_000)
    })
    expect(container.querySelector('.orchestra-still')).toBeNull()
    expect(screen.getByRole('button', { name: '▶ Play' })).toBeTruthy()
    expect(made).toBe(1)
  })
})

describe('the night stage (TODO LIST parts 16 and 17): on the 🌙 Night page now (4 Dec 2026)', () => {
  const nights = (count: number): Book => ({
    id: 'sleepy',
    title: 'Sleepy',
    authors: [],
    color: '#333',
    addedAt: 99,
    status: 'reading',
    sleepRead: true,
    readingLog: Object.fromEntries(Array.from({ length: count }, (_, i) => [new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10), 0.1])),
  })
  const showOrchestra = (count: number, onOpenNight = vi.fn()) =>
    render(
      <PracticeContext.Provider value={practice([])}>
        <OrchestraPage books={[...books, nights(count)]} today={TODAY} onOpenNight={onOpenNight} />
      </PracticeContext.Provider>,
    )
  const showNight = (count: number, hour: number) => render(<NightStage stage={nightStage([nights(count)], 2026, TODAY)} volume={0.3} hour={hour} />)

  it('leaves a "🌙 Night stage →" link on the Orchestra page, and no night stage of its own', () => {
    show()
    expect(screen.queryByRole('button', { name: '🌙 Night stage →' })).toBeNull()
    cleanup()
    const onOpenNight = vi.fn()
    const { container } = showOrchestra(65, onOpenNight)
    expect(container.querySelector('.night-stage')).toBeNull()
    // the orchestra is still the same two musicians
    expect(screen.getByText('You and 2 musicians')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '🌙 Night stage →' }))
    expect(onOpenNight).toHaveBeenCalled()
  })

  it('has one instrument per 30 nights, glowing after 22:00', () => {
    const { container } = showNight(65, 23)
    expect(container.querySelectorAll('.night-stage [data-night-instrument]')).toHaveLength(2)
    expect(container.querySelector('.night-stage-scene.late')).not.toBeNull()
    expect(screen.getByText(/2 night instruments from 65 sleep-read nights in 2026/)).toBeTruthy()
    cleanup()
    const day = showNight(65, 14)
    expect(day.container.querySelector('.night-stage-scene.late')).toBeNull()
  })

  it("waits for its first instrument, with no play button, and ▶ plays Brahms' lullaby once, then stops", () => {
    showNight(10, 12)
    expect(screen.getByText(/waits for its first instrument: 20 more nights/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: "▶ Brahms' lullaby" })).toBeNull()
    cleanup()
    vi.useFakeTimers()
    showNight(30, 12)
    expect(made).toBe(0)
    fireEvent.click(screen.getByRole('button', { name: "▶ Brahms' lullaby" }))
    expect(made).toBe(1)
    expect(screen.getByRole('button', { name: '■ Stop' }).getAttribute('aria-pressed')).toBe('true')
    act(() => {
      vi.advanceTimersByTime(40_000)
    })
    expect(screen.getByRole('button', { name: "▶ Brahms' lullaby" })).toBeTruthy()
    expect(made).toBe(1)
  })
})
