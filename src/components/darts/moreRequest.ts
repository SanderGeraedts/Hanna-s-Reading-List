/**
 * "Open More at that card" (T-0245 Design): a link that used to open The Bookworm page (Reading
 * today's darts line, the trophy shelf, the wall dartboard …) opens Darts on ⋯ More, at `card` (a
 * heading's id) when given. Its own small module, so the route can ask without loading the page.
 */

export const MORE_EVENT = 'darts-open-more'
/** asked for: More, and the card's heading id to scroll to ('' for the top); null when nothing waits */
let wanted: string | null = null

export function requestDartsMore(card = '') {
  wanted = card
  if (typeof window === 'undefined') return
  window.dispatchEvent(new Event(MORE_EVENT))
  // nobody took it (another page is open): forget it, so Darts never jumps to More by itself later
  window.setTimeout(() => {
    wanted = null
  }, 5000)
}

/** Whether a link asked for More, without taking it. */
export const moreWanted = () => wanted !== null

/** The card asked for, taken: '' for the top of More, null when nothing waits. */
export function takeMoreWanted(): string | null {
  const w = wanted
  wanted = null
  return w
}
