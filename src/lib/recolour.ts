import type { Book } from './library'
import { timesRead } from './library'
import { sameColour, spineFromCover } from './cover'

/**
 * "Redo colours from covers" (BOOKS A, Hanna 29 November): ONE button she
 * presses to give every book the colours of its cover again — its main colour
 * and the second colour for the two-tone band — with a before/after first and
 * an undo. Never automatic: only her press recolours (D-0027).
 */

export interface SpineLook {
  color: string
  accent?: string
  /** what the Rainbow badge counts for the book (Book.badgeColor) */
  badgeColor?: string
}

export interface RecolourChange {
  id: string
  title: string
  before: SpineLook
  after: SpineLook
}

const lookOf = (b: Pick<Book, 'color' | 'accent' | 'badgeColor'>): SpineLook => ({ color: b.color, ...(b.accent && { accent: b.accent }), ...(b.badgeColor && { badgeColor: b.badgeColor }) })

const sameLook = (a: SpineLook, b: SpineLook) => sameColour(a.color, b.color) && (a.accent ?? '').toLowerCase() === (b.accent ?? '').toLowerCase()

/** The books that have a cover picture, the only ones the button can recolour. */
export const withCovers = (books: Book[]) => books.filter((b) => !!b.coverUrl)

/**
 * What would change: every book with a cover whose analysis came back and whose
 * colours would actually be different. Books whose cover couldn't be read keep theirs.
 */
export function recolourPlan(books: Book[], analyses: Map<string, { color: string; main?: string; accent?: string } | null>): RecolourChange[] {
  const out: RecolourChange[] = []
  for (const b of withCovers(books)) {
    const a = analyses.get(b.id)
    if (!a) continue
    const before = lookOf(b)
    // a book she has already finished keeps counting its old colour for the Rainbow badge, so
    // pressing the button never earns the badge by itself; a book she finishes later counts the
    // colour it has then, as always
    const badgeColor = b.badgeColor ?? (timesRead(b) > 0 ? b.color : undefined)
    const after = { ...spineFromCover(a), ...(badgeColor && { badgeColor }) }
    if (!sameLook(before, after)) out.push({ id: b.id, title: b.title, before, after })
  }
  return out
}

/** A patch that sets exactly this look: no second colour clears the band. */
const patchOf = (look: SpineLook): RecolourPatchFields => ({ color: look.color, accent: look.accent, badgeColor: look.badgeColor })

/** The fields "Redo colours" writes (and its undo puts back). */
export type RecolourPatchFields = Pick<Book, 'color' | 'accent' | 'badgeColor'>

/** The patches for her "Use the new colours", leaving out the books she chose to keep. */
export function recolourPatches(changes: RecolourChange[], keep: ReadonlySet<string> = new Set()): Array<[string, RecolourPatchFields]> {
  return changes.filter((c) => !keep.has(c.id)).map((c) => [c.id, patchOf(c.after)])
}

/** The patches that put every recoloured book back exactly as it was. */
export function undoPatches(applied: RecolourChange[]): Array<[string, RecolourPatchFields]> {
  return applied.map((c) => [c.id, patchOf(c.before)])
}
