import type { Book } from './library'
import { formatPublished } from './bookFacts'
import { stoppedAtText } from './didNotFinish'
import { listenOnly } from './listening'
import { cleanRating } from './ratings'
import { halfText } from './stats'

/** The one big number at the top of the book panel (T-0275 Design 5b), by the book's status. */
export interface PanelNumber {
  /** a number that counts up, with what follows it: 24 and "%" */
  value?: number
  after?: string
  /** or her stars: "4½" */
  stars?: string
  /** a listening time: "12 h 30" */
  text?: string
  /** a book she hasn't read (yet): the softer lilac */
  soft?: boolean
  /** the small line under it */
  under?: string
}

/** "12 h 30", "12 h", "45 min": short, for beside the big number. */
export function shortTime(minutes: number): string {
  const h = Math.floor(Math.round(minutes) / 60)
  const m = Math.round(minutes) % 60
  if (!h) return `${m} min`
  return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`
}

export function panelNumber(book: Book): PanelNumber {
  const progress = book.progress ?? 0
  const pct = Math.round(progress * 100)
  // a book she only listens to, or whose pages nobody knows, goes by its listening time
  const minutes = listenOnly(book) || !book.pages ? book.minutes : undefined
  if (book.status === 'read') {
    const last = [...(book.finished ?? [])].sort().at(-1)
    const stars = cleanRating(book.rating)
    const finished = last && `Finished ${formatPublished(last)}`
    if (!stars) return { under: ['Not rated', finished].filter(Boolean).join(' · ') }
    return { stars: halfText(stars), under: finished || undefined }
  }
  if (book.status === 'dnf') {
    const stopped = stoppedAtText(book, true)
    return stopped ? { value: pct, after: '%', soft: true, under: stopped } : {}
  }
  if (book.status === 'want') {
    if (minutes) return { text: shortTime(minutes), soft: true, under: 'of listening' }
    return book.pages ? { value: book.pages, soft: true, under: book.pages === 1 ? 'page' : 'pages' } : {}
  }
  if (minutes) return { value: pct, after: '%', under: `${shortTime(progress * minutes)} of ${shortTime(minutes)}` }
  if (book.pages) return { value: pct, after: '%', under: `page ${Math.round(progress * book.pages)} of ${book.pages}` }
  return book.progress === undefined ? {} : { value: pct, after: '%' }
}
