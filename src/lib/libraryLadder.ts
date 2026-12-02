/**
 * The rolling library ladder (D-0134 §4, Hanna, 2 December 2026): a wooden ladder hanging on a
 * brass rail across the top of the tall computer bookcase. It shows only while the case is taller
 * than the screen. As she scrolls it rolls along the rail with her (left at the floor, right at the
 * top); zoomed in it follows the part of the case in view; when she opens a book it slides to that
 * book. Eased, or a jump with reduced motion. Drawn only, nothing saved.
 */

/** Sizes in metres. */
export const LADDER = {
  /** outer width, stile to stile */
  w: 0.36,
  /** a stile's width (along the case) and depth */
  stile: 0.026,
  stileDepth: 0.036,
  /** the rungs: one every so many metres up, this round */
  rungEvery: 0.3,
  rungR: 0.011,
  /** the brass rail: its radius, how far in front of the case's front it runs, and below the top */
  railR: 0.011,
  railOut: 0.05,
  railDown: 0.06,
  /** how far the foot stands out from the case per metre of ladder height (a gentle lean) */
  lean: 0.12,
  /** kept from the case's sides */
  edge: 0.02,
}

/** How far the ladder's middle may roll either way from the case's middle. */
export const ladderReach = (innerWidth: number) => Math.max(0, innerWidth / 2 - LADDER.w / 2 - LADDER.edge)

/** Where the scroll is, from 0 (the floor, where the view starts) to 1 (the case's top). */
export function scrollShare(y: number | null, min: number, max: number): number {
  if (y === null || !(max > min)) return 0
  return Math.min(1, Math.max(0, (y - min) / (max - min)))
}

/**
 * Where the ladder wants to stand along the case (its middle's x): at the open book; zoomed in, at
 * the part of the case in view (the pan); otherwise rolling with the scroll, from the left end at
 * the floor to the right end at the top. Always on the rail.
 */
export function ladderTarget(o: { innerWidth: number; share: number; panX: number; zoomed: boolean; openX: number | null; hand?: number | null }): number {
  const reach = ladderReach(o.innerWidth)
  const x = o.openX ?? o.hand ?? (o.zoomed ? o.panX : -reach + 2 * reach * o.share)
  return Math.min(reach, Math.max(-reach, x))
}

/**
 * Moving the ladder by hand (Hanna, 2 December 2026): she drags it left or right along the rail to
 * see the books it hides. Where it was when she took hold (`grabX`), plus how far her pointer has
 * moved along the case since (`hitX - grabHitX`), kept on the rail.
 */
export function ladderDragX(grabX: number, grabHitX: number, hitX: number, innerWidth: number): number {
  const reach = ladderReach(innerWidth)
  return Math.min(reach, Math.max(-reach, grabX + (hitX - grabHitX)))
}

/** Where she put the ladder by hand, and where the view was then (scroll height and sideways pan). */
export interface LadderHand {
  x: number
  scrollY: number | null
  panX: number
}

/** How far (metres) she scrolls or pans the view before a ladder she moved by hand follows again: a fair bit. */
export const LET_GO = 0.6

/**
 * Whether the ladder stays where she put it: until she opens a book, or scrolls (or, zoomed in,
 * pans) the view a fair bit away from where it was when she let go of it. Then it follows again.
 */
export function handHolds(hand: LadderHand | null, view: { scrollY: number | null; panX: number }, bookOpen: boolean): boolean {
  if (!hand || bookOpen) return false
  const dy = hand.scrollY === null || view.scrollY === null ? 0 : Math.abs(view.scrollY - hand.scrollY)
  return dy < LET_GO && Math.abs(view.panX - hand.panX) < LET_GO
}

/** One frame of rolling: eased towards the target, or straight there with reduced motion. */
export function ladderStep(x: number, target: number, dt: number, reduced: boolean): number {
  if (reduced) return target
  const t = 1 - Math.exp(-2.5 * Math.min(dt, 0.05))
  const next = x + (target - x) * t
  return Math.abs(target - next) < 1e-4 ? target : next
}

/**
 * Whether the ladder shows: on a computer, when the case has more shelves than fill the view
 * (`fillRows`, tallCase's rowsToFill), so it is taller than the screen. Worked out from the shelf
 * count, not from the scroll, so moving her Now-reading books onto the tray (which lowers the
 * case's top) can never switch the ladder back off.
 */
export const ladderShows = (portrait: boolean, rows: number, fillRows: number) => !portrait && rows > fillRows

/**
 * The tray on the ladder (Hanna, 2 December 2026): while the ladder shows, the books she is reading
 * now (the Now-reading stack's books, `stackIds`) ride on a small wooden tray hooked onto it
 * instead of lying on top of the case. A lying stack, the one she read most recently on top: the
 * latest day in its reading log, else the latest day she started it, else when it was added; a tie
 * keeps the stack's own order. Top first.
 */
export function trayOrder(
  books: ReadonlyArray<{ id: string; readingLog?: Record<string, number>; started?: string[]; addedAt?: number }>,
  stackIds: readonly string[],
): string[] {
  const byId = new Map(books.map((b) => [b.id, b]))
  const last = (id: string): string => {
    const b = byId.get(id)
    if (!b) return ''
    const days = Object.keys(b.readingLog ?? {}).filter((d) => (b.readingLog![d] ?? 0) > 0)
    const latest = [...days, ...(b.started ?? [])].sort().pop()
    if (latest) return latest
    return b.addedAt ? new Date(b.addedAt).toISOString().slice(0, 10) : ''
  }
  return stackIds
    .filter((id) => byId.has(id))
    .map((id, i) => ({ id, i, day: last(id) }))
    .sort((a, b) => (a.day === b.day ? a.i - b.i : a.day < b.day ? 1 : -1))
    .map((t) => t.id)
}

/** The tray's size (metres): a shallow wooden box hooked onto the ladder's front. */
export const TRAY = { w: 0.34, d: 0.2, h: 0.03, lip: 0.025, below: 0.3 }

/**
 * How high the tray hangs: a little below the middle of the view, so it stays in sight as she
 * scrolls, but never below the second rung nor above the ladder's top.
 */
export function trayHeight(viewY: number, ladderTop: number): number {
  return Math.min(ladderTop - 0.25, Math.max(LADDER.rungEvery * 2, viewY - TRAY.below))
}

/** How far in front of the case's front the ladder's front face is at height `y` (it leans out towards the floor). */
export function ladderOutAt(y: number, caseHeight: number): number {
  const { top, foot } = ladderShape(caseHeight)
  const share = Math.min(1, Math.max(0, y / top))
  return LADDER.railOut + foot * (1 - share)
}

/** The ladder's shape for a case this tall: where the hooks hang, how far the foot stands out, and the rungs' heights. */
export function ladderShape(caseHeight: number): { top: number; foot: number; length: number; angle: number; rungs: number[] } {
  const top = caseHeight - LADDER.railDown
  const foot = top * LADDER.lean
  const length = Math.hypot(top, foot)
  const rungs: number[] = []
  for (let y = LADDER.rungEvery; y < top - 0.1; y += LADDER.rungEvery) rungs.push(Math.round(y * 1000) / 1000)
  return { top, foot, length, angle: Math.atan2(foot, top), rungs }
}
