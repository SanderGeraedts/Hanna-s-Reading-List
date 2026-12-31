import { useEffect, useRef } from 'react'
import { getPublishDate, getWorkDetails, searchBooks } from '#/server/openLibrary'
import { publishedYear } from './bookFacts'
import type { Book } from './library'
import { guessLanguage } from './languages'
import { seriesGroups } from './series'
import { findOnOpenLibrary } from './storytelImport'
import { titleQueries } from './titles'
import { needsPlaces, placesPatch } from './places'

const WORKERS = 3

type Patch = (now: Book) => Partial<Book>

/** What was found, without the fields that changed on the shelf since the looking up started: hers stay. */
const unlessChanged = (then: Book, found: Partial<Book>): Patch => (now) =>
  Object.fromEntries(Object.entries(found).filter(([k]) => now[k as keyof Book] === then[k as keyof Book]))

const surname = (name?: string) =>
  (name ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .split(/\s+/)
    .pop() ?? ''

/**
 * Genres from Open Library: the book's own work, else any search hit by the
 * same author for one of the title's parts. Open Library mostly knows the
 * English editions, so a German title is often only found by its subtitle.
 */
export async function lookUpGenres(b: Book): Promise<string[]> {
  const workKey = b.workKey ?? (await findOnOpenLibrary(b))?.workKey
  if (workKey) {
    const d = await getWorkDetails({ data: { workKey } })
    if (d.genres.length) return d.genres
  }
  const author = surname(b.authors[0])
  if (!author) return []
  for (const q of titleQueries(b.title)) {
    const results = await searchBooks({ data: { query: `${q} ${b.authors[0]}` } })
    const hit = results.find((r) => r.authors.some((a) => surname(a) === author))
    if (hit) {
      const d = await getWorkDetails({ data: { workKey: hit.workKey } })
      if (d.genres.length) return d.genres
    }
  }
  return []
}

/**
 * Where a finished book is set, from its Open Library work (for the map of
 * her books). An empty list means Open Library knows none.
 */
export async function lookUpPlaces(b: Book): Promise<string[]> {
  const workKey = b.workKey ?? (await findOnOpenLibrary(b))?.workKey
  if (!workKey) return []
  return (await getWorkDetails({ data: { workKey } })).places ?? []
}

/**
 * A missing ISBN and publication date (#43, #44): the ISBN of the Open Library
 * match, then the date of that edition. A date only comes in when it agrees
 * with the year the book already has, so the shelf's years don't jump.
 */
export async function lookUpFacts(b: Book): Promise<Partial<Book>> {
  const patch: Partial<Book> = {}
  let isbn = b.isbn
  let year = b.year
  if (!isbn) {
    const hit = await findOnOpenLibrary(b)
    if (hit?.isbn) patch.isbn = isbn = hit.isbn
    if (year === undefined && hit?.year) patch.year = year = hit.year
  }
  if (isbn && !b.published) {
    const { published } = await getPublishDate({ data: { isbn } })
    if (published && (year === undefined || publishedYear(published) === year)) {
      patch.published = published
      patch.year = publishedYear(published)
    }
  }
  patch.factsChecked = isbn ?? ''
  return patch
}

/** The genres most books in a group share, at most three. */
function common(books: Book[]) {
  const count = new Map<string, number>()
  for (const b of books) for (const g of b.genres ?? []) count.set(g, (count.get(g) ?? 0) + 1)
  return [...count]
    .filter(([, n]) => n * 2 >= books.length)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([g]) => g)
}

/**
 * Fills in details for books added before they existed: genres (looked up
 * once per book; an empty list means none were found) and a language guessed
 * from the title. Books Open Library doesn't know take the genres of their
 * series, or else of the author's other books. Also a missing ISBN and the
 * publication date (see lookUpFacts). Hanna can change all of them.
 */
export function useBookDetails(
  books: Book[],
  loaded: boolean,
  updateBook: (id: string, patch: Partial<Book> | ((book: Book) => Partial<Book>)) => void,
) {
  const tried = useRef(new Set<string>())
  const seen = useRef(new Set<string>())
  const borrowed = useRef(new Set<string>())
  const queue = useRef<Array<{ book: Book; genres: boolean; facts: boolean; places?: boolean }>>([])
  const running = useRef(0)
  const shelf = useRef(books)
  shelf.current = books

  useEffect(() => {
    if (!loaded) return
    for (const b of books) {
      // keyed by the ISBN too: a newly typed ISBN gets its date looked up
      const key = `${b.id}|${b.isbn ?? ''}`
      if (tried.current.has(key)) continue
      const first = !seen.current.has(b.id)
      tried.current.add(key)
      seen.current.add(b.id)
      if (first && b.language === undefined) {
        const language = guessLanguage(b.title)
        if (language) updateBook(b.id, { language })
      }
      const genres = first && b.genres === undefined
      const facts = b.factsChecked !== (b.isbn ?? '') && !(b.isbn && b.published)
      // where a finished book is set, once (reading in pictures: the map)
      const places = first && needsPlaces(b)
      if (genres || facts || places) queue.current.push({ book: b, genres, facts, places })
    }

    // Straight away, never saved up to redraw less often (T-0312): each change makes the whole book
    // the newest one, and what she changed on it on another device in the meantime would be lost.
    // For the same reason a book that needs nothing any more is left alone.
    const putOn = (id: string, patch: Patch) => {
      const now = shelf.current.find((b) => b.id === id)
      if (now && Object.keys(patch(now)).length) updateBook(id, patch)
    }

    const work = async () => {
      running.current++
      try {
        for (let job = queue.current.shift(); job; job = queue.current.shift()) {
          const b = job.book
          try {
            if (job.genres) putOn(b.id, unlessChanged(b, { genres: await lookUpGenres(b) }))
            if (job.facts) {
              const facts = unlessChanged(b, await lookUpFacts(b))
              // another ISBN typed meanwhile gets its own look-up; these facts are of the old one
              putOn(b.id, (now) => (now.isbn === b.isbn ? facts(now) : {}))
            }
            // written only if she hasn't set or emptied the places meanwhile (D-0023)
            if (job.places) putOn(b.id, placesPatch(await lookUpPlaces(b)))
          } catch {
            /* Open Library unreachable: try again on the next visit */
          }
        }
      } finally {
        running.current--
      }
    }
    while (running.current < WORKERS && queue.current.length) void work()

    // once every lookup is done: books without genres borrow them from their series or author
    if (running.current || queue.current.length) return
    const groups = seriesGroups(books)
    for (const b of books) {
      if (!b.genres || b.genres.length || borrowed.current.has(b.id)) continue
      borrowed.current.add(b.id)
      const key = groups.get(b.id)?.key
      const series = key ? books.filter((o) => o.genres?.length && groups.get(o.id)?.key === key) : []
      const author = surname(b.authors[0])
      const byAuthor = author ? books.filter((o) => o.genres?.length && surname(o.authors[0]) === author) : []
      const genres = series.length ? common(series) : byAuthor.length ? common(byAuthor) : []
      if (genres.length) updateBook(b.id, { genres })
    }
  }, [books, loaded, updateBook])
}
