import type { Book } from './library'

/**
 * Author suggestions while she types an author by hand when adding a book (Hanna, 4 December
 * 2026): the authors already on her shelves (wishlist included) that match what she is typing
 * after the last comma. Names that start with it come first, then names with a word that starts
 * with it, each group by how many of her books they wrote, then by name. Authors she has already
 * typed before the comma are left out, and so is an exact match (nothing left to suggest).
 */

const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()

/** The part being typed now (after the last comma) and the authors already typed before it. */
export function splitAuthors(value: string): { before: string[]; typing: string } {
  const parts = value.split(',')
  const typing = parts.pop() ?? ''
  return { before: parts.map((p) => p.trim()).filter(Boolean), typing: typing.trim() }
}

export function authorSuggestions(books: readonly Book[], value: string, max = 6): string[] {
  const { before, typing } = splitAuthors(value)
  const q = norm(typing)
  if (!q) return []
  const taken = new Set(before.map(norm))
  const count = new Map<string, { name: string; n: number }>()
  for (const b of books)
    for (const a of b.authors ?? []) {
      const name = a.trim()
      const key = norm(name)
      if (!key || taken.has(key)) continue
      const seen = count.get(key)
      if (seen) seen.n++
      else count.set(key, { name, n: 1 })
    }
  const rank = (key: string) => (key.startsWith(q) ? 0 : key.split(/[\s.\-']+/).some((w) => w.startsWith(q)) ? 1 : 2)
  return [...count.entries()]
    .filter(([key]) => key !== q && rank(key) < 2)
    .sort(([ka, a], [kb, b]) => rank(ka) - rank(kb) || b.n - a.n || a.name.localeCompare(b.name))
    .slice(0, max)
    .map(([, v]) => v.name)
}

/** The field's new value after picking `name` for the part being typed. */
export function pickAuthor(value: string, name: string): string {
  const { before } = splitAuthors(value)
  return [...before, name].join(', ')
}
