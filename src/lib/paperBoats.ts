/**
 * Paper boats (Hanna, 9 December 2026, T-0181): on the Games page a calm stream carries a folded
 * paper boat for every book she is reading, as far along as she is through the book. No race and
 * no winner: just sailing. A finished book's boat docks in the little harbour at the end, moored
 * with her last ten finished books, and the oldest quietly sails off. Sleep reads get no boat:
 * the app never shows them as "reading" (Hanna, 3 December 2026). Worked out from her books
 * alone: nothing is saved.
 */
import type { Book } from './library'
import { sleepShelfIds } from './someday'

/** Boats moored in the harbour. */
export const HARBOUR_SIZE = 10

export interface Boat {
  id: string
  title: string
  /** the cover colour, softened to pastel */
  colour: string
  /** how far along the stream: 0 at the start, 1 at the harbour mouth */
  along: number
}

/** A colour mixed with white, so every boat stays soft on the water. */
export function pastel(colour: string, white = 0.55): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(colour.trim())
  if (!m) return '#f3ead8'
  const n = parseInt(m[1], 16)
  const mix = (c: number) => Math.round(c + (255 - c) * white)
  return `#${[n >> 16, (n >> 8) & 255, n & 255].map((c) => mix(c).toString(16).padStart(2, '0')).join('')}`
}

const lastOf = (days: readonly string[] | undefined) => [...(days ?? [])].sort().at(-1) ?? ''

/** The boats on the stream: the books she is reading now, newest started first. */
export function sailing(books: readonly Book[]): Boat[] {
  const sleep = sleepShelfIds(books)
  return books
    .filter((b) => b.status === 'reading' && !b.wish && !sleep.has(b.id))
    .sort((a, b) => lastOf(b.started).localeCompare(lastOf(a.started)) || a.title.localeCompare(b.title))
    .map((b) => ({ id: b.id, title: b.title, colour: pastel(b.color), along: Math.max(0, Math.min(1, b.progress ?? 0)) }))
}

/** The harbour: her last ten finished books (no sleep reads), the newest first. */
export function harbour(books: readonly Book[]): Boat[] {
  const sleep = sleepShelfIds(books)
  return books
    .filter((b) => !sleep.has(b.id) && (b.finished?.length ?? 0) > 0)
    .map((b) => ({ b, day: lastOf(b.finished) }))
    .sort((x, y) => y.day.localeCompare(x.day) || x.b.title.localeCompare(y.b.title))
    .slice(0, HARBOUR_SIZE)
    .map(({ b }) => ({ id: b.id, title: b.title, colour: pastel(b.color), along: 1 }))
}
