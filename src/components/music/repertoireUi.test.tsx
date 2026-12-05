import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import type { Book } from '#/lib/library'
import { PracticeContext } from '../PracticeContext'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))
vi.mock('#/lib/music/instruments', async (orig) => ({
  ...(await orig<typeof import('#/lib/music/instruments')>()),
  instrumentForSeries: (key: string) => (/dune/i.test(key) ? 'glockenspiel' : 'violin'),
}))

const { OrchestraPage } = await import('./OrchestraPage')
import type { SintRecord } from '#/lib/sintStore'
const { useMusicWaiting, MUSIC_LEARNED_SEEN, MUSIC_ASK_SEEN } = await import('./MusicWaiting')

/** The orchestra's repertoire, the Sinterklaas liedjes and the December pieces (Hanna, 5 December 2026). */

let n = 0
const series = (name: string, last: string): Book[] =>
  [1, 2].map((i) => ({ id: `q${n++}`, title: `${name} ${i}`, authors: [], color: '#333', addedAt: n, series: name, seriesIndex: i, status: 'read' as const, finished: [i === 2 ? last : '2025-01-02'] }))
const four = [...series('Dune', '2026-03-01'), ...series('Emma', '2026-04-01'), ...series('Ivy', '2026-05-01'), ...series('Oak', '2026-06-01')]
const reader = (days: string[]): Book => ({ id: 'r', title: 'Reading', authors: [], color: '#333', addedAt: 0, status: 'reading', readingLog: Object.fromEntries(days.map((d) => [d, 0.2])) })

let made = 0
class FakeAudio {
  currentTime = 0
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

const show = (books: Book[], today: string, sint?: SintRecord) =>
  render(
    <PracticeContext.Provider value={{ days: new Set<string>(), tick: vi.fn(), ready: true }}>
      <OrchestraPage books={books} today={today} sint={sint} />
    </PracticeContext.Provider>,
  )

describe('the Repertoire on the Orchestra tab', () => {
  it('lists the pieces this year’s orchestra learned, newest first, each with one line and its own ▶', () => {
    vi.useFakeTimers()
    show(four, '2026-07-01')
    const card = screen.getByRole('region', { name: 'Repertoire' })
    const names = within(card)
      .getAllByRole('listitem')
      .map((li) => li.querySelector('strong')?.textContent)
    expect(names).toEqual(['Minuet in G', 'Ode to Joy'])
    expect(within(card).getByText(/Anna Magdalena Bach's notebook in 1725/)).toBeTruthy()
    expect(within(card).getByText('2 more musicians and the orchestra learns Für Elise.')).toBeTruthy()
    // no seasonal lists in July
    expect(within(card).queryByText('🎄 December')).toBeNull()
    expect(made).toBe(0)
    fireEvent.click(within(card).getByRole('button', { name: 'Play Ode to Joy' }))
    expect(made).toBe(1)
    expect(within(card).getByRole('button', { name: 'Stop Ode to Joy' }).getAttribute('aria-pressed')).toBe('true')
    // one thing at a time: the header ▶ shows Stop and stops it
    fireEvent.click(screen.getByRole('button', { name: '■ Stop' }))
    expect(within(card).getByRole('button', { name: 'Play Ode to Joy' })).toBeTruthy()
  })

  it('says how the first piece comes while there is none', () => {
    show([], '2026-07-01')
    expect(screen.getByText('The orchestra learns its first piece when two musicians have joined.')).toBeTruthy()
    expect(document.querySelector('.orchestra-today')).toBeNull()
  })

  it('in the Sinterklaas weeks and December: a liedje per liedje morning in her shoe and a piece per opened door; ▶ plays a liedje until the 5th', () => {
    // shoe evenings 14, 17 and 20 November: the mornings of 15, 18 and 21 November bring liedjes (sinterklaasShoe.ts)
    show([...four, reader(['2026-11-15', '2026-11-20', '2026-12-02'])], '2026-12-02', { y: 2026, e: 1 + 8 + 64 })
    const card = screen.getByRole('region', { name: 'Repertoire' })
    expect(within(card).getByText('🎁 Sinterklaas')).toBeTruthy()
    expect(within(card).getByText('🎄 December')).toBeTruthy()
    expect(within(card).getByText('Zie ginds komt de stoomboot')).toBeTruthy()
    expect(within(card).getByText('Hoor de wind waait door de bomen')).toBeTruthy()
    // door 2 is open: Jingle Bells and Deck the Halls
    expect(within(card).getByText('Jingle Bells')).toBeTruthy()
    expect(within(card).getByText('Deck the Halls')).toBeTruthy()
    expect(within(card).queryByText('O Christmas Tree')).toBeNull()
    expect(document.querySelector('.orchestra-today')?.textContent).toMatch(/^Today's liedje: /)
  })

  it('plays a December piece on the 6th and after, and the lists say how they fill while empty', () => {
    const { unmount } = show([...four, reader(['2026-12-06'])], '2026-12-06')
    expect(document.querySelector('.orchestra-today')?.textContent).toMatch(/^Today's Christmas piece: /)
    unmount()
    show(four, '2026-12-01')
    expect(screen.getByText('Put your shoe out on an evening you read: some mornings it holds a new liedje.')).toBeTruthy()
    expect(screen.getByText('Every Advent door you open adds a Christmas piece.')).toBeTruthy()
  })
})

function Waiting({ books, today }: { books: Book[]; today: string }) {
  const node = useMusicWaiting(books, today, 0.25)
  return <div data-testid="waiting">{node ?? 'nothing'}</div>
}

describe('Waiting for you: the orchestra learned a new piece', () => {
  it('says it once, never plays by itself, ▶ Listen plays it and Nice puts it away', () => {
    vi.useFakeTimers()
    render(<Waiting books={four} today="2026-07-01" />)
    expect(screen.getByText('Your orchestra learned Minuet in G!')).toBeTruthy()
    expect(made).toBe(0)
    fireEvent.click(screen.getByRole('button', { name: '▶ Listen' }))
    expect(made).toBe(1)
    expect(localStorage.getItem(MUSIC_LEARNED_SEEN)).toBe('2026:2')
    // still there while she listens
    expect(screen.getByRole('button', { name: '■ Stop' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Nice' }))
    expect(screen.getByTestId('waiting').textContent).toBe('nothing')
    cleanup()
    render(<Waiting books={four} today="2026-07-01" />)
    expect(screen.getByTestId('waiting').textContent).toBe('nothing')
  })

  it('says nothing without a learned piece', () => {
    render(<Waiting books={series('Solo', '2026-03-01')} today="2026-07-01" />)
    expect(screen.getByTestId('waiting').textContent).toBe('nothing')
  })

  it('asks for a new music batch in the month before the intocht of a year without one, until Not now', () => {
    localStorage.setItem(MUSIC_LEARNED_SEEN, '2027:9')
    render(<Waiting books={[]} today="2027-11-01" />)
    expect(screen.getByText('Time to ask for a new batch of Sinterklaas and Christmas music!')).toBeTruthy()
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Not now' }))
    })
    expect(localStorage.getItem(MUSIC_ASK_SEEN)).toBe('2027')
    expect(screen.getByTestId('waiting').textContent).toBe('nothing')
  })
})
