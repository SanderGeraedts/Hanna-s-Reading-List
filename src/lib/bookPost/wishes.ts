import type { Book } from '../library'
import { PHYSICAL_FORMATS, formatsOf, timesRead } from '../library'
import { hasTrope } from '../tropes'
import { detectSeries } from '../series'
import type { SeriesInfo } from '../series'
import { seasonOf } from '../garden/seasons'
import type { Season } from '../garden/seasons'
import { matchesSeason } from '../seasonChallenge'
import { bookPages } from '../ownChallenges'
import { BUILDING_ORDER, villagerOf } from '../surprise'
import type { VillagerInfo } from '../surprise'
import { hash, seeded } from '../seeded'
import { sintOffset } from '../sinterklaasShoe'
import { christmasSeason } from '../christmas'
import { FRIEND_LIST, LEANS, PAPERS, SEALS, TASTE_LEAN, VILLAGER_VOICE } from './catalog'
import type { Home, Lean, Voice } from './catalog'
import { CODES, MAX_ARG, MAX_POSTCARDS, MAX_WISHES, WISH_RE, canSwap, cleanName, friendsArrived, friendsNamed, friendsToName, packPostcard, unlocked, unlockedBy } from './store'
import type { Post, Postcard, Unlock } from './store'

/**
 * Book post's wishes (Hanna, 5 December 2026, T-0168): three wish cards on the corkboard, from her
 * named post friends and her villagers. Each wish is built from her own finished books (genres,
 * tropes, stars, spice, pages, formats, finish days, authors, series) and only made when at least
 * one finished book fits; only fitting books are offered. A friend leans to one kind of wish, a
 * villager wishes by their taste, and now and then they ask for something else. A new wish takes
 * the place of each one she fills; she may swap one wish a day.
 */

/* ---- who sends wishes ------------------------------------------------------------------------ */

export interface Sender {
  /** the CODES character saved with a wish and a postcard */
  code: string
  /** "Rusty" */
  first: string
  /** "Rusty the fox" */
  name: string
  animal: string
  /** a post friend: their place in FRIEND_LIST */
  friend?: number
  /** a villager */
  villager?: VillagerInfo
  lean: Lean
  voice: Voice
  home: Home | 'village'
}

const VILLAGER_FROM = 16
const MAX_ROUND = 6

export const villagerCode = (v: Pick<VillagerInfo, 'kind' | 'round'>) => CODES[VILLAGER_FROM + Math.min(MAX_ROUND, v.round) * BUILDING_ORDER.length + BUILDING_ORDER.indexOf(v.kind)]

/** Who a code stands for: a post friend (with the name she gave them) or a villager. */
export function senderOf(code: string, post: Post | undefined): Sender | null {
  const i = CODES.indexOf(code)
  if (i < 0) return null
  if (i < VILLAGER_FROM) {
    const f = FRIEND_LIST[i]
    if (!f) return null
    const first = post?.f?.[i] || f.suggest
    return { code, first, name: `${first} the ${f.animal}`, animal: f.animal, friend: i, lean: f.lean, voice: f, home: f.home }
  }
  const round = Math.floor((i - VILLAGER_FROM) / BUILDING_ORDER.length)
  const kind = BUILDING_ORDER[(i - VILLAGER_FROM) % BUILDING_ORDER.length]
  const v = villagerOf(kind, round)
  return { code, first: v.first, name: v.name, animal: v.animal, villager: v, lean: TASTE_LEAN[v.taste] ?? 'any', voice: VILLAGER_VOICE[v.animal] ?? VILLAGER_VOICE.badger, home: 'village' }
}

/** Everyone who can send a wish now: her named post friends and her villagers. */
export function sendersOf(post: Post | undefined, villagers: readonly Pick<VillagerInfo, 'kind' | 'round'>[]): Sender[] {
  const out: Sender[] = []
  for (let i = 0; i < friendsNamed(post); i++) out.push(senderOf(CODES[i], post)!)
  const seen = new Set<string>()
  for (const v of villagers) {
    const code = villagerCode(v)
    if (seen.has(code)) continue
    seen.add(code)
    out.push(senderOf(code, post)!)
  }
  return out
}

/* ---- her finished books ---------------------------------------------------------------------- */

export interface Ctx {
  finished: Book[]
  /** authors (folded) she finished two or more books by */
  loved: Set<string>
  series: ReadonlyMap<string, SeriesInfo>
  season: Season
}

const fold = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim()
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/

/** A finished book: read once or more, never a wish. */
export const isFinished = (b: Book) => !b.wish && (timesRead(b) > 0 || (b.finished ?? []).some((d) => DAY_RE.test(d)))

export function wishCtx(books: readonly Book[], today: string): Ctx {
  const finished = books.filter(isFinished)
  const count = new Map<string, number>()
  for (const b of finished) for (const a of new Set(b.authors.map(fold).filter(Boolean))) count.set(a, (count.get(a) ?? 0) + 1)
  return {
    finished,
    loved: new Set([...count].filter(([, n]) => n >= 2).map(([a]) => a)),
    series: detectSeries(books as Book[]),
    season: seasonOf(today) ?? 'winter',
  }
}

const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000)
const addedDay = (b: Book) => {
  const d = new Date(b.addedAt)
  return Number.isNaN(d.getTime()) || b.addedAt <= 0 ? null : d.toISOString().slice(0, 10)
}
/** A book waited this many days or more on her pile before she finished it. */
export const LONG_WAIT = 180
export const SHORT_PAGES = 250
export const BIG_PAGES = 500

/* ---- the wishes ------------------------------------------------------------------------------ */

export type WishKind = 'g' | 't' | '5' | '4' | 'n' | 'l' | 'h' | 's' | 'b' | 'a' | 'e' | 'p' | 'w' | 'm' | 'u' | 'f' | 'r' | 'o' | 'x'

export interface Wish {
  who: string
  kind: WishKind
  /** a genre, a trope or a season */
  arg?: string
}

export const packWish = (w: Wish) => `${w.who}${w.kind}${w.arg ?? ''}`
export function unpackWish(s: string): Wish | null {
  if (typeof s !== 'string' || !WISH_RE.test(s)) return null
  const arg = s.slice(2)
  return { who: s[0], kind: s[1] as WishKind, ...(arg && { arg }) }
}

/** Does this finished book fit the wish? */
export function fitsWish(b: Book, w: Pick<Wish, 'kind' | 'arg'>, ctx: Ctx): boolean {
  const pages = bookPages(b)
  const spice = typeof b.spice === 'number' && Number.isFinite(b.spice) ? Math.round(b.spice) : undefined
  switch (w.kind) {
    case 'g':
      return !!w.arg && (b.genres ?? []).includes(w.arg)
    case 't':
      return !!w.arg && hasTrope(b, w.arg)
    case '5':
      return (b.rating ?? 0) >= 5
    case '4':
      return (b.rating ?? 0) >= 4
    case 'n':
      return spice === 0
    case 'l':
      return spice !== undefined && spice >= 1 && spice <= 2
    case 'h':
      return spice !== undefined && spice >= 3
    case 's':
      return pages !== undefined && pages < SHORT_PAGES
    case 'b':
      return pages !== undefined && pages >= BIG_PAGES
    case 'a':
      return formatsOf(b).some((f) => f === 'audiobook' || f === 'storytel')
    case 'e':
      return formatsOf(b).some((f) => f === 'ebook' || f === 'storytel-read')
    case 'p':
      return formatsOf(b).some((f) => PHYSICAL_FORMATS.includes(f))
    case 'w':
      return (b.finished ?? []).some((d) => DAY_RE.test(d) && seasonOf(d) === w.arg)
    case 'm':
      return !!w.arg && matchesSeason(b, w.arg as Season)
    case 'u':
      return b.authors.some((a) => ctx.loved.has(fold(a)))
    case 'f':
      return ctx.series.get(b.id)?.index === 1
    case 'r':
      return ctx.series.has(b.id)
    case 'o': {
      const from = addedDay(b)
      const first = (b.finished ?? []).filter((d) => DAY_RE.test(d)).sort()[0]
      return !!from && !!first && daysBetween(from, first) >= LONG_WAIT
    }
    case 'x':
      return true
  }
}

/** Her finished books that fit, the most recently finished first. */
export function fittingBooks(w: Pick<Wish, 'kind' | 'arg'>, ctx: Ctx): Book[] {
  const last = (b: Book) => (b.finished ?? []).filter((d) => DAY_RE.test(d)).sort().at(-1) ?? ''
  return ctx.finished.filter((b) => fitsWish(b, w, ctx)).sort((a, b) => last(b).localeCompare(last(a)) || a.title.localeCompare(b.title))
}

const GENRE_WORDS: Partial<Record<Lean, RegExp>> = {
  mystery: /myster|crime|krimi|thrill|detect|whodun|suspense|spannung|cosy murder|cozy murder/i,
  fantasy: /fantas|magic|dragon|myth|fairy|märchen|fae\b/i,
  romance: /romance|romant|liebesroman|love stor/i,
}

const SIMPLE: Partial<Record<Lean, WishKind>> = {
  r5: '5',
  r4: '4',
  nospice: 'n',
  littlespice: 'l',
  spicy: 'h',
  short: 's',
  big: 'b',
  audio: 'a',
  ebook: 'e',
  paper: 'p',
  author: 'u',
  first: 'f',
  series: 'r',
  pile: 'o',
  any: 'x',
}

const fitsAny = (w: Pick<Wish, 'kind' | 'arg'>, ctx: Ctx) => ctx.finished.some((b) => fitsWish(b, w, ctx))
const short = (s: string) => Array.from(s).length <= MAX_ARG && WISH_RE.test(`0g${s}`)

/** The wishes of this kind that at least one of her finished books fits. */
export function wishOptions(lean: Lean, ctx: Ctx): Pick<Wish, 'kind' | 'arg'>[] {
  const simple = SIMPLE[lean]
  if (simple) return fitsAny({ kind: simple }, ctx) ? [{ kind: simple }] : []
  if (lean === 'genre' || GENRE_WORDS[lean]) {
    const words = GENRE_WORDS[lean]
    const genres = new Set<string>()
    for (const b of ctx.finished) for (const g of b.genres ?? []) if (g.trim() && short(g) && (!words || words.test(g))) genres.add(g)
    return [...genres].sort().map((arg) => ({ kind: 'g' as const, arg }))
  }
  if (lean === 'trope') {
    const tropes = new Map<string, string>()
    for (const b of ctx.finished) for (const t of b.tropes ?? []) if (t.trim() && short(t) && !tropes.has(fold(t))) tropes.set(fold(t), t)
    return [...tropes.values()].sort().map((arg) => ({ kind: 't' as const, arg }))
  }
  if (lean === 'season') {
    const seasons = new Set<Season>()
    for (const b of ctx.finished) for (const d of b.finished ?? []) if (DAY_RE.test(d)) seasons.add(seasonOf(d) ?? 'winter')
    return [...seasons].sort().map((arg) => ({ kind: 'w' as const, arg }))
  }
  // 'suits': one that suits the season now
  return fitsAny({ kind: 'm', arg: ctx.season }, ctx) ? [{ kind: 'm', arg: ctx.season }] : []
}

function shuffle<T>(list: readonly T[], rand: () => number): T[] {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** How often a sender asks for their favourite kind of wish. */
export const LEAN_CHANCE = 0.75

/**
 * A new wish card from someone not already on the board (anyone, when everyone is), or undefined
 * when none of her finished books fits anything. The same seed always makes the same wish.
 */
export function makeWish(seed: number, senders: readonly Sender[], ctx: Ctx, board: readonly string[] = []): string | undefined {
  if (!ctx.finished.length || !senders.length) return undefined
  const rand = seeded(hash(`post:${seed}`))
  const onBoard = board.map(unpackWish).filter((w): w is Wish => !!w)
  const busy = new Set(onBoard.map((w) => w.who))
  const free = senders.filter((s) => !busy.has(s.code))
  const pool = shuffle(free.length ? free : senders, rand)
  const taken = new Set(onBoard.map((w) => `${w.kind}${w.arg ?? ''}`))
  for (const s of pool) {
    const others = shuffle(LEANS.filter((l) => l !== s.lean), rand)
    const leans = rand() < LEAN_CHANCE ? [s.lean, ...others] : shuffle(LEANS, rand)
    for (const lean of leans) {
      const opts = wishOptions(lean, ctx).filter((o) => !taken.has(`${o.kind}${o.arg ?? ''}`))
      if (opts.length) return packWish({ who: s.code, ...opts[Math.floor(rand() * opts.length)] })
    }
  }
  return undefined
}

/** A card on the board still holds: its sender is here and a finished book fits. */
const holds = (s: string, senders: readonly Sender[], ctx: Ctx) => {
  const w = unpackWish(s)
  return !!w && senders.some((x) => x.code === w.who) && fitsAny(w, ctx)
}

/** The board topped up to three cards (one that no longer holds is replaced); the same post when nothing changed. */
export function fillBoard(post: Post | undefined, senders: readonly Sender[], ctx: Ctx): Post | undefined {
  const was = post?.w ?? []
  let k = post?.k ?? 0
  const board: string[] = []
  for (const s of was.slice(0, MAX_WISHES)) {
    if (holds(s, senders, ctx)) board.push(s)
    else {
      const w = makeWish(++k, senders, ctx, [...board, ...was])
      if (w) board.push(w)
    }
  }
  while (board.length < MAX_WISHES) {
    const w = makeWish(++k, senders, ctx, board)
    if (!w) break
    board.push(w)
  }
  if (board.length === was.length && board.every((s, i) => s === was[i])) return post
  return withBoard(post, board, k)
}

function withBoard(post: Post | undefined, board: string[], k: number): Post {
  const next: Post = { ...(post ?? { n: 0 }) }
  if (board.length) next.w = board
  else delete next.w
  if (k) next.k = k
  return next
}

/** Swap card `i` for a new wish (once a day). */
export function swapWish(post: Post | undefined, i: number, senders: readonly Sender[], ctx: Ctx, today: string): Post | undefined {
  const board = [...(post?.w ?? [])]
  if (!canSwap(post, today) || i < 0 || i >= board.length) return post
  let k = post?.k ?? 0
  const w = makeWish(++k, senders, ctx, board)
  if (!w) return post
  board[i] = w
  return { ...withBoard(post, board, k), s: today }
}

/** Name the next friend who wrote. */
export function nameFriend(post: Post | undefined, name: string): Post | undefined {
  const clean = cleanName(name)
  if (!clean || friendsToName(post) <= 0) return post
  const names = (post?.f ?? []).slice(0, friendsNamed(post))
  return { ...(post ?? { n: 0 }), f: [...names, clean] }
}

/* ---- wrapping and posting -------------------------------------------------------------------- */

export interface Wrapping {
  paper: number
  ribbon: number
  stamp: number
  seal: number
}

/** The paper of the season: always there as a bonus, with Sinterklaas and Christmas papers in their weeks. */
export function seasonPapers(today: string): number[] {
  const base = PAPERS.length
  const s = seasonOf(today) ?? 'winter'
  const out = [base + ['winter', 'spring', 'summer', 'autumn'].indexOf(s)]
  if (sintOffset(today) !== null) out.push(base + 4)
  if (christmasSeason(today)) out.push(base + 5)
  return out
}

/** What she can wrap with today. */
export function choicesFor(post: Post | undefined, today: string) {
  const u = unlocked(post?.n ?? 0)
  const range = (n: number) => Array.from({ length: n }, (_, i) => i)
  return { papers: [...range(u.paper), ...seasonPapers(today)], ribbons: range(u.ribbon), stamps: range(u.stamp), seals: range(SEALS.length) }
}

export interface Sent {
  post: Post
  card: Postcard
  /** what this parcel unlocked */
  unlock: { kind: Unlock; index: number } | null
  /** a new post friend who will write now (their FRIEND_LIST place) */
  newFriend: number | null
}

/** Post the parcel for card `i`: the postcard comes back, a new wish takes the card's place; the newest `max` postcards stay (12 in the extras entry, 30 in the `games` field, T-0171). */
export function sendParcel(post: Post | undefined, i: number, book: Pick<Book, 'id'>, wrap: Wrapping, senders: readonly Sender[], ctx: Ctx, today: string, max = MAX_POSTCARDS): Sent | null {
  const board = [...(post?.w ?? [])]
  const wish = unpackWish(board[i] ?? '')
  if (!wish) return null
  const n = (post?.n ?? 0) + 1
  const card: Postcard = { who: wish.who, ...wrap, day: today, book: book.id }
  const cards = [...(post?.c ?? []), packPostcard(card)].slice(-max)
  let k = post?.k ?? 0
  const next = makeWish(++k, senders, ctx, board)
  if (next) board[i] = next
  else board.splice(i, 1)
  const out: Post = { ...withBoard(post, board, k), n, c: cards }
  return { post: out, card, unlock: unlockedBy(n), newFriend: friendsArrived(n) > friendsArrived(n - 1) ? friendsArrived(n) - 1 : null }
}

/* ---- the words ------------------------------------------------------------------------------- */

const lowerFirst = (s: string) => (/^\p{Lu}\p{Ll}/u.test(s) ? s[0].toLowerCase() + s.slice(1) : s)
const article = (s: string) => (/^[aeiou]/i.test(s) ? `an ${s}` : `a ${s}`)

/** "a short one", "something with dragons", "one you read in the summer" */
export function wishPhrase(w: Pick<Wish, 'kind' | 'arg'>, sender?: Pick<Sender, 'animal'>): string {
  const arg = w.arg ?? ''
  switch (w.kind) {
    case 'g':
      return `${article(lowerFirst(arg))} book`
    case 't':
      return `something with ${lowerFirst(arg)}`
    case '5':
      return 'one you gave 5 stars'
    case '4':
      return 'one you gave 4 stars or more'
    case 'n':
      return 'one with no spice at all'
    case 'l':
      return 'a little spicy one'
    case 'h':
      return 'a properly spicy one'
    case 's':
      return 'a short one'
    case 'b':
      return 'a big fat book'
    case 'a':
      return sender?.animal === 'otter' ? 'an audiobook for my swims' : 'an audiobook for my walks'
    case 'e':
      return 'an e-book'
    case 'p':
      return 'a real paper book'
    case 'w':
      return `one you read in the ${arg}`
    case 'm':
      return `one that suits the ${arg}`
    case 'u':
      return 'one by an author you love'
    case 'f':
      return 'the first book of a series'
    case 'r':
      return 'one from a series'
    case 'o':
      return 'one that waited a long time on your pile'
    case 'x':
      return 'a surprise: any book you finished'
  }
}

/** The wish card's words, in the sender's voice. */
export const wishText = (w: Pick<Wish, 'kind' | 'arg'>, sender: Pick<Sender, 'animal' | 'voice'>) => sender.voice.wish.replace('{w}', wishPhrase(w, sender))

/** The back of a postcard: a line about her book and a little scene from their day. */
export function postcardMessage(packed: string, sender: Pick<Sender, 'first' | 'voice'>, title: string | undefined): string {
  const h = hash(packed)
  const book = sender.voice.book[h % sender.voice.book.length]
  const day = sender.voice.day[(h >>> 4) % sender.voice.day.length]
  return `${book.replace('{title}', title ?? 'your book').replace('{name}', sender.first)} ${day}`
}
