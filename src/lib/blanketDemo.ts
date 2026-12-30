import type { Book } from './library'
import { seeded } from './seeded'

/**
 * The granny blanket's dev previews (T-0293, dev server only): made-up books, lent from the address like
 * the nook's own (nookDemo.ts). Never the real shelf, never saved.
 *
 * - `nook-blanket-first`: nothing finished, nothing in progress: the plain cream blanket.
 * - `nook-blanket-one`: one square waiting, one book in progress.
 * - `nook-blanket-year`: 43 squares, three books in progress, her dog on the bed.
 * - `nook-blanket-full`: 130 squares, six books in progress.
 * - `nook-blanket-january`: 3 January 2027, the 99 of 2026 still on the bed, 3 new ones waiting.
 * - `nook-blanket-all`: 403 squares in nine years and 9 without a date.
 * - `nook-blanket-dog`: as `-year`, with `Sleeping dog` in its spot.
 */
export const BLANKET_PREVIEWS = ['nook-blanket-first', 'nook-blanket-one', 'nook-blanket-year', 'nook-blanket-full', 'nook-blanket-january', 'nook-blanket-all', 'nook-blanket-dog'] as const
export type BlanketPreview = (typeof BLANKET_PREVIEWS)[number]
export const isBlanketPreview = (x: unknown): x is BlanketPreview => (BLANKET_PREVIEWS as readonly unknown[]).includes(x)

/** The previews with her dog. */
export const previewHasDog = (p: BlanketPreview) => p !== 'nook-blanket-first'

/** The covers of the design's table first: the hardest ones for yarn. */
const TABLE: [color: string, accent?: string][] = [['#d8433f', '#f2b04a'], ['#24396b', '#7fa8dc'], ['#1b1c26', '#8a2f3c'], ['#efc9cf', '#c98fa6'], ['#f0e6d2', '#7f9c86'], ['#000000'], ['#24396b'], ['#2f8f9d'], ['#b8e0d2'], ['#ffffff'], ['#d8433f', '#dc4a44']]
const MORE: [string, string][] = [['#6a3f8f', '#d9a7e0'], ['#2f5d3f', '#d9c27a'], ['#e08a3c', '#f7dfa8'], ['#7a2d3a', '#e6a9a0'], ['#4a8f6a', '#f0e2b8'], ['#c25b7e', '#f6c9d6'], ['#3b6ea5', '#f2d06b'], ['#8a5a3a', '#e8c79a'], ['#5b8a8a', '#e8a48f'], ['#33415c', '#c7b3e6'], ['#2f8f9d', '#a9dcc3'], ['#d8433f', '#f2b04a'], ['#1b1c26', '#8a2f3c'], ['#f0e6d2', '#7f9c86']]
const TITLES = ['The Lantern Keeper', 'Circe of the Marsh', 'Salt and Violets', 'A Small Book of Weather', 'The Lighthouse on Quiet Street', 'Moths', 'Honey for the Winter Queen', 'The Extraordinarily Long and Rather Complicated History of a Very Small Bookshop by the Sea', 'Paper Boats', 'The Orchard Letters', 'Under the Copper Beech', 'Midnight at the Museum of Lost Umbrellas', 'Fern', 'The Clockmaker’s Daughter-in-Law', 'Blue Hour']
const AUTHORS = ['Mina Vale', 'Theo Marsh', 'Ada Winterbourne', 'J. K. Oakes', 'Ines Delacroix-van der Meer']

const DAY = 86_400_000
const iso = (t: number) => new Date(t).toISOString().slice(0, 10)

/** `n` finished books, evenly from `from` to `to`; about one in eight is a sleep read. */
function shelf(n: number, from: string, to: string, tag: string, covers = MORE as [string, string?][]): Book[] {
  const [a, b] = [Date.parse(from), Date.parse(to)]
  const next = seeded(from.length * 7 + n + a / DAY)
  return Array.from({ length: n }, (_, i) => {
    const [color, accent] = covers === MORE || i >= covers.length ? MORE[(next() * MORE.length) | 0] : covers[i]
    const half = Math.round(next() * 10) / 2
    const end = a + ((b - a) * i) / Math.max(1, n - 1)
    // read on some of the days up to it, for the blanket's days
    const log = [5, 4, 2, 1, 0].filter((d) => (i * 3 + d) % 4).map((d) => [iso(end - d * DAY), [0.03, 0.09, 0.18, 0.35][(i + d) % 4]])
    return {
      id: `demo-blanket-${tag}-${i}`,
      title: i < TITLES.length ? TITLES[i] : `${TITLES[(next() * TITLES.length) | 0]} ${i}`,
      authors: [AUTHORS[i % AUTHORS.length]],
      color,
      ...(accent && { accent }),
      status: 'read',
      addedAt: 1,
      editedAt: 1,
      pages: 180 + ((next() * 400) | 0),
      finished: [iso(end)],
      readingLog: Object.fromEntries(log),
      ...(half >= 1 && { rating: half }),
      ...(i % 9 === 4 && { sleepRead: true }),
    } as Book
  })
}

const reading = (i: number, day: string, more: Partial<Book>): Book =>
  ({
    id: `demo-blanket-reading-${i}`,
    title: ['The Glass Orchard', 'Seventeen Winters at the Edge of the Known and Unknown World', 'Tide Tables', 'Wild Thyme', 'The Fox Who Read', 'Embers'][i],
    authors: [AUTHORS[i % AUTHORS.length]],
    color: ['#d8433f', '#24396b', '#2f7d5a', '#e08a3c', '#6a3f8f', '#efc9cf'][i],
    accent: ['#f2b04a', '#7fa8dc', '#d9c27a', '#f7dfa8', '#d9a7e0', '#c98fa6'][i],
    status: 'reading',
    addedAt: 1,
    editedAt: 1,
    started: [day],
    readingLog: more.progress ? { [day]: more.progress } : undefined,
    ...more,
  }) as Book

/** By pages, by time, by percent, then unknown; the first one read last. */
const onHook = (n: number, year: number, month: string): Book[] =>
  [
    { progress: 0.94, pages: 400 },
    { progress: 0.69, minutes: 710, formats: ['storytel'] as Book['formats'] },
    { progress: 0.44 },
    {},
    { progress: 0.31, pages: 512 },
    { progress: 0.12, pages: 288 },
  ]
    .slice(0, n)
    .map((more, i) => reading(i, `${year}-${month}-${String(9 - i).padStart(2, '0')}`, more))

export function blanketDemoBooks(p: BlanketPreview): Book[] {
  if (p === 'nook-blanket-first') return []
  if (p === 'nook-blanket-one') return [...shelf(1, '2027-01-14', '2027-01-14', 'a', TABLE), ...onHook(1, 2027, '01')]
  if (p === 'nook-blanket-full') return [...shelf(130, '2027-01-02', '2027-12-12', 'a', TABLE), ...onHook(6, 2027, '12')]
  if (p === 'nook-blanket-january') return [...shelf(99, '2026-01-03', '2026-12-29', 'old', TABLE), ...shelf(3, '2027-01-01', '2027-01-03', 'a'), ...onHook(1, 2027, '01')]
  if (p === 'nook-blanket-all') {
    const years = [12, 31, 38, 44, 52, 61, 58, 64, 43].flatMap((n, i) => shelf(n, `${2019 + i}-01-05`, `${2019 + i}-${i === 8 ? '09' : '12'}-20`, `y${i}`, i ? MORE : TABLE))
    const undated = shelf(9, '2019-01-01', '2019-01-09', 'undated').map((b) => ({ ...b, finished: undefined, readingLog: undefined }))
    return [...years, ...undated, ...onHook(2, 2027, '10')]
  }
  // 41 books: one of them read twice, and one more square through its series
  const books = shelf(41, '2027-01-02', '2027-09-12', 'a', TABLE)
  books[2].finished!.push('2027-06-20')
  Object.assign(books[20], { title: 'The Sleepy Harbour', series: 'Harbour Nights', seriesIndex: 1, sleepSeries: 'harbour nights' })
  Object.assign(books[23], { title: 'The Drowsy Quay', series: 'Harbour Nights', seriesIndex: 2, sleepRead: undefined })
  books.push({ ...books[30], id: 'demo-blanket-a-last', title: 'Goodnight, Lighthouse', finished: ['2027-09-15'] })
  return [...books, ...onHook(3, 2027, '09')]
}
