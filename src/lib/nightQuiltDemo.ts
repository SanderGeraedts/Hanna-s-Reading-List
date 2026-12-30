import type { Book } from './library'
import type { Sheep } from './garden/sheep'
import type { Quilt } from './night/quilt'

/**
 * The crocheted sheep quilt's dev previews (T-0302, dev server only): made-up nights, lent from the address
 * for the Night page and the Quilts album. Never her real shelf, never saved.
 *
 * - `night-quilt`: 30 December 2027, eleven months of sleep reads, her dog on the quilt.
 * - `night-quilt-kinds`: twelve months, each with every kind of sheep and the pink one that is only a test.
 * - `night-quilt-january`: 20 January 2027, no finished month yet.
 */
export const NIGHT_QUILT_PREVIEWS = ['night-quilt', 'night-quilt-kinds', 'night-quilt-january'] as const
export type NightQuiltPreview = (typeof NIGHT_QUILT_PREVIEWS)[number]

export function nightQuiltPreview(): NightQuiltPreview | null {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null
  const p = (window as unknown as Record<string, unknown>).__hrlDevPreview
  return NIGHT_QUILT_PREVIEWS.find((x) => x === p) ?? null
}

const DAY = 86_400_000
const iso = (t: number) => new Date(t).toISOString().slice(0, 10)

/** A sleep read nearly every night up to `to`, with a few finishes. */
function nights(to: string): Book[] {
  const log: Record<string, number> = {}
  for (let t = Date.parse('2027-01-01'); t < Date.parse(to); t += DAY) {
    const d = iso(t)
    if ((d > '2027-02-23' && d < '2027-03-05') || (d > '2027-06-17' && d < '2027-07-01')) continue
    log[d] = 0.01
  }
  const book = (id: string, more: Partial<Book>): Book => ({ id: `demo-night-${id}`, title: `Sleep read ${id}`, authors: ['A. Writer'], color: '#335577', status: 'read', addedAt: 1, editedAt: 1, sleepRead: true, ...more })
  const done = ['2027-02-10', '2027-05-12', '2027-07-15', '2027-09-18', '2027-11-05'].filter((d) => d < to)
  return [book('0', { status: 'reading', readingLog: log }), ...done.map((d, i) => book(`${i + 1}`, { finished: [d], readCount: 1, readingLog: { [d]: 0.5 } }))]
}

const KINDS: Record<number, string> = { 4: 'lilac', 9: 'pyjamas', 12: 'pink', 15: 'black', 17: 'starry', 20: 'lilac' }

/** Every kind in every month: what can't come from books. */
function everyKind(): Quilt {
  const squares = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((label, m) => {
    const month = `2027-${String(m + 1).padStart(2, '0')}`
    const days = new Date(Date.UTC(2027, m + 1, 0)).getUTCDate()
    return { month, label, sheep: Array.from({ length: days - (m % 4) }, (_, i) => ({ day: `${month}-${String(i + 1).padStart(2, '0')}`, kind: (KINDS[i] ?? 'white') as Sheep['kind'] })) }
  })
  return { year: 2027, squares, sheep: squares.reduce((n, s) => n + s.sheep.length, 0) }
}

export function nightQuiltDemo(p: NightQuiltPreview | null): { books: Book[]; quilt?: Quilt } | null {
  if (!p) return null
  return { books: nights(p === 'night-quilt-january' ? '2027-01-20' : '2027-12-30'), ...(p === 'night-quilt-kinds' && { quilt: everyKind() }) }
}
