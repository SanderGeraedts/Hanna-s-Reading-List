/**
 * An entry of its own in the browser's history, laid over the page it opens on: a darts player's
 * page (T-0246) and every pop-up (T-0291), so the browser's back closes them. The entry keeps the
 * address but gets its own router key and the next index: the router's scroll restoration then
 * neither drags the page along on opening nor mixes its scroll with the page's.
 */
export type EntryState = Record<string, unknown>

/** The history state of an entry called `name`, laid over `state`; `next` when it is one further. */
export function entryOver(state: unknown, name: string, own: EntryState, { next = true, fallback = 'page' }: { next?: boolean; fallback?: string } = {}): EntryState {
  const s: EntryState = { ...(state && typeof state === 'object' ? (state as EntryState) : {}) }
  const key = typeof s.__TSR_key === 'string' ? s.__TSR_key : typeof s.key === 'string' ? s.key : fallback
  const mark = `~${name}`
  const own_key = `${key.endsWith(mark) ? key.slice(0, -mark.length) : key}${mark}`
  const index = typeof s.__TSR_index === 'number' ? s.__TSR_index : null
  return { ...s, key: own_key, __TSR_key: own_key, ...(index !== null && next ? { __TSR_index: index + 1 } : {}), ...own }
}
