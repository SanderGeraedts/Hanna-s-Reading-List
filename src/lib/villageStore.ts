/**
 * The village's one saved note (Hanna, 5 December 2026): which books her villagers suggested, so a
 * villager can give a keepsake when she finishes one. Kept in the extras entry (D-0107) as one
 * small `village` key: a list of short strings `YYMMDD|<building number>|<first 8 characters of
 * the book id>`, at most MAX_SUGGESTIONS (about 22 bytes each, well under 600 bytes). Optional and
 * safe to lose: without it there are simply no keepsakes yet. No imports, so extras.ts stays light.
 */

export type VillageRecord = string[]

/** Suggestions kept in all. */
export const MAX_SUGGESTIONS = 24

const ENTRY = /^\d{6}\|\d{1,4}\|[\w-]{1,8}$/

export interface Suggested {
  /** YYYY-MM-DD */
  day: string
  /** the building's plot number (Cottage.index) */
  v: number
  /** the first 8 characters of the book's id */
  id: string
}

export const shortId = (id: string) => id.slice(0, 8)
export const sameBook = (bookId: string, short: string) => shortId(bookId) === short

export function packSuggestion(s: Suggested): string {
  return `${s.day.slice(2, 4)}${s.day.slice(5, 7)}${s.day.slice(8, 10)}|${Math.max(0, Math.floor(s.v))}|${shortId(s.id)}`
}

export function unpackSuggestion(entry: string): Suggested | undefined {
  if (!ENTRY.test(entry)) return undefined
  const [d, v, id] = entry.split('|')
  return { day: `20${d.slice(0, 2)}-${d.slice(2, 4)}-${d.slice(4, 6)}`, v: Number(v), id }
}

/** A saved record made safe: valid entries, each once, the newest MAX_SUGGESTIONS; undefined when empty. */
export function cleanVillage(raw: unknown): VillageRecord | undefined {
  if (!Array.isArray(raw)) return undefined
  const seen = new Set<string>()
  const out = raw.filter((e): e is string => typeof e === 'string' && ENTRY.test(e) && !seen.has(e) && !!seen.add(e)).slice(-MAX_SUGGESTIONS)
  return out.length ? out : undefined
}
