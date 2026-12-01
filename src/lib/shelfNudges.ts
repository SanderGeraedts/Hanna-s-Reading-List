import type { Book } from './library'
import { timesRead } from './library'
import { seriesGroups } from './series'
import { sleepSeriesKeys } from './sleepSeries'
import type { BookDims } from './shelfLayout'
import { SHELF } from './shelfLayout'

/**
 * Shelf nudges (D-0106): a warm glow on the books she is reading, the unread books of a
 * series she is reading see-through, and the Now-reading stack on top of the bookcase.
 * Worked out here in one place; the scene only reads the answer.
 *
 * Sleep reads never count (D-0106 §3): they don't glow, aren't in the stack, and a series
 * whose only book on Reading is a sleep read shows no gaps.
 */

/** While searching (#184): the glow a match gets on top of the shelf's lighting. */
export const MATCH_GLOW = 0.6

/** The reading glow, as a share of a search match's: faint at the start, clearly warm near the end. */
export const READING_GLOW_FROM = 0.15
export const READING_GLOW_TO = 0.5

/** The most books the Now-reading stack holds. */
export const STACK_MAX = 4

export interface NudgeSwitches {
  readingGlow: boolean
  seriesGaps: boolean
  readingSpot: boolean
}

export interface ShelfNudges {
  /** book id → the glow it gets (emissive, in the same units as MATCH_GLOW) */
  glow: Map<string, number>
  /** the books drawn see-through */
  gaps: Set<string>
  /** the Now-reading stack, nearest the end first (the top of the stack) */
  stack: string[]
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

/** The glow of a book on Reading at this progress (0..1; none counts as 0). */
export const readingGlow = (progress: number | undefined) =>
  MATCH_GLOW * (READING_GLOW_FROM + (READING_GLOW_TO - READING_GLOW_FROM) * clamp01(Number.isFinite(progress) ? progress! : 0))

/** Which books glow (and how much), which are series gaps and which lie in the stack. */
export function shelfNudges(books: Book[], on: NudgeSwitches): ShelfNudges {
  const out: ShelfNudges = { glow: new Map(), gaps: new Set(), stack: [] }
  if (!on.readingGlow && !on.seriesGaps && !on.readingSpot) return out
  const groups = seriesGroups(books)
  const sleepKeys = sleepSeriesKeys(books, groups)
  const sleep = (b: Book) => !!b.sleepRead || sleepKeys.has(groups.get(b.id)?.key ?? '')
  const reading = books.filter((b) => b.status === 'reading' && !sleep(b))

  if (on.readingGlow) for (const b of reading) out.glow.set(b.id, readingGlow(b.progress))

  if (on.seriesGaps) {
    // a series she is reading: a real series group with a book on Reading that isn't a sleep read
    const readingSeries = new Set(reading.map((b) => groups.get(b.id)?.key).filter((k): k is string => !!k))
    for (const b of books) {
      const key = groups.get(b.id)?.key
      if (!key || !readingSeries.has(key)) continue
      // a paused book is one she is in the middle of (it carries the paperclip): never a gap (D-0106 §5)
      if (b.status !== 'reading' && b.status !== 'paused' && timesRead(b) === 0 && !sleep(b)) out.gaps.add(b.id)
    }
  }

  if (on.readingSpot) {
    const progress = (b: Book) => (Number.isFinite(b.progress) ? b.progress! : 0)
    out.stack = [...reading]
      .sort((a, b) => progress(b) - progress(a) || (a.addedAt < b.addedAt ? -1 : a.addedAt > b.addedAt ? 1 : a.id.localeCompare(b.id)))
      .slice(0, STACK_MAX)
      .map((b) => b.id)
  }
  return out
}

/** How high the stack stands: its books lie flat, so each adds its thickness. */
export const stackHeight = (dims: readonly BookDims[]) => dims.reduce((h, d) => h + d.t, 0)

/**
 * The one exception to "the spot never moves the camera" (D-0106 §6): while the stack shows,
 * the camera leaves room above the crown so the header doesn't cover it. A vertical shift of
 * exactly the stack's height, and 0 whenever the stack doesn't show. Used for nothing else.
 */
export function stackCameraOffset(on: boolean, dims: readonly BookDims[]): number {
  if (!on || dims.length === 0) return 0
  return stackHeight(dims.slice(0, STACK_MAX))
}

/**
 * Where the view stands after the top of the scroll range moved, as part of the same exception
 * (D-0106 §6). A view at the top stays at the top while the stack shows, and when the stack
 * comes or goes. Without that, the header growing after the first frame (its fonts and filter
 * row arrive late on a phone) left the view at the old, lower top, with the stack's top book
 * under the header. Without the stack nothing changes: the view stays where it was.
 */
export function stackScrollY(v: { y: number | null; oldMax: number; newMax: number; oldOffset: number; offset: number }): number | null {
  if (v.y === null) return null
  const atTop = v.y >= v.oldMax - 1e-6
  return atTop && (v.offset > 0 || v.offset !== v.oldOffset) ? v.newMax : v.y
}

/** How far a stack book may lie off the one below it (ReadingStack's jitter), each way. */
export const STACK_JITTER = 0.012

/**
 * Where the Now-reading stack lies on the crown, along the case: left of the middle, never past
 * the crown's left end; `left`/`right` are its outer edges (books lie flat, so a book's height
 * runs along the case). ReadingStack draws it here, and the mug keeps clear of it (T-0153).
 */
export function stackSpan(innerWidth: number, dims: readonly BookDims[]): { x: number; left: number; right: number } | null {
  if (dims.length === 0) return null
  const longest = Math.max(...dims.map((d) => d.h))
  const x = Math.max(-innerWidth * 0.22, -(innerWidth / 2 + SHELF.side) + longest / 2 + 0.01)
  return { x, left: x - longest / 2 - STACK_JITTER, right: x + longest / 2 + STACK_JITTER }
}

/**
 * The one camera lift on an upright phone (D-0106 §6 and its T-0153 note): the larger of the
 * stack's room and the cosy room's (the window or the frame above the case), never their sum.
 */
export const cameraLift = (stackOffset: number, aboveCase: number) => Math.max(stackOffset, aboveCase)
