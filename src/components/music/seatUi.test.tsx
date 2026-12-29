import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import type { Book } from '#/lib/library'
import type { OwnChallenge } from '#/lib/ownChallenges'
import type { PieceNote } from '#/lib/music/orchestra'
import { PracticeContext } from '../PracticeContext'
import { SeatContext } from '../SeatContext'

const server: { list: OwnChallenge[]; fail: boolean } = { list: [], fail: false }
vi.mock('#/server/shelf', () => ({
  loadShelf: async () => null,
  saveShelf: async () => ({ updated: 't' }),
  loadChallenges: async () => {
    if (server.fail) throw new Error('offline')
    return structuredClone(server.list)
  },
  saveChallenges: async ({ data }: { data: { challenges: OwnChallenge[] } }) => {
    if (server.fail) throw new Error('offline')
    server.list = structuredClone(data.challenges)
    return true
  },
}))
const played: PieceNote[][] = []
const stopped = vi.fn()
vi.mock('./playPiece', () => ({
  playPiece: (notes: PieceNote[]) => {
    played.push(notes)
    return stopped
  },
}))
vi.mock('#/lib/music/instruments', async (orig) => ({
  ...(await orig<typeof import('#/lib/music/instruments')>()),
  instrumentForSeries: (key: string) => (/dune/i.test(key) ? 'glockenspiel' : /lore/i.test(key) ? 'clarinet' : 'violin'),
}))

const { OrchestraPage } = await import('./OrchestraPage')
const { YearStory } = await import('../YearStory')
const { ConcertTickets } = await import('../ConcertTickets')
const { useOwnChallenges } = await import('../OwnChallenges')
const { useMusicWaiting } = await import('./MusicWaiting')
const { MusicFlat } = await import('../garden/MusicFlat')
const { musicPlaces } = await import('#/lib/garden/musicView')
const { yearLayout } = await import('#/lib/garden/pathView')
const { yearMusic } = await import('#/lib/garden/music')
const { pickSeat, seatIn } = await import('#/lib/music/seat')
const { extrasOf, withExtras } = await import('#/lib/extras')

/** Hanna chooses oboe or clarinet (T-0281, D-0150), on the page and everywhere it shows. */

const TODAY = '2026-12-29'
let n = 0
const series = (name: string, last: string): Book[] =>
  [1, 2].map((i) => ({ id: `u${n++}`, title: `${name} ${i}`, authors: [], color: '#333', addedAt: n, series: name, seriesIndex: i, status: 'read' as const, finished: [i === 2 ? last : `${last.slice(0, 4)}-01-02`] }))
const books = [...series('Dune', '2026-03-01'), ...series('Emma', '2026-04-01'), ...series('Old', '2025-05-01')]
const practice = { days: new Set<string>(), tick: () => {}, ready: true }

function Page({ start, today = TODAY, ready = true, everywhere = true, list = books, children }: { start?: string; today?: string; ready?: boolean; everywhere?: boolean; list?: Book[]; children?: React.ReactNode }) {
  const [seat, setSeat] = useState<string | undefined>(start)
  return (
    <PracticeContext.Provider value={practice}>
      <SeatContext.Provider value={{ seat, pick: (i) => setSeat((s) => pickSeat(s, Number(today.slice(0, 4)), i)), ready, everywhere }}>{children ?? <OrchestraPage books={list} today={today} />}</SeatContext.Provider>
    </PracticeContext.Provider>
  )
}
const line = () => document.querySelector('.orchestra-seat-line')!.textContent
const tap = () => document.querySelector<HTMLElement>('.concert-her-tap')
const onStage = () => [...document.querySelectorAll('.orchestra-stage [data-place]')].map((g) => g.getAttribute('data-instrument'))

beforeEach(() => {
  localStorage.clear()
  played.length = 0
  stopped.mockClear()
  server.list = []
  server.fail = false
})
afterEach(cleanup)

describe('the choice under the stage', () => {
  it('without a choice says oboe, and the page is as it was', () => {
    render(<Page />)
    expect(line()).toBe('You play the oboe.')
    expect(onStage()).toEqual(['violin', 'oboe', 'glockenspiel'])
    expect(screen.queryByText('Oboe · gives the A')).toBeNull()
    expect(screen.queryByRole('group', { name: 'What do you play?' })).toBeNull()
  })
  it('Change opens it, a pick shows at once and it stays open; Done closes it', () => {
    render(<Page />)
    const change = screen.getByRole('button', { name: 'Change' })
    expect(change.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(change)
    expect(screen.getByRole('group', { name: 'What do you play?' })).toBeTruthy()
    expect(screen.getByText('On all your devices')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Clarinet' }))
    expect(line()).toBe('You play the clarinet.')
    expect(screen.getByRole('button', { name: 'Clarinet' }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('button', { name: 'Oboe' }).getAttribute('aria-pressed')).toBe('false')
    // the oboe right of her; the count is unchanged
    expect(onStage()).toEqual(['violin', 'clarinet', 'oboe', 'glockenspiel'])
    expect(document.querySelector('[data-place="oboe:a"] .concert-rise')!.textContent).toBe('A')
    expect(screen.getByText('You and 2 musicians')).toBeTruthy()
    expect(screen.getAllByText('Clarinet · you')).toHaveLength(2)
    expect(screen.getByText('Oboe · gives the A')).toBeTruthy()
    expect(screen.getByRole('img', { name: /Your orchestra: clarinet \(you\), oboe \(gives the A\), glockenspiel \(Dune\), violin \(Emma\)/ })).toBeTruthy()
    const done = screen.getByRole('button', { name: 'Done' })
    expect(done).toBe(change)
    fireEvent.click(done)
    expect(screen.queryByRole('group', { name: 'What do you play?' })).toBeNull()
    expect(line()).toBe('You play the clarinet.')
  })
  it('a tap on her own instrument opens and closes the same choice, for the pointer only', () => {
    render(<Page />)
    expect(document.querySelectorAll('.concert-her-tap')).toHaveLength(1)
    expect(tap()!.getAttribute('aria-hidden')).toBe('true')
    expect(tap()!.hasAttribute('tabindex')).toBe(false)
    fireEvent.click(tap()!)
    expect(screen.getByRole('group', { name: 'What do you play?' })).toBeTruthy()
    fireEvent.click(tap()!)
    expect(screen.queryByRole('group', { name: 'What do you play?' })).toBeNull()
  })
  it('Escape closes it and gives the focus back to Change; an Escape in a form elsewhere does not', () => {
    render(<Page />)
    fireEvent.click(screen.getByRole('button', { name: 'Change' }))
    const other = document.createElement('input')
    document.body.append(other)
    other.focus()
    fireEvent.keyDown(other, { key: 'Escape' })
    expect(screen.getByRole('group', { name: 'What do you play?' })).toBeTruthy()
    screen.getByRole('button', { name: 'Clarinet' }).focus()
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    other.remove()
    expect(screen.queryByRole('group', { name: 'What do you play?' })).toBeNull()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Change' }))
  })
  it('is said once: one polite line, and the drawing’s tap is silent', () => {
    render(<Page />)
    const live = [...document.querySelectorAll('[aria-live], [role="status"]')].filter((x) => /play/.test(x.textContent ?? ''))
    expect(live).toHaveLength(1)
    expect(live[0].getAttribute('aria-live')).toBe('polite')
  })
  it('works in a year without musicians, where there is no stage to tap and no oboe chair', () => {
    render(<Page list={[]} />)
    expect(tap()).toBeNull()
    expect(screen.getByText('Just you and your oboe so far')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Change' }))
    fireEvent.click(screen.getByRole('button', { name: 'Clarinet' }))
    expect(screen.getByText('Just you and your clarinet so far')).toBeTruthy()
    expect(screen.queryByText('Oboe · gives the A')).toBeNull()
  })
  it('while her saved values load, Change is disabled and the instrument does nothing; signed out it says this device', () => {
    const { unmount } = render(<Page ready={false} />)
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Change' }).disabled).toBe(true)
    expect(tap()).toBeNull()
    unmount()
    render(<Page everywhere={false} />)
    fireEvent.click(screen.getByRole('button', { name: 'Change' }))
    expect(screen.getByText('On this device')).toBeTruthy()
  })
  it('a series’ own clarinet stays beside hers', () => {
    render(<Page start="26c" list={[...books, ...series('Lore', '2026-05-01')]} />)
    expect(onStage().filter((i) => i === 'clarinet')).toHaveLength(2)
    expect(document.querySelectorAll('.orchestra-stage .concert-star')).toHaveLength(1)
    expect(screen.getByText('Clarinet · Lore')).toBeTruthy()
  })
})

describe('earlier years', () => {
  it('picked in 2026, 2025 stays oboe and only says so', () => {
    render(<Page start="26c" />)
    fireEvent.click(screen.getByRole('button', { name: 'Change' }))
    fireEvent.click(screen.getByRole('button', { name: '2025' }))
    expect(line()).toBe('You played the oboe in 2025.')
    expect(screen.queryByRole('button', { name: /^(Change|Done)$/ })).toBeNull()
    expect(tap()).toBeNull()
    expect(onStage()).toEqual(['oboe', 'violin'])
    // back in this year the choice is closed again
    fireEvent.click(screen.getByRole('button', { name: '2026' }))
    expect(screen.getByRole('button', { name: 'Change' })).toBeTruthy()
  })
  it('in 2027 the clarinet carries on; picking oboe then leaves 2026 on clarinet, tickets included', () => {
    const tickets = [
      { i: 'c2', d: '2027-01-10', n: 'New year', u: 1 },
      { i: 'c1', d: '2026-12-13', n: 'Winter', u: 1 },
      { i: 'c0', d: '2025-12-13', n: 'Older', u: 1 },
    ]
    render(
      <Page start="26c" today="2027-01-11">
        <OrchestraPage books={books} today="2027-01-11" />
        <ConcertTickets tickets={tickets} />
      </Page>,
    )
    const kinds = () => [...document.querySelectorAll('.concert-ticket-kind')].map((x) => x.textContent)
    expect(line()).toBe('You play the clarinet.')
    expect(kinds()).toEqual(['Admit one · Clarinet', 'Admit one · Clarinet', 'Admit one · Oboe'])
    fireEvent.click(screen.getByRole('button', { name: 'Change' }))
    fireEvent.click(screen.getByRole('button', { name: 'Oboe' }))
    expect(line()).toBe('You play the oboe.')
    expect(kinds()).toEqual(['Admit one · Oboe', 'Admit one · Clarinet', 'Admit one · Oboe'])
    fireEvent.click(screen.getByRole('button', { name: '2026' }))
    expect(line()).toBe('You played the clarinet in 2026.')
  })
})

describe('what she hears', () => {
  const voice = (v: string) => played.at(-1)!.filter((x) => x.voice === v)
  it('▶ plays her tune in the other voice, the same notes; a pick stops it and makes no sound', () => {
    render(<Page />)
    fireEvent.click(screen.getByRole('button', { name: '▶ Play' }))
    const tune = voice('oboe').map(({ at, f, dur }) => [at, f, dur])
    expect(tune.length).toBeGreaterThan(5)
    fireEvent.click(screen.getByRole('button', { name: 'Change' }))
    // the one she already plays changes nothing, also not the music
    fireEvent.click(screen.getByRole('button', { name: 'Oboe' }))
    expect(screen.getByRole('button', { name: '■ Stop' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Clarinet' }))
    expect(stopped).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: '▶ Play' })).toBeTruthy()
    expect(played).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: '▶ Play' }))
    expect(voice('clarinet').map(({ at, f, dur }) => [at, f, dur])).toEqual(tune)
    expect(voice('oboe')).toEqual([])
    // the earlier year plays with that year's instrument
    fireEvent.click(screen.getByRole('button', { name: '2025' }))
    fireEvent.click(screen.getByRole('button', { name: '▶ Play' }))
    expect(voice('oboe').length).toBeGreaterThan(0)
    expect(voice('clarinet')).toEqual([])
  })
  it('the gala medley on a concert day and ▶ Listen on the dashboard play her instrument', () => {
    const Waiting = () => <>{useMusicWaiting(books, TODAY, 0.5)}</>
    render(
      <Page start="26c">
        <OrchestraPage books={books} today={TODAY} concerts={[{ i: 'c1', d: TODAY, n: 'Gala', u: 1 }]} />
        <Waiting />
      </Page>,
    )
    fireEvent.click(document.querySelector<HTMLElement>('.concert-gala button')!)
    expect(voice('clarinet').length).toBeGreaterThan(0)
    expect(voice('oboe')).toEqual([])
    fireEvent.click(screen.getByRole('button', { name: '▶ Listen' }))
    expect(voice('clarinet').length).toBeGreaterThan(0)
    expect(voice('oboe')).toEqual([])
  })
})

describe('the wrap-up and the garden drawing', () => {
  it('the year’s concert and programme name her clarinet, then the oboe', () => {
    render(
      <Page start="26c">
        <YearStory books={books} year={2026} onShowBook={() => {}} onClose={() => {}} />
      </Page>,
    )
    for (let i = 0; i < 30 && !screen.queryByRole('heading', { name: "The year's concert" }); i++) fireEvent.click(screen.getByRole('button', { name: 'Next ›' }))
    expect(screen.getByRole('img', { name: /clarinet \(you\), oboe \(gives the A\)/ })).toBeTruthy()
    expect(document.querySelector('.concert-her-tap')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Next ›' }))
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual(['1. Dune', '2. Emma', 'Clarinet · you', 'Oboe', 'Glockenspiel', 'Violin'])
  })
  it('in the flat garden the A rises from the oboe, wherever it sits', () => {
    const none = new Set<string>()
    const drawn = (seat?: string) => {
      const places = musicPlaces(yearLayout(2, 1, true, true, true), yearMusic(books, 2026, none, none, TODAY, seat))!
      const { container, unmount } = render(
        <svg>
          <MusicFlat places={places} concert />
        </svg>,
      )
      const a = [...container.querySelectorAll('[data-musician]')].filter((g) => g.querySelector('.garden-concert-note')?.textContent === 'A').map((g) => g.getAttribute('data-musician'))
      unmount()
      return a
    }
    expect(drawn()).toEqual(['her'])
    expect(drawn('26c')).toEqual(['oboe:a'])
  })
})

describe('kept (two devices)', () => {
  const C1: OwnChallenge = { id: 'c1', name: 'Fantasy year', target: 10, year: 2026, rule: 'any' }
  const Y = new Date().getFullYear()
  const pick = (i: 'oboe' | 'clarinet') => (now: { seat?: string }) => ({ ...now, seat: pickSeat(now.seat, Y, i) })
  const settle = () => act(async () => void (await new Promise((r) => setTimeout(r, 50))))
  const saved = () => extrasOf(server.list).seat
  const open = async () => {
    const h = renderHook(() => useOwnChallenges('u1'))
    await waitFor(() => expect(h.result.current[9]).not.toBe('waiting'))
    await settle()
    return h
  }

  it('is there after a reload and on her other device', async () => {
    server.list = [C1]
    const a = await open()
    act(() => a.result.current[7](pick('clarinet')))
    await waitFor(() => expect(seatIn(saved(), Y)).toBe('clarinet'))
    a.unmount()
    localStorage.clear()
    const b = await open()
    expect(seatIn(b.result.current[3].seat, Y)).toBe('clarinet')
    expect(seatIn(b.result.current[3].seat, Y - 1)).toBe('oboe')
    expect(b.result.current[0]).toEqual([C1])
  })
  it('a pick made offline goes up at the next visit; the other device’s newer pick is not undone by an old one', async () => {
    server.list = [C1]
    const a = await open()
    server.fail = true
    act(() => a.result.current[7](pick('clarinet')))
    await settle()
    expect(saved()).toBeUndefined()
    a.unmount()
    server.fail = false
    const b = await open()
    expect(seatIn(b.result.current[3].seat, Y)).toBe('clarinet')
    expect(seatIn(saved(), Y)).toBe('clarinet')
    b.unmount()
    // the other device picks the oboe again: nothing waits here any more, so it holds
    server.list = withExtras([C1], {}, Y)
    const c = await open()
    expect(seatIn(c.result.current[3].seat, Y)).toBe('oboe')
    expect(saved()).toBeUndefined()
  })
  it('a view that loaded before the pick can’t undo it with a save of something else', async () => {
    server.list = [C1]
    const a = await open()
    const stale = a.result.current[3]
    act(() => a.result.current[7](pick('clarinet')))
    await settle()
    act(() => a.result.current[4]({ ...stale, goals: { m: { k: 'b', n: 4 } } }))
    await settle()
    expect(seatIn(saved(), Y)).toBe('clarinet')
    expect(extrasOf(server.list).goals).toEqual({ m: { k: 'b', n: 4 } })
  })
})
