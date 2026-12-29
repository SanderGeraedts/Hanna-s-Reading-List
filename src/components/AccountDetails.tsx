import { useState } from 'react'
import type { SyncStatus } from '#/lib/library'
import { troubleSentence } from '#/lib/trouble'

export const SYNC_TEXT: Record<SyncStatus, string> = {
  local: 'Saved in this browser',
  loading: 'Loading your shelf…',
  saved: 'All changes saved',
  saving: 'Saving…',
  offline: troubleSentence('shelf-not-sent'),
  'too-big': troubleSentence('shelf-too-big'),
}

/** Who is signed in and whether everything is saved: in the account menu and on ⚙️ Settings (T-0274). */
export function SignedInAs({ email, sync }: { email: string; sync: SyncStatus }) {
  return (
    <>
      <p>
        Signed in as <strong>{email}</strong>
      </p>
      <p className={`muted sync-text ${sync}`} role="status">
        {SYNC_TEXT[sync]}
      </p>
    </>
  )
}

export function SignOutButton({ onSignOut }: { onSignOut: () => Promise<void> }) {
  const [busy, setBusy] = useState(false)
  return (
    <button
      type="button"
      className="btn small"
      disabled={busy}
      onClick={async () => {
        setBusy(true)
        try {
          await onSignOut()
        } catch {
          setBusy(false)
        }
      }}
    >
      {busy ? 'Signing out…' : 'Sign out'}
    </button>
  )
}
