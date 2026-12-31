import { samePlace } from './useSecondTap'

/** So long after a tap in the room, another at the same place is still the second tap of a double one, a slow one too. */
const DOUBLE = 1000
const CONTROLS = 'button, a, input, select, textarea, label, summary, [role="button"]'
const EVENTS = ['pointerdown', 'pointerup', 'pointercancel', 'mousedown', 'mouseup', 'click'] as const

const rooms = new WeakSet<EventTarget>()
let listening = false
/** the press that is going on, or whose click is still to come, began in the room */
let began = false
/** it is the second tap of a double one and began on what the first one opened: it reaches nothing */
let second = false
let last = { at: -Infinity, x: 0, y: 0 }
/** what she could press when she tapped the room: a miss beside the + and then the + is no double tap */
let there = new Set<Element>()
const fresh = (to: EventTarget | null) => {
  const control = to instanceof Element ? to.closest(CONTROLS) : null
  return !control || !there.has(control)
}

const stopTouch = (e: Event) => {
  if (e.cancelable) e.preventDefault()
  e.stopImmediatePropagation()
}
/** A slider moves by the touch itself, before any click. Only fields: scrolling from any other spot goes on. */
function onTouch(e: Event) {
  const field = second && e.target instanceof Element && e.target.closest('input, select, textarea')
  if (!field) return
  stopTouch(e)
  // nor does it follow the finger that stays down, however long
  const done = () => {
    field.removeEventListener('touchmove', stopTouch, true)
    for (const t of ['touchend', 'touchcancel']) field.removeEventListener(t, done)
  }
  field.addEventListener('touchmove', stopTouch, { capture: true, passive: false })
  for (const t of ['touchend', 'touchcancel']) field.addEventListener(t, done)
}
let off: ReturnType<typeof setTimeout> | undefined
/** Listening to touches makes scrolling wait for the page, so only around a double tap; twice as long, for a page that is behind. */
function watchTouch() {
  clearTimeout(off)
  window.addEventListener('touchstart', onTouch, { capture: true, passive: false })
  off = setTimeout(() => window.removeEventListener('touchstart', onTouch, true), 2 * DOUBLE)
}

function on(e: MouseEvent) {
  const inRoom = !!e.target && rooms.has(e.target)
  if (e.type === 'pointerdown') {
    began = inRoom
    second = !inRoom && e.timeStamp - last.at < DOUBLE && samePlace(last, { x: e.clientX, y: e.clientY }) && fresh(e.target)
    if (inRoom) there = new Set([...document.querySelectorAll(CONTROLS)].filter((c) => c.getClientRects().length > 0))
    // tapping on and on doesn't get through either
    if (inRoom || second) {
      last = { at: e.timeStamp, x: e.clientX, y: e.clientY }
      watchTouch()
    }
  } else if (e.type === 'pointercancel') {
    began = second = false
    return
  } else if (e.type === 'click') {
    // the keyboard and a screen reader (no press count) always get through
    if (!e.detail) return
  }
  // a finger lets go of the room before the browser makes its mouse events and its click, and by then they
  // go to whatever has come up under it; letting go itself (pointerup) still belongs to where it began
  const stop = second || (began && !inRoom && !e.type.startsWith('pointer'))
  if (e.type === 'click') began = second = false
  if (!stop) return
  e.preventDefault()
  e.stopImmediatePropagation()
}

/**
 * A press that began in the 3D room ends there (T-0287). A tap opens a book's panel as the finger lifts, and
 * the browser sends that same tap's click only afterwards, to what is under the finger then: a button of the
 * new panel, which once took a finish date away. It goes by where a press began, not by time, so a slow phone
 * makes no difference; only the second tap of a double one, a press of its own, goes by time. It listens
 * from the first room on for as long as the page is there: the room may be gone before the click comes.
 */
export function keepPressesOf(room: EventTarget) {
  rooms.add(room)
  if (listening) return
  listening = true
  for (const t of EVENTS) window.addEventListener(t, on as EventListener, true)
}
