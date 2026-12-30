/**
 * The tall bookcase on a computer (D-0134, Hanna, 2 December 2026). The case keeps a fixed width
 * where the spines can be read, about 25 to 30 average books a shelf, and grows taller (more
 * shelves) as her library grows, never wider. The view fills the screen with it; when the case is
 * taller than the screen, the mouse wheel and a swipe move the view up and down along it, from a
 * strip of floor at the bottom (her basket, the lamp, the fireplace) to the case's top under the
 * header. The view starts at the bottom. A phone held upright keeps its own narrow case (D-0002).
 *
 * Pure sums only; BookshelfScene and cameraAim use them.
 */

/** An average book's room along the shelf (a measure for choosing the case's width; the mixed shapes of D-0158 come out a little thicker) and the gap after it. */
export const AVG_SPINE = 0.033 + 0.004
/** how many average books a shelf takes on a computer (Hanna: "about 25 to 30") */
export const BOOKS_PER_SHELF = { min: 25, max: 30 }
/** a spine at least this many pixels wide on screen keeps its title readable */
export const READABLE_SPINE_PX = 26
/**
 * The room beside the case that the computer's view takes in too (metres): her basket's corner on
 * the left (in December the lemon tree too), the tree or fireplace on the right and the margins
 * (cameraAim's roomFraming). An estimate for choosing the width; roomFraming.test checks it
 * against the real framing.
 */
export const ROOM_BESIDE = 1.7
/** the post in the middle of the computer's built-in case (D-0161): this wide, and no book touches it */
export const POST_W = 0.05
/** how much wider the post makes the case: its own width, and what each half leaves free beside its last book, so her library needs no more shelves on average (T-0285 Review) */
export const POST_ROOM = POST_W + 0.03
/** the least shelves of the built-in case: a small library stands in view whole */
export const BUILT_IN_MIN_ROWS = 2
/** the two side panels of the case (SHELF.side × 2) */
const SIDES = 0.08

/**
 * How many average books a shelf takes on a screen `widthPx` wide: as many as keep every spine
 * readable (READABLE_SPINE_PX), between 25 and 30. `postRoom`: what the middle post adds, which is in view too.
 */
export function booksPerShelf(widthPx: number, postRoom = 0): number {
  const spinePx = (n: number) => (AVG_SPINE * widthPx) / (n * AVG_SPINE + postRoom + SIDES + ROOM_BESIDE)
  let n = BOOKS_PER_SHELF.min
  while (n < BOOKS_PER_SHELF.max && spinePx(n + 1) >= READABLE_SPINE_PX) n++
  return n
}

/**
 * The computer's case width inside its sides (metres), in steps of 5 cm so small window changes don't
 * reflow. The `postRoom` (POST_ROOM) comes on top, so the post takes no room from her books (D-0161).
 */
export function tallCaseInnerWidth(widthPx: number, postRoom = 0): number {
  return Math.round(booksPerShelf(widthPx, postRoom) * AVG_SPINE * 20) / 20 + postRoom
}

/**
 * The highest the camera may look (its y) with every floor point still in view: each point at
 * least `margin` of the view above the bottom edge. A point `dz` in front of the case's front is
 * that much nearer the camera, so it sits lower on the screen. The camera looks straight ahead.
 */
export function floorViewY(points: ReadonlyArray<{ y: number; dz: number }>, toCase: number, tanHalfFov: number, margin: number): number {
  let y = Infinity
  for (const p of points) y = Math.min(y, p.y + (1 - 2 * margin) * tanHalfFov * (toCase - p.dz))
  return Number.isFinite(y) ? y : 0
}

/**
 * The camera height at the top of the scroll: the case's top (and the Now-reading stack on it)
 * the header's share of the view below the view's top edge.
 */
export const caseTopY = (caseHeight: number, stack: number, viewH: number, topShare: number) => caseHeight + stack - viewH * (0.5 - topShare)

/**
 * How far the view scrolls: `min` shows the floor strip (where it starts), `max` the case's top.
 * When the whole case and the floor fit, both are the top's height, as before.
 */
export function tallScroll(top: number, floorY: number): { min: number; max: number } {
  if (floorY >= top) return { min: top, max: top }
  return { min: floorY, max: top }
}

/** a scroll this short (metres) starts at its top on the built-in case: the whole case is in view, and her books not behind the header */
export const SHORT_SCROLL = 0.25

/** Where a computer's view starts: at the floor, or at the top of a `short` scroll of the built-in case (T-0285 Review). */
export const viewStart = (min: number, max: number, builtIn: boolean): number => (builtIn && max - min <= SHORT_SCROLL ? max : min)

/**
 * The number of shelves that fills the view exactly from the floor strip to the top margin, so a
 * small library leaves no empty half screen of floor. The plinth (`base`) and the crown in view
 * (`crown`) take their part of the height. At least `least`.
 */
export function rowsToFill(o: { floorY: number; viewH: number; topShare: number; rowHeight: number; board: number; base: number; crown: number; least: number }): number {
  const height = o.floorY + o.viewH * (0.5 - o.topShare)
  return Math.max(o.least, Math.round((height - o.base - o.crown - o.board) / o.rowHeight))
}

/**
 * The middle of a shelf's opening (row 0 is the top shelf), as shelfLayout's rowFloorY counts:
 * `rowHeight`, `board` and `base` are SHELF's (kept here as numbers, since shelfLayout imports this file).
 */
export function rowMiddleY(row: number, rows: number, rowHeight = 0.44, board = 0.03, base = 0.06): number {
  return base + (rows - 1 - row) * rowHeight + board + (rowHeight - board) / 2
}

/** The camera height that shows a shelf: its middle in the middle of the view, within the scroll. */
export function shelfScrollY(shelfMiddle: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, shelfMiddle))
}

/** The tall window beside the case on a computer: its sill stays above the lamp and her basket. */
export const TALL_WINDOW = { sill: 1.23, below: 0.06, least: 0.3, minW: 0.2, maxW: 0.3, bar: 0.02, paneEvery: 0.32 }

/**
 * The window beside the computer's case (Hanna, 2 December 2026): a tall rectangle that grows with
 * the shelf. Its sill stays where it was, above the lamp and her basket; its top follows the case's
 * top (`caseTop`, the crown's top) a little below it, and it is never shorter than 30 cm. It grows a
 * little wider as it grows taller, so the frame and curtains keep their proportions. `panes` is how
 * many glass panes the cross bars make from bottom to top. Width and height are the frame's outside.
 */
export function tallWindow(caseTop: number): { w: number; h: number; sill: number; glassW: number; glassH: number; panes: number } {
  const t = TALL_WINDOW
  const h = Math.max(t.least, caseTop - t.below - t.sill)
  const w = Math.min(t.maxW, Math.max(t.minW, 0.16 + h * 0.08))
  const glassW = w - 2 * t.bar
  const glassH = h - 2 * t.bar
  return { w, h, sill: t.sill, glassW, glassH, panes: Math.max(2, Math.round(glassH / t.paneEvery)) }
}

/** the scroll counts as "taller than the screen" past this much (metres), for the ladder */
export const SCROLLS_PAST = 0.05

/** Whether the case is taller than the screen (a computer only: the phone keeps its own view). */
export const caseScrolls = (portrait: boolean, min: number, max: number) => !portrait && max - min > SCROLLS_PAST
