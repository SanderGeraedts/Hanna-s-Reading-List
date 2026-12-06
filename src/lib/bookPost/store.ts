/**
 * Book post (Hanna, grilled 5 December 2026, T-0168): the saved part. A game on the 🎲 Games page
 * where animal friends and her villagers pin wish cards at the village post office, and she wraps
 * one of her finished books for them.
 *
 * Saved in the `games` field on the server when it has one (D-0136, T-0171; 30 postcards), otherwise
 * with her shelf in the extras entry (D-0107) as one small `post` key, kept compact: counts,
 * one character per choice, short book keys, the newest 12 postcards and the names she gives her
 * post friends (at most 12 characters each). Everything else (which friends have written, what is unlocked, which
 * collections are complete) is worked out from the number of parcels posted.
 *
 * No imports, so extras.ts can use the cleaner without a cycle.
 */

export interface Post {
  /** parcels posted, ever */
  n: number
  /** wishes made, ever: the seed for the next one */
  k?: number
  /** the names she gave her post friends (at most 12 characters), in the order they wrote */
  f?: string[]
  /** the wish cards on the corkboard (at most 3), each `<who><kind><arg>` (wishes.ts) */
  w?: string[]
  /** the day she last swapped a wish, yyyy-mm-dd */
  s?: string
  /** her thank-you postcards, oldest first, the newest MAX_POSTCARDS (`packPostcard`) */
  c?: string[]
  /** the collection lines she tapped Got it on (DONE bits) */
  g?: number
}

/* ---- who writes, and when ------------------------------------------------------------------- */

export const FRIENDS = 16
/** The friends who write from the start: fox, duck, bear and cat. */
export const FRIENDS_AT_START = 4
/** Every this many parcels a new friend writes for the first time. */
export const PARCELS_PER_FRIEND = 3

/** How many post friends have written by now (the first four from the start). */
export const friendsArrived = (n: number) => Math.min(FRIENDS, FRIENDS_AT_START + Math.floor(Math.max(0, n) / PARCELS_PER_FRIEND))

/** How many friends she has named. */
export const friendsNamed = (p: Post | undefined) => Math.min(p?.f?.length ?? 0, friendsArrived(p?.n ?? 0))

/** Friends who wrote and still wait for a name (all of them, the first four too). */
export const friendsToName = (p: Post | undefined) => Math.max(0, friendsArrived(p?.n ?? 0) - friendsNamed(p))

/** New friends (after the first four) who wrote for the first time: the dot on the card and the dashboard. */
export const newFriendsWaiting = (p: Post | undefined) => Math.max(0, friendsArrived(p?.n ?? 0) - Math.max(FRIENDS_AT_START, friendsNamed(p)))

/* ---- unlocks: every second parcel one new thing, in turn ------------------------------------ */

export type Unlock = 'stamp' | 'paper' | 'ribbon'
export const TURNS: readonly Unlock[] = ['stamp', 'paper', 'ribbon']
export const ALL: Readonly<Record<Unlock, number>> = { stamp: 24, paper: 10, ribbon: 6 }
/** Kraft and 2 papers, twine, 4 stamps. */
export const AT_START: Readonly<Record<Unlock, number>> = { stamp: 4, paper: 3, ribbon: 1 }
export const PARCELS_PER_UNLOCK = 2

/** How many stamps, papers and ribbons she has after `n` parcels. */
export function unlocked(n: number): Record<Unlock, number> {
  const have = { ...AT_START }
  const events = Math.floor(Math.max(0, n) / PARCELS_PER_UNLOCK)
  let turn = 0
  for (let e = 0; e < events; e++) {
    let given = false
    for (let t = 0; t < TURNS.length && !given; t++) {
      const kind = TURNS[(turn + t) % TURNS.length]
      if (have[kind] < ALL[kind]) {
        have[kind]++
        turn = (turn + t + 1) % TURNS.length
        given = true
      }
    }
    if (!given) break
  }
  return have
}

/** What the `n`th parcel unlocked, with its index in its list, or null. */
export function unlockedBy(n: number): { kind: Unlock; index: number } | null {
  if (n <= 0) return null
  const now = unlocked(n)
  const was = unlocked(n - 1)
  for (const kind of TURNS) if (now[kind] > was[kind]) return { kind, index: now[kind] - 1 }
  return null
}

/* ---- collections, and the Got it on the dashboard -------------------------------------------- */

export type Collection = 'friends' | 'stamps' | 'papers' | 'ribbons'
export const COLLECTIONS: readonly Collection[] = ['friends', 'stamps', 'papers', 'ribbons']
export const DONE_BIT: Readonly<Record<Collection, number>> = { friends: 1, stamps: 2, papers: 4, ribbons: 8 }

/** Which collections are complete. */
export function complete(p: Post | undefined): Record<Collection, boolean> {
  const u = unlocked(p?.n ?? 0)
  return { friends: friendsNamed(p) >= FRIENDS, stamps: u.stamp >= ALL.stamp, papers: u.paper >= ALL.paper, ribbons: u.ribbon >= ALL.ribbon }
}

const DONE_LINE: Readonly<Record<Collection, string>> = {
  friends: 'All 16 post friends in Book post have written to you',
  stamps: 'Every stamp in Book post collected',
  papers: 'Every paper in Book post collected',
  ribbons: 'Every ribbon in Book post collected',
}

/** The dashboard's lines: each complete collection she hasn't tapped Got it on. */
export function doneLines(p: Post | undefined): { id: Collection; text: string }[] {
  const c = complete(p)
  return COLLECTIONS.filter((id) => c[id] && !((p?.g ?? 0) & DONE_BIT[id])).map((id) => ({ id, text: `🎉 ${DONE_LINE[id]}, time to ask for a new batch` }))
}

export const gotIt = (p: Post | undefined, id: Collection): Post => ({ ...(p ?? { n: 0 }), g: ((p?.g ?? 0) | DONE_BIT[id]) & 15 })

/* ---- swapping a wish: once a day ------------------------------------------------------------- */

export const canSwap = (p: Post | undefined, today: string) => p?.s !== today

/* ---- postcards ------------------------------------------------------------------------------- */

/** The postcard album keeps the newest 12 (Hanna, 5 Dec 2026: room in the extras for Bookbinding too). */
export const MAX_POSTCARDS = 12
/** In the `games` field on the server once it has one (Q-004, D-0136, T-0171): the newest 30. */
export const MAX_POSTCARDS_ROOM = 30
export const MAX_NAME = 12
export const MAX_WISHES = 3
/** a genre or trope longer than this is never wished for */
export const MAX_ARG = 20

/** 62 one-character codes: friends are 0–15, villagers from 16 (`whoOfVillager`). */
export const CODES = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'

export interface Postcard {
  /** who sent it back: a CODES character */
  who: string
  paper: number
  ribbon: number
  stamp: number
  seal: number
  /** yyyy-mm-dd */
  day: string
  /** the first 8 characters of the book's id */
  book: string
}

const EPOCH = Date.UTC(2026, 0, 1)
const DAY_MS = 86_400_000
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/
export const isDay = (x: unknown): x is string => typeof x === 'string' && DAY_RE.test(x) && !Number.isNaN(Date.parse(`${x}T00:00:00Z`))

const dayCode = (day: string) => Math.max(0, Math.min(36 ** 3 - 1, Math.round((Date.parse(`${day}T00:00:00Z`) - EPOCH) / DAY_MS))).toString(36).padStart(3, '0')
const codeDay = (code: string) => new Date(EPOCH + parseInt(code, 36) * DAY_MS).toISOString().slice(0, 10)

export const shortKey = (id: string) => id.slice(0, 8)
export const sameKey = (bookId: string, key: string) => shortKey(bookId) === key

const POSTCARD_RE = /^[0-9a-zA-Z][0-9a-f][0-5][0-9a-n][0-5][0-9a-z]{3}[\w-]{1,8}$/

/** `<who><paper hex><ribbon><stamp base 36><seal><day 3><book>`: about 17 characters. */
export function packPostcard(c: Postcard): string {
  return `${c.who}${c.paper.toString(16)}${c.ribbon}${c.stamp.toString(36)}${c.seal}${dayCode(c.day)}${shortKey(c.book)}`
}

export function unpackPostcard(s: string): Postcard | null {
  if (typeof s !== 'string' || !POSTCARD_RE.test(s)) return null
  return { who: s[0], paper: parseInt(s[1], 16), ribbon: Number(s[2]), stamp: parseInt(s[3], 36), seal: Number(s[4]), day: codeDay(s.slice(5, 8)), book: s.slice(8) }
}

/* ---- cleaning, merging ----------------------------------------------------------------------- */

/** One wish card: who, a kind letter and its word (a genre, a trope, a season). */
export const WISH_RE = /^[0-9a-zA-Z][gt54nlhsbaepwmufrox][^\u0000-\u001f]{0,20}$/

const isInt = (x: unknown, min: number, max: number): x is number => Number.isInteger(x) && (x as number) >= min && (x as number) <= max
/** at most `n` characters, counting an emoji as one */
const upTo = (s: string, n: number) => Array.from(s).slice(0, n).join('')

export const cleanName = (raw: unknown): string => (typeof raw === 'string' ? upTo(raw.replace(/\s+/g, ' ').trim(), MAX_NAME).trim() : '')

/** A saved `post` made safe, or undefined when there is nothing in it. */
export function cleanPost(raw: unknown, max = MAX_POSTCARDS): Post | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const { n, k, f, w, s, c, g } = raw as Record<string, unknown>
  const out: Post = { n: isInt(n, 0, 1_000_000) ? n : 0 }
  if (isInt(k, 1, 10_000_000)) out.k = k
  if (Array.isArray(f)) {
    const names: string[] = []
    for (const x of f.slice(0, FRIENDS)) {
      const name = cleanName(x)
      if (!name) break
      names.push(name)
    }
    if (names.length) out.f = names
  }
  if (Array.isArray(w)) {
    const list = w.filter((x): x is string => typeof x === 'string' && WISH_RE.test(x) && Array.from(x).length <= 2 + MAX_ARG).slice(0, MAX_WISHES)
    if (list.length) out.w = list
  }
  if (isDay(s)) out.s = s
  if (Array.isArray(c)) {
    const list = c.filter((x): x is string => typeof x === 'string' && POSTCARD_RE.test(x)).slice(-max)
    if (list.length) out.c = list
  }
  if (isInt(g, 1, 15)) out.g = g
  return out.n || out.k || out.f || out.w || out.c || out.g ? out : undefined
}

/**
 * Phone and computer agree: the copy with more parcels posted wins (its board and postcards), the
 * names fill in from either, the Got its from both, the latest swap day stays.
 */
export function mergePost(a: Post | undefined, b: Post | undefined, max = MAX_POSTCARDS): Post | undefined {
  const x = cleanPost(a, max)
  const y = cleanPost(b, max)
  if (!x || !y) return x ?? y
  const [base, other] = y.n >= x.n ? [y, x] : [x, y]
  const out: Post = { ...base }
  const names: string[] = []
  for (let i = 0; i < Math.max(base.f?.length ?? 0, other.f?.length ?? 0); i++) {
    const name = base.f?.[i] || other.f?.[i]
    if (!name) break
    names.push(name)
  }
  if (names.length) out.f = names
  const k = Math.max(base.k ?? 0, other.k ?? 0)
  if (k) out.k = k
  const g = (base.g ?? 0) | (other.g ?? 0)
  if (g) out.g = g
  const s = [base.s, other.s].filter(isDay).sort().at(-1)
  if (s) out.s = s
  return cleanPost(out, max)
}

/** What to save back after loading: the merge, when it holds something the server's copy lacks. */
export function postToSaveBack(server: Post | undefined, here: Post | undefined, max = MAX_POSTCARDS): Post | undefined {
  const merged = mergePost(server, here, max)
  return JSON.stringify(merged ?? null) === JSON.stringify(cleanPost(server, max) ?? null) ? undefined : merged
}
