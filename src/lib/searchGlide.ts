/**
 * Picking a book in shelf search (T-0243): the shelf glides to the book first and then it comes
 * out as on a tap. The scene owns the camera; this decides when the book comes out.
 */

/** the book comes out at the latest this long after the pick, wherever the view is */
export const GLIDE_CAP_MS = 900
/** the view counts as arrived this close to its target (world units, about a spine's width) */
export const GLIDE_ARRIVED = 0.03

export interface GlideDeps {
  /** move the view's target to the book; false when the book isn't on the bookcase in view */
  aimAt: (id: string) => boolean
  /** reduced motion: put the view on its target at once, no glide */
  jump: () => void
  /** take the book out, as a tap on it does */
  open: (id: string) => void
  reduced: () => boolean
  now: () => number
}

export interface SearchGlide {
  /**
   * a pick from the search list; false when the book isn't on this bookcase (open it directly).
   * `bookOpen`: a book was open at the pick, so the pick's own closing of it doesn't drop it.
   */
  pick: (id: string, bookOpen?: boolean) => boolean
  /** each frame: how far the view still is from its target; opens the book on arrival or after the cap */
  frame: (distance: number) => void
  /** the book still waiting to come out, if any */
  pending: () => string | null
  /** the open book changed another way (a tap on the shelf, Escape): a waiting pick is dropped */
  selected: (id: string | null) => void
  /** drop a waiting pick: the shelf stopped being drawn, she left the page, or pressed Escape */
  cancel: () => void
}

export function searchGlide(deps: GlideDeps): SearchGlide {
  let waiting: { id: string; started: number; closing: boolean } | null = null
  return {
    pick(id, bookOpen = false) {
      // a newer pick wins over one still gliding
      waiting = null
      if (!deps.aimAt(id)) return false
      if (deps.reduced()) {
        deps.jump()
        deps.open(id)
      } else waiting = { id, started: deps.now(), closing: bookOpen }
      return true
    },
    frame(distance) {
      if (!waiting) return
      if (distance > GLIDE_ARRIVED && deps.now() - waiting.started < GLIDE_CAP_MS) return
      const { id } = waiting
      waiting = null
      deps.open(id)
    },
    pending: () => waiting?.id ?? null,
    selected(id) {
      if (!waiting || id === waiting.id) return
      // the pick itself closes the book that was open; that one change keeps it waiting
      if (id === null && waiting.closing) {
        waiting.closing = false
        return
      }
      waiting = null
    },
    cancel() {
      waiting = null
    },
  }
}

/** The page's side of a pick: on another page, or a book not on this bookcase, it opens directly. */
export function pickFromSearch(id: string, opts: { offShelf: boolean; glide: ((id: string) => boolean) | null | undefined; open: (id: string) => void }) {
  if (opts.offShelf || !opts.glide?.(id)) opts.open(id)
}
