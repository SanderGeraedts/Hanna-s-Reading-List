import type { Book } from '../library'
import { mixedHash } from '../creatures/hash'
import { DOG_VISIT_EVERY, EXTRAS_START, FAVOURITE_RATING, MAX_FAVOURITES } from './numbers'
import type { Bookshop, Line } from './shop'

/**
 * The bookshop extras Hanna chose on 29 November (built 2 December): her favourite books as
 * staff pick cards, shop events about once a month, her dog's visits, where the shop cat naps,
 * and how the shop grows. Like the shop itself, all of it is worked out from her books, the
 * shop's own history and the date: nothing here is saved, so nothing waits for Sander.
 */

// ---- her favourites: the staff pick cards ---------------------------------------------------

/** A book she finished and rated FAVOURITE_RATING stars or more. */
export function isFavourite(book: Pick<Book, 'rating' | 'finished' | 'status' | 'wish'>): boolean {
  if (book.wish || typeof book.rating !== 'number' || book.rating < FAVOURITE_RATING) return false
  return (book.finished?.length ?? 0) > 0 || book.status === 'read'
}

/** The staff pick cards in the window: her best-rated favourites with copies on the shelf. */
export function staffPickCards(shop: Pick<Bookshop, 'shelf'>): Line[] {
  return shop.shelf
    .filter((l) => isFavourite(l.book))
    .sort((a, b) => (b.book.rating ?? 0) - (a.book.rating ?? 0) || b.copies - a.copies || (a.id < b.id ? -1 : 1))
    .slice(0, MAX_FAVOURITES)
}

// ---- shop events, about once a month --------------------------------------------------------

export type ShopEventKind = 'signing' | 'bookclub' | 'sale' | 'poetry' | 'sinterklaas' | 'christmas' | 'halloween'

export interface ShopEventDay {
  day: string
  kind: ShopEventKind
  /** "Poetry night" */
  name: string
  /** one line for the shop: what happens */
  says: string
  /** the special note the shop pins on the board that day */
  note: string
  emoji: string
}

const EVENTS: Record<ShopEventKind, Omit<ShopEventDay, 'day' | 'kind'>> = {
  signing: { name: 'Signing day', emoji: '✒️', says: 'An author signs books at the counter. The queue goes out the door.', note: 'Signing day! The queue went all the way round the corner.' },
  bookclub: { name: 'Book club evening', emoji: '☕', says: 'Chairs in a circle, tea, and a lot of opinions.', note: 'Book club evening: twelve people, one book, and nobody agreed. Perfect.' },
  sale: { name: 'Sale day', emoji: '🏷️', says: 'Everything on the front table, and people come from all over town.', note: 'Sale day: the front table was empty by noon.' },
  poetry: { name: 'Poetry night', emoji: '🕯️', says: 'Candles, a microphone and poems about rain.', note: 'Poetry night: three poems about rain and a lot of tea.' },
  sinterklaas: { name: 'Sinterklaas poem night', emoji: '🎁', says: 'Everyone writes a Sinterklaas poem for someone else. Books make the best surprises.', note: 'Sinterklaas poem night: twenty rhymes, and every one of them ended in "book".' },
  christmas: { name: 'Christmas story evening', emoji: '🎄', says: 'Mulled cider, fairy lights and a Christmas story read out loud.', note: 'Christmas story evening: the whole shop went quiet for the last page.' },
  halloween: { name: 'Spooky story night', emoji: '🎃', says: 'Lights out, torches on, and ghost stories by the shelves.', note: 'Spooky story night: someone screamed at the cat. The cat was fine.' },
}

const PLAIN: readonly ShopEventKind[] = ['signing', 'bookclub', 'sale', 'poetry']

const pad = (n: number) => String(n).padStart(2, '0')
const daysIn = (y: number, m: number) => new Date(y, m, 0).getDate()
const weekday = (y: number, m: number, d: number) => new Date(y, m - 1, d).getDay()

/**
 * The one event in a month (`yyyy-mm`). It joins in with a celebration when the month has one:
 * Halloween on 31 October, a Sinterklaas poem night on the last Saturday of November, a Christmas
 * story evening on the last Saturday before Christmas Eve. Any other month: a signing day, book
 * club evening, sale or poetry night on one of its Saturdays, the month itself decides which.
 */
export function shopEventIn(month: string): ShopEventDay {
  const y = Number(month.slice(0, 4))
  const m = Number(month.slice(5, 7))
  const saturdays: number[] = []
  for (let d = 1; d <= daysIn(y, m); d++) if (weekday(y, m, d) === 6) saturdays.push(d)
  let kind: ShopEventKind
  let date: number
  if (m === 10) {
    kind = 'halloween'
    date = 31
  } else if (m === 11) {
    kind = 'sinterklaas'
    date = saturdays[saturdays.length - 1]
  } else if (m === 12) {
    kind = 'christmas'
    date = saturdays.filter((d) => d < 24).at(-1)!
  } else {
    const h = mixedHash(`shop-event:${month}`)
    kind = PLAIN[h % PLAIN.length]
    date = saturdays[(h >>> 8) % saturdays.length]
  }
  return { day: `${y}-${pad(m)}-${pad(date)}`, kind, ...EVENTS[kind] }
}

/** The shop event on a day, if there is one (never before EXTRAS_START). */
export function shopEventOn(day: string): ShopEventDay | null {
  if (day < EXTRAS_START) return null
  const e = shopEventIn(day.slice(0, 7))
  return e.day === day ? e : null
}

/** The next shop event from `today` on, today's included. */
export function nextShopEvent(today: string): ShopEventDay {
  const here = shopEventIn(today.slice(0, 7))
  if (here.day >= today && here.day >= EXTRAS_START) return here
  const y = Number(today.slice(0, 4))
  const m = Number(today.slice(5, 7))
  const next = m === 12 ? `${y + 1}-01` : `${y}-${pad(m + 1)}`
  return shopEventIn(next)
}

// ---- her dog visits ---------------------------------------------------------------------------

/** Does her dog visit the shop on this day? About one day in DOG_VISIT_EVERY, the same on every device. */
export const dogVisits = (day: string) => day >= EXTRAS_START && mixedHash(`dog-visit:${day}`) % DOG_VISIT_EVERY === 0

// ---- the shop cat naps ------------------------------------------------------------------------

export type CatSpot = 'stacks' | 'shelf' | 'counter'

/** Where the shop cat naps today: on the stacks of books mostly, sometimes on top of the shelves or the counter. */
export function catSpot(day: string): CatSpot {
  const h = mixedHash(`cat-nap:${day}`) % 4
  return h < 2 ? 'stacks' : h === 2 ? 'shelf' : 'counter'
}

// ---- the shop grows ---------------------------------------------------------------------------

export type StageId = 'corner' | 'room' | 'cafe' | 'children'

export interface Stage {
  id: StageId
  name: string
  /** copies sold since opening day */
  sold: number
  /** customer orders filled */
  orders: number
  says: string
}

/** How the shop grows, from a corner shop to a children's room. Worked out, never saved. */
export const STAGES: readonly Stage[] = [
  { id: 'corner', name: 'A corner shop', sold: 0, orders: 0, says: 'One room, one shelf, a lot of heart.' },
  { id: 'room', name: 'A second room', sold: 400, orders: 2, says: 'The wall came down: there is a second room full of shelves now.' },
  { id: 'cafe', name: 'An upstairs reading café', sold: 1000, orders: 5, says: 'Up the stairs: armchairs, cake and a view over the street.' },
  { id: 'children', name: "A children's room", sold: 2000, orders: 10, says: 'Under the roof: cushions, picture books and a story hour.' },
]

export interface Growth {
  stage: Stage
  /** the next stage, or null when the shop is as big as it gets */
  next: Stage | null
  /** "120 more copies sold and 1 more order filled", or '' */
  toGo: string
}

const more = (n: number, one: string, many: string) => `${n} more ${n === 1 ? one : many}`

/** How big the shop is now, from copies sold and orders filled. */
export function shopGrowth(shop: Pick<Bookshop, 'sold' | 'orders'>): Growth {
  const filled = shop.orders.filter((o) => o.filled).length
  const reached = STAGES.filter((s) => shop.sold >= s.sold && filled >= s.orders)
  // stages come in order: a later one needs the earlier ones too
  let i = 0
  while (i + 1 < STAGES.length && reached.includes(STAGES[i + 1])) i++
  const next = STAGES[i + 1] ?? null
  const bits: string[] = []
  if (next && shop.sold < next.sold) bits.push(`${more(next.sold - shop.sold, 'copy', 'copies')} sold`)
  if (next && filled < next.orders) bits.push(`${more(next.orders - filled, 'order', 'orders')} filled`)
  return { stage: STAGES[i], next, toGo: bits.join(' and ') }
}

