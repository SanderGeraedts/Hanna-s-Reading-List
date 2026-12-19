/**
 * A darts player's page has a history entry of its own (T-0246), so the browser's back closes it.
 * The entry keeps the address but gets its own router key and the next index: the router's scroll
 * restoration then neither drags the page back on opening nor mixes its scroll with the tab's,
 * and the router skips restoring on the player's entry (`src/router.tsx`), so the Darts page
 * places "← Back" itself (T-0246 review).
 */

export const PLAYER_KEY = 'dartsPlayer'

type State = Record<string, unknown> | null | undefined

/** The history state of a player's entry, from the entry it opens over. */
export function playerEntry(state: State, name: string): Record<string, unknown> {
  const s = { ...(state ?? {}) }
  const key = typeof s.__TSR_key === 'string' ? s.__TSR_key : typeof s.key === 'string' ? s.key : 'darts'
  const base = key.replace(/~player$/, '')
  const index = typeof s.__TSR_index === 'number' ? s.__TSR_index : null
  return {
    ...s,
    key: `${base}~player`,
    __TSR_key: `${base}~player`,
    ...(index !== null && !isPlayerEntry(state) ? { __TSR_index: index + 1 } : {}),
    [PLAYER_KEY]: name,
  }
}

/** The entry is a player's page. */
export const isPlayerEntry = (state: unknown): boolean => !!state && typeof state === 'object' && typeof (state as Record<string, unknown>)[PLAYER_KEY] === 'string'
