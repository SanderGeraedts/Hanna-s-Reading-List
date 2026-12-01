import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react'
import type { Book } from '#/lib/library'
import type { OwnChallenge } from '#/lib/ownChallenges'

/** The tester's own checks for T-0156 on screen: practice through a reload, the sounds, the credits, the concert. */

const server: { list: OwnChallenge[]; fail: boolean; saves: OwnChallenge[][] } = { list: [], fail: false, saves: [] }
vi.mock('#/server/shelf', () => ({
  loadShelf: async () => null,
  saveShelf: async () => ({ updated: 't' }),
  loadChallenges: async () => structuredClone(server.list),
  saveChallenges: async ({ data }: { data: { challenges: OwnChallenge[] } }) => {
    if (server.fail) throw new Error('offline')
    server.saves.push(data.challenges)
    server.list = structuredClone(data.challenges)
    return true
  },
}))

const { useOwnChallenges } = await import('../OwnChallenges')
const { practised, setPractised } = await import('#/lib/practice')
const { CalmSounds } = await import('./CalmSounds')
const { SOUND_CREDITS } = await import('./SoundCredits')
const { MOOD_FILES } = await import('#/lib/sounds')
const { DEFAULT_ROOM } = await import('#/lib/room')
const { PracticeContext } = await import('../PracticeContext')
const { YearStory } = await import('../YearStory')
const { YourWeekCard } = await import('../YourWeekCard')
const { yourWeek } = await import('#/lib/yourWeek')

const TODAY = '2026-11-29'
const C1: OwnChallenge = { id: 'c1', name: 'Fantasy year', target: 10, year: 2026, rule: 'any' }

beforeEach(() => {
  localStorage.clear()
  server.list = [C1]
  server.fail = false
  server.saves = []
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const tickToday = (on: boolean) => (now: { practice?: Record<string, string> }) => ({ ...now, practice: setPractised(now.practice, TODAY, on) })

describe('practice survives a reload', () => {
  it('signed out: ticked, reloaded, still ticked; unticked, reloaded, still unticked', async () => {
    const a = renderHook(() => useOwnChallenges(null))
    act(() => a.result.current[7](tickToday(true)))
    a.unmount()
    const b = renderHook(() => useOwnChallenges(null))
    expect(practised(b.result.current[3].practice, TODAY)).toBe(true)
    act(() => b.result.current[7](tickToday(false)))
    b.unmount()
    const c = renderHook(() => useOwnChallenges(null))
    expect(practised(c.result.current[3].practice, TODAY)).toBe(false)
  })
  it('signed in: the tick reaches the server and comes back after a reload', async () => {
    const a = renderHook(() => useOwnChallenges('u1'))
    await waitFor(() => expect(a.result.current[0]).toHaveLength(1))
    act(() => a.result.current[7](tickToday(true)))
    await waitFor(() => expect(server.saves).toHaveLength(1))
    a.unmount()
    localStorage.clear()
    const b = renderHook(() => useOwnChallenges('u1'))
    await waitFor(() => expect(practised(b.result.current[3].practice, TODAY)).toBe(true))
    expect(b.result.current[0]).toHaveLength(1)
  })
  it('signed in: a tick made while the save fails (no signal) is still there after a reload with signal', async () => {
    const a = renderHook(() => useOwnChallenges('u1'))
    await waitFor(() => expect(a.result.current[0]).toHaveLength(1))
    server.fail = true
    act(() => a.result.current[7](tickToday(true)))
    expect(practised(a.result.current[3].practice, TODAY)).toBe(true)
    await waitFor(() => expect(a.result.current[2]).toBe(true))
    a.unmount()
    server.fail = false
    const b = renderHook(() => useOwnChallenges('u1'))
    await waitFor(() => expect(b.result.current[0]).toHaveLength(1))
    // give the load its turn
    await act(async () => {
      await new Promise((r) => setTimeout(r, 50))
    })
    expect(practised(b.result.current[3].practice, TODAY)).toBe(true)
  })
})

describe('calm sounds: nothing loads while off', () => {
  const stubAudio = () => {
    const made = vi.fn()
    const fetched = vi.fn(async () => ({ ok: false }))
    const node = () => ({ connect: () => node(), disconnect: () => {}, gain: { value: 0, setTargetAtTime: () => {}, setValueAtTime: () => {}, linearRampToValueAtTime: () => {} } })
    vi.stubGlobal(
      'AudioContext',
      class {
        state = 'running'
        currentTime = 0
        destination = {}
        constructor() {
          made()
        }
        createGain = node
        resume = async () => {}
        close = async () => {}
      },
    )
    vi.stubGlobal('fetch', fetched)
    return { made, fetched }
  }
  it('a fresh room has the sounds off', () => {
    expect(DEFAULT_ROOM.calmSounds).toBe(false)
  })
  it('off, then taps and keys: no audio context, no fetch', () => {
    const { made, fetched } = stubAudio()
    render(<CalmSounds on={false} mix="both" volume={0.25} />)
    for (let i = 0; i < 3; i++) {
      fireEvent.pointerDown(window)
      fireEvent.keyDown(window, { key: 'Enter' })
    }
    expect(made).not.toHaveBeenCalled()
    expect(fetched).not.toHaveBeenCalled()
  })
  it('on and then off again: after off, taps create nothing new and fetch nothing', async () => {
    const { made, fetched } = stubAudio()
    const view = render(<CalmSounds on mix="woodwinds" volume={0.25} />)
    expect(made).toHaveBeenCalledTimes(1)
    view.rerender(<CalmSounds on={false} mix="woodwinds" volume={0.25} />)
    made.mockClear()
    fireEvent.pointerDown(window)
    fireEvent.keyDown(window, { key: 'a' })
    await act(async () => {
      await new Promise((r) => setTimeout(r, 20))
    })
    expect(made).not.toHaveBeenCalled()
    // woodwinds only never fetch a recording
    expect(fetched).not.toHaveBeenCalled()
  })
  it('on with nature: fetches only a bundled recording of the room’s mood, and a failed fetch is quiet', async () => {
    const { fetched } = stubAudio()
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-10-10T12:00:00'))
    render(<CalmSounds on mix="nature" volume={0.25} />)
    await act(async () => {
      await new Promise((r) => setTimeout(r, 20))
    })
    vi.useRealTimers()
    expect(fetched).toHaveBeenCalledTimes(1)
    expect(Object.values(MOOD_FILES)).toContain((fetched.mock.calls[0] as unknown[])[0])
  })
})

describe('sound credits for each recording (D-0128 §5)', () => {
  const dir = join(process.cwd(), 'public', 'sounds')
  const files = readdirSync(dir).filter((f) => !f.endsWith('.md'))
  const credits = readFileSync(join(dir, 'CREDITS.md'), 'utf8')
  it('every file in the folder has a row with a source, an author and CC0, and the panel lists the same source', () => {
    expect(files.length).toBeGreaterThan(0)
    for (const f of files) {
      const row = credits.split('\n').find((l) => l.includes(`\`${f}\``))
      expect(row, f).toBeTruthy()
      const cells = row!.split('|').map((c) => c.trim())
      expect(cells[5], f).toMatch(/^CC0/)
      expect(cells[4].length, f).toBeGreaterThan(0)
      const url = cells[3].match(/https:\/\/\S+/)![0]
      expect(SOUND_CREDITS.some((c) => c.source === url && c.author === cells[4]), f).toBe(true)
    }
    // and nothing in the panel without a file
    expect(SOUND_CREDITS).toHaveLength(files.length)
  })
  it('the app only ever asks for files that are in the folder', () => {
    for (const p of Object.values(MOOD_FILES)) expect(files).toContain(p!.split('/').pop())
  })
})

let n = 0
const series = (name: string, last: string, genres: string[]): Book[] =>
  [1, 2].map((i) => ({ id: `s${n++}`, title: `${name} ${i}`, authors: [], color: '#333', addedAt: n, series: name, seriesIndex: i, status: 'read' as const, finished: [i === 2 ? last : '2026-01-02'], genres }))

describe('the year-end concert on screen', () => {
  const walkTo = (title: string) => {
    for (let i = 0; i < 30 && !screen.queryByRole('heading', { name: title }); i++) fireEvent.click(screen.getByRole('button', { name: 'Next ›' }))
  }
  it('shows "N practice days" counted from her ticks of that year', () => {
    const books = [...series('Dune', '2026-03-01', ['Science fiction'])]
    render(
      <PracticeContext.Provider value={{ days: new Set(['2025-05-05', '2026-01-03', '2026-02-04']), tick: () => {}, ready: true }}>
        <YearStory books={books} year={2026} onShowBook={() => {}} onClose={() => {}} />
      </PracticeContext.Provider>,
    )
    walkTo("The year's concert")
    expect(screen.getByText('2 practice days')).toBeTruthy()
    expect(screen.getByText('From: Dune')).toBeTruthy()
  })
  it('a year whose series were all finished in another year has no concert', () => {
    const books = [...series('Emma', '2025-04-01', ['Classics'])]
    render(<YearStory books={books} year={2026} onShowBook={() => {}} onClose={() => {}} />)
    walkTo('2026 in books')
    expect(screen.queryByText('Concert programme')).toBeNull()
    expect(screen.queryByRole('heading', { name: "The year's concert" })).toBeNull()
  })
})

describe('no message about a missed practice day', () => {
  it('Your week with practice on other weeks only says nothing about practice', () => {
    const read: Book = { id: 'r', title: 'Dune', authors: [], color: '#333', status: 'reading', addedAt: 0, readingLog: { '2026-11-24': 0.1 } }
    const { container } = render(
      <PracticeContext.Provider value={{ days: new Set(['2026-11-16', '2026-11-22']), tick: () => {}, ready: true }}>
        <YourWeekCard week={yourWeek([read], TODAY)} onShowBook={() => {}} />
      </PracticeContext.Provider>,
    )
    expect(container.textContent).not.toMatch(/practi|miss|🎵/i)
  })
})
