/**
 * A small iCal reader for her darts calendar (D-0118 §2). It reads only what darts needs: the day
 * (or days) of each event and its name, to tell darts days and tournaments apart. All-day and timed
 * events; a simple `RRULE` with `FREQ=DAILY|WEEKLY`, `INTERVAL`, `COUNT`, `UNTIL` and `BYDAY`
 * (anything else is read as its first date only); `EXDATE` days are left out.
 *
 * Pure and quiet: odd lines are skipped, nothing throws, nothing is logged.
 */

export interface CalendarEvent {
  /** yyyy-mm-dd, in her time zone */
  day: string
  /** the event's name (SUMMARY), only to spot a tournament; never shown, logged or saved */
  name: string
}

export const DEFAULT_TZ = 'Europe/Amsterdam'
const MAX_OCCURRENCES = 2000
const WEEKDAYS = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']

const pad = (n: number) => String(n).padStart(2, '0')
const toDay = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
const fromDay = (day: string) => new Date(`${day}T00:00:00Z`)
export const addDaysIso = (day: string, n: number) => toDay(new Date(fromDay(day).getTime() + n * 86_400_000))
const diffDays = (a: string, b: string) => Math.round((fromDay(b).getTime() - fromDay(a).getTime()) / 86_400_000)
/** Monday = 0 … Sunday = 6 */
const weekday = (day: string) => (fromDay(day).getUTCDay() + 6) % 7

/** Unfolds continuation lines (RFC 5545 §3.1). */
function unfold(text: string): string[] {
  return text.replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '').split(/\r?\n/)
}

interface Prop {
  params: Record<string, string>
  value: string
}

function parseLine(line: string): [string, Prop] | null {
  const colon = line.indexOf(':')
  if (colon < 1) return null
  const [name, ...rest] = line.slice(0, colon).split(';')
  const params: Record<string, string> = {}
  for (const p of rest) {
    const eq = p.indexOf('=')
    if (eq > 0) params[p.slice(0, eq).toUpperCase()] = p.slice(eq + 1)
  }
  return [name.toUpperCase(), { params, value: line.slice(colon + 1).trim() }]
}

/** The day of a DTSTART/DTEND/UNTIL/EXDATE value in her time zone, and whether it is all-day. */
export function dayOf(value: string, params: Record<string, string> = {}, tz = DEFAULT_TZ): { day: string; allDay: boolean } | null {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(value.trim())
  if (!m) return null
  const [, y, mo, d, h, mi, s, z] = m
  const day = `${y}-${mo}-${d}`
  if (Number.isNaN(fromDay(day).getTime())) return null
  if (h === undefined) return { day, allDay: true }
  if (!z) return { day, allDay: params.VALUE === 'DATE' }
  // a UTC time: the day it is where she lives
  const at = new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi, +(s ?? 0)))
  try {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(at)
    return { day: parts, allDay: false }
  } catch {
    return { day: toDay(at), allDay: false }
  }
}

interface Rule {
  freq: string
  interval: number
  count?: number
  until?: string
  byday?: number[]
}

function parseRule(value: string, tz: string): Rule | null {
  const r: Record<string, string> = {}
  for (const part of value.split(';')) {
    const eq = part.indexOf('=')
    if (eq > 0) r[part.slice(0, eq).toUpperCase()] = part.slice(eq + 1)
  }
  if (!r.FREQ) return null
  const interval = Math.max(1, Math.min(366, parseInt(r.INTERVAL ?? '1', 10) || 1))
  const count = r.COUNT ? Math.max(1, Math.min(MAX_OCCURRENCES, parseInt(r.COUNT, 10) || 1)) : undefined
  const until = r.UNTIL ? dayOf(r.UNTIL, {}, tz)?.day : undefined
  const byday = r.BYDAY
    ? r.BYDAY.split(',')
        .map((x) => WEEKDAYS.indexOf(x.trim().slice(-2).toUpperCase()))
        .filter((i) => i >= 0)
    : undefined
  return { freq: r.FREQ.toUpperCase(), interval, count, until, byday: byday?.length ? [...new Set(byday)].sort() : undefined }
}

/** The start days of an event's repeats, up to `to` (inclusive). */
function starts(first: string, rule: Rule | null, to: string): string[] {
  if (!rule || (rule.freq !== 'DAILY' && rule.freq !== 'WEEKLY')) return [first]
  const out: string[] = []
  const last = rule.until && rule.until < to ? rule.until : to
  const keep = (day: string) => {
    if (day < first || day > last) return false
    out.push(day)
    return rule.count === undefined || out.length < rule.count
  }
  if (rule.freq === 'DAILY') {
    for (let day = first; day <= last && out.length < MAX_OCCURRENCES; day = addDaysIso(day, rule.interval)) if (!keep(day)) break
    return out
  }
  const days = rule.byday ?? [weekday(first)]
  const monday = addDaysIso(first, -weekday(first))
  for (let week = monday; week <= last && out.length < MAX_OCCURRENCES; week = addDaysIso(week, 7 * rule.interval)) {
    for (const wd of days) {
      const day = addDaysIso(week, wd)
      if (day < first) continue
      if (day > last) return out
      if (!keep(day)) return out
    }
  }
  return out
}

/**
 * Every event day between `from` and `to` (yyyy-mm-dd, inclusive), oldest first. An all-day event
 * over several days gives each of its days; a timed event gives the day it starts.
 */
export function parseIcal(text: string, from: string, to: string, tz = DEFAULT_TZ): CalendarEvent[] {
  if (typeof text !== 'string' || !text.includes('BEGIN:VCALENDAR')) return []
  const out: CalendarEvent[] = []
  let ev: Record<string, Prop[]> | null = null
  for (const line of unfold(text)) {
    if (/^BEGIN:VEVENT$/i.test(line.trim())) {
      ev = {}
      continue
    }
    if (/^END:VEVENT$/i.test(line.trim())) {
      if (ev) addEvent(ev, from, to, tz, out)
      ev = null
      continue
    }
    if (!ev) continue
    const p = parseLine(line)
    if (p) (ev[p[0]] ??= []).push(p[1])
    if (out.length > MAX_OCCURRENCES * 4) break
  }
  return out.sort((a, b) => a.day.localeCompare(b.day))
}

function addEvent(ev: Record<string, Prop[]>, from: string, to: string, tz: string, out: CalendarEvent[]) {
  if (ev.STATUS?.[0]?.value.toUpperCase() === 'CANCELLED') return
  // a changed single repeat (RECURRENCE-ID) is read as its own day
  const start = ev.DTSTART?.[0]
  if (!start) return
  const s = dayOf(start.value, start.params, tz)
  if (!s) return
  const end = ev.DTEND?.[0] && dayOf(ev.DTEND[0].value, ev.DTEND[0].params, tz)
  // all-day DTEND is the day after; at most 60 days per event
  const length = s.allDay && end && end.day > s.day ? Math.min(60, diffDays(s.day, end.day)) : 1
  const name = (ev.SUMMARY?.[0]?.value ?? '').replace(/\\([,;\\])/g, '$1').replace(/\\n/gi, ' ').slice(0, 200)
  const rule = ev.RRULE?.[0] ? parseRule(ev.RRULE[0].value, tz) : null
  const ex = new Set<string>()
  for (const p of ev.EXDATE ?? []) for (const v of p.value.split(',')) {
    const d = dayOf(v, p.params, tz)
    if (d) ex.add(d.day)
  }
  for (const first of starts(s.day, rule, to)) {
    if (ex.has(first)) continue
    for (let i = 0; i < length; i++) {
      const day = addDaysIso(first, i)
      if (day >= from && day <= to) out.push({ day, name })
    }
  }
}
