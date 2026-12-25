import type { Book, BookFormat } from './library'

/**
 * The shelf replay's demo year (T-0250 Design 10), on the dev server only: `?replay-demo=start`,
 * `mid` or `year` swaps the replay's books and "today" for this made-up 2027 shelf, in memory. It
 * reads and writes no storage and no server; only a dynamic import behind import.meta.env.DEV
 * reaches it, so a production build leaves it out.
 */

export type ReplayDemoCase = 'start' | 'mid' | 'year'

export interface ReplayDemo {
  case: ReplayDemoCase
  books: Book[]
  /** the demo's today (yyyy-mm-dd) */
  today: string
}

export function replayDemoCase(search: string): ReplayDemoCase | null {
  const v = new URLSearchParams(search).get('replay-demo')
  return v === 'start' || v === 'mid' || v === 'year' ? v : null
}

const TODAY: Record<ReplayDemoCase, string> = { start: '2027-01-01', mid: '2027-07-15', year: '2028-01-02' }

const COLOURS = ['#8c3b3b', '#2f5d62', '#c58b2b', '#4b3f72', '#6d8b3a', '#b5547a', '#3a5f8c', '#9a6b3f', '#5a7d7c', '#a33f2f', '#7b5ea7', '#2e7d4f']
const FORMATS: BookFormat[] = ['paperback', 'hardcover', 'paperback', 'storytel', 'paperback', 'ebook']

const noon = (day: string) => {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d, 12).getTime()
}

/** [title, author, added, finished?, rating?, series?] */
type Row = [string, string, string, string?, number?, [string, number]?]

const ROWS: Row[] = [
  // from 2026: only the one finished in March takes part, straight onto the top shelves
  ['The Salt Orchard', 'Mira Holt', '2026-11-10', '2027-03-09'],
  ['A Field Guide to Fog', 'Tomas Reyes', '2026-11-10'],
  ['Winter Quarters', 'Ada Lind', '2026-11-12'],
  // 2027
  ['The Glass Ferry', 'June Okafor', '2027-01-04', '2027-01-19'],
  ['Small Hours', 'Petra Vale', '2027-01-09'],
  ['The Cartographer’s Daughter', 'Elin Brandt', '2027-01-15', '2027-02-11', 5],
  ['Paper Moons', 'Rosa Quint', '2027-01-27', '2027-03-02'],
  ['The Lantern Keepers', 'Hal Morrow', '2027-02-06', '2027-04-02', 4, ['The Lantern Keepers', 1]],
  ['The Lantern Thief', 'Hal Morrow', '2027-02-06', '2027-05-20', 4, ['The Lantern Keepers', 2]],
  ['The Last Lantern', 'Hal Morrow', '2027-02-06', '2027-06-18', 4, ['The Lantern Keepers', 3]],
  ['Honey and Ash', 'Noor Faris', '2027-02-20'],
  ['The Quiet Coast', 'Ines Calder', '2027-03-05', '2027-04-24'],
  ['Brambleworth', 'Olive Penn', '2027-03-18'],
  ['A Thousand Kettles', 'Sam Arden', '2027-04-01', '2027-04-15'],
  ['The Gone Copy', 'Sam Arden', '2027-04-03'], // merged into the copy below: never appears
  ['Night Train to Ostend', 'Lars Wenning', '2027-04-10', '2027-05-08', 5],
  ['Velvet Weather', 'Clara Moss', '2027-04-28'],
  ['The Clockmaker’s Garden', 'Ana Ruiz', '2027-05-03', '2027-06-05'],
  ['Saltwater Letters', 'Ben Hale', '2027-05-03', '2027-06-05'],
  ['The Owl Bridge', 'Kit Moreau', '2027-05-12', '2027-06-05'],
  ['Moth & Lamp', 'Ivy Sterne', '2027-05-25'],
  ['Summer of Spoons', 'Dora Kemp', '2027-06-10', '2027-07-02'],
  ['The Hollow Bell', 'Rhea Stone', '2027-06-21'],
  ['Wild Thyme', 'Lena Park', '2027-07-01', '2027-07-12'],
  ['Copper Season', 'Milo Grant', '2027-07-08'],
  // after 15 July: only in the full year
  ['The Lighthouse Recipe', 'Greta Hahn', '2027-07-22', '2027-08-09'],
  ['Northbound', 'Ezra Cole', '2027-08-02', '2027-08-30'],
  ['The Marmalade War', 'Pip Lowe', '2027-08-15'],
  ['Stone Soup Stories', 'Una Bell', '2027-08-28', '2027-09-14'],
  ['A Map of Rain', 'Jonas Elm', '2027-09-05', '2027-10-03', 5],
  ['The Velvet Archive', 'Sofie Lund', '2027-09-19'],
  ['Pumpkin Hours', 'Tess Wren', '2027-10-01', '2027-10-25'],
  ['The Fox at the Door', 'Remy Hart', '2027-10-12', '2027-11-06'],
  ['Ember Lane', 'Nell Avery', '2027-10-30'],
  ['The Snow Choir', 'Ida Frost', '2027-11-08', '2027-11-29'],
  ['Gingerbread Physics', 'Otto Lamb', '2027-11-20', '2027-12-10'],
  ['Candle Street', 'Vera Holm', '2027-12-01', '2027-12-19'],
  ['The Long Night Market', 'Yara Sol', '2027-12-12', '2027-12-28'],
  ['Midwinter Post', 'Fay Dunn', '2027-12-20'],
  ['Twelve Small Fires', 'Will Ash', '2027-12-26'],
]

function demoBooks(): Book[] {
  const books = ROWS.map(([title, author, added, finished, rating, series], i): Book => ({
    id: `replay-demo-${i}`,
    title,
    authors: [author],
    color: COLOURS[i % COLOURS.length],
    status: finished ? 'read' : 'want',
    addedAt: noon(added),
    formats: [FORMATS[i % FORMATS.length]],
    pages: 180 + ((i * 97) % 420),
    minutes: FORMATS[i % FORMATS.length] === 'storytel' ? 420 + ((i * 53) % 400) : undefined,
    ...(finished ? { finished: [finished] } : {}),
    ...(rating ? { rating } : {}),
    ...(series ? { series: series[0], seriesIndex: series[1] } : {}),
  }))
  // "The Gone Copy" was merged into "A Thousand Kettles": the merged copy never appears
  const gone = books.find((b) => b.title === 'The Gone Copy')!
  const kept = books.find((b) => b.title === 'A Thousand Kettles')!
  kept.mergedIds = [gone.id]
  return books
}

export function replayDemo(kase: ReplayDemoCase): ReplayDemo {
  return { case: kase, books: demoBooks(), today: TODAY[kase] }
}
