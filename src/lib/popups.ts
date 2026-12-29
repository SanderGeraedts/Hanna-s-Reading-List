import { entryOver } from './historyEntry'
import type { EntryState } from './historyEntry'

/**
 * The browser's back button closes the top pop-up (T-0291, D-0151). This keeps the list of what is
 * open; one tick after every change it makes the history follow: each open pop-up has an entry of
 * its own (`popup: 1`, `popup: 2`), over the same address. Nothing is stored.
 *
 * - Closed by ×, Escape or an answer: the entry is taken back, so Back doesn't stop at it later.
 * - Closed by an answer that also opens a page: by the tick, the page's entry is on top, and stays.
 *   The entry left under it is skipped when she comes back through it.
 * - One pop-up in the place of another in one go: nothing changes.
 */

interface Open {
  close: () => void
}
const open: Open[] = []
/** Every one that is still drawn, also when Back just took it off the list. */
const still = new Set<Open>()

/** How many pop-ups this history entry has. */
export const popupsIn = (state: unknown): number => {
  const n = state && typeof state === 'object' ? (state as EntryState).popup : 0
  return typeof n === 'number' && n > 0 ? n : 0
}
/** The state without its pop-ups, for an entry that isn't one. */
export function withoutPopups(state: unknown): EntryState {
  const { popup: _, ...rest } = (state && typeof state === 'object' ? state : {}) as EntryState
  return rest
}

let timer: ReturnType<typeof setTimeout> | undefined
/** We asked the browser to go back ourselves, and wait for it. */
let going: ReturnType<typeof setTimeout> | undefined
let listening = false
/** The page's key after a pop-up over it closed: the page never moved, so its scroll isn't restored. */
let stayed: unknown = null

const keyOf = (state: unknown) => (state && typeof state === 'object' ? ((state as EntryState).__TSR_key ?? null) : null)

function goBack(n: number, stays: boolean) {
  clearTimeout(going)
  // no popstate comes when there is nothing to go back to: then the entry just stops being a pop-up
  going = setTimeout(() => {
    going = undefined
    const h = window.history
    if (popupsIn(h.state) > open.length) h.replaceState({ ...(h.state as EntryState), popup: open.length }, '')
    later()
  }, 1500)
  if (stays) stayed = 'next'
  window.history.go(-n)
}

function sync() {
  timer = undefined
  if (going !== undefined) return
  const h = window.history
  const now = popupsIn(h.state)
  for (let n = now + 1; n <= open.length; n++) h.pushState(entryOver(h.state, 'popup', { popup: n }), '')
  if (now > open.length) goBack(now - open.length, true)
}

function later() {
  clearTimeout(timer)
  timer = setTimeout(sync, 0)
}

function onPop() {
  const state = window.history.state
  if (going !== undefined) {
    clearTimeout(going)
    going = undefined
    if (stayed === 'next') stayed = keyOf(state)
    later()
    return
  }
  const now = popupsIn(state)
  // came back through the entry of a pop-up that is closed already: on to the page itself
  if (now > open.length) return goBack(now - open.length, false)
  if (now === open.length) return
  stayed = keyOf(state)
  for (const p of open.splice(now).reverse()) {
    p.close()
    // it may refuse; then it is still open, and gets its entry back
    setTimeout(() => {
      if (still.has(p) && !open.includes(p)) {
        open.push(p)
        later()
      }
    }, 150)
  }
}

function listen() {
  if (listening || typeof window === 'undefined') return
  listening = true
  window.addEventListener('popstate', onPop)
}

/** A pop-up is open; gives back what to call when it is gone. `close` is what the back button does. */
export function popupOpened(close: () => void): { gone: () => void; onTop: () => boolean } {
  listen()
  const p: Open = { close }
  open.push(p)
  still.add(p)
  later()
  return {
    gone: () => {
      still.delete(p)
      const i = open.indexOf(p)
      if (i >= 0) open.splice(i, 1)
      later()
    },
    onTop: () => open[open.length - 1] === p,
  }
}

/** After a reload the entry of a pop-up may be left with nothing open: go back to the page itself. */
export function tidyPopupHistory() {
  listen()
  if (popupsIn(window.history.state) > open.length) later()
}

/** For the router: whether it may put back the scroll of this entry. Not when a pop-up opened or closed over it. */
export function restoresScroll(state: unknown): boolean {
  if (popupsIn(state) > 0) return false
  if (stayed !== null && stayed === keyOf(state)) return false
  if (stayed !== 'next') stayed = null
  return true
}
