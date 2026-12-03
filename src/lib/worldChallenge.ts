import type { Book } from './library'
import { MAP_COUNTRY_SET } from './mapCountries'
import { finished, placesOf } from './places'
import { continentsOf } from './continents'
import { timesRead } from './library'
import { isSomeday } from './someday'
import { sleepReadIds } from './sleepSeries'

/**
 * Around the world (D-0065 §1): books set in 12 different countries in one
 * year. The countries are the ones the world map counts — `placesOf` with
 * `MAP_COUNTRY_SET`, the same source as the map (D-0026) and the
 * `countries-N` badges (D-0037) — taken from the books she finished that
 * year. Imaginary lands do not count, nothing is looked up (D-0018), and
 * sleep reads are left out.
 */

export const WORLD_GOAL = 12

export interface WorldCountry {
  country: string
  /** the book that first brought this country, that year */
  book: Book
  /** the day it was finished */
  day: string
}

/** The countries she has read this year, in the order she first reached each. */
export function worldCountries(books: Book[], year: number): WorldCountry[] {
  const sleep = sleepReadIds(books)
  const found = new Map<string, WorldCountry>()
  const rows: Array<{ book: Book; day: string }> = []
  for (const b of books) {
    if (sleep.has(b.id) || b.places === undefined) continue
    for (const day of b.finished ?? []) if (day.startsWith(`${year}-`)) rows.push({ book: b, day })
  }
  // in the order she finished them, so "first reached" is stable
  rows.sort((a, b) => a.day.localeCompare(b.day) || a.book.id.localeCompare(b.book.id))
  for (const { book, day } of rows) {
    for (const country of placesOf(book.places!, MAP_COUNTRY_SET).countries) {
      if (!found.has(country)) found.set(country, { country, book, day })
    }
  }
  return [...found.values()]
}

export interface WorldProgress {
  countries: WorldCountry[]
  done: number
  goal: number
  complete: boolean
}

/**
 * The world map's count line (Hanna, 29 November 2026): "14 countries · 4 continents", over every
 * finished book the map shows, and the next country badge (one at every 10, plus 5 and 25).
 */
export const COUNTRY_BADGES = [5, 10, 20, 25, 30, 40, 50] as const

export function mapCount(books: Book[]): { countries: number; continents: number; nextBadge?: number } {
  const countries = new Set<string>()
  for (const b of books) {
    if (b.places === undefined || !finished(b)) continue
    for (const c of placesOf(b.places, MAP_COUNTRY_SET).countries) countries.add(c)
  }
  const continents = new Set([...countries].flatMap(continentsOf))
  const nextBadge = COUNTRY_BADGES.find((n) => n > countries.size)
  return { countries: countries.size, continents: continents.size, ...(nextBadge && { nextBadge }) }
}

/** "14 countries · 4 continents" */
export const countLine = (n: { countries: number; continents: number }) =>
  `${n.countries} ${n.countries === 1 ? 'country' : 'countries'} · ${n.continents} ${n.continents === 1 ? 'continent' : 'continents'}`

/**
 * Pins for her next trips (Hanna, 29 November 2026): the books on her want-to-read pile (not
 * wishes, not read yet), by the map country they are set in.
 */
export function pilePins(books: Book[]): Map<string, Book[]> {
  // sleep reads wait on the sleep shelf, not the pile (3 December)
  const sleep = sleepReadIds(books)
  const out = new Map<string, Book[]>()
  for (const b of books) {
    if (b.status !== 'want' || b.wish || timesRead(b) > 0 || isSomeday(b) || sleep.has(b.id) || b.places === undefined) continue
    for (const c of placesOf(b.places, MAP_COUNTRY_SET).countries) out.set(c, [...(out.get(c) ?? []), b])
  }
  return out
}

export function worldChallenge(books: Book[], year: number, goal = WORLD_GOAL): WorldProgress {
  const countries = worldCountries(books, year)
  return { countries, done: countries.length, goal, complete: countries.length >= goal }
}
