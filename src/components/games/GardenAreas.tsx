import { useEffect, useRef } from 'react'
import { DialogFoot, SidePanel } from '#/components/Dialog'
import { WALLED_SIZES } from '#/lib/gameArt/gameArt'
import { GARDEN_VIEWS, UNIT, grabBox } from '#/lib/gameArt/lawn'
import type { GardenView } from '#/lib/gameArt/lawn'
import { MAX_AREA, areaOf, grownOf, nextGate, openAreas, thingName, thingsIn } from '#/lib/walledAreas'
import type { AreaId, Walled } from '#/lib/walledAreas'
import type { Code } from '#/lib/walledGarden'
import { GardenThing } from './GardenArt'

/**
 * What the walled garden with areas (T-0301) has beside its picture: the row of areas under it, and the question before two
 * things grow into one. Hanna, 31 December 2026: "Pic look goed", names with arrows, and a closed area says what opens it.
 */

export const lower = (id: AreaId) => areaOf(id).name.toLowerCase()
export const plural = (code: Code) => {
  const n = thingName(code)
  return n.endsWith('ch') ? `${n}es` : n === 'path' ? 'paths' : `${n}s`
}
const things = (n: number) => `${n} ${n === 1 ? 'thing' : 'things'}`
/** "Pond, 8 things." */
export const areaSaid = (w: Walled, id: AreaId) => {
  const n = thingsIn(w, id).length
  return `${areaOf(id).name}, ${n ? things(n) : 'nothing there yet'}.`
}

interface RowProps {
  w: Walled
  area: AreaId
  onArea: (id: AreaId, way: 1 | -1) => void
  /** the thing that is picked up in the garden, and whether another of its kind stands in this area */
  picked: { code: Code; twin: boolean } | null
  onMoveTo: (id: AreaId) => void
  onGrow: () => void
  onPutDown: () => void
  /** she is about to use the row: the pictures of the areas beside this one may come */
  onNear: () => void
}

export function AreaRow({ w, area, onArea, picked, onMoveTo, onGrow, onPutDown, onNear }: RowProps) {
  const open = openAreas(w)
  const gate = nextGate(w)
  const at = open.findIndex((a) => a.id === area)
  const step = (by: 1 | -1) => open[(at + by + open.length) % open.length]
  const arrow = (by: 1 | -1) => (
    <button type="button" className="btn wg-arrow" aria-label={`${by < 0 ? 'Previous' : 'Next'} area: ${step(by).name}`} onClick={() => onArea(step(by).id, by)}>
      <span aria-hidden>{by < 0 ? '‹' : '›'}</span>
    </button>
  )
  const crowded = thingsIn(w, area).length
  const roomier = open.find((a) => a.id !== area && thingsIn(w, a.id).length < 25)
  return (
    <div className="wg-area-row" onPointerEnter={onNear} onPointerDown={onNear} onFocus={onNear}>
      {picked ? (
        <div role="group" aria-label={`Move the ${thingName(picked.code)}`} className="chips wg-areas">
          {open.length > 1 && <span className="small-text wg-area-text">Move to:</span>}
          {open
            .filter((a) => a.id !== area)
            .map((a) => (
              <button key={a.id} type="button" className="btn" data-area={a.id} onClick={() => onMoveTo(a.id)}>
                {a.name}
              </button>
            ))}
          {picked.twin && (
            <button type="button" className="btn" onClick={onGrow}>
              Grow with its twin
            </button>
          )}
          <button type="button" className="btn" onClick={onPutDown}>
            Leave it here
          </button>
        </div>
      ) : (
        <div role="group" aria-label="Areas" className="chips wg-areas">
          {open.length > 1 && arrow(-1)}
          {open.length > 1 &&
            open.map((a, i) => (
              <button key={a.id} type="button" className={`btn${a.id === area ? ' primary' : ''}`} data-area={a.id} aria-pressed={a.id === area} onClick={() => a.id !== area && onArea(a.id, i > at ? 1 : -1)}>
                {a.name}
              </button>
            ))}
          {gate && <span className="small-text wg-area-text">{gate.area.name}: still closed</span>}
          {open.length > 1 && arrow(1)}
        </div>
      )}
      {crowded >= 25 && (
        <p className="small-text">
          {crowded >= MAX_AREA ? 'It is full here.' : 'It is getting full here.'}
          {roomier && ` Things can also stand ${roomier.where}.`}
        </p>
      )}
      {gate && (
        <p className="small-text">
          The {lower(gate.area.id)} opens when {gate.more} more {gate.more === 1 ? 'thing stands' : 'things stand'} {gate.newest.where}.
        </p>
      )}
    </div>
  )
}

/** Where two things are in the picture, together, in parts of the drawing. */
export function boxAround(view: GardenView, code: Code, feet: { px: number; py: number }[], much: number) {
  const b = grabBox(view, code, much)
  return {
    l: Math.min(...feet.map((p) => p.px + b.x)),
    r: Math.max(...feet.map((p) => p.px + b.x + b.w)),
    t: Math.min(...feet.map((p) => p.py + b.y)),
    b: Math.max(...feet.map((p) => p.py + b.y + b.h)),
  }
}
/**
 * Where the first one hangs while the question is asked: where she let go, but always beside its twin and never right on top
 * of it, so she sees two. `from`: where it came from, for the side it hangs on.
 */
export function hangSpot(view: GardenView, code: Code, feet: { px: number; py: number }, onto: { px: number; py: number }, from: { px: number }, much: number) {
  const { w } = grabBox(view, code, much)
  const [dx, dy] = [feet.px - onto.px, feet.py - onto.py]
  if (Math.abs(dx) >= w * 0.4 && Math.abs(dx) <= w && Math.abs(dy) <= w) return feet
  const wide = GARDEN_VIEWS[view].w * UNIT
  let way = Math.sign(dx || from.px - onto.px) || 1
  if (onto.px + way * w * 0.55 - w / 2 < 0 || onto.px + way * w * 0.55 + w / 2 > wide) way = -way
  return { px: onto.px + way * w * 0.55, py: Math.abs(dy) <= w * 0.5 ? feet.py : onto.py }
}
const CARD = { w: 322, h: 200, gap: 10 }
/**
 * Where the question fits beside the two things without covering them, in % of the picture; null when there is no such
 * place (always on a phone): then it stands under the picture. `dot`: how many pixels a part of the drawing is.
 */
export function cardSpot(view: GardenView, around: ReturnType<typeof boxAround>, dot: number): { left: number; top: number } | null {
  const [W, H] = [GARDEN_VIEWS[view].w * UNIT * dot, GARDEN_VIEWS[view].h * UNIT * dot]
  const [l, r, t, b] = [around.l * dot, around.r * dot, around.t * dot, around.b * dot]
  const { w, h, gap } = CARD
  const inside = (v: number, size: number, most: number) => Math.max(gap, Math.min(v - size / 2, most - size - gap))
  if (view === 'tall' || W < w + 2 * gap || H < h + 2 * gap) return null
  const spots = [
    r + gap + w <= W && { x: r + gap, y: inside((t + b) / 2, h, H) },
    l - gap - w >= 0 && { x: l - gap - w, y: inside((t + b) / 2, h, H) },
    t - gap - h >= 0 && { x: inside((l + r) / 2, w, W), y: t - gap - h },
    b + gap + h <= H && { x: inside((l + r) / 2, w, W), y: b + gap },
  ]
  const s = spots.find((x) => !!x)
  return s ? { left: (s.x / W) * 100, top: (s.y / H) * 100 } : null
}

/** The part of the window between the page's header and a phone's row of pages at the bottom, in px. */
export const roomInSight = () => {
  const from = document.querySelector('.topbar')?.getBoundingClientRect().bottom ?? 0
  const bar = document.querySelector('.bottom-bar')?.getBoundingClientRect()
  return { from: from + 8, to: (bar?.height ? bar.top : window.innerHeight) - 8 }
}
/**
 * In a window too low for the two things and a question under the picture (T-0315): then it comes right under the two, over
 * the rest of the picture. `room`: how high the window is, `aside`: how far the question may stand out to the left, in px. In % of the picture.
 */
export function lowSpot(view: GardenView, around: ReturnType<typeof boxAround>, dot: number, room: number, aside: number): { left: number; top: number } | null {
  const [W, H] = [GARDEN_VIEWS[view].w * UNIT * dot, GARDEN_VIEWS[view].h * UNIT * dot]
  const { w, h, gap } = CARD
  // in a garden narrower than the question it would be squeezed high under the picture
  const squeezed = view === 'wide' && W < w
  if (!W || (!squeezed && H - around.t * dot + gap + h <= room)) return null
  const middle = ((around.l + around.r) / 2) * dot - w / 2
  const x = W < w ? Math.max(W - w, -aside) : Math.max(0, Math.min(middle, W - w))
  return { left: (x / W) * 100, top: ((around.b * dot + gap) / H) * 100 }
}

/** Scrolls so that the two things and the question are in sight together; when they don't fit, the question. */
function bringTogether(card: HTMLElement) {
  const boxes = [card, ...document.querySelectorAll('.wg-hangs, .wg-asked')].map((e) => e.getBoundingClientRect())
  const [top, bottom] = [Math.min(...boxes.map((b) => b.top)), Math.max(...boxes.map((b) => b.bottom))]
  const { from, to } = roomInSight()
  const by = bottom - top > to - from ? boxes[0].bottom - to : top < from ? top - from : Math.max(0, bottom - to)
  let page = card.parentElement
  while (page && !(page.scrollHeight > page.clientHeight && /auto|scroll/.test(getComputedStyle(page).overflowY))) page = page.parentElement
  if (page && by) page.scrollTop += by
}

interface AskProps {
  code: Code
  spot: { left: number; top: number } | null
  onYes: () => void
  onKeep: () => void
}

/** "Grow these together?" (the shared frame, D-0151). Nothing grows before she says so; ×, Escape, the back button and a press beside it keep both. */
export function GrowCard({ code, spot, onYes, onKeep }: AskProps) {
  const card = useRef<HTMLDivElement>(null)
  const latest = useRef(onKeep)
  latest.current = onKeep
  useEffect(() => {
    // the two things, and then the question, may be off the screen; the frame doesn't scroll there itself
    document.querySelector('.wg-hangs')?.scrollIntoView?.({ block: 'nearest' })
    card.current?.scrollIntoView?.({ block: 'nearest' })
    if (card.current) bringTogether(card.current)
    const beside = (e: PointerEvent) => !card.current?.contains(e.target as Node) && latest.current()
    document.addEventListener('pointerdown', beside)
    return () => document.removeEventListener('pointerdown', beside)
  }, [])
  const grown = grownOf(code)
  if (!grown) return null
  const [w, h] = WALLED_SIZES[grown.code]
  return (
    <div ref={card} className={`wg-ask${spot ? ' wg-ask-beside' : ''}`} style={spot ? { left: `${spot.left}%`, top: `${spot.top}%` } : undefined}>
      <SidePanel title="Grow these together?" onClose={onKeep}>
        <svg viewBox="-20 -20 40 40" aria-hidden className="wg-ask-art">
          <GardenThing code={grown.code} size={40 * Math.min(1.1, Math.max(w, h) / 2.4)} />
        </svg>
        <p>
          Two {plural(code)} become one {grown.name}. They can't be parted again.
        </p>
        <DialogFoot>
          <button type="button" className="btn" data-autofocus onClick={onKeep}>
            Keep both
          </button>
          <button type="button" className="btn primary" onClick={onYes}>
            Yes, grow them
          </button>
        </DialogFoot>
      </SidePanel>
    </div>
  )
}
