import type { Book } from './library'
import { byteSize } from './extras'
import { hash, seeded } from './seeded'
import { periodStats } from './stats'
import { readingDays } from './yearCompare'
import { EVENING_HOUR } from './dayPart'
import { seasonOf } from './garden/seasons'
import type { Season } from './garden/seasons'

/**
 * 🛋️ The Reading nook (Hanna, grilled 24 December 2026, T-0254): a felt reading corner on its own
 * page that fills up with 2027's reading. Every finished book, every 300 pages and every 3 reading
 * days earn a piece; for each she picks one of three surprise pieces, which goes into its own fixed
 * spot (12 spots, 5 pieces each) or into the Basket. A fresh empty corner every 1 January; last
 * year's picks may still be made until 7 January, after which that corner is kept as a picture.
 *
 * What she earned is worked out from her books, never saved. Only her choices are saved: under
 * `nook` in the `games` field (D-0136), `{ at, y: { "2027": "<kept>|<spots>" } }`, a piece one
 * character, at most NOOK_BUDGET bytes.
 */

/** The first year of the nook: nothing before it counts. */
export const NOOK_START = 2027
export const PIECES_PER_SPOT = 5
/** "A piece for every book you finish, every 300 pages and every 3 reading days." */
export const PAGES_PER_PIECE = 300
export const DAYS_PER_PIECE = 3
/** The last day of January on which last year's waiting picks may still be made. */
export const GRACE_DAYS = 7
/** The whole `nook` key at its very most (this year and 12 past corners); the oldest goes first. */
export const NOOK_BUDGET = 400
/** This year and twelve past corners. */
export const NOOK_YEARS_KEPT = 13

export const SPOTS = [
  { id: 'chair', name: 'Chair' },
  { id: 'cushion', name: 'Cushion' },
  { id: 'blanket', name: 'Blanket' },
  { id: 'rug', name: 'Rug' },
  { id: 'lamp', name: 'Lamp' },
  { id: 'table', name: 'Side table' },
  { id: 'sill', name: 'Window sill' },
  { id: 'picture', name: 'Wall picture' },
  { id: 'hanging', name: 'Wall hanging' },
  { id: 'shelf', name: 'Wall shelf' },
  { id: 'floor', name: 'Floor by the chair' },
  { id: 'ceiling', name: 'Ceiling' },
] as const
export type SpotId = (typeof SPOTS)[number]['id']
export const SPOT_COUNT = SPOTS.length

/**
 * Saved by place in this list: never move one. `Sewing box` was `Yarn basket` until her granny
 * blanket got a wool basket of its own (T-0278).
 *
 * Piece i belongs to spot floor(i / 5); names at most 18 characters.
 */
export const PIECES: readonly string[] = [
  // chair
  'Rocking chair', 'Wingback chair', 'Beanbag', 'Little sofa', 'Hanging egg chair',
  // cushion
  'Heart cushion', 'Striped cushion', 'Cat cushion', 'Knitted cushion', 'Star cushion',
  // blanket
  'Patchwork quilt', 'Chunky knit throw', 'Tartan blanket', 'Fleece blanket', 'Starry blanket',
  // rug
  'Round rag rug', 'Sheepskin rug', 'Striped runner', 'Flower rug', 'Braided rug',
  // lamp
  'Floor lamp', 'Mushroom lamp', 'Brass lamp', 'Paper lantern', 'Tiffany lamp',
  // side table
  'Cup of tea', 'Hot cocoa', 'Teapot', 'Biscuit tin', 'Candle jar',
  // window sill
  'Potted cactus', 'Trailing ivy', 'Sleepy cat', 'Snow globe', 'Jar of pebbles',
  // wall picture
  'Sea painting', 'Map print', 'Cat portrait', 'Mountain print', 'Flower sketch',
  // wall hanging
  'Cuckoo clock', 'Bunting garland', 'Woven hanging', 'Round mirror', 'Dried flowers',
  // wall shelf
  'Row of books', 'Plant shelf', 'Teacup shelf', 'Candle shelf', 'Photo frames',
  // floor by the chair
  'Book stack', 'Fluffy slippers', 'Sleeping dog', 'Sewing box', 'Floor cushion',
  // ceiling
  'Fairy lights', 'Paper star', 'Hanging plant', 'Paper cranes', 'Moon mobile',
]
export const PIECE_COUNT = PIECES.length
/** What a piece's pictures are called: `heart-cushion` (public/nook/). */
export const pieceSlug = (piece: number) => PIECES[piece].toLowerCase().replaceAll(' ', '-')

const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
export const pieceChar = (i: number) => ALPHABET[i]
export function pieceOf(c: string): number | null {
  const i = ALPHABET.indexOf(c)
  return c.length === 1 && i >= 0 && i < PIECE_COUNT ? i : null
}
/** While this piece stands in its spot, her dog sleeps there and not on the daybed (T-0293): never two of her. */
export const SLEEPING_DOG = PIECES.indexOf('Sleeping dog')

export const spotOf = (piece: number) => Math.floor(piece / PIECES_PER_SPOT)
export const spotName = (spot: number) => SPOTS[spot].name

/** "for the chair", "for the window sill", "for the ceiling" */
export const forSpot = (spot: number) => `for the ${SPOTS[spot].name.toLowerCase()}`

/** One year's corner: the pieces she kept (in pick order) and what is in each of the 12 spots. */
export interface Corner {
  kept: number[]
  spots: (number | null)[]
  /** squeezed to its spots only: a past corner, kept as a picture */
  closed?: true
}

/** The saved `nook` key. */
export interface Nook {
  /** last change (ms) */
  at: number
  /** year → "<kept>|<spots>", or "<spots>" only for a closed corner */
  y: Record<string, string>
}

export const emptyCorner = (): Corner => ({ kept: [], spots: Array<number | null>(SPOT_COUNT).fill(null) })

const isYear = (k: string) => /^\d{4}$/.test(k) && +k >= NOOK_START && +k < 3000

/** A saved corner made safe: unknown or repeated pieces dropped, a spot holds only its own kept piece. */
export function parseCorner(raw: unknown): Corner | undefined {
  if (typeof raw !== 'string') return undefined
  const bar = raw.indexOf('|')
  const closed = bar < 0
  const keptText = closed ? '' : raw.slice(0, bar)
  const spotText = closed ? raw : raw.slice(bar + 1)
  const kept: number[] = []
  for (const c of keptText.slice(0, PIECE_COUNT * 2)) {
    const p = pieceOf(c)
    if (p !== null && !kept.includes(p)) kept.push(p)
  }
  const spots = Array<number | null>(SPOT_COUNT).fill(null)
  for (let s = 0; s < SPOT_COUNT; s++) {
    const p = pieceOf(spotText[s] ?? '-')
    if (p !== null && spotOf(p) === s && (closed || kept.includes(p))) spots[s] = p
  }
  if (closed) {
    if (spotText.length !== SPOT_COUNT) return undefined
    return { kept: spots.filter((p): p is number => p !== null), spots, closed: true }
  }
  return { kept: kept.slice(0, PIECE_COUNT), spots }
}

export function packCorner(c: Corner): string {
  const spots = c.spots.map((p) => (p === null ? '-' : pieceChar(p))).join('')
  return c.closed ? spots : `${c.kept.map(pieceChar).join('')}|${spots}`
}

/** A corner kept as a picture: its spots only. */
export const closeCorner = (c: Corner): Corner => ({ kept: c.spots.filter((p): p is number => p !== null), spots: [...c.spots], closed: true })

const isMs = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x > 0

/**
 * A saved nook made safe: years from 2027, the newest 13; all but the two newest closed (squeezed
 * to their spots); then the oldest dropped until it fits NOOK_BUDGET.
 */
export function cleanNook(raw: unknown): Nook | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const r = raw as Record<string, unknown>
  const y = r.y && typeof r.y === 'object' && !Array.isArray(r.y) ? (r.y as Record<string, unknown>) : {}
  const years = Object.keys(y).filter(isYear).sort().slice(-NOOK_YEARS_KEPT)
  const out: Nook = { at: isMs(r.at) ? Math.round(r.at) : 1, y: {} }
  years.forEach((year, i) => {
    const c = parseCorner(y[year])
    if (c) out.y[year] = packCorner(i < years.length - 2 ? closeCorner(c) : c)
  })
  let kept = Object.keys(out.y).sort()
  while (kept.length && byteSize(out) > NOOK_BUDGET) {
    delete out.y[kept[0]]
    kept = kept.slice(1)
  }
  return kept.length ? out : undefined
}

export const nookBytes = (n: Nook | undefined) => (n ? byteSize(n) : 0)

/** A closed corner counts as final: it beats any open copy of that year. */
const rank = (c: Corner) => (c.closed ? PIECE_COUNT + 1 : c.kept.length)

/** Two copies merged per year: the longer `<kept>` wins, at a tie the copy with the newer `at` (then the first). */
export function mergeNook(a: Nook | undefined, b: Nook | undefined): Nook | undefined {
  const ca = cleanNook(a)
  const cb = cleanNook(b)
  if (!ca) return cb
  if (!cb) return ca
  const out: Nook = { at: Math.max(ca.at, cb.at), y: { ...ca.y } }
  for (const [year, text] of Object.entries(cb.y)) {
    const mine = out.y[year]
    if (mine === undefined) {
      out.y[year] = text
      continue
    }
    const ra = rank(parseCorner(mine)!)
    const rb = rank(parseCorner(text)!)
    if (rb > ra || (rb === ra && cb.at > ca.at)) out.y[year] = text
  }
  return cleanNook(out)
}

export function cornerOf(nook: Nook | undefined, year: number): Corner {
  return parseCorner(nook?.y[String(year)]) ?? emptyCorner()
}

/** The nook with one year's corner changed, at `at`. */
export function withCorner(nook: Nook | undefined, year: number, corner: Corner, at: number): Nook {
  return cleanNook({ at: Math.max(at, (nook?.at ?? 0) + 1), y: { ...nook?.y, [String(year)]: packCorner(corner) } })!
}

/** The pieces she kept that are in no spot. */
export const basketOf = (c: Corner) => c.kept.filter((p) => !c.spots.includes(p))

/** Keep a piece: into its spot when that is empty, otherwise into the Basket. */
export function keepPiece(c: Corner, piece: number): { corner: Corner; placed: boolean } {
  if (c.closed || c.kept.includes(piece) || piece < 0 || piece >= PIECE_COUNT) return { corner: c, placed: false }
  const s = spotOf(piece)
  const placed = c.spots[s] === null
  const spots = [...c.spots]
  if (placed) spots[s] = piece
  return { corner: { kept: [...c.kept, piece], spots }, placed }
}

/** Put a kept piece (or nothing) in a spot; the piece it replaces goes back to the Basket. */
export function placePiece(c: Corner, spot: number, piece: number | null): Corner {
  if (c.closed) return c
  if (piece !== null && (!c.kept.includes(piece) || spotOf(piece) !== spot)) return c
  const spots = [...c.spots]
  spots[spot] = piece
  return { kept: [...c.kept], spots }
}

/* ---- earning (derived, never saved) -------------------------------------------------------- */

export interface Earned {
  /** finished books in the year: sleep reads count, a re-read counts again */
  finished: number
  pages: number
  days: number
  /** finished + floor(pages / 300) + floor(days / 3) */
  earned: number
}

export function earnedIn(books: Book[], year: number, keptDays?: ReadonlySet<string>): Earned {
  if (year < NOOK_START) return { finished: 0, pages: 0, days: 0, earned: 0 }
  const s = periodStats(books, { kind: 'year', year })
  const days = readingDays(books, year, keptDays)
  return { finished: s.reads, pages: s.pages, days, earned: s.reads + Math.floor(s.pages / PAGES_PER_PIECE) + Math.floor(days / DAYS_PER_PIECE) }
}

/** Picks still to make: earned minus kept, never more than the pieces left. */
export const waitingOf = (e: Earned, c: Corner) => (c.closed ? 0 : Math.max(0, Math.min(e.earned, PIECE_COUNT) - c.kept.length))

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** "Next piece: 120 more pages, 1 more reading day, or finish a book." */
export function nextPieceText(e: Earned): string {
  const pages = PAGES_PER_PIECE - (e.pages % PAGES_PER_PIECE)
  const days = DAYS_PER_PIECE - (e.days % DAYS_PER_PIECE)
  return `Next piece: ${pages} more ${pages === 1 ? 'page' : 'pages'}, ${days} more ${days === 1 ? 'reading day' : 'reading days'}, or finish a book.`
}

/** "2027 · 14 pieces · 3 to pick" */
export function headerLine(year: number, c: Corner, waiting: number): string {
  return [String(year), plural(c.kept.length, 'piece', 'pieces'), ...(waiting ? [`${waiting} to pick`] : [])].join(' · ')
}

/**
 * The three pieces on offer for her next pick: from (year, pick number, pieces not kept yet), so a
 * reload shows the same three and there is no reroll. Pieces for different spots where it can.
 * Fewer than three left: what is left.
 */
export function offerFor(year: number, c: Corner): number[] {
  const left = Array.from({ length: PIECE_COUNT }, (_, i) => i).filter((i) => !c.kept.includes(i))
  const rand = seeded(hash(`nook:${year}:${c.kept.length}`))
  for (let i = left.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[left[i], left[j]] = [left[j], left[i]]
  }
  const out: number[] = []
  for (const p of left) if (out.length < 3 && !out.some((q) => spotOf(q) === spotOf(p))) out.push(p)
  for (const p of left) if (out.length < 3 && !out.includes(p)) out.push(p)
  return out
}

/* ---- years ---------------------------------------------------------------------------------- */

/** Last year, while its waiting picks may still be made (1–7 January), else null. */
export function graceYear(today: string): number | null {
  const year = Number(today.slice(0, 4))
  if (today.slice(5, 7) !== '01' || Number(today.slice(8, 10)) > GRACE_DAYS) return null
  return year - 1 >= NOOK_START ? year - 1 : null
}

/** The nook is open from 1 January 2027. */
export const nookOpen = (today: string) => Number(today.slice(0, 4)) >= NOOK_START

/** Past corners, newest first: every year from 2027 before this one. */
export function pastYears(today: string): number[] {
  const year = Number(today.slice(0, 4))
  const out: number[] = []
  for (let y = year - 1; y >= NOOK_START; y--) out.push(y)
  return out
}

/** Years that are over (and past their grace days) closed: squeezed to their spots. */
export function closePast(nook: Nook | undefined, today: string): Nook | undefined {
  if (!nook) return nook
  const year = Number(today.slice(0, 4))
  const grace = graceYear(today)
  const y: Record<string, string> = {}
  let changed = false
  for (const [k, text] of Object.entries(nook.y)) {
    const c = parseCorner(text)
    if (!c) continue
    if (!c.closed && +k < year && +k !== grace) {
      y[k] = packCorner(closeCorner(c))
      changed = true
    } else y[k] = text
  }
  return changed ? cleanNook({ at: nook.at, y }) : nook
}

/* ---- the look ------------------------------------------------------------------------------- */

export interface NookLook {
  evening: boolean
  season: Season
}

/**
 * Evening from 17:00 (EVENING_HOUR, the aquarium's rule) and the season of the day
 * (`garden/seasons.ts`). On the dev server `?nook=day|evening` and `?nook=spring|summer|autumn|winter`
 * (or both, with a comma) force the look.
 */
export function nookLook(now: Date, search = '', dev = false): NookLook {
  const day = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  const look: NookLook = { evening: now.getHours() >= EVENING_HOUR, season: seasonOf(day) ?? 'winter' }
  if (dev) {
    for (const part of (new URLSearchParams(search).get('nook') ?? '').split(',')) {
      if (part === 'evening') look.evening = true
      else if (part === 'day') look.evening = false
      else if (part === 'spring' || part === 'summer' || part === 'autumn' || part === 'winter') look.season = part
    }
  }
  return look
}

/** A text description of a corner, for a screen reader: "Your 2027 corner: rocking chair, heart cushion …" */
export function describeCorner(year: number, c: Corner): string {
  const names = c.spots.filter((p): p is number => p !== null).map((p) => PIECES[p].toLowerCase())
  return names.length ? `Your ${year} corner: ${names.join(', ')}.` : `Your ${year} corner, without pieces of yours.`
}
