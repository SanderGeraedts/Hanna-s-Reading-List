import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { Book, SyncStatus } from '#/lib/library'
import { FONTS } from '#/lib/look'
import { NIGHT_MODES } from '#/lib/room'
import type { Room } from '#/lib/room'
import type { Holiday } from '#/lib/holidayStore'
import { slowOn } from '#/lib/slowBooksStore'
import type { SlowBooks, SlowSwitch } from '#/lib/slowBooksStore'
import { SETTINGS_SECTIONS } from '#/lib/settingsSections'
import type { SettingsSection } from '#/lib/settingsSections'
import type { AccountData } from '../OwnChallenges'
import type { DartsState } from '../darts/useDarts'
import { DartsSettings } from '../darts/Settings'
import { SignOutButton, SignedInAs } from '../AccountDetails'
import { CelebrationsSettings } from '../CelebrationsSettings'
import { HolidaySetting } from '../HolidaySetting'
import { PickTabs } from '../PageTabs'
import { ReminderToggle } from '../ReminderToggle'
import { CompanionSetting } from './CompanionSetting'
import type { CompanionChoice } from './CompanionSetting'
import { SoundSettings } from './SoundSettings'
import { Kept, SettingsCard, SettingsGroup, WhenKnown, headingId } from './parts'

export interface SettingsPageProps {
  books: Book[]
  /** the app's own room and darts state (never a second copy: two would overwrite each other) */
  room: Room
  onRoom: (room: Room) => void
  darts: DartsState
  /** the line under Darts look; null before the kick-off (no Darts look yet) */
  dartsLook: { note: string | null } | null
  holiday: Holiday | undefined
  onHoliday: (change: (now: Holiday | undefined) => Holiday | undefined) => void
  /** Slow books (T-0294): the hint and the question, on unless she turned them off */
  slow: SlowBooks | undefined
  onSlow: (which: SlowSwitch, on: boolean) => void
  companion?: CompanionChoice
  /** whether her account's saved settings are in */
  known: AccountData
  /** her account; none: signed out, everything is kept in this browser */
  account?: { email: string; sync: SyncStatus; onSignOut: () => Promise<void> }
  /** the card to open at (`&section=`) */
  section?: SettingsSection
  /** goes up each time Settings is asked for, also while it is open already */
  asked?: number
  onStorytel: (from: HTMLElement) => void
  onDecorate: () => void
}

/**
 * How long the pointer rests after the page moved under it: longer than a double click (500 ms on
 * most computers and phones), so its second click can't land on a setting that just moved there.
 */
export const REST_MS = 600

/** Scrolls to a heading (below the header, by `.dashboard`'s scroll padding) and gives it the focus. */
function goTo(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  el.scrollIntoView?.({ block: 'start' })
  el.focus({ preventScroll: true })
}

/**
 * ⚙️ Settings (Hanna, 28 December 2026, T-0274): every setting on one page. The controls came from the
 * ☰ menu, 🎨 Your room and Darts › More as they were, and are stored where they always were (this
 * device or her account); 🎨 keeps the decorating (D-0148).
 */
export function SettingsPage({ books, room, onRoom, darts, dartsLook, holiday, onHoliday, slow, onSlow, companion, known, account, section, asked = 0, onStorytel, onDecorate }: SettingsPageProps) {
  const [picking, setPicking] = useState(false)
  const everywhere = !!account
  // the page moved: taps and clicks do nothing for a moment (the keyboard always works)
  const [resting, setResting] = useState(0)
  const jump = useCallback((id: string) => {
    goTo(id)
    setResting((n) => n + 1)
  }, [])
  useEffect(() => {
    if (!resting) return
    const t = setTimeout(() => setResting(0), REST_MS)
    return () => clearTimeout(t)
  }, [resting])

  // on opening: the page's title, or the card asked for (written to run twice, for React's StrictMode)
  const target = section ? headingId(section) : 'settings-title'
  useEffect(() => jump(target), [jump, target, asked])
  // her account's settings come in a moment later and push the cards down: stay at the card asked for
  const arrived = useRef(known)
  useEffect(() => {
    if (arrived.current === known) return
    arrived.current = known
    if (section && document.activeElement?.id === target) jump(target)
  }, [jump, known, section, target])

  const card: Record<SettingsSection, ReactNode> = {
    app: (
      <SettingsCard id="app" emoji="📱" title="App">
        <SettingsGroup label="Tabs">
          <div>
            <button
              type="button"
              className="btn"
              onClick={(e) => {
                // the pop-up gives the focus back to what had it
                e.currentTarget.focus()
                setPicking(true)
              }}
            >
              <span aria-hidden>✏️</span> Pick my tabs
            </button>
          </div>
          <Kept />
        </SettingsGroup>
        {/* night mode for the pages (D-0085): follows her phone by default, because she reads in bed */}
        <SettingsGroup label="Night mode">
          <div className="segmented night-pick">
            {NIGHT_MODES.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                className={room.night === id ? 'active' : undefined}
                aria-pressed={room.night === id}
                onClick={() => room.night !== id && onRoom({ ...room, night: id })}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="muted small-text">Night mode makes the page dark all day. After sunset the pages turn warmer by themselves.</p>
          <Kept />
        </SettingsGroup>
        {/* the pages' font (look.ts); a colour theme could be picked here too, until D-0149 */}
        <SettingsGroup label="Font">
          <div className="room-choices">
            {FONTS.map(({ id, label, sample }) => (
              <button key={id} type="button" className={`room-choice look-font-choice${room.font === id ? ' active' : ''}`} aria-pressed={room.font === id} onClick={() => onRoom({ ...room, font: id })}>
                <span style={{ fontFamily: sample }}>{label}</span>
              </button>
            ))}
          </div>
          <Kept />
        </SettingsGroup>
        <SettingsGroup label="Storytel">
          <div>
            <button type="button" className="btn" onClick={(e) => onStorytel(e.currentTarget)}>
              Open Storytel
            </button>
          </div>
        </SettingsGroup>
        {account && (
          <SettingsGroup label="Account">
            <SignedInAs email={account.email} sync={account.sync} />
            <div>
              <SignOutButton onSignOut={account.onSignOut} />
            </div>
          </SettingsGroup>
        )}
      </SettingsCard>
    ),
    reminders: (
      <SettingsCard id="reminders" emoji="🔔" title="Reminders">
        <SettingsGroup label="Reading reminder">
          <ReminderToggle />
        </SettingsGroup>
        <CelebrationsSettings books={books} />
        {known === 'yes' ? (
          <div className="settings-holiday">
            <HolidaySetting books={books} holiday={holiday} onChange={onHoliday} />
            <Kept everywhere={everywhere} />
          </div>
        ) : (
          <SettingsGroup label="Holiday 🏖️">
            <WhenKnown known={known}>{null}</WhenKnown>
          </SettingsGroup>
        )}
        {/* the hint and the question of 🪞 About me (T-0294) */}
        <SettingsGroup label="Slow books">
          <WhenKnown known={known}>
            <label className="room-toggle">
              <input type="checkbox" checked={slowOn(slow, 'h')} onChange={(e) => onSlow('h', e.target.checked)} />
              <span>A hint before a slow kind of book</span>
            </label>
            <label className="room-toggle">
              <input type="checkbox" checked={slowOn(slow, 'q')} onChange={(e) => onSlow('q', e.target.checked)} />
              <span>A question when a book lies still</span>
            </label>
            <Kept everywhere={everywhere} />
          </WhenKnown>
        </SettingsGroup>
      </SettingsCard>
    ),
    darts: (
      <SettingsCard id="darts" emoji="🎯" title="Darts">
        <WhenKnown known={known}>
          <DartsSettings books={books} state={darts} look={dartsLook} signedIn={everywhere} />
        </WhenKnown>
      </SettingsCard>
    ),
    room: (
      <SettingsCard id="room" emoji="🛋️" title="Room">
        {(companion || known !== 'yes') && (
          <SettingsGroup label="Your companion">
            <WhenKnown known={known}>
              {companion && <CompanionSetting companion={companion} />}
              <Kept everywhere={everywhere} />
            </WhenKnown>
          </SettingsGroup>
        )}
        <SoundSettings room={room} onRoom={onRoom} />
        <div>
          <button type="button" className="btn" onClick={onDecorate}>
            <span aria-hidden>🎨</span> Decorate your room
          </button>
        </div>
      </SettingsCard>
    ),
  }

  return (
    // a click on the resting page lands on the empty page behind it, and must not take the focus from the title
    <div className="dashboard" onMouseDown={(e) => resting > 0 && e.target === e.currentTarget && e.preventDefault()}>
      <div className="settings-page" style={resting ? { pointerEvents: 'none' } : undefined}>
        <header className="challenges-head settings-head">
          <h1 id="settings-title" tabIndex={-1}>
            <span aria-hidden>⚙️</span> Settings
          </h1>
          <p className="muted small-text">Changes are saved right away.</p>
          <nav className="settings-jump" aria-label="Settings sections">
            {SETTINGS_SECTIONS.map((s) => (
              <button key={s.id} type="button" className="btn small" onClick={() => jump(headingId(s.id))}>
                {s.label}
              </button>
            ))}
          </nav>
        </header>
        {/* two stacks from a tablet up; the page's order stays the reading order */}
        <div className="settings-stacks">
          <div className="settings-stack">
            {card.app}
            {card.reminders}
          </div>
          <div className="settings-stack">
            {card.darts}
            {card.room}
          </div>
        </div>
      </div>
      {picking && <PickTabs onClose={() => setPicking(false)} />}
    </div>
  )
}
