/**
 * Her albums (Hanna, 5 December 2026): the twelve collections that used to sit on their own pages
 * (creatures, garden pictures, bingo cards, postcards, stars, rare sheep, quilts, darts trophies,
 * shelf souvenirs, garden finds, celebration keepsakes, the village) on one 📚 Albums page, as
 * scrapbook albums leaning on a shelf. Each spine shows its icon and how full it is; an album with
 * something new since she last opened it (on this device) wears a pastel rainbow bow.
 *
 * Nothing here is part of the shelf or sent to the server at Sander's home: what she has seen is
 * kept on this device only, and blocked storage simply shows every bow. Nothing here throws.
 */

import { deviceStorage } from './deviceStorage'

export const ALBUM_IDS = [
  'creatures',
  'garden',
  'bingo',
  'postcards',
  'stars',
  'sheep',
  'quilts',
  // the crocheted blankets of the Reading nook (Hanna, 29 Dec 2026, T-0293)
  'blankets',
  'trophies',
  'souvenirs',
  'finds',
  'celebrations',
  'village',
  'editions',
  // Book post's thank-you postcards (Hanna, 5 Dec 2026, T-0168)
  'bookpost',
] as const
export type AlbumId = (typeof ALBUM_IDS)[number]

export const isAlbumId = (x: unknown): x is AlbumId => typeof x === 'string' && (ALBUM_IDS as readonly string[]).includes(x)

export interface AlbumInfo {
  id: AlbumId
  icon: string
  name: string
  /** the cover: a scrapbook fabric or paper in a pastel */
  cover: string
  /** its pattern: gingham, dots, stripes, paper, linen or flowers */
  pattern: 'gingham' | 'dots' | 'stripes' | 'paper' | 'linen' | 'flowers'
  /** the little sticker on its cover */
  sticker: string
  /** how many things fill an open-ended album (one with no natural "all of them") */
  holds: number
  /** what one thing in it is called: "1 postcard", "3 postcards" */
  unit: [string, string]
}

export const ALBUMS: readonly AlbumInfo[] = [
  { id: 'creatures', icon: '🐾', name: 'Creatures', cover: '#f6c9c4', pattern: 'gingham', sticker: '🦊', holds: 0, unit: ['creature', 'creatures'] },
  { id: 'garden', icon: '📸', name: 'Garden pictures', cover: '#cfe8c6', pattern: 'flowers', sticker: '🌷', holds: 12, unit: ['picture', 'pictures'] },
  { id: 'bingo', icon: '🎱', name: 'Bingo', cover: '#fde7a9', pattern: 'dots', sticker: '⭐', holds: 12, unit: ['full card', 'full cards'] },
  { id: 'postcards', icon: '💌', name: 'Postcards', cover: '#f9d3b4', pattern: 'stripes', sticker: '🐶', holds: 24, unit: ['postcard', 'postcards'] },
  { id: 'stars', icon: '✨', name: 'Stars', cover: '#cdd3f2', pattern: 'dots', sticker: '🌙', holds: 0, unit: ['constellation', 'constellations'] },
  { id: 'sheep', icon: '🐑', name: 'Rare sheep', cover: '#e3d6f4', pattern: 'linen', sticker: '💤', holds: 0, unit: ['rare sheep', 'rare sheep'] },
  { id: 'quilts', icon: '🧵', name: 'Quilts', cover: '#f7d0e0', pattern: 'gingham', sticker: '🪡', holds: 12, unit: ['square', 'squares'] },
  { id: 'blankets', icon: '🧶', name: 'Blankets', cover: '#fae0c8', pattern: 'dots', sticker: '🌼', holds: 100, unit: ['square', 'squares'] },
  { id: 'trophies', icon: '🏆', name: 'Trophies', cover: '#c9e6ee', pattern: 'stripes', sticker: '🎯', holds: 12, unit: ['trophy', 'trophies'] },
  { id: 'souvenirs', icon: '🗝️', name: 'Souvenirs', cover: '#efe0c8', pattern: 'paper', sticker: '📚', holds: 24, unit: ['souvenir', 'souvenirs'] },
  { id: 'finds', icon: '🐚', name: 'Garden finds', cover: '#d4ecdf', pattern: 'linen', sticker: '🍄', holds: 0, unit: ['find', 'finds'] },
  { id: 'celebrations', icon: '🎉', name: 'Celebrations', cover: '#fbd9cf', pattern: 'flowers', sticker: '🎈', holds: 12, unit: ['keepsake', 'keepsakes'] },
  { id: 'village', icon: '🏡', name: 'Village', cover: '#fbeec0', pattern: 'paper', sticker: '🌼', holds: 6, unit: ['cottage', 'cottages'] },
  { id: 'editions', icon: '📕', name: 'Special editions', cover: '#e6d5f2', pattern: 'linen', sticker: '🪡', holds: 12, unit: ['special edition', 'special editions'] },
  { id: 'bookpost', icon: '📮', name: 'Thank-you postcards', cover: '#dcebf7', pattern: 'stripes', sticker: '🦊', holds: 12, unit: ['postcard', 'postcards'] },
]

export const albumInfo = (id: AlbumId): AlbumInfo => ALBUMS.find((a) => a.id === id)!

/** What is in an album: how many things, and how many there are in all when that is known. */
export interface AlbumCount {
  have: number
  /** all there are to collect (creature species, constellations…); left out for open-ended albums */
  total?: number
  /**
   * what the bow counts, when that is more than `have`: every rare sheep (not only each kind),
   * every constellation finished (again in a later year too)
   */
  mark?: number
}

export type AlbumCounts = Partial<Record<AlbumId, AlbumCount>>

/**
 * How full an album is, from 0 to 1: her share of all there is, or for an open-ended album (her
 * postcards, her trophies) how far it is to a full album of `holds` things. A full open-ended
 * album stays full.
 */
export function fullness(id: AlbumId, count: AlbumCount | undefined): number {
  if (!count || count.have <= 0) return 0
  const of = count.total && count.total > 0 ? count.total : albumInfo(id).holds
  if (!of || of <= 0) return count.have > 0 ? 1 : 0
  return Math.max(0, Math.min(1, count.have / of))
}

/** "12 of 40 creatures", "3 postcards", "No postcards yet" */
export function countLine(id: AlbumId, count: AlbumCount | undefined): string {
  const [one, many] = albumInfo(id).unit
  const have = Math.max(0, count?.have ?? 0)
  if (count?.total) return `${have} of ${count.total} ${count.total === 1 ? one : many}`
  if (have === 0) return `No ${many} yet`
  return `${have} ${have === 1 ? one : many}`
}

/** Her albums on the shelf: each with its count, how full it is and whether it wears the bow. */
export interface ShelfAlbum extends AlbumInfo {
  count: AlbumCount
  full: number
  line: string
  fresh: boolean
}

export function albumShelf(counts: AlbumCounts, seen: SeenAlbums): ShelfAlbum[] {
  return ALBUMS.map((a) => {
    const count = counts[a.id] ?? { have: 0 }
    return { ...a, count, full: fullness(a.id, count), line: countLine(a.id, count), fresh: isFresh(a.id, count, seen) }
  })
}

// ---- new since she last opened it (this device) -------------------------------------------------

/** How many things each album held when she last opened it on this device. */
export type SeenAlbums = Partial<Record<AlbumId, number>>

export const SEEN_KEY = 'hannas-reading-list:albums-seen'

/** Something new since she last opened it: more in it than then (an album never opened, as soon as it holds something). */
export function isFresh(id: AlbumId, count: AlbumCount | undefined, seen: SeenAlbums): boolean {
  const have = count?.mark ?? count?.have ?? 0
  if (have <= 0) return false
  const was = seen[id]
  return was === undefined || have > was
}

/** A stored value made safe: only known albums and whole numbers from 0. */
export function cleanSeen(raw: unknown): SeenAlbums {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  const out: SeenAlbums = {}
  for (const [k, v] of Object.entries(raw as Record<string, unknown>))
    if (isAlbumId(k) && typeof v === 'number' && Number.isFinite(v) && v >= 0) out[k] = Math.floor(v)
  return out
}

export function readSeenAlbums(storage: Pick<Storage, 'getItem'> | undefined = deviceStorage()): SeenAlbums {
  try {
    const text = storage?.getItem(SEEN_KEY)
    return text ? cleanSeen(JSON.parse(text)) : {}
  } catch {
    return {}
  }
}

/** She opened it: remember how many things it held (never fewer than before), and say what is kept now. */
export function markAlbumSeen(
  id: AlbumId,
  have: number,
  storage: Pick<Storage, 'getItem' | 'setItem'> | undefined = deviceStorage(),
): SeenAlbums {
  const was = readSeenAlbums(storage)
  const next = { ...was, [id]: Math.max(0, Math.floor(have)) }
  try {
    storage?.setItem(SEEN_KEY, JSON.stringify(next))
  } catch {
    /* a private window: the bow shows again next time, which is fine */
  }
  return next
}

// ---- turning the pages ----------------------------------------------------------------------------

/** The page after (+1) or before (-1), staying inside the album. */
export const turnPage = (at: number, by: -1 | 1, pages: number): number => Math.max(0, Math.min(Math.max(0, pages - 1), at + by))

/** A horizontal swipe on a phone: -1 back, +1 on, 0 when it was a tap or mostly up and down. */
export function swipeTurn(dx: number, dy: number, min = 40): -1 | 0 | 1 {
  if (Math.abs(dx) < min || Math.abs(dx) < Math.abs(dy) * 1.2) return 0
  return dx < 0 ? 1 : -1
}

// ---- the year story ------------------------------------------------------------------------------

/** One album on the year story's shelf: what came into it that year, and how full that made it. */
export interface YearAlbum {
  id: AlbumId
  icon: string
  name: string
  cover: string
  got: number
  full: number
  line: string
}

/**
 * The year story's album shelf (Hanna, 5 December 2026): the albums that got something that year,
 * in shelf order, each with how full the year made it (the year's things against all there are, or
 * against a full album for open-ended ones).
 */
export function yearAlbums(got: AlbumCounts): YearAlbum[] {
  return ALBUMS.filter((a) => (got[a.id]?.have ?? 0) > 0).map((a) => {
    const count = got[a.id]!
    return { id: a.id, icon: a.icon, name: a.name, cover: a.cover, got: count.have, full: fullness(a.id, count), line: countLine(a.id, count) }
  })
}
