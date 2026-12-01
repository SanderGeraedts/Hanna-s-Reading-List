import type { Book, BookFormat } from './library'
import { FORMAT_LABELS, formatsOf, timesRead } from './library'
import { authorKey, pubYear } from './bingo'
import { languageName } from './languages'
import { thicknessPages } from './listening'
import { cleanRating } from './ratings'
import { seriesGroups } from './series'
import { sleepReadIds } from './sleepSeries'
import { allFinishes } from './stats'
import { hasTrope, shelfTropes } from './tropes'
import { EXTRAS_ID, cleanExtras, extrasEmpty, extrasEntry } from './extras'
import type { Treat } from './extras'
import type { Darts } from './darts/store'
import type { Dog } from './dog/store'
import type { Holiday } from './holidayStore'
import type { MoreGoals } from './moreGoalsStore'

/**
 * Her own challenges: a name, a goal and a rule, for one year, e.g. "5 fantasy
 * books in 2027", "2000 pages from my pile" or "10 fantasy books by Sarah J.
 * Maas". Kept on the server with the shelf so every device shows them. Sleep
 * reads never count.
 *
 * D-0066: the goal has a unit (books, pages or hours), there are rules for the
 * author, the decade published, a 4+ rating and finishing a series, and two
 * rules can be combined with AND. Every new field is optional and left out when
 * it is the default, so a challenge saved before them is byte-for-byte what it
 * was, and `cleanChallenges` — which `src/server/shelf.ts` imports, and which is
 * not a code-owner path — keeps them all.
 */

export type RuleKind =
  | 'any'
  | 'pile'
  | 'genre'
  | 'trope'
  | 'author'
  | 'decade'
  | 'rating4'
  | 'language'
  | 'format'
  | 'series'
  | 'finishseries'

/** What a goal counts; `books` is the default and is never written. */
export type GoalUnit = 'books' | 'pages' | 'hours'

export interface OwnChallenge {
  id: string
  name: string
  /** how many books, pages or hours */
  target: number
  year: number
  rule: RuleKind
  /** the genre, trope, author, decade, language code, format or series key the rule is about */
  value?: string
  /** what the target counts; left out means 'books' (D-0066 §1) */
  unit?: 'pages' | 'hours'
  /** a second rule that must hold as well (AND) */
  and?: RuleKind
  /** the second rule's value, when it needs one */
  andValue?: string
  /**
   * A book a month (T-0126, D-0094): one book picked for each month of its year, like the
   * Monthly challenge. The rule is a hint (books that fit come first when picking), the target
   * is always 12, and a month counts once its book is finished that year.
   */
  kind?: 'monthly' | 'extras'
  /** the books picked, by month: "01" … "12" → book id */
  months?: Record<string, string>
  /**
   * Until she reaches the goal (T-0131, D-0099): not one year but from the day it was made
   * (`challengeStart`) on, across New Year, finished once the goal is reached. `year` is then
   * the year it started. Not for a book a month.
   */
  untilDone?: true
  /**
   * Only on the one extras entry (T-0139, D-0107), never on a challenge: a wishlist book every N
   * first reads, the moment that was turned on, and her own treats. See `extras.ts`.
   */
  treatEvery?: number
  treatsFrom?: number
  treats?: Treat[]
  /** only on the extras entry: reading days of books she removed (T-0143, D-0110) */
  keptDays?: Record<string, string>
  /** only on the extras entry: her darts settings (T-0150, D-0117) */
  darts?: Darts
  /** only on the extras entry: her dog (T-0154, D-0120) */
  dog?: Dog
  /** only on the extras entry: her music practice ticks (T-0156, D-0125) */
  practice?: Record<string, string>
  /** only on the extras entry: days repaired with a skip day (Skip days, 30 Nov 2026) */
  repaired?: Record<string, string>
  /** only on the extras entry: holiday mode (30 Nov 2026) */
  holiday?: Holiday
  /** only on the extras entry: more goals (1 Dec 2026) */
  goals?: MoreGoals
}

export const RULE_LABELS: Record<RuleKind, string> = {
  any: 'Any book',
  pile: 'From my pile',
  genre: 'A genre',
  trope: 'A trope',
  author: 'By author',
  decade: 'From a decade',
  rating4: 'Rated 4+',
  language: 'A language',
  format: 'A format',
  series: 'A series',
  finishseries: 'Finish a series',
}

/** The order the rule list is shown in. */
export const RULES: readonly RuleKind[] = [
  'any',
  'pile',
  'genre',
  'trope',
  'author',
  'decade',
  'rating4',
  'language',
  'format',
  'series',
  'finishseries',
]

/** Rules that need no value of their own. */
const NO_VALUE: readonly RuleKind[] = ['any', 'pile', 'rating4']

/** rules that need a value picked */
export const needsValue = (rule: RuleKind) => !NO_VALUE.includes(rule)

/** The rules that may be the second half of an AND (D-0066 §3). */
export const andRules = (first: RuleKind): RuleKind[] =>
  RULES.filter((r) => r !== 'any' && r !== 'finishseries' && r !== first)

/** Whether a rule can have a second rule at all. */
export const canCombine = (rule: RuleKind) => rule !== 'any' && rule !== 'finishseries'

export const UNIT_LABELS: Record<GoalUnit, string> = { books: 'Books', pages: 'Pages', hours: 'Hours' }
export const UNITS: readonly GoalUnit[] = ['books', 'pages', 'hours']

export const MAX_CHALLENGES = 50
/**
 * At most this many monthly challenges: each keeps twelve book ids, and all her challenges are
 * saved together in one field on the server with a size limit (20 kB), so a save is never refused.
 */
export const MAX_MONTHLY = 10
/** the most books a challenge can ask for */
export const MAX_TARGET = 500
/** the most pages or hours a challenge can ask for (D-0066 §4) */
export const MAX_TARGET_BIG = 100_000
const MAX_NAME = 60

export const maxTarget = (unit: GoalUnit) => (unit === 'books' ? MAX_TARGET : MAX_TARGET_BIG)
export const unitOf = (c: Pick<OwnChallenge, 'unit'>): GoalUnit => c.unit ?? 'books'

/** A saved list made safe: bad entries dropped, names trimmed, at most MAX_CHALLENGES. */
export function cleanChallenges(raw: unknown): OwnChallenge[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  const out: OwnChallenge[] = []
  for (const c of raw) {
    if (!c || typeof c !== 'object') continue
    // the extras entry (D-0107): one, kept wherever it sits, with only the keys it knows
    if ((c as Record<string, unknown>).kind === 'extras') {
      const r = c as Record<string, unknown>
      if (r.id !== EXTRAS_ID || seen.has(EXTRAS_ID)) continue
      const y = r.year
      const year = Number.isInteger(y) && (y as number) >= 1900 && (y as number) <= 3000 ? (y as number) : new Date().getFullYear()
      const x = cleanExtras(r, year)
      if (extrasEmpty(x)) continue
      seen.add(EXTRAS_ID)
      out.push(extrasEntry(x, year))
      if (out.length >= MAX_CHALLENGES) break
      continue
    }
    const { id, name, target, year, rule, value, unit, and, andValue, kind, months } = c as Record<string, unknown>
    const monthly = kind === 'monthly'
    const untilDone = !monthly && (c as Record<string, unknown>).untilDone === true
    if (monthly && out.filter((x) => x.kind === 'monthly').length >= MAX_MONTHLY) continue
    if (typeof id !== 'string' || !/^[\w-]{1,40}$/.test(id) || seen.has(id)) continue
    if (typeof name !== 'string' || !name.trim()) continue
    if (!RULES.includes(rule as RuleKind)) continue
    if (needsValue(rule as RuleKind) && (typeof value !== 'string' || !value)) continue
    // the unit decides what a target may be, so it is read first
    const goalUnit: GoalUnit = unit === 'pages' || unit === 'hours' ? unit : 'books'
    if (!monthly && (!Number.isInteger(target) || (target as number) < 1 || (target as number) > maxTarget(goalUnit))) continue
    if (!Number.isInteger(year) || (year as number) < 1900 || (year as number) > 3000) continue
    const first = rule as RuleKind
    const firstValue = needsValue(first) ? (value as string).slice(0, 100) : undefined
    // the second rule: dropped on its own, the challenge stays (D-0066 §3)
    let second: RuleKind | undefined
    let secondValue: string | undefined
    if (
      typeof and === 'string' &&
      RULES.includes(and as RuleKind) &&
      canCombine(first) &&
      andRules(first).includes(and as RuleKind)
    ) {
      const kind = and as RuleKind
      if (!needsValue(kind)) second = kind
      else if (typeof andValue === 'string' && andValue) {
        second = kind
        secondValue = andValue.slice(0, 100)
      }
    }
    seen.add(id)
    out.push({
      id,
      name: name.trim().slice(0, MAX_NAME),
      target: monthly ? 12 : (target as number),
      year: year as number,
      rule: first,
      ...(firstValue !== undefined && { value: firstValue }),
      ...(goalUnit !== 'books' && !monthly && { unit: goalUnit }),
      ...(monthly && { kind: 'monthly' as const, months: cleanMonths(months) }),
      ...(untilDone && { untilDone: true as const }),
      ...(second && { and: second }),
      ...(secondValue !== undefined && { andValue: secondValue }),
    })
    if (out.length >= MAX_CHALLENGES) break
  }
  return out
}

/** What the Pile challenge button fills in (T-0014): she can change anything before saving. */
/** A monthly challenge's picks made safe: months 01–12, each a book id of a sensible length. */
function cleanMonths(raw: unknown): Record<string, string> {
  const out: Record<string, string> = {}
  if (!raw || typeof raw !== 'object') return out
  for (const [m, id] of Object.entries(raw as Record<string, unknown>))
    if (/^(0[1-9]|1[0-2])$/.test(m) && typeof id === 'string' && id.length > 0 && id.length <= 80) out[m] = id
  return out
}

export const isMonthly = (c: Pick<OwnChallenge, 'kind'>) => c.kind === 'monthly'

/** yyyy-mm-dd of a moment, local time. */
const localDayOf = (t: number) => {
  const d = new Date(t)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/**
 * The year an until-the-goal challenge was finished in: the year of the finish that reached the
 * goal, or none while it runs (T-0131). Only for a books count; pages and hours count on.
 */
export function doneYear(c: OwnChallenge, books: Book[]): number | undefined {
  if (!c.untilDone) return undefined
  const counted = challengeBooks(c, books)
  if (challengeDone(c, counted) < c.target) return undefined
  // the finishes in order: the one that made the goal
  const days = counted
    .map((b) => (b.finished ?? []).filter((d) => d >= localDayOf(challengeStart(c))).sort()[0])
    .filter(Boolean)
    .sort()
  const reached = days[Math.min(days.length, c.target) - 1]
  return reached ? Number(reached.slice(0, 4)) : undefined
}

/** Whether a challenge shows in a year: its own year, or every year an until-the-goal one runs. */
export function showsIn(c: OwnChallenge, year: number, books: Book[], thisYear: number): boolean {
  if (!c.untilDone) return c.year === year
  const end = doneYear(c, books) ?? Math.max(thisYear, c.year)
  return year >= c.year && year <= end
}

/** The Pile challenge button: 12 books from her pile, until she reaches them (T-0131, D-0099). */
export const PILE_CHALLENGE: Omit<OwnChallenge, 'id' | 'year'> = { name: 'Pile challenge', target: 12, rule: 'pile', untilDone: true }

export const newChallengeId = () => `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

/**
 * When a challenge was made: its id starts with the moment (`newChallengeId`). An id that
 * doesn't (a challenge from before ids carried it) reads as 1 January of its year, the old rule.
 */
export function challengeStart(c: Pick<OwnChallenge, 'id' | 'year'>): number {
  const m = /^c([0-9a-z]+)[0-9a-z]{4}$/.exec(c.id)
  const t = m ? parseInt(m[1], 36) : NaN
  // a sensible moment only: after 2020 and not in the future
  if (Number.isFinite(t) && t > Date.UTC(2020, 0, 1) && t <= Date.now() + 86_400_000) return t
  return new Date(c.year, 0, 1).getTime()
}

/** The decade a book was published in (1990 for 1990…1999), or undefined. */
export const decadeOf = (b: Book): number | undefined => {
  const y = pubYear(b)
  return y === undefined ? undefined : Math.floor(y / 10) * 10
}

/** Whether a book fits one rule (sleep reads aside). */
function fitsRule(rule: RuleKind, value: string | undefined, book: Book, series: ReturnType<typeof seriesGroups>, pileFrom: number) {
  switch (rule) {
    case 'any':
      return true
    case 'pile':
      // on her shelf before the challenge was made (T-0130, D-0098), not before 1 January
      return book.addedAt < pileFrom
    case 'genre':
      return !!book.genres?.includes(value!)
    case 'trope':
      return hasTrope(book, value!)
    case 'author':
      return authorKey(book.authors[0] ?? '') !== '' && authorKey(book.authors[0] ?? '') === authorKey(value ?? '')
    case 'decade':
      return decadeOf(book) === Number(value)
    case 'rating4':
      return (cleanRating(book.rating) ?? 0) >= 4
    case 'language':
      return book.language === value
    case 'format':
      return formatsOf(book).includes(value as BookFormat)
    case 'series':
    case 'finishseries':
      return series.get(book.id)?.key === value
  }
}

/** Whether a book fits the challenge: its rule, and the second rule too when it has one. */
export function fits(c: OwnChallenge, book: Book, series: ReturnType<typeof seriesGroups>) {
  const pileFrom = challengeStart(c)
  if (!fitsRule(c.rule, c.value, book, series, pileFrom)) return false
  return !c.and || fitsRule(c.and, c.andValue, book, series, pileFrom)
}

/**
 * The books that count for a challenge: finished in its year, fitting the rule,
 * not a sleep read. Latest first. A `finishseries` challenge is the one
 * exception: she is finishing a series, so every book of it she has ever read
 * counts (D-0065 §4).
 */
export function challengeBooks(c: OwnChallenge, books: Book[]): Book[] {
  const sleep = sleepReadIds(books)
  // a book a month: the picked books finished that year, one per month (T-0126)
  if (c.kind === 'monthly') {
    const byId = new Map(books.map((b) => [b.id, b]))
    const out: Book[] = []
    for (const id of Object.values(c.months ?? {})) {
      const b = byId.get(id)
      if (b && !sleep.has(b.id) && (b.finished ?? []).some((d) => d >= `${c.year}-01-01`)) out.push(b)
    }
    return out
  }
  const series = seriesGroups(books)
  if (c.rule === 'finishseries')
    return books.filter((b) => !sleep.has(b.id) && timesRead(b) > 0 && fits(c, b, series))
  const last = new Map<string, string>()
  // until the goal is reached: every finish from the day it was made, whatever the year (T-0131)
  const from = c.untilDone ? localDayOf(challengeStart(c)) : null
  for (const f of allFinishes(books)) {
    const day = f.day
    if (!day) continue
    const inTime = from ? day >= from : day.startsWith(`${c.year}-`)
    if (!inTime || sleep.has(f.book.id) || !fits(c, f.book, series)) continue
    if ((last.get(f.book.id) ?? '') < day) last.set(f.book.id, day)
  }
  return books.filter((b) => last.has(b.id)).sort((a, b) => last.get(b.id)!.localeCompare(last.get(a.id)!))
}

/**
 * How far along a challenge is, in its unit: books counted, pages added up
 * (a book she only listens to brings its minutes, D-0008) or listening hours.
 */
export function challengeDone(c: OwnChallenge, counted: Book[], books?: readonly Book[]): number {
  const unit = unitOf(c)
  // with the whole shelf: pages and hours count as she reads or listens, not only once a book is
  // finished (Hanna, 30 November: "I listened to my pile today and yesterday")
  if (books && (unit === 'pages' || unit === 'hours') && c.kind !== 'monthly' && c.rule !== 'finishseries') {
    const amount = soFar(c, books, unit)
    return unit === 'hours' ? Math.floor(amount / 60) : Math.round(amount)
  }
  switch (unit) {
    case 'pages':
      return counted.reduce((n, b) => n + (thicknessPages(b) ?? 0), 0)
    case 'hours':
      return Math.floor(counted.reduce((n, b) => n + (b.minutes && b.minutes > 0 ? b.minutes : 0), 0) / 60)
    default:
      return counted.length
  }
}

/**
 * Pages (or minutes, for hours) read in the books that fit, in the challenge's time: each book's
 * reading-log days in that time, or the whole book when it was finished then without log days.
 * Sleep reads aside, as everywhere in the challenges.
 */
function soFar(c: OwnChallenge, books: readonly Book[], unit: 'pages' | 'hours'): number {
  const sleep = sleepReadIds(books as Book[])
  const series = seriesGroups(books as Book[])
  const from = c.untilDone ? localDayOf(challengeStart(c)) : `${c.year}-01-01`
  const to = c.untilDone ? '9999-12-31' : `${c.year}-12-31`
  let total = 0
  for (const b of books) {
    if (sleep.has(b.id) || b.wish || !fits(c, b, series)) continue
    const length = unit === 'hours' ? (b.minutes && b.minutes > 0 ? b.minutes : 0) : (thicknessPages(b) ?? 0)
    if (!length) continue
    let share = 0
    for (const [day, amount] of Object.entries(b.readingLog ?? {})) if (day >= from && day <= to && amount > 0) share += amount
    const finishedThen = (b.finished ?? []).some((d) => d >= from && d <= to)
    if (finishedThen && share === 0) share = 1
    // a re-read in the same time can bring a book more than once
    total += share * length
  }
  return total
}

/** The values to pick from for a rule, from the books on her shelf. */
export function ruleOptions(rule: RuleKind, books: Book[]): Array<{ value: string; label: string }> {
  const count = (values: string[]) => {
    const n = new Map<string, number>()
    for (const v of values) n.set(v, (n.get(v) ?? 0) + 1)
    return [...n.keys()]
  }
  switch (rule) {
    case 'genre':
      return count(books.flatMap((b) => b.genres ?? []))
        .sort((a, b) => a.localeCompare(b))
        .map((g) => ({ value: g, label: g }))
    case 'trope':
      return shelfTropes(books)
        .sort((a, b) => a.localeCompare(b))
        .map((t) => ({ value: t, label: t }))
    case 'author': {
      // one entry per folded author, in the spelling most of her books use; on a tie
      // the spelling it first got on the shelf wins, as a trope's does (D-0042 §4)
      const spellings = new Map<string, Map<string, { n: number; first: number }>>()
      let order = 0
      for (const b of books) {
        const name = b.authors[0]?.trim()
        if (!name) continue
        const key = authorKey(name)
        const seen = spellings.get(key) ?? new Map<string, { n: number; first: number }>()
        const have = seen.get(name)
        seen.set(name, { n: (have?.n ?? 0) + 1, first: have?.first ?? order++ })
        spellings.set(key, seen)
      }
      return [...spellings.values()]
        .map((seen) => [...seen].sort((a, b) => b[1].n - a[1].n || a[1].first - b[1].first)[0][0])
        .sort((a, b) => a.localeCompare(b))
        .map((a) => ({ value: a, label: a }))
    }
    case 'decade': {
      const decades = [...new Set(books.map(decadeOf).filter((d): d is number => d !== undefined))]
      return decades.sort((a, b) => b - a).map((d) => ({ value: String(d), label: `${d}s` }))
    }
    case 'language':
      return count(books.flatMap((b) => (b.language ? [b.language] : [])))
        .map((l) => ({ value: l, label: languageName(l) }))
        .sort((a, b) => a.label.localeCompare(b.label))
    case 'format':
      return (Object.keys(FORMAT_LABELS) as BookFormat[]).map((f) => ({ value: f, label: FORMAT_LABELS[f] }))
    case 'series':
    case 'finishseries': {
      const groups = new Map<string, string>()
      for (const g of seriesGroups(books).values()) if (g.key) groups.set(g.key, g.name)
      return [...groups].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label))
    }
    default:
      return []
  }
}

const labelFor = (rule: RuleKind, value: string | undefined, books: Book[]) =>
  ruleOptions(rule, books).find((o) => o.value === value)?.label ?? value ?? ''

/**
 * The phrase for one rule, in two halves: what comes before "books" and what
 * comes after, so two rules fold into one sentence ("Fantasy books by Sarah J.
 * Maas"). A rule that fits neither half gets `whole`.
 */
function rulePhrase(rule: RuleKind, value: string | undefined, year: number, books: Book[], pileFrom = new Date(year, 0, 1).getTime()) {
  const label = labelFor(rule, value, books)
  switch (rule) {
    case 'any':
      return { whole: 'Any book you finish' }
    case 'pile':
      return { whole: `Books on your shelf before ${new Date(pileFrom).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}` }
    case 'genre':
    case 'trope':
      return { before: label }
    case 'format':
      // "Audiobook books" reads oddly, so a format is a whole phrase of its own
      return { whole: `${label} books` }
    case 'author':
      return { after: `by ${label}` }
    case 'decade':
      // the shelf may no longer hold a book from that decade: "1990" is then the label
      return { after: `from the ${/^\d+$/.test(label) ? `${label}s` : label}` }
    case 'rating4':
      return { after: 'you rated 4+' }
    case 'language':
      return { after: `in ${label}` }
    case 'series':
      return { after: `from ${label}` }
    case 'finishseries':
      return { whole: `Every book of ${label}` }
  }
}

type Phrase = { whole?: string; before?: string; after?: string }

/** One phrase around the word "books": "Fantasy books", "Books by Sarah J. Maas". */
const onePhrase = (p: Phrase): string =>
  p.whole ?? `${p.before ? `${p.before} books` : 'Books'}${p.after ? ` ${p.after}` : ''}`

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)

/** A short line saying what counts, e.g. "Fantasy books by Sarah J. Maas". */
export function ruleText(c: OwnChallenge, books: Book[]): string {
  const a = rulePhrase(c.rule, c.value, c.year, books, challengeStart(c)) as Phrase
  if (!c.and) return onePhrase(a)
  const b = rulePhrase(c.and, c.andValue, c.year, books, challengeStart(c)) as Phrase
  // both halves fit around one "books": "Fantasy books by Sarah J. Maas"
  if (!a.whole && !b.whole && !(a.before && b.before) && !(a.after && b.after))
    return onePhrase({ before: a.before ?? b.before, after: a.after ?? b.after })
  return `${onePhrase(a)} · and ${lowerFirst(onePhrase(b))}`
}

const asNumber = (x: number) => x.toLocaleString('en')

/**
 * The count line in two halves, so the card can draw the big number and the
 * rest quietly beside it: `3` + `of 5`, `1,250` + `of 2,000 pages`.
 */
export function doneParts(c: OwnChallenge, done: number): { done: string; rest: string } {
  const unit = unitOf(c)
  // a book a month counts months (T-0126)
  if (c.kind === 'monthly') return { done: asNumber(done), rest: `of 12 months` }
  return { done: asNumber(done), rest: `of ${asNumber(c.target)}${unit === 'books' ? '' : ` ${unit}`}` }
}

/** "3 of 5", "1,250 of 2,000 pages", "9 of 20 hours". */
export function doneText(c: OwnChallenge, done: number): string {
  const parts = doneParts(c, done)
  return `${parts.done} ${parts.rest}`
}
