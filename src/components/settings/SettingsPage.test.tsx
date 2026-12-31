import { StrictMode, useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { OwnChallenge } from '#/lib/ownChallenges'
import type { Extras } from '#/lib/extras'
import { setSlow } from '#/lib/slowBooksStore'

/** ⚙️ Settings (T-0274), with her account's list on a pretend server that can be slow or away. */

const server: { list: OwnChallenge[]; answer: null | (() => void); mode: 'now' | 'wait' | 'fail'; failSave: boolean; saves: OwnChallenge[][] } = { list: [], answer: null, mode: 'now', failSave: false, saves: [] }
vi.mock('#/server/shelf', () => ({
  loadShelf: async () => null,
  saveShelf: async () => ({ updated: 't' }),
  loadChallenges: async () => {
    if (server.mode === 'fail') throw new Error('offline')
    if (server.mode === 'wait') await new Promise<void>((r) => (server.answer = r))
    return structuredClone(server.list)
  },
  saveChallenges: async ({ data }: { data: { challenges: OwnChallenge[] } }) => {
    if (server.failSave) throw new Error('offline')
    server.saves.push(data.challenges)
    server.list = structuredClone(data.challenges)
    return true
  },
}))
const support = vi.fn(() => 'ok')
vi.mock('#/lib/pushClient', () => ({ reminderSupport: () => support(), reminderOn: async () => false, turnReminderOn: async () => null, turnReminderOff: async () => {} }))

const { REST_MS, SettingsPage } = await import('./SettingsPage')
const { useOwnChallenges } = await import('../OwnChallenges')
const { useDartsFrom } = await import('../darts/useDarts')
const { useRoom } = await import('../useRoom')
const { extrasEntry, extrasFrom } = await import('#/lib/extras')
const { MAX_CHALLENGES } = await import('#/lib/ownChallenges')
const { SettingsLink } = await import('../darts/SettingsLink')
const { useOpenSettingsRequests } = await import('./openSettings')

const ME = 'account1'
const SAVED: Extras = { darts: { n: 'Queen', o: 'Wormy', k: '2026-12-01' }, holiday: { f: '2099-07-01', t: '2099-07-09' } }
const ROOM = 'hannas-reading-list:room'
const online = (on: boolean) => Object.defineProperty(navigator, 'onLine', { configurable: true, value: on })

/** The page as the app gives it its state: one useRoom and one set of extras. */
function App({ accountId = ME as string | null, section }: { accountId?: string | null; section?: 'darts' | 'room' }) {
  const [room, setRoom] = useRoom()
  const [, , notSent, extras, saveExtras, , , updateExtras, , known] = useOwnChallenges(accountId)
  const darts = useDartsFrom({ accountId, signedIn: !!accountId, notSent, extras, saveExtras }, [], '2026-12-28')
  const [asked, setAsked] = useState(0)
  return (
    <>
      <button onClick={() => setAsked(asked + 1)}>ask</button>
      <SettingsPage
        books={[]}
        room={room}
        onRoom={setRoom}
        darts={darts}
        dartsLook={darts.game ? { note: null } : null}
        holiday={extras.holiday}
        onHoliday={(change) => updateExtras((now) => ({ ...now, holiday: change(now.holiday) }))}
        slow={extras.slow}
        onSlow={(which, on) => updateExtras((now) => ({ ...now, slow: setSlow(now.slow, which, on) }))}
        known={known}
        account={accountId ? { email: 'reader@example.com', sync: 'saved', onSignOut: async () => {} } : undefined}
        section={section}
        asked={asked}
        onStorytel={() => {}}
        onDecorate={() => {}}
      />
    </>
  )
}
const nick = () => screen.getByLabelText('Nickname') as HTMLInputElement
const onServer = () => extrasFrom(server.list, {}, MAX_CHALLENGES)
const line = () => document.querySelector('.darts-saved')!.textContent
/** opens a fold (happy-dom doesn't fire toggle by itself) */
const openFold = (name: string) => {
  const d = screen.getByText(name).closest('details')!
  act(() => {
    d.open = true
    d.dispatchEvent(new Event('toggle'))
  })
}

beforeEach(() => {
  localStorage.clear()
  online(true)
  support.mockReturnValue('ok')
  Object.assign(server, { list: [extrasEntry(SAVED, 2026)], answer: null, mode: 'now', failSave: false, saves: [] })
})
afterEach(cleanup)

describe('what the page holds', () => {
  it('has the four cards in reading order, and every setting', async () => {
    render(<App />)
    await waitFor(nick)
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent?.trim())).toEqual(['📱 App', '🔔 Reminders', '🎯 Darts', '🛋️ Room'])
    for (const g of ['Tabs', 'Night mode', 'Storytel', 'Account', 'Font', 'Reading reminder', 'Celebrations', 'Holiday', 'Darts look', 'Sounds']) expect(screen.getByRole('group', { name: g }), g).toBeTruthy()
    for (const c of [/Reminder at 20:00/, 'Darts look', 'Calm reading sounds']) expect(screen.getByRole('checkbox', { name: c })).toBeTruthy()
    expect(screen.getByText('Darts calendar')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeTruthy()
    openFold('Prediction brackets')
    expect(screen.getByRole('checkbox', { name: /World Championship/ })).toBeTruthy()
  })

  it('Slow books: both on at first, each off by itself, kept in her account (T-0294)', async () => {
    render(<App />)
    const hint = (await screen.findByRole('checkbox', { name: 'A hint before a slow kind of book' })) as HTMLInputElement
    const question = screen.getByRole('checkbox', { name: 'A question when a book lies still' }) as HTMLInputElement
    expect([hint.checked, question.checked]).toEqual([true, true])
    fireEvent.click(question)
    expect([hint.checked, question.checked]).toEqual([true, false])
    await waitFor(() => expect(onServer().slow).toEqual({ q: 0, u: expect.any(Number) }))
    fireEvent.click(question)
    fireEvent.click(hint)
    await waitFor(() => expect(onServer().slow).toEqual({ h: 0, u: expect.any(Number) }))
  })

  it('an app from before the switches saves without them: this device puts them back', async () => {
    const { unmount } = render(<App />)
    fireEvent.click(await screen.findByRole('checkbox', { name: 'A question when a book lies still' }))
    await waitFor(() => expect(onServer().slow?.q).toBe(0))
    unmount()
    // the older app: every key it knows, without `slow`
    const { slow: _, ...older } = onServer()
    server.list = [extrasEntry(older, 2026)]
    render(<App />)
    await waitFor(() => expect(onServer().slow?.q).toBe(0))
    expect(onServer().darts?.n).toBe('Queen')
    expect((await screen.findByRole('checkbox', { name: 'A question when a book lies still' }) as HTMLInputElement).checked).toBe(false)
  })

  it('signed out: no Account group, and everything is "On this device"', () => {
    render(<App accountId={null} />)
    expect(screen.queryByRole('group', { name: 'Account' })).toBeNull()
    expect(screen.queryByText('On all your devices')).toBeNull()
  })

  it('says so when this browser can not show reminders', () => {
    support.mockReturnValue('unsupported')
    render(<App accountId={null} />)
    expect(screen.getByText("This browser can't show reminders. Open Settings on your phone to turn them on there.")).toBeTruthy()
  })
})

describe('the focus', () => {
  it('goes to the title, or to the card asked for, also in StrictMode and when asked again', async () => {
    render(
      <StrictMode>
        <App accountId={null} />
      </StrictMode>,
    )
    expect(document.activeElement?.id).toBe('settings-title')
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Settings sections' })).getByRole('button', { name: 'Room' }))
    expect(document.activeElement?.id).toBe('settings-room')
    fireEvent.click(screen.getByText('ask'))
    expect(document.activeElement?.id).toBe('settings-title')
    cleanup()
    render(<App section="darts" />)
    expect(document.activeElement?.id).toBe('settings-darts')
  })

  it('after a jump the page rests, so a double click can not land on a setting; then it works again (tester)', () => {
    vi.useFakeTimers()
    try {
      render(<App accountId={null} />)
      const page = document.querySelector<HTMLElement>('.settings-page')!
      const rests = () => page.style.pointerEvents === 'none'
      act(() => void vi.advanceTimersByTime(REST_MS))
      expect(rests()).toBe(false)
      const jump = within(screen.getByRole('navigation', { name: 'Settings sections' })).getByRole('button', { name: 'Room' })
      fireEvent.click(jump)
      expect(rests()).toBe(true)
      // the second click lands behind the page and leaves the focus on the card's title
      expect(fireEvent.mouseDown(page.parentElement!)).toBe(false)
      expect(document.activeElement?.id).toBe('settings-room')
      // longer than a double click, and not much longer
      act(() => void vi.advanceTimersByTime(500))
      expect(rests()).toBe(true)
      act(() => void vi.advanceTimersByTime(REST_MS - 500))
      expect(rests()).toBe(false)
      expect(REST_MS).toBeLessThanOrEqual(700)
      expect(fireEvent.mouseDown(page.parentElement!)).toBe(true)
    } finally {
      vi.useRealTimers()
    }
  })

  it('Pick my tabs gives the focus back to its button', () => {
    render(<App accountId={null} />)
    const b = screen.getByRole('button', { name: /Pick my tabs/ })
    fireEvent.click(b)
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(document.activeElement).toBe(b)
  })

  it('Darts › More asks for the darts card', () => {
    const go = vi.fn()
    function Page() {
      useOpenSettingsRequests(go)
      return <SettingsLink />
    }
    render(<Page />)
    fireEvent.click(screen.getByRole('button', { name: /Darts settings/ }))
    expect(go).toHaveBeenCalledWith('darts')
  })
})

describe('nothing she saved is lost', () => {
  it('opening the page changes no stored value', async () => {
    const saved = JSON.stringify({ wood: 'cherry', theme: 'library', font: 'bookish', night: 'on', calmSounds: true, soundMix: 'nature', soundVolume: 0.6 })
    localStorage.setItem(ROOM, saved)
    render(<App />)
    await waitFor(nick)
    expect(localStorage.getItem(ROOM)).toBe(saved)
    expect(server.saves).toEqual([])
  })

  it('a device setting changes only itself and is kept after a reload; an old colour theme is quietly gone', () => {
    localStorage.setItem(ROOM, JSON.stringify({ wood: 'cherry', theme: 'library', calmSounds: true, soundVolume: 0.6 }))
    render(<App accountId={null} />)
    fireEvent.click(screen.getByRole('button', { name: 'Always' }))
    fireEvent.click(screen.getByRole('button', { name: 'Bookish serif' }))
    expect(JSON.parse(localStorage.getItem(ROOM)!)).toMatchObject({ wood: 'cherry', calmSounds: true, soundVolume: 0.6, night: 'on', font: 'bookish' })
    expect(JSON.parse(localStorage.getItem(ROOM)!)).not.toHaveProperty('theme')
    cleanup()
    render(<App accountId={null} />)
    expect(screen.getByRole('button', { name: 'Always' }).getAttribute('aria-pressed')).toBe('true')
  })

  it('the chosen sound mix looks chosen, like the companion (UX review)', () => {
    localStorage.setItem(ROOM, JSON.stringify({ calmSounds: true, soundMix: 'nature' }))
    render(<App accountId={null} />)
    const mixes = within(screen.getByRole('radiogroup', { name: 'Sounds to play' })).getAllByRole('radio')
    const chosen = () => mixes.filter((m) => m.classList.contains('room-choice') && m.classList.contains('active'))
    expect(mixes.every((m) => m.classList.contains('room-choice'))).toBe(true)
    expect(chosen()).toEqual(mixes.filter((m) => m.getAttribute('aria-checked') === 'true'))
    expect(chosen()).toHaveLength(1)
    const other = mixes.find((m) => !m.classList.contains('active'))!
    fireEvent.click(other)
    expect(chosen()).toEqual([other])
  })

  it('opened directly: the names and the holiday show once her account’s data is in; leaving the fields saves nothing', async () => {
    server.mode = 'wait'
    render(<App section="darts" />)
    expect(screen.queryByLabelText('Nickname')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Set holiday' })).toBeNull()
    expect(screen.getAllByText('One moment…')).toHaveLength(4)
    await act(async () => server.answer!())
    expect(nick().value).toBe('Queen')
    expect((screen.getByLabelText("Opponent's name") as HTMLInputElement).value).toBe('Wormy')
    expect(screen.getByRole('button', { name: 'Change dates' })).toBeTruthy()
    for (const f of [nick(), screen.getByLabelText("Opponent's name")]) {
      fireEvent.focus(f)
      fireEvent.blur(f)
    }
    expect(server.saves).toEqual([])
    fireEvent.click(screen.getByRole('button', { name: 'Change dates' }))
    expect((screen.getByLabelText('From') as HTMLInputElement).value).toBe('2099-07-01')
  })

  it('her data out of reach on a device that never had it: no empty fields to save from', async () => {
    server.mode = 'fail'
    render(<App />)
    await waitFor(() => expect(screen.getAllByText("Couldn't load this. Reload the app when you're online.")).toHaveLength(4))
    expect(screen.queryByLabelText('Nickname')).toBeNull()
    expect(server.saves).toEqual([])
  })

  it('a name she types is saved with everything else kept; a name on its way is not undone by the other field', async () => {
    render(<App />)
    await waitFor(nick)
    fireEvent.change(nick(), { target: { value: 'The Reader' } })
    fireEvent.blur(nick())
    expect(line()).toBe('Saved')
    await waitFor(() => expect(onServer().darts).toEqual({ ...SAVED.darts, n: 'The Reader' }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Darts look' }))
    await waitFor(() => expect(onServer().darts).toEqual({ ...SAVED.darts, n: 'The Reader', l: 1 }))
    expect(onServer().holiday).toEqual(SAVED.holiday)
  })
})

describe('offline', () => {
  it('a name, the Darts look and the calendar say it could not be saved, and the text stays', async () => {
    render(<App />)
    await waitFor(nick)
    online(false)
    fireEvent.click(screen.getByRole('checkbox', { name: 'Darts look' }))
    expect(line()).toBe("Couldn't save. Try again when you're online.")
    expect(screen.getAllByText(/Couldn't save/)).toHaveLength(1)
    fireEvent.change(nick(), { target: { value: 'Typed' } })
    fireEvent.blur(nick())
    expect(nick().value).toBe('Typed')
    expect(server.saves).toEqual([])
    // back online: leaving the field again saves it
    online(true)
    fireEvent.blur(nick())
    expect(line()).toBe('Saved')
    await waitFor(() => expect(onServer().darts?.n).toBe('Typed'))
  })

  it('removing the calendar offline keeps the link', async () => {
    server.list = [extrasEntry({ darts: { ...SAVED.darts, c: 'someone/private' } }, 2026)]
    render(<App />)
    await waitFor(nick)
    online(false)
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }))
    expect(screen.queryByText(/Removed/)).toBeNull()
    expect(screen.getByText('Linked ✓')).toBeTruthy()
    expect(line()).toMatch(/Couldn't save/)
  })

  it('a save the server never got says so too', async () => {
    render(<App />)
    await waitFor(nick)
    server.failSave = true
    fireEvent.change(nick(), { target: { value: 'Lost' } })
    fireEvent.blur(nick())
    await waitFor(() => expect(line()).toMatch(/Couldn't save/))
    expect(nick().value).toBe('Lost')
  })
})

describe('the "New" dot on flights', () => {
  it('stays when Settings opens; opening Flights and barrels marks them seen', () => {
    localStorage.setItem('darts-flights-seen', '["old"]')
    render(<App accountId={null} />)
    expect(localStorage.getItem('darts-flights-seen')).toBe('["old"]')
    openFold('Flights and barrels')
    expect(screen.getByRole('radiogroup', { name: 'Flights' })).toBeTruthy()
    expect(JSON.parse(localStorage.getItem('darts-flights-seen')!)).toContain('pastel-rainbow')
  })
})
