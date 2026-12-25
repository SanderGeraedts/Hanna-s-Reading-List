import type { Highlight, ReplayEvent } from './replay'

/**
 * The shelf replay's timing, shelves and poses (T-0250 Design 3, 5, 8). Pure: the pop-up's
 * bookcase asks `poseAt` where every book is at a moment and draws that.
 */

/** Seconds (T-0250 Design 5): a quiet day, a book she got, a book she finished, a highlight. */
export const PACE = { quietDay: 0.12, got: 0.6, finished: 0.9, highlight: 1.6, fullYear: 60, least: 6 }

/** The finished book's flight: lift, turn real, slide into place; neighbours shuffle; a got book falls. */
export const MOTION = { lift: 0.25, turn: 0.25, slide: 0.4, shuffle: 0.3, fall: 0.3, fade: 0.15, camera: 0.4 }

/** The little bookcase, in metres: inner width, row pitch, plank, the thicker divider, gap between books. */
export const CASE = { width: 1.0, pitch: 0.42, plank: 0.018, divider: 0.045, gap: 0.004, side: 0.03, depth: 0.26 }

export interface PlannedHighlight extends Highlight {
  start: number
  end: number
}

export interface Step {
  event: ReplayEvent
  start: number
  /** the event's animation ends here (its highlights follow) */
  animEnd: number
  end: number
  /** how much the animation is sped up (1 normally; less on a very busy year) */
  speed: number
  highlights: PlannedHighlight[]
}

export interface DaySpan {
  day: string
  start: number
  end: number
}

export interface Pacing {
  total: number
  days: DaySpan[]
  steps: Step[]
}

function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number)
  const t = new Date(Date.UTC(y, m - 1, d + n))
  return t.toISOString().slice(0, 10)
}

function daysBetween(from: string, to: string): number {
  const ms = (s: string) => Date.UTC(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10)))
  return Math.round((ms(to) - ms(from)) / 86_400_000) + 1
}

/**
 * When everything plays, from `from` (1 January) to `to` (today, or 31 December). The quiet
 * day's length is scaled so a full year lasts about a minute and part of a year proportionally
 * less (at least 6 s); busy days are slower because each event and highlight adds its own time.
 * On a year so busy that the events alone would overrun, they are sped up together.
 */
export function paceReplay(events: readonly ReplayEvent[], from: string, to: string): Pacing {
  const count = Math.max(1, daysBetween(from, to))
  const yearDays = daysBetween(`${from.slice(0, 4)}-01-01`, `${from.slice(0, 4)}-12-31`)
  const target = Math.max(PACE.least, (PACE.fullYear * count) / yearDays)
  const fixed = events.reduce((n, e) => n + (e.kind === 'got' ? PACE.got : PACE.finished) + e.highlights.length * PACE.highlight, 0)
  const speed = fixed > target * 0.8 ? Math.max(0.4, (target * 0.8) / fixed) : 1
  const quiet = Math.max(0.02, (target - fixed * speed) / count)
  const byDay = new Map<string, ReplayEvent[]>()
  for (const e of events) byDay.set(e.day, [...(byDay.get(e.day) ?? []), e])
  const days: DaySpan[] = []
  const steps: Step[] = []
  let t = 0
  for (let i = 0; i < count; i++) {
    const day = addDays(from, i)
    const start = t
    t += quiet
    for (const event of byDay.get(day) ?? []) {
      const anim = (event.kind === 'got' ? PACE.got : PACE.finished) * speed
      const s = t
      t += anim
      const animEnd = t
      const highlights = event.highlights.map((h) => {
        const hs = t
        t += PACE.highlight * speed
        return { ...h, start: hs, end: t }
      })
      steps.push({ event, start: s, animEnd, end: t, speed, highlights })
    }
    days.push({ day, start, end: t })
  }
  return { total: t, days, steps }
}

/** The day the ticker shows at `t`; past the end, the last day. */
export function dayAt(p: Pacing, t: number): string {
  if (!p.days.length) return ''
  if (t >= p.total) return p.days[p.days.length - 1].day
  let lo = 0
  let hi = p.days.length - 1
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (p.days[mid].start <= t) lo = mid
    else hi = mid - 1
  }
  return p.days[lo].day
}

/** The highlight showing at `t`, with the book it is about. */
export function highlightAt(p: Pacing, t: number): { highlight: PlannedHighlight; id: string } | null {
  for (const s of p.steps) {
    if (s.start > t) break
    for (const h of s.highlights) if (h.start <= t && t < h.end) return { highlight: h, id: s.event.id }
  }
  return null
}

export interface Place {
  /** centre of the book, left to right */
  x: number
  /** the floor of its row (the book stands on it) */
  y: number
}

export interface CaseLayout {
  places: Map<string, Place>
  topRows: number
  bottomRows: number
  /** from the top board (y = 0) down to the bottom of the case */
  height: number
}

/** The shelves the books are on, both parts, after an event. */
export interface Shelves {
  top: string[]
  bottom: string[]
}

/** The case's height for its rows (top board, rows, divider, bottom plank). */
export function caseHeight(topRows: number, bottomRows: number): number {
  return (topRows + bottomRows) * CASE.pitch + CASE.divider
}

/** The floor of row `r` (0: the top row), with `topRows` rows of finished books. */
export function rowFloor(r: number, topRows: number): number {
  return -((r + 1) * CASE.pitch + (r >= topRows ? CASE.divider - CASE.plank : 0))
}

function fill(ids: readonly string[], thickness: (id: string) => number): string[][] {
  const rows: string[][] = [[]]
  let used = 0
  for (const id of ids) {
    const w = thickness(id) + CASE.gap
    if (used + w > CASE.width && rows[rows.length - 1].length) {
      rows.push([])
      used = 0
    }
    rows[rows.length - 1].push(id)
    used += w
  }
  return rows
}

/**
 * Where every book stands: finished books on the top rows, unread ones below the divider, each
 * part packed left to right in its order, a new row when one is full. Each part has a row even
 * when it is empty.
 */
export function layoutCase(shelves: Shelves, thickness: (id: string) => number): CaseLayout {
  const top = fill(shelves.top, thickness)
  const bottom = fill(shelves.bottom, thickness)
  const places = new Map<string, Place>()
  const put = (rows: string[][], first: number) =>
    rows.forEach((row, i) => {
      let x = -CASE.width / 2
      for (const id of row) {
        const w = thickness(id)
        places.set(id, { x: x + w / 2, y: rowFloor(first + i, top.length) })
        x += w + CASE.gap
      }
    })
  put(top, 0)
  put(bottom, top.length)
  return { places, topRows: top.length, bottomRows: bottom.length, height: caseHeight(top.length, bottom.length) }
}

/**
 * The shelves after each step: a got book joins the bottom part, a finished one leaves it (if it
 * was there) and joins the top part; each part stays in `order`.
 */
export function shelvesAfterSteps(events: readonly ReplayEvent[], order: ReadonlyMap<string, number>): Shelves[] {
  const rank = (id: string) => order.get(id) ?? Number.MAX_SAFE_INTEGER
  const byRank = (a: string, b: string) => rank(a) - rank(b) || a.localeCompare(b)
  let top: string[] = []
  let bottom: string[] = []
  return events.map((e) => {
    if (e.kind === 'got') bottom = [...bottom, e.id].sort(byRank)
    else {
      bottom = bottom.filter((id) => id !== e.id)
      top = [...top.filter((id) => id !== e.id), e.id].sort(byRank)
    }
    return { top, bottom }
  })
}

export interface Pose {
  id: string
  x: number
  y: number
  /** towards the viewer */
  z: number
  /** the half turn on its long axis */
  turn: number
  /** 0: pale and wrapped, 1: its real colours */
  real: number
  opacity: number
  glow: boolean
}

export interface ReplayPlan {
  pacing: Pacing
  /** the layout before any step and after each */
  layouts: CaseLayout[]
}

export function planReplay(events: readonly ReplayEvent[], from: string, to: string, order: ReadonlyMap<string, number>, thickness: (id: string) => number): ReplayPlan {
  const pacing = paceReplay(events, from, to)
  const layouts = [layoutCase({ top: [], bottom: [] }, thickness), ...shelvesAfterSteps(events, order).map((s) => layoutCase(s, thickness))]
  return { pacing, layouts }
}

const clamp = (v: number) => Math.min(1, Math.max(0, v))
const easeOut = (v: number) => 1 - (1 - clamp(v)) ** 3
const easeInOut = (v: number) => {
  const c = clamp(v)
  return c < 0.5 ? 4 * c * c * c : 1 - (-2 * c + 2) ** 3 / 2
}
const mix = (a: number, b: number, u: number) => a + (b - a) * u

/** The last step that has started at `t` (-1: none yet). */
function stepIndex(p: Pacing, t: number): number {
  let lo = -1
  let hi = p.steps.length - 1
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (p.steps[mid].start <= t) lo = mid
    else hi = mid - 1
  }
  return lo
}

/**
 * Every book's pose at `t`. With `reduced` (prefers-reduced-motion) nothing moves through the
 * air: books appear in place with a short fade, and a finished book's pale copy fades out below
 * while the real one fades in on top (that pale copy is the extra pose with id `ghost:<id>`).
 */
export function poseAt(plan: ReplayPlan, t: number, reduced: boolean): { poses: Pose[]; height: number; topRows: number; bottomRows: number } {
  const rows = plan.layouts[stepIndex(plan.pacing, t) + 1]
  return { ...posesAt(plan, t, reduced), topRows: rows.topRows, bottomRows: rows.bottomRows }
}

function posesAt(plan: ReplayPlan, t: number, reduced: boolean): { poses: Pose[]; height: number } {
  const { pacing, layouts } = plan
  const i = stepIndex(pacing, t)
  const after = layouts[i + 1]
  const glowing = highlightAt(pacing, t)?.id
  const finishedNow = new Set<string>()
  for (let k = 0; k <= i; k++) if (pacing.steps[k].event.kind === 'finished') finishedNow.add(pacing.steps[k].event.id)
  const still = (id: string, place: Place): Pose => ({ id, x: place.x, y: place.y, z: 0, turn: 0, real: finishedNow.has(id) ? 1 : 0, opacity: 1, glow: glowing === id })
  if (i < 0) return { poses: [], height: layouts[0].height }
  const step = pacing.steps[i]
  const before = layouts[i]
  const u = (t - step.start) / step.speed
  const moving = t < step.animEnd
  const poses: Pose[] = []
  const id = step.event.id
  // the case grows (or shrinks) with its rows
  const height = reduced || !moving ? after.height : mix(before.height, after.height, easeInOut(u / MOTION.camera))
  for (const [other, place] of after.places) {
    if (other === id) continue
    const was = before.places.get(other)
    if (!moving || reduced || !was) {
      poses.push(still(other, place))
      continue
    }
    // neighbours shuffle while the book is on its way (for a finish: while it is in the air)
    const from = step.event.kind === 'finished' ? MOTION.lift : 0
    const s = easeInOut((u - from) / MOTION.shuffle)
    poses.push({ ...still(other, place), x: mix(was.x, place.x, s), y: mix(was.y, place.y, s) })
  }
  const target = after.places.get(id)!
  if (!moving) {
    poses.push(still(id, target))
    return { poses, height }
  }
  const source = before.places.get(id)
  const flying = step.event.kind === 'finished' && !!source
  if (reduced) {
    const f = clamp(u / MOTION.fade)
    poses.push({ ...still(id, target), opacity: f })
    if (flying) poses.push({ id: `ghost:${id}`, x: source.x, y: source.y, z: 0, turn: 0, real: 0, opacity: 1 - f, glow: false })
    return { poses, height }
  }
  if (!flying) {
    // a got book (or one from before 1 January) drops onto its place as it fades in
    const f = easeOut(u / MOTION.fall)
    poses.push({ ...still(id, target), y: target.y + 0.12 * (1 - f), opacity: clamp(u / MOTION.fade) })
    return { poses, height }
  }
  // lift out (up and towards the viewer), turn real in mid-air, slide to its place on top
  const lift = easeOut(u / MOTION.lift)
  const turn = easeInOut((u - MOTION.lift) / MOTION.turn)
  const slide = easeOut((u - MOTION.lift - MOTION.turn) / MOTION.slide)
  const up = { x: source.x, y: source.y + 0.1 * lift, z: 0.16 * lift }
  poses.push({
    id,
    x: mix(up.x, target.x, slide),
    y: mix(up.y, target.y, slide),
    z: mix(up.z, 0, slide),
    turn: Math.PI * turn,
    real: turn,
    opacity: 1,
    glow: false,
  })
  return { poses, height }
}

