import type { Book } from '../library'
import { panelNumber } from '../panelNumber'
import { finishedLabel } from '../sweetShop'
import type { Finish, OnTheBed, Shown } from './finishes'
import { FIRST_SQUARES, finishYears, inYear } from './finishes'

/** Everything the blanket and the basket say (T-0293; the texts of docs/task-notes/T-0293.md). */

export const squares = (n: number) => `${n} ${n === 1 ? 'square' : 'squares'}`

/** Under the picture: one line, and a small one when this year's squares still wait. */
export function bedCaption(bed: OnTheBed, year: number, past = false): { line: string; small?: string } {
  if (past) return { line: bed.year === null ? `🛏️ No books finished in ${year}` : `🛏️ ${year} blanket · ${squares(bed.squares.length)}` }
  const line = bed.year === null ? '🛏️ A plain cream blanket' : `🛏️ ${bed.year} blanket · ${squares(bed.squares.length)}`
  if (bed.year === year) return { line }
  const n = bed.waiting.length
  if (bed.year === null)
    return { line, small: n ? `${n} of the first ${FIRST_SQUARES} squares ${n === 1 ? 'is' : 'are'} waiting in the basket.` : 'Finish a book and its square waits in the basket.' }
  return {
    line,
    small: n ? `${year} has ${n} of its first ${FIRST_SQUARES} squares. ${n === 1 ? 'It waits' : 'They wait'} in the basket.` : `The first book you finish in ${year} gets the first square.`,
  }
}

/** The bed as a button. `dog` is her dog's name when she lies on it ('' without a name). */
export function bedName(bed: OnTheBed, dog?: string | null): string {
  const what = bed.year === null ? 'A plain cream blanket' : `Your ${bed.year} blanket, ${squares(bed.squares.length)}`
  return `${what}.${dog === undefined || dog === null ? '' : ` ${dog || 'Your dog'} lies on it.`} Open it big`
}

export const blanketTitle = (shown: Shown, any: boolean) => (!any ? 'Your blanket' : shown === 'all' ? 'All your blankets' : `Your ${shown} blanket`)

/** Above the opened blanket. */
export function countLine(all: readonly Finish[], shown: Shown): string {
  if (shown !== 'all') {
    const n = inYear(all, shown).length
    return n === 1 ? '1 square, for the book you finished' : `${squares(n)}, one for every book you finished`
  }
  const undated = all.filter((f) => !f.day).length
  const years = finishYears(all)
  const n = squares(all.length)
  if (undated === all.length) return `${n}, without a date`
  if (undated) return `${n}, ${undated === 1 ? 'the first one' : `the first ${undated}`} without a date`
  return years.length === 1 ? `${n}, from ${years[0]}` : `${n}, from ${years.at(-1)} to ${years[0]}`
}

const dayText = (day: string) => finishedLabel(day).replace(/^F/, 'f')

/** A square as a button: "Circe, finished 12 March 2027, sleep read". */
export const squareName = (f: Finish) => `${f.book.title}, ${f.day ? dayText(f.day) : 'finished, no date'}${f.sleepRead ? ', sleep read' : ''}`

/** 2nd, 3rd, 4th, 11th, 21st */
export function nthText(n: number): string {
  const tens = n % 100
  const end = tens >= 11 && tens <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')
  return `${n}${end}`
}

/** How far she is, for the words only: a saved 170% or -20% shows as 100% or nothing, and stays saved as it is. */
const shareOf = (b: Book) => Math.min(1, Math.max(0, Number(b.progress) || 0))

/** Under a square in the basket: "62% read". */
export function readShort(b: Book): string {
  const pct = Math.round(shareOf(b) * 100)
  return pct ? `${pct}% read` : 'Just started'
}

/** In the book's own step: "62% · page 248 of 400". */
export function readLong(b: Book): string {
  const share = shareOf(b)
  const { under } = panelNumber({ ...b, progress: share })
  const pct = Math.round(share * 100)
  return pct && under ? `${pct}% · ${under}` : readShort(b)
}

export function basketName(reading: number, waiting: number): string {
  const books = reading === 0 ? 'no books' : `${reading} ${reading === 1 ? 'book' : 'books'}`
  return `Your wool basket, ${books} in progress${waiting ? `, ${waiting} finished ${waiting === 1 ? 'square' : 'squares'} waiting` : ''}. Open it`
}
