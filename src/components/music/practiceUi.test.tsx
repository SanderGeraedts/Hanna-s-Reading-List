import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import type { Book } from '#/lib/library'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))
vi.mock('#/server/openLibrary', () => ({
  searchBooks: async () => [],
  getWorkDetails: async () => null,
  browseBooks: async () => [],
  lookupIsbn: async () => null,
  getPublishDate: async () => null,
  getCoverChoices: async () => [],
}))

const { PracticeContext } = await import('../PracticeContext')
const { PracticeLine } = await import('./PracticeLine')
const { YourWeekCard } = await import('../YourWeekCard')
const { CalendarPage } = await import('../CalendarPage')
const { yourWeek } = await import('#/lib/yourWeek')
const { DEFAULT_ROOM, ROOM_EXTRAS, cleanRoom } = await import('#/lib/room')
const { buildMusicCorner } = await import('./MusicCorner')
const { drawCost } = await import('../creatures/shopModels')

/** Music practice on screen (T-0156 Done when 1, 6, 7, 8, 9). */

const TODAY = '2026-11-29'
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(`${TODAY}T10:00:00`))
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

function Live({ start = [] as string[], ready = true }) {
  const [days, setDays] = useState(new Set(start))
  const tick = (on: boolean) =>
    setDays((d) => {
      const n = new Set(d)
      if (on) n.add(TODAY)
      else n.delete(TODAY)
      return n
    })
  return (
    <PracticeContext.Provider value={{ days, tick, ready }}>
      <p>Streak line</p>
      <PracticeLine today={TODAY} />
    </PracticeContext.Provider>
  )
}

describe('the 🎵 Practised today line (Design A1)', () => {
  it('is one toggle button with aria-pressed that reads "🎵 Practised today"', () => {
    render(<Live />)
    const b = screen.getByRole('button', { name: 'Practised today' })
    expect(b.textContent).toBe('🎵 Practised today')
    expect(b.getAttribute('aria-pressed')).toBe('false')
    fireEvent.click(b)
    expect(b.getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('status').textContent).toBe('Practised today, ticked')
    fireEvent.click(b)
    expect(b.getAttribute('aria-pressed')).toBe('false')
    expect(screen.getByRole('status').textContent).toBe('Practised today, not ticked')
  })
  it('is a real button, so Space and Enter toggle it', () => {
    render(<Live />)
    expect(screen.getByRole('button', { name: 'Practised today' }).tagName).toBe('BUTTON')
  })
  it('is unticked and disabled while the shelf loads', () => {
    render(<Live start={[TODAY]} ready={false} />)
    const b = screen.getByRole('button', { name: 'Practised today' }) as HTMLButtonElement
    expect(b.disabled).toBe(true)
    expect(b.getAttribute('aria-pressed')).toBe('false')
  })
})

const read = (days: string[]): Book => ({ id: 'b', title: 'Dune', authors: [], color: '#333', status: 'reading', addedAt: 0, readingLog: Object.fromEntries(days.map((d) => [d, 0.1])) })

describe('Your week (Design A2)', () => {
  const show = (practised: string[]) =>
    render(
      <PracticeContext.Provider value={{ days: new Set(practised), tick: () => {}, ready: true }}>
        <YourWeekCard week={yourWeek([read(['2026-11-24'])], TODAY)} onShowBook={() => {}} />
      </PracticeContext.Provider>,
    )
  it('says "Practised N of 7 days" for 1 or more', () => {
    show(['2026-11-23', '2026-11-25', '2026-11-29', '2026-11-20'])
    expect(screen.getByText('🎵 Practised 3 of 7 days')).toBeTruthy()
  })
  it('says nothing about practice for a week with 0', () => {
    show(['2026-11-20'])
    expect(screen.queryByText(/Practised/)).toBeNull()
  })
})

describe('the Calendar (Design A3)', () => {
  it('marks 🎵 on practised days only, and says so in the day’s name and details', () => {
    render(
      <PracticeContext.Provider value={{ days: new Set(['2026-11-10']), tick: () => {}, ready: true }}>
        <CalendarPage books={[read(['2026-11-11'])]} onShowBook={() => {}} onUpdate={() => {}} startDay="2026-11-10" />
      </PracticeContext.Provider>,
    )
    const day = (n: number) => screen.getAllByRole('button').find((b) => (b.getAttribute('aria-label') ?? '').startsWith(`${n} November`))!
    expect(day(10).getAttribute('aria-label')).toMatch(/, practised$/)
    expect(day(10).textContent).toContain('🎵')
    expect(day(11).textContent).not.toContain('🎵')
    expect(day(11).getAttribute('aria-label')).not.toMatch(/practised/)
    expect(screen.getByText('🎵 Practised')).toBeTruthy()
  })
})

describe('the music corner (Design A4)', () => {
  it('is on by default under Your room, after Seasonal decorations; an older room counts as on', () => {
    expect(DEFAULT_ROOM.musicCorner).toBe(true)
    expect(cleanRoom({}).musicCorner).toBe(true)
    expect(cleanRoom({ musicCorner: false }).musicCorner).toBe(false)
    const keys = ROOM_EXTRAS.map((e) => e.key)
    expect(keys.indexOf('musicCorner')).toBe(keys.indexOf('seasonal') + 1)
    expect(ROOM_EXTRAS.find((e) => e.key === 'musicCorner')!.label).toBe('Music corner')
  })
  it('stays inside 3 draw calls and 3,000 triangles, with its note showing', () => {
    const { group, note } = buildMusicCorner()
    note.visible = true
    const cost = drawCost(group, false)
    expect(cost.calls).toBeLessThanOrEqual(3)
    expect(cost.triangles).toBeLessThanOrEqual(3000)
  })
})
