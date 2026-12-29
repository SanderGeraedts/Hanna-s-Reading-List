import { entryOver } from '#/lib/historyEntry'
import { withoutPopups } from '#/lib/popups'

/**
 * A darts player's page has a history entry of its own (T-0246), so the browser's back closes it.
 * The entry keeps the address but gets its own router key and the next index: the router's scroll
 * restoration then neither drags the page back on opening nor mixes its scroll with the tab's,
 * and the router skips restoring on the player's entry (`src/router.tsx`), so the Darts page
 * places "← Back" itself (T-0246 review).
 */

export const PLAYER_KEY = 'dartsPlayer'

/** The history state of a player's entry, from the entry it opens over. */
export const playerEntry = (state: unknown, name: string): Record<string, unknown> =>
  // a name tapped in a pop-up: the page's own entry isn't a pop-up's
  entryOver(withoutPopups(state), 'player', { [PLAYER_KEY]: name }, { next: !isPlayerEntry(state), fallback: 'darts' })

/** The entry is a player's page. */
export const isPlayerEntry = (state: unknown): boolean => !!state && typeof state === 'object' && typeof (state as Record<string, unknown>)[PLAYER_KEY] === 'string'
