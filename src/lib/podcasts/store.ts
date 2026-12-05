/**
 * Her podcasts (Hanna, 5 December 2026): a bookmark per podcast, saved in the extras entry
 * (D-0107) as one compact `podcasts` key, so every device agrees and the server at Sander's home
 * never changes. No imports, so extras.ts (which the server reads too) stays light.
 *
 * A podcast is one of three kinds:
 * - found in Apple's free podcast directory: `a` is its id there (the feed is looked up again);
 * - a private feed she pasted (members-only, Patreon and the like): `u` is the feed's address;
 * - neither: a hand counter (`c`), for a podcast whose episodes can't be read (Spotify-only).
 *
 * Episodes are known by a short hash of their guid (`episodeKey`, see feed.ts). What she heard:
 * everything published up to `h` (unix seconds), plus the single ticks in `t`; what she skipped is
 * in `s`. When the ticks join up with `h`, `compact` moves `h` on, so a podcast she follows in
 * order stays a few dozen bytes however long it runs.
 */

export interface Podcast {
  /** id: `p` + the moment it was added + 2 random characters */
  i: string
  /** its name, at most 60 characters */
  n: string
  /** Apple's podcast directory id */
  a?: number
  /** a private feed's address (https), at most 500 characters */
  u?: string
  /** 1: Up next is the newest unheard episode; left out: in order (the oldest unheard) */
  o?: 1
  /** heard everything published up to here (unix seconds) */
  h?: number
  /** single episodes heard after `h` (episode keys) */
  t?: string[]
  /** episodes skipped (episode keys) */
  s?: string[]
  /** a hand counter's episodes heard */
  c?: number
  /** the newest episode she has seen (unix seconds): newer ones light the cassette player */
  v?: number
}

export const MAX_PODCASTS = 6
export const MAX_PODCAST_NAME = 60
export const MAX_FEED_URL = 500
/** single ticks kept per podcast (the oldest go first); in order they join up with `h` */
export const MAX_TICKS = 60
export const MAX_SKIPS = 40
/** the whole `podcasts` key stays under this; the oldest single ticks go first */
export const PODCASTS_BUDGET = 2500

const isInt = (x: unknown, lo: number, hi: number): x is number => typeof x === 'number' && Number.isInteger(x) && x >= lo && x <= hi
const isKey = (x: unknown): x is string => typeof x === 'string' && /^[0-9a-z]{1,8}$/.test(x)
const SECONDS_MAX = 4_102_444_800 // 2100

/** A feed address she may paste: https, a real host name (no local or private addresses). */
export function feedUrlOk(raw: string): boolean {
  if (raw.length > MAX_FEED_URL) return false
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return false
  }
  if (url.protocol !== 'https:' || url.username || url.password) return false
  const host = url.hostname.toLowerCase()
  if (!host.includes('.') || host.endsWith('.local') || host.endsWith('.internal') || host === 'localhost') return false
  // no IP addresses at all: a feed lives on a named host
  if (/^[\d.]+$/.test(host) || host.startsWith('[')) return false
  return true
}

const keys = (raw: unknown, max: number): string[] | undefined => {
  if (!Array.isArray(raw)) return undefined
  const list = [...new Set(raw.filter(isKey))].slice(-max)
  return list.length ? list : undefined
}

/** One saved podcast made safe, or null. */
export function cleanPodcast(raw: unknown): Podcast | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  if (typeof r.i !== 'string' || !/^p[0-9a-z]{4,20}$/.test(r.i)) return null
  if (typeof r.n !== 'string' || !r.n.trim()) return null
  const p: Podcast = { i: r.i, n: r.n.trim().slice(0, MAX_PODCAST_NAME) }
  if (isInt(r.a, 1, 99_999_999_999)) p.a = r.a
  else if (typeof r.u === 'string' && feedUrlOk(r.u)) p.u = r.u
  if (r.o === 1) p.o = 1
  if (isInt(r.h, 1, SECONDS_MAX)) p.h = r.h
  const t = keys(r.t, MAX_TICKS)
  if (t) p.t = t
  const s = keys(r.s, MAX_SKIPS)
  if (s) p.s = s
  if (!p.a && !p.u && isInt(r.c, 1, 100_000)) p.c = r.c
  if (isInt(r.v, 1, SECONDS_MAX)) p.v = r.v
  return p
}

const bytes = (x: unknown) => new TextEncoder().encode(JSON.stringify(x)).length

/** Her saved podcasts made safe: at most 6, each once, the whole key under its budget. */
export function cleanPodcasts(raw: unknown): Podcast[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const seen = new Set<string>()
  const out: Podcast[] = []
  for (const x of raw) {
    const p = cleanPodcast(x)
    if (!p || seen.has(p.i)) continue
    seen.add(p.i)
    out.push(p)
    if (out.length >= MAX_PODCASTS) break
  }
  // over budget (only with very long private links and many scattered ticks): drop the oldest
  // single ticks of the longest list first
  while (out.length && bytes(out) > PODCASTS_BUDGET) {
    const longest = out.reduce((a, b) => ((b.t?.length ?? 0) > (a.t?.length ?? 0) ? b : a))
    if (!longest.t?.length) break
    longest.t = longest.t.slice(1)
    if (!longest.t.length) delete longest.t
  }
  return out.length ? out : undefined
}

export const newPodcastId = () => `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 4).padEnd(2, '0')}`

/** Each tape's own colour, from its id: the same on the shelf and in the lists. */
export const TAPE_COLOURS = ['#e9a3a0', '#9cc5a1', '#a7b7e3', '#f0cf86', '#c6a5dc', '#8fcfd1']
export function tapeColour(id: string) {
  let h = 0
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return TAPE_COLOURS[h % TAPE_COLOURS.length]
}

export type PodcastKind = 'apple' | 'feed' | 'counter'
export const kindOf = (p: Pick<Podcast, 'a' | 'u'>): PodcastKind => (p.a ? 'apple' : p.u ? 'feed' : 'counter')

// ---------------------------------------------------------------------------
// Episodes
// ---------------------------------------------------------------------------

/** An episode as the app gets it from the feed: its key, title and date (unix seconds). */
export interface Episode {
  k: string
  t: string
  d: number
  /** minutes, when the feed says */
  m?: number
}

export type EpisodeState = 'heard' | 'skipped' | 'new'

export function episodeState(p: Podcast, e: Pick<Episode, 'k' | 'd'>): EpisodeState {
  if (p.s?.includes(e.k)) return 'skipped'
  if (p.t?.includes(e.k)) return 'heard'
  if (p.h !== undefined && e.d <= p.h) return 'heard'
  return 'new'
}

/** The episode Up next points at: the oldest (in order) or newest unheard, unskipped one. */
export function upNext(p: Podcast, episodes: readonly Episode[]): Episode | null {
  const open = episodes.filter((e) => episodeState(p, e) === 'new')
  if (!open.length) return null
  return p.o === 1 ? open[open.length - 1] : open[0]
}

/** Episodes heard (a hand counter's own count). */
export function heardCount(p: Podcast, episodes: readonly Episode[]): number {
  if (kindOf(p) === 'counter') return p.c ?? 0
  return episodes.filter((e) => episodeState(p, e) === 'heard').length
}

/** Episodes still waiting (unheard and unskipped). */
export const openCount = (p: Podcast, episodes: readonly Episode[]) => episodes.filter((e) => episodeState(p, e) === 'new').length

/** Something new since she last looked: the newest episode is newer than `v` and not heard yet. */
export function hasNew(p: Podcast, episodes: readonly Episode[]): boolean {
  const newest = episodes[episodes.length - 1]
  if (!newest) return false
  return newest.d > (p.v ?? 0) && episodeState(p, newest) === 'new'
}

/** She has seen the list as it is now: the light goes out for this podcast. */
export function markSeen(p: Podcast, episodes: readonly Episode[]): Podcast {
  const newest = episodes[episodes.length - 1]
  if (!newest || (p.v ?? 0) >= newest.d) return p
  return { ...p, v: newest.d }
}

/** Sorted oldest first (the feed's own order is not to be trusted). */
export const byDate = (list: readonly Episode[]) => [...list].sort((a, b) => a.d - b.d || a.k.localeCompare(b.k))

/**
 * Moves `h` on over the episodes that are heard (or skipped) in one run from the oldest, and drops
 * the single ticks it now covers. Skips stay listed, so they never count as heard.
 */
export function compact(p: Podcast, episodes: readonly Episode[]): Podcast {
  let h = p.h
  for (const e of episodes) {
    if (episodeState(p, e) === 'new') break
    if (h === undefined || e.d > h) h = e.d
  }
  if (h === undefined) return p
  // an episode published at the same second as one still open must not be swept in
  const open = episodes.find((e) => episodeState(p, e) === 'new')
  if (open && open.d <= h) h = open.d - 1
  const covered = new Set(episodes.filter((e) => e.d <= (h as number)).map((e) => e.k))
  const t = p.t?.filter((k) => !covered.has(k))
  const next: Podcast = { ...p, h }
  if (t?.length) next.t = t
  else delete next.t
  return next
}

/** Heard it: a single tick (then compacted). */
export function markHeard(p: Podcast, e: Episode, episodes: readonly Episode[]): Podcast {
  const s = p.s?.filter((k) => k !== e.k)
  const next: Podcast = { ...p, t: [...(p.t ?? []).filter((k) => k !== e.k), e.k].slice(-MAX_TICKS) }
  if (s?.length) next.s = s
  else delete next.s
  return compact(next, episodes)
}

/** Skip: out of Up next, never counted as heard. */
export function markSkipped(p: Podcast, e: Episode, episodes: readonly Episode[]): Podcast {
  const t = p.t?.filter((k) => k !== e.k)
  const next: Podcast = { ...p, s: [...(p.s ?? []).filter((k) => k !== e.k), e.k].slice(-MAX_SKIPS) }
  if (t?.length) next.t = t
  else delete next.t
  return compact(next, episodes)
}

/** Back to not heard (an undo of Heard it or Skip). */
export function markOpen(p: Podcast, e: Episode, episodes: readonly Episode[]): Podcast {
  const next: Podcast = { ...p }
  const t = p.t?.filter((k) => k !== e.k)
  const s = p.s?.filter((k) => k !== e.k)
  if (t?.length) next.t = t
  else delete next.t
  if (s?.length) next.s = s
  else delete next.s
  if (p.h !== undefined && e.d <= p.h) {
    // inside the heard run: the run ends just before it, the later ones it covered become ticks
    const later = episodes.filter((x) => x.d > e.d - 1 && x.d <= (p.h as number) && x.k !== e.k && !next.s?.includes(x.k)).map((x) => x.k)
    next.h = e.d - 1
    if (next.h < 1) delete next.h
    const ticks = [...(next.t ?? []), ...later.filter((k) => !next.t?.includes(k))].slice(-MAX_TICKS)
    if (ticks.length) next.t = ticks
  }
  return next
}

/** "I've heard everything up to this one". */
export function heardUpTo(p: Podcast, e: Episode, episodes: readonly Episode[]): Podcast {
  const next: Podcast = { ...p, h: Math.max(p.h ?? 0, e.d) }
  const t = p.t?.filter((k) => {
    const ep = episodes.find((x) => x.k === k)
    return !ep || ep.d > e.d
  })
  // a skip before it stays a skip; everything else up to it is heard
  if (t?.length) next.t = t
  else delete next.t
  return compact(next, episodes)
}

/** A hand counter: one more episode heard (or one less). */
export const countStep = (p: Podcast, by: 1 | -1): Podcast => {
  const c = Math.max(0, Math.min(100_000, (p.c ?? 0) + by))
  const next = { ...p }
  if (c) next.c = c
  else delete next.c
  return next
}
