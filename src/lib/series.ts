import type { Book } from './library'

export interface SeriesInfo {
  name: string
  /** position in the series, when known */
  index?: number
}

const NUMBER_WORD = String.raw`(?:teil|band|buch|book|vol\.?|volume|part|deel|tome|#)`

/**
 * Reads a series from common title shapes:
 *   "Percy Jackson, Teil 4: Die Schlacht um das Labyrinth"
 *   "Die Kane-Chroniken 2: Der Feuerthron"
 *   "Das Haus des Hades - Helden des Olymp 4"
 *   "The Dark Talent: Alcatraz vs. the Evil Librarians, Book 5"
 *   "Dune Messiah (Dune Chronicles, #2)"
 */
export function seriesFromTitle(title: string): SeriesInfo | undefined {
  const found = matchSeries(title.trim())
  // "Diebe im Olymp - Percy Jackson 1": the series is the part after the dash
  return found && { ...found, name: found.name.split(/\s[-–—]\s/).pop()!.trim() }
}

const NAME_THEN_NUMBER = new RegExp(String.raw`^(.+?),?\s+${NUMBER_WORD}\s*(\d+)\b`, 'i')
const COLON_NAME_THEN_NUMBER = new RegExp(String.raw`:\s*(.+?),?\s+${NUMBER_WORD}\s*(\d+)\s*$`, 'i')

function matchSeries(t: string): SeriesInfo | undefined {
  let m = t.match(/\(([^()]+?),?\s*#\s*(\d+(?:\.\d+)?)\)/)
  if (m) return { name: m[1].trim(), index: Number(m[2]) }
  m = t.match(NAME_THEN_NUMBER)
  if (m && !m[1].includes(':')) return { name: m[1].trim(), index: Number(m[2]) }
  m = t.match(COLON_NAME_THEN_NUMBER)
  if (m) return { name: m[1].trim(), index: Number(m[2]) }
  m = t.match(/^(.+?)\s+(\d{1,2})\s*:/)
  if (m) return { name: m[1].trim(), index: Number(m[2]) }
  m = t.match(/\s[-–—]\s+(.+?)\s+(\d{1,2})\s*$/)
  if (m) return { name: m[1].trim(), index: Number(m[2]) }
  return undefined
}

const TRAILING_FILLER = /\s+(and|the|of|vs\.?|versus|und|der|die|das|en|de|het)$/i

function surname(b: Book) {
  return (b.authors[0] ?? '').trim().split(/\s+/).pop()?.toLowerCase() ?? ''
}

/** how many shelves (the whole one, without her wishes, one year's books …) are remembered at once */
const REMEMBERED = 8

/** the only things of a book its series is worked out from */
const seriesFacts = (b: Book) => [b.id, b.title, b.series, b.seriesIndex, b.authors?.[0]]
const FACTS = 5

/**
 * Remembers what `work` made of the last few shelves (T-0312). Nearly every sum in the app asks for
 * the series, some once per book, so one redraw worked them out hundreds of times. A shelf counts as
 * the same only when every book still has the same facts in the same place, compared by value: a
 * shelf that was copied or filtered into the same books is recognised, one changed in place is not.
 */
function remembered<T>(work: (books: Book[]) => T): (books: Book[]) => T {
  const known: Array<{ facts: unknown[]; result: T }> = []
  const same = (facts: unknown[], books: Book[]) => {
    if (facts.length !== books.length * FACTS) return false
    for (let i = 0, k = 0; i < books.length; i++) {
      const b = books[i]
      if (
        facts[k++] !== b.id ||
        facts[k++] !== b.title ||
        facts[k++] !== b.series ||
        facts[k++] !== b.seriesIndex ||
        facts[k++] !== b.authors?.[0]
      )
        return false
    }
    return true
  }
  return (books) => {
    const at = known.findIndex((k) => same(k.facts, books))
    // the last one asked for stands first; the one not asked for the longest makes room
    const hit = at >= 0 ? known.splice(at, 1)[0] : { facts: books.flatMap(seriesFacts), result: work(books) }
    known.unshift(hit)
    if (known.length > REMEMBERED) known.pop()
    return hit.result
  }
}

/**
 * Series for every book: the one entered by hand, else one read from the title,
 * else a shared opening ("Harry Potter and the …", "Alcatraz Versus …") among
 * two or more books by the same author. Shared between everyone who asks, so read-only.
 */
export const detectSeries: (books: Book[]) => ReadonlyMap<string, Readonly<SeriesInfo>> = remembered(workOutSeries)

function workOutSeries(books: Book[]): Map<string, SeriesInfo> {
  const out = new Map<string, SeriesInfo>()
  const rest: Book[] = []
  for (const b of books) {
    const manual = b.series?.trim()
    const info = manual ? { name: manual, index: b.seriesIndex } : seriesFromTitle(b.title)
    if (info) out.set(b.id, info)
    else rest.push(b)
  }

  // shared title openings, per author
  const byAuthor = new Map<string, Book[]>()
  for (const b of rest) {
    const key = surname(b)
    if (!key) continue
    byAuthor.set(key, [...(byAuthor.get(key) ?? []), b])
  }
  for (const group of byAuthor.values()) {
    if (group.length < 2) continue
    const words = new Map<string, string[]>(group.map((b) => [b.id, b.title.split(/\s+/)]))
    for (const b of group) {
      if (out.has(b.id)) continue
      const mine = words.get(b.id)!
      // longest opening of at least two words shared with another book
      let best = 0
      for (const other of group) {
        if (other === b) continue
        const theirs = words.get(other.id)!
        let n = 0
        while (n < mine.length && n < theirs.length && mine[n].toLowerCase() === theirs[n].toLowerCase()) n++
        if (n < mine.length && n < theirs.length) best = Math.max(best, n)
      }
      if (best < 2) continue
      const opening = mine.slice(0, best).join(' ')
      let core = opening
      while (TRAILING_FILLER.test(core)) core = core.replace(TRAILING_FILLER, '')
      if (core.length < 3) continue
      // "Harry Potter and the …": name it by the opening the titles share
      const name = core === opening ? opening : `${opening} …`
      for (const other of group) {
        if (!out.has(other.id) && other.title.toLowerCase().startsWith(core.toLowerCase() + ' ')) {
          out.set(other.id, { name })
        }
      }
    }
  }
  return out
}

/** Label of the group of books that are not part of a series on this shelf. */
export const STANDALONE = 'Standalone'

export interface ShelfGroup {
  /** stable key of the group; '' for the standalone books */
  key: string
  /** series name, or STANDALONE */
  name: string
  index?: number
}

/**
 * The group each book goes in when the shelf is arranged by series: a series
 * needs at least two of its books on the shelf, everything else is standalone.
 * Shared between everyone who asks, so read-only.
 */
export const seriesGroups: (books: Book[]) => ReadonlyMap<string, Readonly<ShelfGroup>> = remembered(workOutGroups)

function workOutGroups(books: Book[]): Map<string, ShelfGroup> {
  const series = detectSeries(books)
  const keyOf = (name: string) => name.toLowerCase().replace(/[\s…]+/g, ' ').trim()
  const counts = new Map<string, number>()
  for (const info of series.values()) counts.set(keyOf(info.name), (counts.get(keyOf(info.name)) ?? 0) + 1)
  const out = new Map<string, ShelfGroup>()
  for (const b of books) {
    const info = series.get(b.id)
    const key = info && keyOf(info.name)
    out.set(
      b.id,
      info && key && (counts.get(key) ?? 0) >= 2
        ? { key, name: info.name, index: info.index }
        : { key: '', name: STANDALONE },
    )
  }
  return out
}
