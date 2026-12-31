import type { SlowBooks } from './slowBooksStore'
import type { Book, BookFormat } from './library'
import { FORMAT_LABELS, formatsOf, timesRead } from './library'
import { authorKey, pubYear } from './bingo'
import { languageName } from './languages'
import { listenOnly, pagesFromMinutes, thicknessPages } from './listening'
import { colourName } from './colourName'
import { cleanRating } from './ratings'
import { seriesGroups } from './series'
import { sleepReadIds } from './sleepSeries'
import { allFinishes } from './stats'
import { hasTrope, shelfTropes } from './tropes'
import { placesOf } from './places'
import { MAP_COUNTRY_SET } from './mapCountries'
import { pileStateAt, somedayStartDay } from './someday'
import { EXTRAS_ID, cleanExtras, extrasEmpty, extrasEntry } from './extras'
import type { Treat } from './extras'
import type { Darts } from './darts/store'
import type { Dog } from './dog/store'
import type { Holiday } from './holidayStore'
import type { MoreGoals } from './moreGoalsStore'
import type { Awards } from './awardsStore'
import type { CheckoutRecord } from './darts/checkoutStore'
import type { SintRecord } from './sintStore'
import type { Concert } from './concerts'
import type { Arrangement } from './arrangeStore'
import type { Podcast } from './podcasts/store'
import type { Treehouse } from './podcasts/treehouse'
import type { Listening } from './podcasts/listening'
import type { Veg } from './veg/store'
import type { Tree } from './tree/store'
import type { SdMonth } from './somedayMonth/store'
import type { VillageRecord } from './villageStore'
import type { Garden } from './walledGarden'
import type { Bind } from './bookbinding'
import type { Post } from './bookPost/store'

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
  // ready-made ideas (Hanna, 29 November 2026): the cover's colour, shorter or longer than N pages
  | 'colour'
  | 'short'
  | 'long'
  // challenge ideas v2 (Hanna, 2 Dec 2026): only things the app can check by itself
  | 'newauthor'
  | 'newcountry'
  | 'someday'
  | 'quick'
  | 'before'
  | 'titleword'
  | 'spooky'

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
   * Comes back every year (Hanna, 29 November 2026): from `year` on, the same challenge shows in
   * every year with a fresh count, as if made for that year. Not for a book a month or until the goal.
   */
  repeat?: true
  /**
   * Only in one month of the year (Hanna, 2 Dec 2026): "01" … "12". Only finishes (and reading)
   * in that month count, e.g. "a winter word in December". Not for a book a month or until the goal.
   */
  month?: string
  /** the picture on the badge she earns by finishing it (Hanna, 2 Dec 2026), one of BADGE_PICTURES */
  badge?: string
  /** that badge's colour, one of BADGE_COLOURS' keys */
  colour?: string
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
  /** only on the extras entry: her year awards (2 Dec 2026) */
  awards?: Awards
  /** only on the extras entry: the checkout puzzle's record (3 Dec 2026) */
  checkout?: CheckoutRecord
  /** only on the extras entry: her Sinterklaas weeks (5 Dec 2026) */
  sint?: SintRecord
  /** only on the extras entry: her real concerts (5 Dec 2026) */
  concerts?: Concert[]
  /** only on the extras entry: her own arrangement of the shelf treasures (5 Dec 2026) */
  arrange?: Arrangement
  /** only on the extras entry: her podcasts (5 Dec 2026) */
  podcasts?: Podcast[]
  /** only on the extras entry: her podcast treehouse (5 Dec 2026) */
  treehouse?: Treehouse
  /** only on the extras entry: her podcast minutes per day, for darts (5 Dec 2026) */
  listen?: Listening
  /** only on the extras entry: her villagers' suggestions (5 Dec 2026) */
  village?: VillageRecord
  /** only on the extras entry: her walled garden (Games, 5 Dec 2026) */
  garden?: Garden
  /** only on the extras entry: her packed months (Games, 5 Dec 2026) */
  pack?: string[]
  /** only on the extras entry: Got it on the full-attic line (Packing, 5 Dec 2026) */
  attic?: 1
  /** only on the extras entry: her bindery (Bookbinding, T-0167) */
  bind?: Bind
  /** only on the extras entry: her Book post (Games, 5 Dec 2026, T-0168) */
  post?: Post
  /** only on the extras entry: her Veg patch (T-0189, 10 Dec 2026) */
  veg?: Veg
  /** only on the extras entry: her Choice tree picks (T-0190, 10 Dec 2026) */
  tree?: Tree
  /** only on the extras entry: her Someday book of the month (T-0198, 11 Dec 2026) */
  sdMonth?: SdMonth
  /** only on the extras entry: her seat in the orchestra (T-0281, D-0150) */
  seat?: string
  /** only on the extras entry: the switches of Slow books (T-0294) */
  slow?: SlowBooks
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
  colour: 'Cover colour',
  short: 'Shorter than',
  long: 'Longer than',
  newauthor: 'An author new to me',
  newcountry: 'Set in a new country',
  someday: 'From my Someday shelf',
  quick: 'Read quickly',
  before: 'Published before',
  titleword: 'A word in the title',
  spooky: 'Spooky',
}

/**
 * The rules offered in the form, in the order the list shows them. Cover colour is no longer
 * offered (Hanna, 2 Dec 2026), but a challenge she already made with it keeps working: see
 * ALL_RULES.
 */
export const RULES: readonly RuleKind[] = [
  'any',
  'pile',
  'someday',
  'genre',
  'trope',
  'spooky',
  'author',
  'newauthor',
  'newcountry',
  'decade',
  'before',
  'rating4',
  'language',
  'format',
  'short',
  'long',
  'quick',
  'titleword',
  'series',
  'finishseries',
]

/** Every rule a saved challenge may have: the offered ones and the retired cover colour. */
export const ALL_RULES: readonly RuleKind[] = [...RULES, 'colour']

/** The months a challenge can be kept to: "01" … "12" with their names. */
export const MONTHS: ReadonlyArray<{ value: string; label: string }> = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
].map((label, i) => ({ value: String(i + 1).padStart(2, '0'), label }))
const monthName = (m: string | undefined) => MONTHS.find((x) => x.value === m)?.label

/** The cover colours a challenge can ask for, as `colourName` says them without "dark" or "light". */
export const COVER_COLOURS = ['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'pink', 'brown', 'black', 'white', 'grey', 'cream'] as const
const SHORT_PAGES = ['100', '150', '200', '250', '300']
const LONG_PAGES = ['400', '500', '600', '800']
const QUICK_DAYS = ['2', '3', '5', '7']
const BEFORE_YEARS = ['1900', '1950', '1980', '2000']

/**
 * Words in a title for the "a word in the title" rule (Hanna, 2 Dec 2026), by theme. Matched as
 * whole words (or with a plural or -y on the end: "Snowy", "Hearts"), in any case.
 */
export const TITLE_WORDS: Record<string, { label: string; words: readonly string[] }> = {
  winter: {
    label: 'A winter word (snow, frost, Christmas…)',
    words: ['winter', 'snow', 'snowflake', 'frost', 'frozen', 'ice', 'icy', 'christmas', 'xmas', 'december', 'cold', 'yule', 'sleigh', 'mistletoe', 'holly', 'blizzard', 'polar', 'reindeer', 'noel'],
  },
  summer: {
    label: 'A summer word (summer, sun, beach…)',
    words: ['summer', 'sun', 'sunny', 'sunshine', 'beach', 'island', 'sea', 'ocean', 'holiday', 'vacation', 'july', 'august', 'shore', 'sand', 'wave', 'lemon', 'heat'],
  },
  spooky: {
    label: 'A spooky word (ghost, witch, night…)',
    words: ['ghost', 'haunted', 'haunting', 'witch', 'vampire', 'night', 'dark', 'darkness', 'shadow', 'bone', 'grave', 'halloween', 'october', 'moon', 'raven', 'crow', 'curse', 'cursed', 'blood'],
  },
  love: {
    label: 'A love word (love, heart, kiss…)',
    words: ['love', 'lover', 'heart', 'kiss', 'valentine', 'wedding', 'bride', 'romance', 'darling', 'sweetheart'],
  },
}

/** Whether a title has one of a theme's words, as a whole word. */
export function titleHas(title: string, theme: string): boolean {
  const words = TITLE_WORDS[theme]?.words
  if (!words) return false
  const inTitle = title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .split(/[^a-z]+/)
    .filter(Boolean)
  return inTitle.some((w) => words.includes(w) || words.includes(w.replace(/(es|s|y)$/, '')))
}

/** Spooky: the Horror genre, or a ghostly, gothic, witchy or haunted trope (Hanna, 2 Dec 2026). */
const SPOOKY_TROPE = /ghost|gothic|haunt|witch|vampire|paranormal|horror|spooky|halloween|creepy|supernatural/i
export const isSpooky = (b: Book) => !!b.genres?.includes('Horror') || (b.tropes ?? []).some((t) => SPOOKY_TROPE.test(t))

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/
const dayNumber = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 86_400_000

/** A book's first finish day: '' for a book read before days were noted, undefined if never read. */
function firstFinish(b: Book): string | undefined {
  const days = (b.finished ?? []).filter((d) => DAY_RE.test(d)).sort()
  if (days.length) return days[0]
  return timesRead(b) > 0 ? '' : undefined
}

const countriesOf = (b: Book): string[] => (b.places ? placesOf(b.places, MAP_COUNTRY_SET).countries : [])

/**
 * Who and where she had read before, for "an author new to me" and "set in a new country": per
 * author (and per map country) the book she finished first, by day then id. Worked out once per shelf.
 */
interface History {
  firstByAuthor: Map<string, string>
  firstByCountry: Map<string, string>
}
const histories = new WeakMap<readonly Book[], History>()
function historyOf(books: readonly Book[]): History {
  const have = histories.get(books)
  if (have) return have
  const read = books
    .map((b) => ({ b, day: firstFinish(b) }))
    .filter((x): x is { b: Book; day: string } => x.day !== undefined)
    .sort((x, y) => x.day.localeCompare(y.day) || x.b.id.localeCompare(y.b.id))
  const firstByAuthor = new Map<string, string>()
  const firstByCountry = new Map<string, string>()
  for (const { b } of read) {
    const key = authorKey(b.authors[0] ?? '')
    if (key && !firstByAuthor.has(key)) firstByAuthor.set(key, b.id)
    for (const c of countriesOf(b)) if (!firstByCountry.has(c)) firstByCountry.set(c, b.id)
  }
  const h = { firstByAuthor, firstByCountry }
  histories.set(books, h)
  return h
}

/** Whether a finish came less than `days` days after the start it belongs to (the last one before it). */
function quickFinish(b: Book, finish: string, days: number): boolean {
  const start = (b.started ?? []).filter((d) => DAY_RE.test(d) && d <= finish).sort().at(-1)
  return !!start && dayNumber(finish) - dayNumber(start) < days
}

/** A cover's colour in one plain word: "blue" for dark blue, light blue and blue. */
export const coverColour = (b: Pick<Book, 'color'>): string =>
  /^#[0-9a-f]{6}$/i.test(b.color ?? '') ? colourName(b.color).toLowerCase().replace(/^(dark|light) /, '') : ''

/** A book's length in pages; listening counts by the app's estimate (1.75 min a page). */
export function bookPages(b: Book): number | undefined {
  const pages = b.pages && b.pages > 0 ? b.pages : undefined
  const listened = b.minutes && b.minutes > 0 ? pagesFromMinutes(b.minutes) : undefined
  return listenOnly(b) ? (listened ?? pages) : (pages ?? listened)
}

/**
 * Ready-made ideas to start from (Hanna, 29 November 2026; v2 on 2 December 2026): picking one
 * fills in the form, and she can change anything before saving. Only things the app can check by
 * itself, in her four groups. `thisMonth` ideas are kept to the month she picks them in.
 */
export interface ChallengeIdea {
  icon: string
  label: string
  preset: Omit<OwnChallenge, 'id' | 'year'>
  /** keep it to the month it is picked in ("3 books from my pile in one month") */
  thisMonth?: true
}
export const IDEA_GROUPS: ReadonlyArray<{ label: string; ideas: readonly ChallengeIdea[] }> = [
  {
    label: 'About the book',
    ideas: [
      { icon: '✍️', label: 'Books by authors new to me', preset: { name: 'New authors', target: 5, rule: 'newauthor' } },
      { icon: '🕰️', label: 'Books published before 1950', preset: { name: 'Golden oldies', target: 3, rule: 'before', value: '1950' } },
      { icon: '🗺️', label: 'Books set in a country new to me', preset: { name: 'New countries', target: 5, rule: 'newcountry' } },
      { icon: '📏', label: 'Under 200 pages', preset: { name: 'Short and sweet', target: 5, rule: 'short', value: '200' } },
      { icon: '🧱', label: 'Chunky books over 500 pages', preset: { name: 'Chunky books', target: 3, rule: 'long', value: '500' } },
    ],
  },
  {
    label: 'About my pile',
    ideas: [
      { icon: '☁️', label: 'Books from my Someday shelf', preset: { name: 'Someday is today', target: 3, rule: 'someday' } },
      { icon: '📚', label: '3 books from my pile in one month', preset: { name: 'Pile month', target: 3, rule: 'pile' }, thisMonth: true },
      { icon: '📚', label: 'From my pile, all year', preset: { name: 'Pile down', target: 10, rule: 'pile' } },
      { icon: '🔗', label: 'Finish a series I started', preset: { name: 'Series finisher', target: 3, rule: 'finishseries' } },
    ],
  },
  {
    label: 'About how I read',
    ideas: [
      { icon: '⚡', label: 'A book read in under 3 days', preset: { name: 'Speedy read', target: 1, rule: 'quick', value: '3' } },
      { icon: '🎧', label: 'Listen to 10 hours in one month', preset: { name: 'Ten hours', target: 10, unit: 'hours', rule: 'any' }, thisMonth: true },
      { icon: '⏱️', label: '50 hours of listening', preset: { name: 'Fifty hours', target: 50, unit: 'hours', rule: 'any' } },
      { icon: '📖', label: '5,000 pages', preset: { name: 'Page turner', target: 5000, unit: 'pages', rule: 'any' } },
      { icon: '⭐', label: 'Books I rate 4+', preset: { name: 'Favourites', target: 10, rule: 'rating4' } },
    ],
  },
  {
    label: 'Fun & seasonal',
    ideas: [
      { icon: '❄️', label: 'A winter word in the title, in December', preset: { name: 'Winter words', target: 1, rule: 'titleword', value: 'winter', month: '12', repeat: true } },
      { icon: '👻', label: 'A spooky book in October', preset: { name: 'Spooky season', target: 1, rule: 'spooky', month: '10', repeat: true } },
      { icon: '🏖️', label: 'A summer word in the title, in July', preset: { name: 'Summer read', target: 1, rule: 'titleword', value: 'summer', month: '07', repeat: true } },
      { icon: '💌', label: 'A love word in the title, in February', preset: { name: 'Love letters', target: 1, rule: 'titleword', value: 'love', month: '02', repeat: true } },
    ],
  },
]
/** Every idea in one list, in the order the groups show them. */
export const CHALLENGE_IDEAS: readonly ChallengeIdea[] = IDEA_GROUPS.flatMap((g) => g.ideas)

/** What an idea fills in: a `thisMonth` idea gets the month of `today` (yyyy-mm-dd). */
export const ideaPreset = (idea: ChallengeIdea, today: string): Omit<OwnChallenge, 'id' | 'year'> =>
  idea.thisMonth ? { ...idea.preset, month: today.slice(5, 7) } : idea.preset

/**
 * Her own challenge's badge (Hanna, 2 Dec 2026): she picks the picture and the colour of the
 * medal she earns by finishing it. Fixed lists, so a saved one stays a few bytes.
 */
export const BADGE_PICTURES = ['🎀', '🏆', '⭐', '🌸', '🦋', '🌙', '🍓', '🐝', '🦄', '🐱', '🌈', '🍀', '☕', '🧁', '💎', '🔥', '📚', '🕯️'] as const
export const DEFAULT_BADGE = '🎀'
export const BADGE_COLOURS: ReadonlyArray<{ key: string; label: string; hex: string }> = [
  { key: 'rose', label: 'Rose', hex: '#f4b6c2' },
  { key: 'peach', label: 'Peach', hex: '#f8c8a0' },
  { key: 'butter', label: 'Butter', hex: '#f6e3a1' },
  { key: 'mint', label: 'Mint', hex: '#b5e3c8' },
  { key: 'sky', label: 'Sky', hex: '#b3d4f2' },
  { key: 'lilac', label: 'Lilac', hex: '#d3c0ee' },
  { key: 'gold', label: 'Gold', hex: '#e2bd5a' },
  { key: 'berry', label: 'Berry', hex: '#c0587e' },
]
/** A badge colour's hex, or undefined for one that isn't on the list. */
export const badgeColourHex = (key: string | undefined): string | undefined => BADGE_COLOURS.find((c) => c.key === key)?.hex

/** Rules that need no value of their own. */
const NO_VALUE: readonly RuleKind[] = ['any', 'pile', 'rating4', 'newauthor', 'newcountry', 'someday', 'spooky']

/** rules that need a value picked */
export const needsValue = (rule: RuleKind) => !NO_VALUE.includes(rule)

/** The rules that may be the second half of an AND (D-0066 §3). */
export const andRules = (first: RuleKind, list: readonly RuleKind[] = RULES): RuleKind[] =>
  list.filter((r) => r !== 'any' && r !== 'finishseries' && r !== first)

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
    const repeat = !monthly && !untilDone && (c as Record<string, unknown>).repeat === true
    if (monthly && out.filter((x) => x.kind === 'monthly').length >= MAX_MONTHLY) continue
    if (typeof id !== 'string' || !/^[\w-]{1,40}$/.test(id) || seen.has(id)) continue
    if (typeof name !== 'string' || !name.trim()) continue
    if (!ALL_RULES.includes(rule as RuleKind)) continue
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
      ALL_RULES.includes(and as RuleKind) &&
      canCombine(first) &&
      andRules(first, ALL_RULES).includes(and as RuleKind)
    ) {
      const kind = and as RuleKind
      if (!needsValue(kind)) second = kind
      else if (typeof andValue === 'string' && andValue) {
        second = kind
        secondValue = andValue.slice(0, 100)
      }
    }
    const month = (c as Record<string, unknown>).month
    const oneMonth = !monthly && !untilDone && typeof month === 'string' && /^(0[1-9]|1[0-2])$/.test(month) ? month : undefined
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
      ...(repeat && { repeat: true as const }),
      ...(oneMonth && { month: oneMonth }),
      ...(second && { and: second }),
      ...(secondValue !== undefined && { andValue: secondValue }),
      // her badge's picture and colour: only from the lists, else left out
      ...(BADGE_PICTURES.includes((c as Record<string, unknown>).badge as (typeof BADGE_PICTURES)[number]) && {
        badge: (c as Record<string, unknown>).badge as string,
      }),
      ...(badgeColourHex((c as Record<string, unknown>).colour as string) && { colour: (c as Record<string, unknown>).colour as string }),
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
  // a challenge that comes back every year: from its first year on (Hanna, 29 November 2026)
  if (c.repeat && !c.untilDone && c.kind !== 'monthly') return year >= c.year
  if (!c.untilDone) return c.year === year
  const end = doneYear(c, books) ?? Math.max(thisYear, c.year)
  return year >= c.year && year <= end
}

/**
 * A challenge as it counts in a year: one that comes back every year counts that year's books,
 * as if it was made for it. Any other challenge is itself.
 */
export const inYear = (c: OwnChallenge, year: number): OwnChallenge => (c.repeat && c.year !== year ? { ...c, year } : c)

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
function fitsRule(
  rule: RuleKind,
  value: string | undefined,
  book: Book,
  series: ReturnType<typeof seriesGroups>,
  pileFrom: number,
  books: readonly Book[],
  day: string | undefined,
) {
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
    case 'colour':
      return coverColour(book) === value
    case 'short':
    case 'long': {
      const pages = bookPages(book)
      const n = Number(value)
      if (pages === undefined || !Number.isFinite(n)) return false
      return rule === 'short' ? pages < n : pages > n
    }
    case 'series':
    case 'finishseries':
      return series.get(book.id)?.key === value
    case 'newauthor': {
      // the first book by that author she finished; a book not read yet fits while she has never
      // finished one by them (so her pile can suggest it)
      const key = authorKey(book.authors[0] ?? '')
      if (!key) return false
      const first = historyOf(books.length ? books : [book]).firstByAuthor.get(key)
      return first === undefined ? firstFinish(book) === undefined : first === book.id
    }
    case 'newcountry': {
      // set in a map country that no book she finished before it was set in
      const mine = countriesOf(book)
      const first = historyOf(books.length ? books : [book]).firstByCountry
      return mine.some((c) => (first.has(c) ? first.get(c) === book.id : firstFinish(book) === undefined))
    }
    case 'someday': {
      // started or finished while it rested on her Someday shelf (D-0133)
      const days = day ? [day, ...(book.started ?? []).filter((d) => d <= day)] : [...(book.started ?? []), ...(book.finished ?? [])]
      // a book she started while it rested there counts too, though it joins her pile that day (2 Dec)
      if (somedayStartDay(book) && (!day || somedayStartDay(book)! <= day)) return true
      return days.some((d) => DAY_RE.test(d) && pileStateAt(book, d) === 'someday')
    }
    case 'quick': {
      const n = Number(value)
      if (!Number.isFinite(n) || n < 1) return false
      const finishes = day ? [day] : (book.finished ?? []).filter((d) => DAY_RE.test(d))
      return finishes.some((f) => quickFinish(book, f, n))
    }
    case 'before': {
      const y = pubYear(book)
      return y !== undefined && y < Number(value)
    }
    case 'titleword':
      return titleHas(book.title ?? '', value ?? '')
    case 'spooky':
      return isSpooky(book)
  }
}

/**
 * Whether a book fits the challenge: its rule, and the second rule too when it has one. `books` is
 * the whole shelf, for the rules that look at what she read before (a new author, a new country);
 * `day` is the finish being counted, for the rules about one read (read quickly, from Someday).
 */
export function fits(c: OwnChallenge, book: Book, series: ReturnType<typeof seriesGroups>, books: readonly Book[] = [], day?: string) {
  const pileFrom = challengeStart(c)
  if (!fitsRule(c.rule, c.value, book, series, pileFrom, books, day)) return false
  return !c.and || fitsRule(c.and, c.andValue, book, series, pileFrom, books, day)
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
    return books.filter((b) => !sleep.has(b.id) && timesRead(b) > 0 && fits(c, b, series, books))
  const last = new Map<string, string>()
  // until the goal is reached: every finish from the day it was made, whatever the year (T-0131)
  const from = c.untilDone ? localDayOf(challengeStart(c)) : null
  for (const f of allFinishes(books)) {
    const day = f.day
    if (!day) continue
    const inTime = from ? day >= from : day.startsWith(`${c.year}-${c.month ? `${c.month}-` : ''}`)
    if (!inTime || sleep.has(f.book.id) || !fits(c, f.book, series, books, day)) continue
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
  const from = c.untilDone ? localDayOf(challengeStart(c)) : `${c.year}-${c.month ?? '01'}-01`
  const to = c.untilDone ? '9999-12-31' : `${c.year}-${c.month ?? '12'}-31`
  let total = 0
  for (const b of books) {
    if (sleep.has(b.id) || b.wish || !fits(c, b, series, books)) continue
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
    case 'colour':
      return COVER_COLOURS.map((c) => ({ value: c, label: c.charAt(0).toUpperCase() + c.slice(1) }))
    case 'short':
      return SHORT_PAGES.map((n) => ({ value: n, label: `${n} pages` }))
    case 'long':
      return LONG_PAGES.map((n) => ({ value: n, label: `${n} pages` }))
    case 'quick':
      return QUICK_DAYS.map((n) => ({ value: n, label: `In under ${n} days` }))
    case 'before':
      return BEFORE_YEARS.map((n) => ({ value: n, label: n }))
    case 'titleword':
      return Object.entries(TITLE_WORDS).map(([value, t]) => ({ value, label: t.label }))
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
    case 'colour':
      return { after: `with a ${value ?? ''} cover` }
    case 'short':
      return { after: `under ${value ?? ''} pages` }
    case 'long':
      return { after: `over ${value ?? ''} pages` }
    case 'series':
      return { after: `from ${label}` }
    case 'finishseries':
      return { whole: `Every book of ${label}` }
    case 'newauthor':
      return { after: 'by an author new to you' }
    case 'newcountry':
      return { after: 'set in a country new to you' }
    case 'someday':
      return { after: 'from your Someday shelf' }
    case 'quick':
      return { after: `read in under ${value ?? ''} days` }
    case 'before':
      return { after: `published before ${value ?? ''}` }
    case 'titleword':
      return { after: `with a ${value ?? ''} word in the title` }
    case 'spooky':
      return { before: 'Spooky' }
  }
}

type Phrase = { whole?: string; before?: string; after?: string }

/** One phrase around the word "books": "Fantasy books", "Books by Sarah J. Maas". */
const onePhrase = (p: Phrase): string =>
  p.whole ?? `${p.before ? `${p.before} books` : 'Books'}${p.after ? ` ${p.after}` : ''}`

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)

/** A short line saying what counts, e.g. "Fantasy books by Sarah J. Maas". */
export function ruleText(c: OwnChallenge, books: Book[]): string {
  // kept to one month (Hanna, 2 Dec 2026): ", in December"
  const when = monthName(c.month) ? `, in ${monthName(c.month)}` : ''
  const a = rulePhrase(c.rule, c.value, c.year, books, challengeStart(c)) as Phrase
  if (!c.and) return onePhrase(a) + when
  const b = rulePhrase(c.and, c.andValue, c.year, books, challengeStart(c)) as Phrase
  // both halves fit around one "books": "Fantasy books by Sarah J. Maas"
  if (!a.whole && !b.whole && !(a.before && b.before) && !(a.after && b.after))
    return onePhrase({ before: a.before ?? b.before, after: a.after ?? b.after }) + when
  return `${onePhrase(a)} · and ${lowerFirst(onePhrase(b))}${when}`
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
