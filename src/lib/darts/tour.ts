import { addDaysIso } from './ical'
import { cleanName } from './store'
// a cycle (predict imports this file), used only inside functions
import { finished, matchCount, playersOf, statsOf } from './predict'
import type { Bracket } from './predict'

/**
 * The European Tour and the Players Championships (T-0218, Hanna, 13 Dec 2026). Per European Tour
 * event a picks bracket (48 players, the top 16 seeds start in round 2), per Players Championship
 * the stats only (128 players), and a year view per series: a short line per event, the totals and
 * the prize-money race. Kept under `tour` in the brackets value (D-0136, D-0139); filled by Claude
 * through the bracket MCP server (D-0137). Pure.
 *
 * A European Tour bracket is a 64 draw: seed k (1 … 16) in slot 4(k-1), an always-empty bye slot after
 * it, and round 1's match k in slots 4(k-1)+2 and +3. So round 1's even matches are byes (never played)
 * and in the last 32 a seed meets the winner of round-1 match k. A Players Championship is a 128 draw
 * without people or picks.
 */

export const ET = 'x'
export const PC = 'y'
export type SeriesCode = typeof ET | typeof PC
export const isTourCode = (code: unknown): code is SeriesCode => code === ET || code === PC
export const TOUR_SIZE: Record<SeriesCode, number> = { x: 64, y: 128 }
export const SERIES_NAME: Record<SeriesCode, string> = { x: 'European Tour', y: 'Players Championships' }
export const SERIES_SHORT: Record<SeriesCode, string> = { x: 'ET', y: 'PC' }
/** the race's qualifying place: the European Championship, the Players Championship Finals */
export const QUALIFY: Record<SeriesCode, number> = { x: 32, y: 64 }
/** the race rows shown before "Show all" */
export const RACE_SHOWN: Record<SeriesCode, number> = { x: 40, y: 72 }
/** at most this many race rows kept */
export const RACE_MAX: Record<SeriesCode, number> = { x: 48, y: 80 }
/** at most this many events a season */
export const EVENTS_MAX: Record<SeriesCode, number> = { x: 16, y: 40 }
export const SEEDS = 16
/** the tab: a European Tour event from 7 days before (the bracket window), a PC from 2; both until 3 days after */
export const TOUR_BEFORE: Record<SeriesCode, number> = { x: 7, y: 2 }
export const TOUR_AFTER = 3
export const EVENT_NAME_MAX = 30
export const PRIZE_MAX = 9_999_999

/** One event's short line: its number, name and days, and once played the winner, the final and the top numbers. */
export interface TourEvent {
  n: number
  name: string
  start: string
  end: string
  winner?: string
  runnerUp?: string
  /** the final's legs, winner first */
  score?: [number, number]
  /** the highest checkout and who */
  hc?: [number, string]
  /** 180s in the event */
  t?: number
  /** the best match average (tenths) and who */
  avg?: [number, string]
  /** who threw a 9-darter, once per 9-darter */
  nine?: string[]
}

/** One season of a series: the events' short lines (encoded), the race and its day. */
export interface Series {
  y: number
  ev: string[]
  /** the prize-money race, place 1 first: "name~pounds~titles" joined by "|" */
  race?: string
  /** the race's day */
  ru?: string
}

export type Tour = Partial<Record<SeriesCode, Series>>

export interface RaceRow {
  name: string
  money: number
  titles: number
}

// ---------------------------------------------------------------- the short lines

const isDay = (x: unknown): x is string => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && !Number.isNaN(Date.parse(`${x}T00:00:00Z`))
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x)
const intIn = (v: unknown, lo: number, hi: number): number | null => (Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi ? (v as number) : null)
/** a name without the separators of the encoded line */
const plain = (raw: unknown, max = 30): string | null => {
  const n = typeof raw === 'string' ? cleanName(raw.replace(/[|~,]/g, ' ')) : null
  return n ? n.slice(0, max) : null
}

export function encodeEvent(e: TourEvent): string {
  const parts = [
    String(e.n),
    e.name,
    e.start,
    e.end,
    e.winner ?? '',
    e.runnerUp ?? '',
    e.score ? `${e.score[0]}-${e.score[1]}` : '',
    e.hc ? String(e.hc[0]) : '',
    e.hc ? e.hc[1] : '',
    e.t !== undefined ? String(e.t) : '',
    e.avg ? String(e.avg[0]) : '',
    e.avg ? e.avg[1] : '',
    (e.nine ?? []).join(','),
  ]
  while (parts.length > 4 && parts[parts.length - 1] === '') parts.pop()
  return parts.join('|')
}

/** An event made safe, or null: a number, a name and its days are needed. */
export function cleanEvent(raw: unknown): TourEvent | null {
  if (!isObj(raw)) return null
  const n = intIn(raw.n, 1, 99)
  const name = plain(raw.name, EVENT_NAME_MAX)
  if (!n || !name || !isDay(raw.start) || !isDay(raw.end) || raw.end < raw.start) return null
  const e: TourEvent = { n, name, start: raw.start, end: raw.end }
  const winner = plain(raw.winner)
  const runnerUp = plain(raw.runnerUp)
  if (winner) e.winner = winner
  if (runnerUp && runnerUp !== winner) e.runnerUp = runnerUp
  if (Array.isArray(raw.score) && intIn(raw.score[0], 0, 99) !== null && intIn(raw.score[1], 0, 99) !== null) e.score = [raw.score[0], raw.score[1]]
  if (Array.isArray(raw.hc) && intIn(raw.hc[0], 2, 170) !== null && plain(raw.hc[1])) e.hc = [raw.hc[0], plain(raw.hc[1])!]
  if (intIn(raw.t, 0, 9999) !== null) e.t = raw.t as number
  if (Array.isArray(raw.avg) && intIn(raw.avg[0], 1, 1800) !== null && plain(raw.avg[1])) e.avg = [raw.avg[0], plain(raw.avg[1])!]
  const nine = Array.isArray(raw.nine) ? raw.nine.map((x) => plain(x)).filter((x): x is string => !!x).slice(0, 12) : []
  if (nine.length) e.nine = nine
  return e
}

export function parseEvent(text: unknown): TourEvent | null {
  if (typeof text !== 'string' || text.length > 400) return null
  const [n, name, start, end, winner, runnerUp, score, hc, hcWho, t, avg, avgWho, nine] = text.split('|')
  const num = (x: string | undefined) => (x && /^\d+$/.test(x) ? Number(x) : undefined)
  const sc = score && /^\d+-\d+$/.test(score) ? (score.split('-').map(Number) as [number, number]) : undefined
  return cleanEvent({
    n: num(n),
    name,
    start,
    end,
    winner,
    runnerUp,
    score: sc,
    hc: num(hc) !== undefined ? [num(hc), hcWho] : undefined,
    t: num(t),
    avg: num(avg) !== undefined ? [num(avg), avgWho] : undefined,
    nine: nine ? nine.split(',') : undefined,
  })
}

export const eventsOf = (s: Series | undefined): TourEvent[] => (s?.ev ?? []).map(parseEvent).filter((e): e is TourEvent => !!e)
export const played = (e: TourEvent) => !!e.winner

export function parseRace(s: Pick<Series, 'race'> | undefined): RaceRow[] {
  if (!s?.race) return []
  return s.race.split('|').flatMap((row) => {
    const [name, money, titles] = row.split('~')
    const n = plain(name)
    const m = /^\d+$/.test(money ?? '') ? Number(money) : null
    return n && m !== null && m <= PRIZE_MAX ? [{ name: n, money: m, titles: /^\d+$/.test(titles ?? '') ? Math.min(99, Number(titles)) : 0 }] : []
  })
}

export const encodeRace = (rows: readonly RaceRow[]) => rows.map((r) => `${r.name}~${r.money}~${r.titles}`).join('|')

/** One season made safe: its events sorted by number, one per number, capped; the race capped. */
export function cleanSeries(raw: unknown, code: SeriesCode): Series | null {
  if (!isObj(raw)) return null
  const y = intIn(raw.y, 2020, 2100)
  if (!y) return null
  const events = new Map<number, TourEvent>()
  for (const t of Array.isArray(raw.ev) ? raw.ev : []) {
    const e = parseEvent(t)
    if (e && !events.has(e.n)) events.set(e.n, e)
  }
  const ev = [...events.values()].sort((a, b) => a.n - b.n).slice(0, EVENTS_MAX[code]).map(encodeEvent)
  const s: Series = { y, ev }
  const race = parseRace({ race: typeof raw.race === 'string' ? raw.race.slice(0, 6000) : undefined }).slice(0, RACE_MAX[code])
  if (race.length) {
    s.race = encodeRace(race)
    if (isDay(raw.ru)) s.ru = raw.ru
  }
  return s.ev.length || s.race ? s : null
}

export function cleanTour(raw: unknown): Tour | null {
  if (!isObj(raw)) return null
  const out: Tour = {}
  for (const code of [ET, PC] as const) {
    const s = cleanSeries(raw[code], code)
    if (s) out[code] = s
  }
  return Object.keys(out).length ? out : null
}

// ---------------------------------------------------------------- changing (add-only, for the MCP and the fold)

/** Events added to a season: a new number is added, a known one only gets its empty fields filled. */
export function addEvents(t: Tour | undefined, code: SeriesCode, year: number, list: readonly TourEvent[]): Tour {
  const had = t?.[code]
  const base: Series = had && had.y === year ? had : { y: year, ev: [] }
  if (had && had.y > year) return t ?? {}
  const events = new Map(eventsOf(base).map((e) => [e.n, e]))
  for (const e of list) {
    const old = events.get(e.n)
    events.set(e.n, old ? fillEvent(old, e) : e)
  }
  const ev = [...events.values()].sort((a, b) => a.n - b.n).map(encodeEvent)
  const next: Series = { ...base, ev }
  if (base !== had) delete next.race
  return { ...(t ?? {}), [code]: next }
}

/** The empty fields filled from `e`; what was there stays. */
export function fillEvent(old: TourEvent, e: Partial<TourEvent>): TourEvent {
  const out = { ...old }
  for (const k of ['winner', 'runnerUp', 'score', 'hc', 't', 'avg'] as const) if (out[k] === undefined && e[k] !== undefined) (out as Record<string, unknown>)[k] = e[k]
  if (!out.nine?.length && e.nine?.length) out.nine = e.nine
  return out
}

/** A newer race (by its day, the same day replaces it too); an older one is ignored. */
export function setRace(t: Tour | undefined, code: SeriesCode, year: number, day: string, rows: readonly RaceRow[]): Tour {
  const had = t?.[code]
  if (had && (had.y > year || (had.y === year && had.ru && had.ru > day))) return t ?? {}
  const base: Series = had && had.y === year ? had : { y: year, ev: [] }
  return { ...(t ?? {}), [code]: { ...base, race: encodeRace(rows.slice(0, RACE_MAX[code])), ru: day } }
}

// ---------------------------------------------------------------- an event's bracket

/** Round 1's even matches of a European Tour draw are byes: never played. */
export const isBye = (b: Pick<Bracket, 'code' | 'size'>, m: number) => b.code === ET && m < b.size / 2 && m % 2 === 0
/** the always-empty slot after each seed */
export const isByeSlot = (b: Pick<Bracket, 'code'>, slot: number) => b.code === ET && slot % 4 === 1
/** a seed's slot: 4(k-1) for seed k */
export const isSeedSlot = (b: Pick<Bracket, 'code'>, slot: number) => b.code === ET && slot % 4 === 0
/** "match 5" of round 1 for the round-1 match number m (an odd one) */
export const etMatchNo = (m: number) => (m >> 1) + 1

/** The event a bracket is for, by its first day. */
export const eventOf = (t: Tour | undefined, b: Pick<Bracket, 'code' | 'start'>) => (isTourCode(b.code) ? (eventsOf(t?.[b.code]).find((e) => e.start === b.start) ?? null) : null)

/** The short line taken from a finished (or ended) bracket: the winner, the final, the top numbers. */
export function eventFromBracket(b: Bracket): Partial<TourEvent> {
  const out: Partial<TourEvent> = {}
  const final = matchCount(b.size) - 1
  if (finished(b)) {
    const [a, c] = playersOf(b, final)
    const w = b.res[final]
    const l = w === a ? c : a
    out.winner = b.names[w] || undefined
    if (l >= 0) out.runnerUp = b.names[l] || undefined
    const ch = statsOf(b, final).ch
    if (ch[0] !== null && ch[1] !== null) out.score = w === a ? [ch[0], ch[1]] : [ch[1], ch[0]]
  }
  let t = 0
  let any = false
  let hc: [number, string] | undefined
  let avg: [number, string] | undefined
  for (let m = 0; m < matchCount(b.size); m++) {
    if (b.res[m] < 0) continue
    const st = statsOf(b, m)
    const ps = playersOf(b, m)
    for (const side of [0, 1] as const) {
      const who = ps[side] >= 0 ? b.names[ps[side]] : ''
      if (st.t[side] !== null) {
        t += st.t[side]!
        any = true
      }
      if (who && st.hc[side] !== null && (!hc || st.hc[side]! > hc[0])) hc = [st.hc[side]!, who]
      if (who && st.avg[side] !== null && (!avg || st.avg[side]! > avg[0])) avg = [st.avg[side]!, who]
    }
  }
  if (any) out.t = t
  if (hc) out.hc = hc
  if (avg) out.avg = avg
  const nine = (b.nine ?? []).map(([p]) => b.names[p]).filter(Boolean)
  if (nine.length) out.nine = nine
  return out
}

/** The bracket's short line written into its season (only empty fields), so the bracket itself can go. */
export function foldBracket(t: Tour | undefined, b: Bracket): Tour | undefined {
  if (!isTourCode(b.code)) return t
  const e = eventOf(t, b)
  if (!e) return t
  const s = t![b.code]!
  return addEvents(t, b.code, s.y, [fillEvent(e, eventFromBracket(b))])
}

// ---------------------------------------------------------------- when the tabs show

export interface TourWindow {
  code: SeriesCode
  /** the events the tab covers: one European Tour event, or a PC pair on back-to-back days */
  events: TourEvent[]
  start: string
  end: string
  from: string
  until: string
}

/** Every tab window of the series' events; PCs on back-to-back days share one. */
export function tourWindows(t: Tour | undefined): TourWindow[] {
  const out: TourWindow[] = []
  for (const code of [ET, PC] as const) {
    const list = eventsOf(t?.[code]).sort((a, b) => a.start.localeCompare(b.start))
    for (const e of list) {
      const last = out.at(-1)
      if (code === PC && last?.code === PC && addDaysIso(last.end, 1) >= e.start) {
        last.events.push(e)
        last.end = e.end > last.end ? e.end : last.end
        last.until = addDaysIso(last.end, TOUR_AFTER)
        continue
      }
      out.push({ code, events: [e], start: e.start, end: e.end, from: addDaysIso(e.start, -TOUR_BEFORE[code]), until: addDaysIso(e.end, TOUR_AFTER) })
    }
  }
  return out
}

/** "Baltic Sea Open bracket" / "📊 PC 17" */
export function tourLabel(w: Pick<TourWindow, 'code' | 'events'>): string {
  return w.code === ET ? `${w.events[0].name} bracket` : `📊 PC ${w.events[0].n}`
}

/** Today's event of a PC pair (the one being played today, else the next, else the last). */
export function eventToday(events: readonly TourEvent[], today: string): TourEvent {
  return events.find((e) => e.start <= today && today <= e.end) ?? events.find((e) => e.start > today) ?? events[events.length - 1]
}

// ---------------------------------------------------------------- the year view

export interface Totals {
  t: number
  nine: string[]
  hc: [number, string] | null
  avg: [number, string] | null
  /** the most titles: the count and who (shared: every name) */
  titles: [number, string[]] | null
}

/** The season's totals from its short lines (and an open bracket's numbers, not folded yet). */
export function seasonTotals(events: readonly Partial<TourEvent>[]): Totals {
  let t = 0
  const nine: string[] = []
  let hc: [number, string] | null = null
  let avg: [number, string] | null = null
  const wins = new Map<string, number>()
  for (const e of events) {
    t += e.t ?? 0
    nine.push(...(e.nine ?? []))
    if (e.hc && (!hc || e.hc[0] > hc[0])) hc = e.hc
    if (e.avg && (!avg || e.avg[0] > avg[0])) avg = e.avg
    if (e.winner) wins.set(e.winner, (wins.get(e.winner) ?? 0) + 1)
  }
  const most = Math.max(0, ...wins.values())
  const titles: Totals['titles'] = most > 0 ? [most, [...wins].filter(([, n]) => n === most).map(([n]) => n)] : null
  return { t, nine, hc, avg, titles }
}

/** "ET 8 · Baltic Sea Open · Luke Humphries 8–6 Gerwyn Price · 🎯 170 · 180s: 41" */
export function eventLine(code: SeriesCode, e: TourEvent, short: (d: string) => string): string {
  const head = `${SERIES_SHORT[code]} ${e.n} · ${e.name}`
  if (!e.winner) return `${head} · ${short(e.start)}`
  const final = `${e.winner}${e.score ? ` ${e.score[0]}–${e.score[1]}` : ' beat'}${e.runnerUp ? ` ${e.runnerUp}` : ''}`
  return [head, final, e.hc && `🎯 ${e.hc[0]}`, e.t !== undefined && `180s: ${e.t}`].filter(Boolean).join(' · ')
}

