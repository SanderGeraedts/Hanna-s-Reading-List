/**
 * The line under the shelf's title (D-0109): only when it has something to say. An empty shelf
 * says so, and a filter says how many books it shows ("12 of 112 books · Fantasy"); with nothing
 * filtered there is no line at all (the plain counts went, to make the page calmer).
 */
export function shelfLine(total: number, shown: number, summary: readonly string[]): string | null {
  if (total === 0) return 'An empty shelf, waiting for stories'
  if (summary.length) return `${shown} of ${total} books · ${summary.join(' · ')}`
  return null
}
