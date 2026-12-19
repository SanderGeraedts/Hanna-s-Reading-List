import { createContext, useContext } from 'react'
import type { ReactNode } from 'react'
import { isPlaceholder } from '#/lib/darts/playerSums'

/**
 * Opening a darts player's page (T-0246 Design, *How a player is opened*): the Darts page gives the
 * cards a way to open one; without it (a test, the bracket outside the Darts page) names stay text.
 * `from` is the button tapped: Back puts the focus there again.
 */
export type OpenPlayer = (name: string, from: HTMLElement | null) => void

export const PlayerOpenContext = createContext<OpenPlayer | null>(null)

export const usePlayerOpen = () => useContext(PlayerOpenContext)

/** A plain name as a button that opens the player's page (link look); text when pages can't open. */
export function PlayerLink({ name, children, strong = false }: { name: string; children?: ReactNode; strong?: boolean }) {
  const open = usePlayerOpen()
  const body = children ?? name
  if (!open || !name.trim() || isPlaceholder(name)) return strong ? <strong>{body}</strong> : <>{body}</>
  return (
    <button type="button" className={strong ? 'link-btn player-link strong' : 'link-btn player-link'} onClick={(e) => open(name, e.currentTarget)}>
      {body}
    </button>
  )
}

/** The small 👤 button after a name that already picks or enters a result (match cards, Tonight). */
export function PlayerPageButton({ name }: { name: string | undefined }) {
  const open = usePlayerOpen()
  if (!open || !name?.trim() || isPlaceholder(name)) return null
  return (
    <button type="button" className="player-page-btn" aria-label={`${name}'s page`} title={`${name}'s page`} onClick={(e) => open(name, e.currentTarget)}>
      <span aria-hidden>👤</span>
    </button>
  )
}
