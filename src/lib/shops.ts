import type { Book } from './library'
import { localDay } from './library'
import { sleepReadIds } from './sleepSeries'

/**
 * Village shops (Hanna, 10 December 2026, T-0187): every finished book, not only pile books, adds
 * a piece to a little shop along the village lane. Every finish day counts (pile, Someday,
 * re-reads, audiobooks); a sleep read counts half a piece. Ten pieces make a shop, and its felt
 * shopkeeper moves in. Each reading year builds its own street: the count restarts on 1 January,
 * past years keep their finished shops, and this year shows the shop in progress. Worked out from
 * her books; nothing is saved but a device "seen" mark for the one-time pop-in of a new piece.
 */

/** The pieces of a shop, in the order they go up; the last one is the shopkeeper moving in. */
export const SHOP_PIECES = [
  { id: 'foundation', label: 'the foundation' },
  { id: 'walls', label: 'the walls' },
  { id: 'door', label: 'the door' },
  { id: 'window', label: 'the big shop window' },
  { id: 'awning', label: 'a striped awning' },
  { id: 'sign', label: 'the shop sign' },
  { id: 'display', label: 'the window display' },
  { id: 'lamp', label: 'a lamp' },
  { id: 'flowers', label: 'flower boxes' },
  { id: 'keeper', label: 'the shopkeeper moving in' },
] as const

export type ShopPieceId = (typeof SHOP_PIECES)[number]['id']

/** Pieces per shop. */
export const PIECES_PER_SHOP = SHOP_PIECES.length

/** A finish adds this many half pieces: two for a book, one for a sleep read. */
const HALVES_BOOK = 2
const HALVES_SLEEP = 1
const HALVES_PER_SHOP = PIECES_PER_SHOP * HALVES_BOOK

export type ShopKind = 'bakery' | 'bookshop' | 'tearoom' | 'florist' | 'toyshop' | 'icecream' | 'cheese' | 'sweets' | 'hats' | 'music'

export interface ShopInfo {
  kind: ShopKind
  /** "the bakery" */
  name: string
  /** the word on its sign */
  sign: string
  /** what stands in its window (two little pictures) */
  display: [string, string]
  /** its shopkeeper: a felt animal, a new name each round */
  keeper: { animal: string; names: readonly [string, string, string] }
  /** the awning's two stripes, the first round's (later rounds shift them) */
  awning: [string, string]
}

/** The shops in the order they are built; after the last, round two in new colours. */
export const SHOPS: readonly ShopInfo[] = [
  { kind: 'bakery', name: 'the bakery', sign: 'BAKERY', display: ['🥐', '🍞'], keeper: { animal: 'bear', names: ['Bruno', 'Biscuit', 'Barley'] }, awning: ['#f2a7b8', '#ffffff'] },
  { kind: 'bookshop', name: 'the bookshop', sign: 'BOOKS', display: ['📚', '📖'], keeper: { animal: 'owl', names: ['Ottilie', 'Quill', 'Wren'] }, awning: ['#b39ad8', '#ffffff'] },
  { kind: 'tearoom', name: 'the tea room', sign: 'TEA', display: ['🫖', '🍰'], keeper: { animal: 'cat', names: ['Clementine', 'Earl', 'Saffron'] }, awning: ['#8fcfc8', '#ffffff'] },
  { kind: 'florist', name: 'the florist', sign: 'FLOWERS', display: ['💐', '🌷'], keeper: { animal: 'hedgehog', names: ['Hettie', 'Fern', 'Primrose'] }, awning: ['#a7d8b0', '#ffffff'] },
  { kind: 'toyshop', name: 'the toy shop', sign: 'TOYS', display: ['🧸', '🪀'], keeper: { animal: 'fox', names: ['Felix', 'Juniper', 'Tod'] }, awning: ['#e89a8a', '#fff3c9'] },
  { kind: 'icecream', name: 'the ice-cream parlour', sign: 'ICE CREAM', display: ['🍦', '🍨'], keeper: { animal: 'seal', names: ['Sasha', 'Sundae', 'Coral'] }, awning: ['#9fc7e8', '#fbe6ee'] },
  { kind: 'cheese', name: 'the cheese shop', sign: 'CHEESE', display: ['🧀', '🍇'], keeper: { animal: 'mouse', names: ['Monty', 'Brie', 'Gouda'] }, awning: ['#f5c77e', '#ffffff'] },
  { kind: 'sweets', name: 'the sweet shop', sign: 'SWEETS', display: ['🍬', '🍭'], keeper: { animal: 'squirrel', names: ['Sukie', 'Fudge', 'Hazelnut'] }, awning: ['#f7b6cf', '#e3e8fb'] },
  { kind: 'hats', name: 'the hat shop', sign: 'HATS', display: ['🎩', '👒'], keeper: { animal: 'rabbit', names: ['Rosalind', 'Bonnet', 'Thistle'] }, awning: ['#c4a8e6', '#fff8ee'] },
  { kind: 'music', name: 'the music shop', sign: 'MUSIC', display: ['🎻', '🎶'], keeper: { animal: 'badger', names: ['Wilfred', 'Melody', 'Fiddle'] }, awning: ['#86bfa0', '#fff3c9'] },
]

/** The shop of the `nth` shop she builds (0 first): each kind once, then round two, … */
export function shopOf(nth: number): { kind: ShopKind; round: number } {
  const i = Math.max(0, Math.floor(nth))
  return { kind: SHOPS[i % SHOPS.length].kind, round: Math.floor(i / SHOPS.length) }
}

export const shopInfo = (kind: ShopKind): ShopInfo => SHOPS.find((s) => s.kind === kind) ?? SHOPS[0]

export interface Shopkeeper {
  /** "Bruno the bear" */
  name: string
  first: string
  animal: string
  round: number
}

/** The shopkeeper of a shop: a new name (and felt colours) each time the shop comes round again. */
export function shopkeeperOf(kind: ShopKind, round: number): Shopkeeper {
  const k = shopInfo(kind).keeper
  const r = Math.max(0, Math.floor(round))
  const first = k.names[r % k.names.length]
  return { name: `${first} the ${k.animal}`, first, animal: k.animal, round: r }
}

/** The shop's colours: round one its own awning; later rounds the stripes of the shop after it. */
export interface ShopPalette {
  wall: string
  awning: [string, string]
  door: string
  roof: string
}

const SHOP_WALLS = ['#fff3c9', '#e6f4f4', '#fbe3d0', '#efe3f8', '#e5f2dc', '#fbe6ee', '#e3e8fb']
const SHOP_DOORS = ['#8fb8d9', '#e58f8a', '#86bfa0', '#b39ad8', '#e7a86b']
const SHOP_ROOFS = ['#a98c6c', '#8e7fb4', '#6f9a88', '#c2766f', '#7a8fa3']

/** The fixed look of shop `index` (0 for her first): the same on every device, every visit. */
export function shopPalette(index: number): ShopPalette {
  const i = Math.max(0, Math.floor(index))
  const { round } = shopOf(i)
  return {
    wall: SHOP_WALLS[(i * 3) % SHOP_WALLS.length],
    awning: SHOPS[(i + round * 3) % SHOPS.length].awning,
    door: SHOP_DOORS[(i * 2 + 1) % SHOP_DOORS.length],
    roof: SHOP_ROOFS[(i + round) % SHOP_ROOFS.length],
  }
}

// ---- counting ---------------------------------------------------------------------------------------

/** One finish: the book, the day, and whether it was a sleep read (half a piece). */
export interface ShopStep {
  book: Book
  day: string
  sleep: boolean
  /** a 🌳 Choice tree gift (T-0190): this many whole pieces instead of the finish's own */
  bonus?: number
}

/** A Choice tree village gift (choiceTree.ts `villageGifts`): pieces on a pick's day. */
export interface ShopGift {
  day: string
  pieces: number
  book?: Book
}

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/

/**
 * Every finish day of every book up to `today`, oldest first (by day, then by when the book was
 * added, then id): pile, Someday, re-reads and audiobooks alike. A finish with no day kept can't
 * be placed in a year, so it builds nothing.
 */
export function shopSteps(books: readonly Book[], today = localDay(), gifts: readonly ShopGift[] = []): ShopStep[] {
  const sleep = sleepReadIds(books as Book[])
  // the Choice tree's extra pieces (T-0190) go up after that day's finishes; a gift whose book has gone builds nothing
  const extra: ShopStep[] = gifts
    .filter((g) => g.book && g.pieces > 0 && DAY_RE.test(g.day) && g.day <= today)
    .map((g) => ({ book: g.book!, day: g.day, sleep: false, bonus: g.pieces }))
  return [
    ...books.flatMap((book) => (book.finished ?? []).filter((d) => DAY_RE.test(d) && d <= today).map((day): ShopStep => ({ book, day, sleep: sleep.has(book.id) }))),
    ...extra,
  ].sort((a, b) => a.day.localeCompare(b.day) || Number(!!a.bonus) - Number(!!b.bonus) || a.book.addedAt - b.book.addedAt || a.book.id.localeCompare(b.book.id))
}

export interface Shop {
  /** 0 for her first shop ever, counting on across the years */
  index: number
  /** the reading year it belongs to */
  year: number
  kind: ShopKind
  round: number
  /** the finishes that built it, oldest first */
  steps: ShopStep[]
  /** how many whole pieces stand (PIECES_PER_SHOP when done) */
  pieces: number
  /** half a piece more than `pieces` (a sleep read waiting for its other half) */
  half: boolean
  done: boolean
  /** the day its last piece went up */
  finishedOn?: string
  palette: ShopPalette
}

export interface ShopStreet {
  year: number
  /** the finished shops of that year, oldest first */
  done: Shop[]
}

export interface Shops {
  /** one street per reading year that finished a shop, oldest first */
  streets: ShopStreet[]
  /** every finished shop, oldest first */
  done: Shop[]
  /** this year's shop in progress (it may have 0 pieces: a fresh plot) */
  current: Shop
  /** every whole piece standing: the device's "seen" mark */
  total: number
}

const makeShop = (index: number, year: number, steps: ShopStep[], halves: number): Shop => {
  const pieces = Math.min(PIECES_PER_SHOP, Math.floor(halves / HALVES_BOOK))
  const done = halves >= HALVES_PER_SHOP
  return {
    index,
    year,
    ...shopOf(index),
    steps,
    pieces,
    half: !done && halves % HALVES_BOOK === 1,
    done,
    ...(done && steps.length > 0 && { finishedOn: steps.at(-1)!.day }),
    palette: shopPalette(index),
  }
}

/**
 * Splits finishes into shops, year by year. Each year starts from nothing on 1 January; a finish
 * belongs to the shop it started in, so a book that crosses the line (after a half) finishes that
 * shop. A past year keeps only its finished shops; this year (`today`'s) has a shop in progress.
 */
export function shopsFrom(steps: readonly ShopStep[], today = localDay()): Shops {
  const thisYear = Number(today.slice(0, 4))
  const years = new Map<number, ShopStep[]>()
  for (const s of steps) {
    const y = Number(s.day.slice(0, 4))
    if (y > thisYear) continue
    years.set(y, [...(years.get(y) ?? []), s])
  }
  const streets: ShopStreet[] = []
  const done: Shop[] = []
  let current: Shop | undefined
  let total = 0
  for (const year of [...years.keys(), ...(years.has(thisYear) ? [] : [thisYear])].sort((a, b) => a - b)) {
    const street: ShopStreet = { year, done: [] }
    let part: ShopStep[] = []
    let halves = 0
    for (const s of years.get(year) ?? []) {
      part.push(s)
      halves += s.bonus ? s.bonus * HALVES_BOOK : s.sleep ? HALVES_SLEEP : HALVES_BOOK
      if (halves >= HALVES_PER_SHOP) {
        const shop = makeShop(done.length, year, part, halves)
        street.done.push(shop)
        done.push(shop)
        total += PIECES_PER_SHOP
        part = []
        halves -= HALVES_PER_SHOP
      }
    }
    if (year === thisYear) {
      current = makeShop(done.length, year, part, halves)
      total += current.pieces
    }
    if (street.done.length > 0) streets.push(street)
  }
  return { streets, done, current: current!, total }
}

/** Her shops right now, worked out from her books and her Choice tree's village gifts (T-0190). */
export function shops(books: readonly Book[], today = localDay(), gifts: readonly ShopGift[] = []): Shops {
  return shopsFrom(shopSteps(books, today, gifts), today)
}

/** "The bakery", "The tea room". */
export const shopName = (s: Pick<Shop, 'kind'>) => shopInfo(s.kind).name.replace(/^the /, 'The ')

/** The next piece to go up on the shop in progress. */
export const nextShopPiece = (s: Pick<Shop, 'pieces'>) => SHOP_PIECES[Math.min(Math.max(0, s.pieces), PIECES_PER_SHOP - 1)]

/** "The bakery: 4 of 10 pieces" (the dashboard strip), or "a fresh plot" before the first piece. */
export function shopStripLine(s: Pick<Shop, 'kind' | 'pieces' | 'half'>): string {
  const name = shopName(s)
  if (s.pieces === 0 && !s.half) return `${name}: a fresh plot`
  return `${name}: ${s.pieces}${s.half ? '½' : ''} of ${PIECES_PER_SHOP} pieces`
}

/** "Next: the awning. 6 books to go." for the shop in progress. */
export function shopNextLine(s: Pick<Shop, 'pieces' | 'half'>): string {
  const left = PIECES_PER_SHOP - s.pieces - (s.half ? 0.5 : 0)
  const books = left === 0.5 ? 'Half a book' : left === 1 ? '1 book' : `${String(left).replace('.5', '½')} books`
  return `Next: ${nextShopPiece(s).label}. ${books} to go.`
}

/** "Bruno the bear opened the bakery!" */
export const shopOpenedLine = (s: Pick<Shop, 'kind' | 'round'>) => `${shopkeeperOf(s.kind, s.round).name} opened ${shopInfo(s.kind).name}!`

// ---- the one-time pop-in --------------------------------------------------------------------------

export interface ShopPop {
  /** the piece that pops in on the shop in progress (0-based), when one does */
  piece?: number
  /** the shop whose shopkeeper just moved in (its index), when one did */
  opened?: number
  /** the mark to remember on this device */
  seen: ShopSeen
}

/** What this device saw last: whole pieces and finished shops. */
export interface ShopSeen {
  total: number
  done: number
}

/**
 * What changed since this device last saw the shops. The first time nothing plays, it only
 * remembers. A shop finished since: its shopkeeper waves. Else a new piece pops in once. Fewer
 * pieces than before (a finish undone, or a new year starting from nothing) plays nothing.
 */
export function shopPop(prev: ShopSeen | undefined, now: Shops): ShopPop {
  const seen = { total: now.total, done: now.done.length }
  if (!prev) return { seen }
  if (now.done.length > prev.done) return { opened: now.done.at(-1)!.index, seen }
  if (now.done.length === prev.done && now.total > prev.total && now.current.pieces > 0) return { piece: now.current.pieces - 1, seen }
  return { seen }
}

const SEEN_KEY = 'shops.seen'

/** This device's seen mark, read safely. */
export function readShopSeen(): ShopSeen | undefined {
  try {
    const raw = localStorage.getItem(SEEN_KEY)
    if (raw === null) return undefined
    const m = /^(\d+),(\d+)$/.exec(raw)
    return m ? { total: Number(m[1]), done: Number(m[2]) } : undefined
  } catch {
    return undefined
  }
}

export function writeShopSeen(seen: ShopSeen) {
  try {
    localStorage.setItem(SEEN_KEY, `${seen.total},${seen.done}`)
  } catch {
    /* storage blocked: it holds for this visit */
  }
}
