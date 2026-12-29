import { useState } from 'react'
import type { ReactNode } from 'react'
import type { AccountData } from '../OwnChallenges'
import type { ListTrouble } from '../ownChallengesSync'
import { deviceKeepsBooks, troubleSentence } from '#/lib/trouble'
import type { SettingsSection } from '#/lib/settingsSections'

/** Small pieces of the ⚙️ Settings page (T-0274). */

/** The id of a card's heading, where the jump buttons and `&section=` go. */
export const headingId = (section: SettingsSection) => `settings-${section}`

/** One card: a section named by its h2, which can take the focus. */
export function SettingsCard({ id, emoji, title, children }: { id: SettingsSection; emoji: string; title: string; children: ReactNode }) {
  return (
    <section className="dash-card settings-card" aria-labelledby={headingId(id)}>
      <h2 id={headingId(id)} tabIndex={-1}>
        <span aria-hidden>{emoji}</span> {title}
      </h2>
      {children}
    </section>
  )
}

/** A named group of settings, as the rows of the room panel. */
export function SettingsGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="room-row" role="group" aria-label={label}>
      <span className="muted small-text">{label}</span>
      {children}
    </div>
  )
}

/** Where a card or group is kept. */
export const Kept = ({ everywhere = false }: { everywhere?: boolean }) => <p className="muted small-text settings-kept">{everywhere ? 'On all your devices' : 'On this device'}</p>

/**
 * What the account keeps, only once its saved values are in: a control shown before that would be
 * empty, and saving from it could overwrite what she has.
 */
export function WhenKnown({ known, children }: { known: AccountData; children: ReactNode }) {
  if (known === 'waiting') return <p className="muted small-text">One moment…</p>
  if (known === 'no') return <p className="muted small-text">Couldn't load this. Reload the app when you're online.</p>
  return children
}

/** Nothing was saved, and she can do it again: the words of her dog's panel. */
export const OFFLINE_LINE = "You're offline: try again in a moment."

/** What is said of a change that is kept here and not in her account yet (T-0297). */
export const savedLine = (trouble: ListTrouble, deviceKeeps = deviceKeepsBooks()) =>
  trouble !== 'challenge-not-sent'
    ? troubleSentence(trouble, { deviceKeeps })
    : deviceKeeps
      ? "Saved on this device. It goes to your other devices when you're online."
      : "Not saved yet. Keep this page open until you're online."

/** A fold, closed on every visit; what is in it is only built while it is open. */
export function Fold({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <details className="settings-fold" onToggle={(e) => e.target === e.currentTarget && setOpen(e.currentTarget.open)}>
      <summary>{title}</summary>
      {open && <div className="settings-fold-body">{children}</div>}
    </details>
  )
}
