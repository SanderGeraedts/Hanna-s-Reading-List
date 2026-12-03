/**
 * Recent books (Hanna's to-do item 6): the last books whose panel she opened, newest first,
 * so the search can offer them one tap away. Per device (localStorage); a book that is no
 * longer on the shelf is skipped when shown.
 */

export const RECENT_KEY = 'hrl.recentBooks'
export const RECENT_MAX = 5

/** the list with `id` moved to the front, at most `max` long */
export function pushRecent(list: readonly string[], id: string, max = RECENT_MAX): string[] {
  return [id, ...list.filter((x) => x !== id)].slice(0, max)
}

/** the ids kept on this device (empty when there are none or storage is blocked) */
export function loadRecent(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY)
    const v: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, RECENT_MAX) : []
  } catch {
    return []
  }
}

/** remember that this book's panel was opened */
export function rememberRecent(id: string): void {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(pushRecent(loadRecent(), id)))
  } catch {
    // storage blocked: the list just isn't kept
  }
}

/** the recent books still on the shelf, newest first, without `skip` (the book open right now) */
export function recentBooks<B extends { id: string }>(
  ids: readonly string[],
  books: readonly B[],
  skip?: string | null,
): B[] {
  const byId = new Map(books.map((b) => [b.id, b]))
  return ids
    .filter((id) => id !== skip)
    .flatMap((id) => byId.get(id) ?? [])
    .slice(0, RECENT_MAX)
}
