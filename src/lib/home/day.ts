/**
 * 🐨 Home's day (T-0247): which jobs come up today, leftovers, the laundry routine, the oboe
 * question and the koala's leaves. Pure functions on the saved `home` key (store.ts); the same
 * date and the same saved state always draw the same list, so phone and computer agree.
 */
import { BIKE, FOLD, LAUNDRY_JOBS, LEAVES, POSITIONS, ROOM_JOBS, SORT, WASH, jobAt } from './jobs'
import type { Job } from './jobs'
import { B64, MAX_LEAVES, MAX_LIST, NEVER, decAgo, emptyDone, encAgo, listOf, listString, offSet, offString, rebaseDone } from './store'
import type { Entry, Home } from './store'

const DAY0 = Date.UTC(2026, 0, 1)
const DAY_MS = 86_400_000

/** '2026-12-19' → days since 1 January 2026. */
export const dayNum = (iso: string) => Math.round((Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) - DAY0) / DAY_MS)
export const isoOf = (n: number) => new Date(DAY0 + n * DAY_MS).toISOString().slice(0, 10)
/** Monday 0 .. Sunday 6 (1 January 2026 was a Thursday). */
export const weekday = (n: number) => (((n + 3) % 7) + 7) % 7
export const mondayOf = (n: number) => n - weekday(n)
const monthOf = (n: number) => new Date(DAY0 + n * DAY_MS).getUTCMonth()

export const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const
/** Mon 2, Tue 2, Wed 2, Thu 2, Fri 1, Sat 3, Sun 1 (the design's defaults). */
export const DEFAULT_PER_DAY = '2222131'
export const isWeekend = (n: number) => weekday(n) >= 5

// ---- the koala ---------------------------------------------------------------------------

export const YOUNG_AT = 40
export const GROWN_AT = 150
export type Stage = 'baby' | 'young' | 'grown'
export const stageOf = (leaves: number): Stage => (leaves >= GROWN_AT ? 'grown' : leaves >= YOUNG_AT ? 'young' : 'baby')
export const STAGE_NAME: Record<Stage, string> = { baby: 'Baby koala', young: 'Young koala', grown: 'Grown-up koala' }

export function growthLine(leaves: number): string {
  const s = stageOf(leaves)
  if (s === 'baby') return `Baby koala · ${leaves} of ${YOUNG_AT} leaves to grow up a little`
  if (s === 'young') return `Young koala · ${leaves} of ${GROWN_AT} leaves to be all grown up`
  return `Grown-up koala · ${leaves} ${leaves === 1 ? 'leaf' : 'leaves'} on the tree`
}

// ---- which jobs may come up --------------------------------------------------------------

/** May this job show on day `n`? B only at the weekend, mowing only April to October. */
export function allowedOn(job: Job, n: number): boolean {
  if (job.size === 'B' && !isWeekend(n)) return false
  if (job.summer) {
    const m = monthOf(n)
    if (m < 3 || m > 9) return false
  }
  return true
}

export const perDay = (h: Home, n: number) => +(h.w ?? DEFAULT_PER_DAY)[weekday(n)]

/** A small seeded random (mulberry32), so a day always draws the same. */
function seeded(seed: string) {
  let s = 2166136261
  for (let i = 0; i < seed.length; i++) s = Math.imul(s ^ seed.charCodeAt(i), 16777619)
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** How overdue a job is against its rhythm: the nudge (never done counts as half overdue). */
export function nudge(job: Job, ago: number | null): number {
  const ratio = ago === null ? 1.5 : ago / job.every
  return Math.max(0.05, Math.min(4, ratio)) ** 2
}

/** `count` new jobs for day `n`, weighted by the nudge, never one already listed or switched off. */
export function pickNew(h: Home, n: number, count: number, listed: ReadonlySet<number>): number[] {
  if (count <= 0) return []
  const off = offSet(h.o)
  const d = h.d ?? emptyDone()
  const rnd = seeded(`${n}|${d}|${h.o ?? ''}`)
  const keyed: [number, number][] = []
  ROOM_JOBS.forEach((job, p) => {
    if (listed.has(p) || off.has(p) || !allowedOn(job, n)) return
    // weighted sampling without replacement (Efraimidis–Spirakis): the largest u^(1/w) win
    keyed.push([p, Math.log(rnd()) / nudge(job, decAgo(d[p]))])
  })
  return keyed
    .sort((x, y) => y[1] - x[1])
    .slice(0, count)
    .map(([p]) => p)
}

export interface Row {
  p: number
  job: Job
  /** the day it first came up, when that is before today ("From Thursday") */
  from?: number
  ticked: boolean
}

/** The list of day `h.a` as she sees it: leftovers first, then the bike battery, then new picks; never more than the day's number. */
export function todayRows(h: Home): Row[] {
  if (h.a === undefined) return []
  const n = h.a
  const max = perDay(h, n)
  const off = offSet(h.o)
  const d = h.d ?? emptyDone()
  const all = listOf(h.t).filter((e) => !off.has(e.p) && jobAt(e.p) && allowedOn(jobAt(e.p)!, n))
  // only the bike battery due today is exempt from the day's number (it shows on a Tuesday rest
  // day too); one left from an earlier Tuesday is an ordinary leftover
  const bike = all.filter((e) => e.p === BIKE && e.age === 0)
  const room = Math.max(0, max - bike.length)
  const left = max === 0 ? [] : all.filter((e) => e.age > 0).slice(0, room)
  const fresh = all.filter((e) => e.p !== BIKE && e.age === 0).slice(0, room - left.length)
  const row = (e: Entry): Row => ({ p: e.p, job: jobAt(e.p)!, ...(e.age > 0 && { from: n - e.age }), ticked: decAgo(d[e.p]) === 0 })
  return [...left.map(row), ...bike.map(row), ...fresh.map(row)]
}

/** The oboe answer for the week starting on Monday `monday`. */
export function oboeAnswer(h: Home, monday: number): 'y' | 'n' | undefined {
  if (!h.b || h.b.slice(0, -1) !== monday.toString(36)) return undefined
  return h.b.slice(-1) as 'y' | 'n'
}

/** The Tuesday the bike battery is due after a yes to the oboe question, if any. */
function bikeDue(h: Home): number | undefined {
  if (!h.b || h.b.slice(-1) !== 'y') return undefined
  const monday = parseInt(h.b.slice(0, -1), 36)
  return Number.isFinite(monday) ? monday + 1 : undefined
}

/** Could fewer jobs come up today than the day's number (most switched off, out of season)? */
export function fewerCouldComeUp(h: Home): boolean {
  if (h.a === undefined) return false
  const n = h.a
  const max = perDay(h, n)
  const shown = todayRows(h).length
  if (shown >= max) return false
  const off = offSet(h.o)
  const listed = new Set(listOf(h.t).map((e) => e.p))
  const more = ROOM_JOBS.filter((job, p) => !listed.has(p) && !off.has(p) && allowedOn(job, n)).length
  return shown + more < max
}

/**
 * Bring the saved state to day `today` (T-0247): yesterday's unticked jobs stay on the list
 * (oldest first), Tuesday gets the bike battery after a yes, and new jobs fill the day's number.
 * Nothing happens before she has started (no numbers yet), or when the day is already today.
 */
export function homeToday(h: Home, today: number): Home {
  if (!h.w || (h.a !== undefined && h.a >= today)) return h
  const old = h.a ?? today
  const d = rebaseDone(h.d, old, today)
  const oldD = h.d ?? emptyDone()
  const off = offSet(h.o)
  const delta = today - old
  // the unticked ones wait, the oldest first
  let carried: Entry[] = listOf(h.t)
    .filter((e) => decAgo(oldD[e.p]) !== 0 && !off.has(e.p))
    .map((e) => ({ p: e.p, age: Math.min(63, e.age + delta) }))
  // the Tuesday after a yes gets the bike battery (Hanna's oboe rule), also when Home is first
  // opened after that Tuesday: then it is a leftover "From <that Tuesday>"
  const due = bikeDue(h)
  if (due !== undefined && due > (h.a ?? today - 1) && due <= today) {
    carried = [...carried.filter((e) => e.p !== BIKE), { p: BIKE, age: Math.min(63, today - due) }]
  }
  carried.sort((x, y) => y.age - x.age)
  const next: Home = { ...h, a: today, d }
  // a new week: new wash days and no laundry ticked yet
  if (mondayOf(today) !== mondayOf(old)) delete next.x
  const list = carried.slice(0, MAX_LIST)
  return fill({ ...next, t: listString(list) }, today)
}

/** Today's list topped up with new picks to the day's number. */
function fill(h: Home, today: number): Home {
  const list = listOf(h.t)
  const shown = todayRows(h).length
  const want = Math.min(perDay(h, today) - shown, MAX_LIST - list.length)
  const picks = pickNew(h, today, want, new Set(list.map((e) => e.p)))
  const t = listString([...list, ...picks.map((p) => ({ p, age: 0 }))])
  const out = { ...h }
  if (t) out.t = t
  else delete out.t
  return out
}

/** Today's new picks drawn again (her numbers changed and nothing is ticked yet). */
export function redrawToday(h: Home): Home {
  if (h.a === undefined) return h
  const list = listOf(h.t).filter((e) => e.age > 0 || e.p === BIKE)
  return fill({ ...h, t: listString(list) }, h.a)
}

export const tickedToday = (h: Home) => todayRows(h).some((r) => r.ticked) || laundryRows(h).some((r) => r.ticked)

// ---- ticks ---------------------------------------------------------------------------------

const setDone = (d: string, p: number, ch: string) => d.slice(0, p) + ch + d.slice(p + 1)
const addLeaves = (h: Home, n: number): Home => {
  const l = Math.min(MAX_LEAVES, Math.max(0, (h.l ?? 0) + n))
  const out = { ...h }
  if (l) out.l = l
  else delete out.l
  return out
}

export interface Undo {
  p: number
  /** its `d` character before the tick */
  was: string
  leaves: number
  /** the laundry flags before the tick */
  x?: string
}

/** Tick a job on today's list: done today, its leaves on the tree. */
export function tick(h: Home, p: number): [Home, Undo] {
  const job = jobAt(p)!
  const d = h.d ?? emptyDone()
  const leaves = LEAVES[job.size]
  return [addLeaves({ ...h, d: setDone(d, p, encAgo(0)) }, leaves), { p, was: d[p], leaves, ...(h.x !== undefined && { x: h.x }) }]
}

/** Undo a tick (within 10 seconds): its leaves come back off. */
export function undoTick(h: Home, u: Undo): Home {
  const d = setDone(h.d ?? emptyDone(), u.p, u.was)
  const out = addLeaves({ ...h, d }, -u.leaves)
  if (u.p >= SORT) {
    if (u.x !== undefined) out.x = u.x
    else delete out.x
  }
  return out
}

// ---- switching jobs off ----------------------------------------------------------------------

/** Off: gone from today's list at once (not replaced), never coming up until switched back on. */
export function switchJob(h: Home, p: number, on: boolean): Home {
  const off = offSet(h.o)
  if (on) off.delete(p)
  else off.add(p)
  const out: Home = { ...h }
  const o = offString(off)
  if (o) out.o = o
  else delete out.o
  if (!on && h.t) {
    const t = listString(listOf(h.t).filter((e) => e.p !== p))
    if (t) out.t = t
    else delete out.t
  }
  return out
}

// ---- laundry (on top of the day's number) ----------------------------------------------------

export const WASH_DAYS_ALLOWED = [0, 2, 3, 5, 6] as const
/** The app's own pick: Monday and Thursday, spread out, never Tuesday or Friday. */
export const DEFAULT_WASH: readonly [number, number] = [0, 3]
const F_WASH = [1, 2]
const F_SORT = [4, 8]
const F_FOLD = 16

export function washDays(h: Home): [number, number] {
  if (!h.x) return [DEFAULT_WASH[0], DEFAULT_WASH[1]]
  return [+h.x[0], +h.x[1]]
}
const flagsOf = (h: Home) => (h.x ? B64.indexOf(h.x[2]) : 0)
function withLaundry(h: Home, days: readonly [number, number], flags: number): Home {
  const out = { ...h }
  if (days[0] === DEFAULT_WASH[0] && days[1] === DEFAULT_WASH[1] && !flags) delete out.x
  else out.x = `${days[0]}${days[1]}${B64[flags]}`
  return out
}

export interface LaundryRow {
  p: typeof SORT | typeof WASH | typeof FOLD
  job: Job
  /** which wash of the week (0 or 1); the fold has none */
  slot?: number
  ticked: boolean
  /** the day it was meant for, when that is before today */
  from?: number
}

/**
 * The laundry on day `h.a`: the earliest wash still owed this week (sort, then wash), shown on
 * its day and every allowed day after until it is done; one done today stays, ticked; the fold
 * on Saturday, waiting to Sunday.
 */
export function laundryRows(h: Home): LaundryRow[] {
  if (h.a === undefined || !h.w) return []
  const n = h.a
  const wd = weekday(n)
  const off = offSet(h.o)
  const flags = flagsOf(h)
  const d = h.d ?? emptyDone()
  const days = washDays(h)
  const rows: LaundryRow[] = []
  const slots = [0, 1].sort((x, y) => days[x] - days[y])
  const canWash = wd !== 1 && wd !== 4
  const washedToday = decAgo(d[WASH]) === 0
  const sortedToday = decAgo(d[SORT]) === 0
  // a wash done today: its slot stays, ticked
  const doneToday = washedToday ? slots.filter((s) => flags & F_WASH[s]).at(-1) : undefined
  const owed = canWash ? slots.find((s) => days[s] <= wd && !(flags & F_WASH[s])) : undefined
  for (const s of [doneToday, owed]) {
    if (s === undefined) continue
    const from = days[s] < wd ? mondayOf(n) + days[s] : undefined
    // a sort ticked on an earlier day doesn't show again
    if (!off.has(SORT) && (!(flags & F_SORT[s]) || sortedToday)) rows.push({ p: SORT, job: LAUNDRY_JOBS[0], slot: s, ticked: !!(flags & F_SORT[s]), ...(from !== undefined && { from }) })
    if (!off.has(WASH)) rows.push({ p: WASH, job: LAUNDRY_JOBS[1], slot: s, ticked: !!(flags & F_WASH[s]), ...(from !== undefined && { from }) })
  }
  if (wd >= 5 && !off.has(FOLD) && (!(flags & F_FOLD) || decAgo(d[FOLD]) === 0)) {
    rows.push({ p: FOLD, job: LAUNDRY_JOBS[2], ticked: !!(flags & F_FOLD), ...(wd === 6 && !(flags & F_FOLD) && { from: n - 1 }) })
  }
  return rows
}

/** Tick a laundry row: its flag for the week, done today, its leaves. */
export function tickLaundry(h: Home, row: LaundryRow): [Home, Undo] {
  const flag = row.p === FOLD ? F_FOLD : row.p === SORT ? F_SORT[row.slot!] : F_WASH[row.slot!]
  const [ticked, undo] = tick(h, row.p)
  return [withLaundry(ticked, washDays(h), flagsOf(h) | flag), undo]
}

/** The days a wash may move to: allowed days left this week, not the other wash day. */
export function moveTargets(h: Home, slot: number): number[] {
  if (h.a === undefined) return []
  const wd = weekday(h.a)
  const days = washDays(h)
  return WASH_DAYS_ALLOWED.filter((x) => x >= wd && x !== days[1 - slot] && x !== days[slot])
}

/** Move a wash (and its sort) to another allowed day this week. */
export function moveWash(h: Home, slot: number, to: number): Home {
  if (!moveTargets(h, slot).includes(to)) return h
  const days = washDays(h)
  const next: [number, number] = slot === 0 ? [to, days[1]] : [days[0], to]
  return withLaundry(h, next, flagsOf(h))
}

// ---- the oboe question -----------------------------------------------------------------------

/** Saturday, and Sunday: the card for next week's lesson. Undefined on other days. */
export function oboeCard(h: Home): { week: number; answer?: 'y' | 'n' } | undefined {
  if (h.a === undefined || !isWeekend(h.a)) return undefined
  const week = mondayOf(h.a) + 7
  const answer = oboeAnswer(h, week)
  return { week, ...(answer && { answer }) }
}

export function answerOboe(h: Home, yes: boolean): Home {
  const card = oboeCard(h)
  if (!card) return h
  return { ...h, b: card.week.toString(36) + (yes ? 'y' : 'n') }
}

// ---- the first visit ---------------------------------------------------------------------

export function nameKoala(h: Home | undefined, name: string): Home | undefined {
  const n = Array.from(name.trim()).slice(0, 20).join('')
  if (!n) return h
  return { ...h, n }
}

/** Her numbers per weekday; today's list is drawn again when nothing is ticked yet. */
export function setPerDay(h: Home, w: string, today: number): [Home, 'redrawn' | 'tomorrow'] {
  const started = !!h.w
  const next = { ...h, w }
  if (!started) {
    // the first day: a wash day already gone by this week is not owed
    const first = homeToday({ ...next, d: h.d ?? emptyDone() }, today)
    const gone = [0, 1].reduce((f, s) => (DEFAULT_WASH[s] < weekday(today) ? f | F_WASH[s] | F_SORT[s] : f), 0)
    return [withLaundry(first, DEFAULT_WASH, gone), 'redrawn']
  }
  if (h.a === today && !tickedToday(h)) return [redrawToday(next), 'redrawn']
  return [next, 'tomorrow']
}

export { NEVER, POSITIONS }
