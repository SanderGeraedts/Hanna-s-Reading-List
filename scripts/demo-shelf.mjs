#!/usr/bin/env node
// Demo shelf for customer orders and series eggs (T-0136): never a real shelf.
//
//   node scripts/demo-shelf.mjs            prints a line to paste into the browser console
//   node scripts/demo-shelf.mjs 2026-12-05 the same, as if today were that day
//
// Paste the line on the signed-out app (plain `pnpm run dev`, no POCKETBASE_URL): it puts these
// books in this browser's own shelf and reloads. With it the dashboard shows an open order in
// the Bookshop card (The Hobbit), and the Creatures page a series egg with 1 of 3 read (Dragon
// Saga). It replaces the browser's signed-out shelf, so use a private window or a test profile.
import { pathToFileURL } from 'node:url'

const DAY = 86_400_000
const SERIES_EGGS_START = '2026-11-29'

const toUtc = (d) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10))
const addDays = (d, n) => new Date(toUtc(d) + n * DAY).toISOString().slice(0, 10)
const localToday = () => {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

/** The demo books, as the shelf keeps them. */
export function demoShelf(today = localToday()) {
  const at = Date.parse(`${addDays(today, -40)}T12:00:00Z`)
  const base = (id, over) => ({ id, authors: ['Demo Author'], color: '#2f5d3a', status: 'want', addedAt: at, editedAt: at, ...over })

  // an open order: read 9% a day for the last six days, about five days left at that pace
  const days = [-6, -5, -4, -3, -2, -1].map((n) => addDays(today, n))
  const hobbit = base('demo-hobbit', {
    title: 'The Hobbit',
    authors: ['J. R. R. Tolkien'],
    color: '#7b2d26',
    status: 'reading',
    pages: 300,
    genres: ['Fantasy'],
    started: [days[0]],
    readingLog: Object.fromEntries(days.map((d) => [d, 0.09])),
    progress: 0.54,
  })

  // a series egg, 1 of 3 read: book 1 started (on or after the start day) and finished, book 2 being read
  const start = addDays(today, -2) < SERIES_EGGS_START ? SERIES_EGGS_START : addDays(today, -2)
  const end = addDays(start, 1) > today ? today : addDays(start, 1)
  const saga = (n, over) => base(`demo-saga-${n}`, { title: `Dragon Saga ${n}`, series: 'Dragon Saga', seriesIndex: n, pages: 320, genres: ['Fantasy'], color: '#1f4e5f', ...over })
  const series = [
    saga(1, { status: 'read', readCount: 1, started: [start], finished: [end], ratingAsked: end, readingLog: { [start]: 0.5, [end]: 0.5 }, progress: 1 }),
    saga(2, { status: 'reading', started: [end], readingLog: { [end]: 0.05 }, progress: 0.05 }),
    saga(3),
  ]

  // a few read books so the shop has stock to sell
  const read = ['Night Garden', 'Winter Letters', 'Salt and Glass'].map((title, i) =>
    base(`demo-read-${i}`, { title, status: 'read', readCount: 1, pages: 250, finished: [addDays(today, -30 + i)], ratingAsked: addDays(today, -30 + i), color: '#c9a227' }),
  )
  return [hobbit, ...series, ...read]
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const books = demoShelf(process.argv[2])
  console.log(`localStorage.setItem('hannas-reading-list:v1', ${JSON.stringify(JSON.stringify(books))}); location.reload()`)
}
