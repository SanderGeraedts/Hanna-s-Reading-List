import { DEFAULT_VOLUME, clampVolume } from './sounds'
import type { SoundMix } from './sounds'
import { DECOR, SHOP_DECOR } from './shelfLayout'
import type { DecorKind, ShopDecorKind } from './shelfLayout'
import { DEFAULT_FONT, cleanFont } from './look'
import type { FontId } from './look'
import { cleanPins } from './roomSeason'

/**
 * Make the room yours: the wood of the bookcase, the wallpaper (on every
 * page), whether the books are detailed hardcovers (D-0158) and which
 * decorations stand on the shelves, in which order. Kept per
 * device, like the dashboard layout; the defaults are the room as it was.
 */

export type Wood = 'walnut' | 'honey' | 'whitewash' | 'ebony' | 'cherry'
export type Wallpaper = 'lavender' | 'midnight'

export const WOODS: Record<Wood, string> = {
  walnut: 'Walnut',
  honey: 'Honey oak',
  whitewash: 'White-washed',
  ebony: 'Dark ebony',
  cherry: 'Cherry',
}

export const WALLPAPERS: Record<Wallpaper, string> = {
  lavender: 'Lavender',
  midnight: 'Midnight blue',
}

/** The 3D room's wallpaper pattern (T-0239 Design §1): the pages keep their own wallpaper colour. */
export type WallPattern = 'stars' | 'flowers' | 'stripes'

export const WALL_PATTERNS: Record<WallPattern, string> = {
  stars: 'Stars',
  flowers: 'Flowers',
  stripes: 'Stripes',
}

export const DECOR_NAMES: Record<DecorKind, string> = {
  'shelf-pet': 'Favourite creature',
  cassette: 'Podcast tapes',
  koala: 'Koala',
  cat: 'Sleeping cat',
  mug: 'Mug of tea',
  ivy: 'Ivy',
  candle: 'Candle',
  succulent: 'Succulent',
  frame: 'Picture frame',
  vase: 'Pampas vase',
  // bought in the creature shop (T-0031): listed only once she owns them
  'dragon-plush': 'Dragon plush',
  pennant: 'Pennant flags',
  'egg-display': 'Egg display',
  'snow-globe': 'Snow globe',
}

const isShopDecor = (k: DecorKind): k is ShopDecorKind => SHOP_DECOR.some((d) => d.kind === k)

export interface Room {
  wood: Wood
  wallpaper: Wallpaper
  /** the pattern on the 3D room's wall (T-0239), stars on a fresh device */
  wallPattern: WallPattern
  /** every decoration once, in shelf order (the first on the top shelf), on or off */
  decor: Array<{ kind: DecorKind; on: boolean }>
  /**
   * Which defaults the decoration list was saved under. Below DECOR_VERSION, the small default
   * decorations are switched off once (Hanna, 2 December 2026: only the koala and her favourite
   * creature on the shelves by default); she can switch any of them back on under 🎨.
   */
  decorVersion: number
  /** the books as hardcovers (on) or as simple blocks (off), on this device (D-0158) */
  detailedBooks: boolean
  /** the cosy room extras (D-0045), each on this device, all on by default */
  readingCorner: boolean
  dayNight: boolean
  /** the lemon tree in the plant's pot (D-0131; the key is still `plant`, so her switch is kept) */
  plant: boolean
  /** the rolling ladder with her current reads on its tray (D-0134); off: no ladder and no reading pile at all */
  ladder: boolean
  seasonal: boolean
  /** calm reading sounds (T-0156, D-0128): off until she turns them on, on this device */
  calmSounds: boolean
  soundMix: SoundMix
  /** 0 to 1, low by default */
  soundVolume: number
  /** the shelf nudges (D-0106), each on this device, all on by default */
  readingGlow: boolean
  seriesGaps: boolean
  readingSpot: boolean
  /** souvenirs tucked in books (souvenirs.ts): postcards, map scraps, pressed flowers, receipts; on by default */
  souvenirs: boolean
  /** the cosy book room (D-0111), each on this device, all on by default */
  weatherWindow: boolean
  /** the town whose weather the window shows, typed once on this device; never the phone's location */
  weatherTown?: WeatherTown
  mug: boolean
  mugColour: MugColour
  frames: boolean
  fireplace: boolean
  /** the cosy floor (T-0239): a round rug, a blanket, tea and her Up next pile; on by default */
  cosyFloor: boolean
  /** warm evenings (T-0240): fairy lights above the case, candles on the tea tray, a warm glow; on by default */
  eveningGlow: boolean
  /**
   * The extras she pinned (T-0287, D-0174): always in the room, whatever the season. Left out: none. Kept on
   * this device under a key of their own (useRoom), so an older version of the app can't wipe them.
   */
  pins?: RoomExtra[]
  /**
   * Night mode for the pages (D-0085): `auto` follows **the phone's own dark setting**,
   * so the app matches everything else on it, and the other two hold it. Kept on this
   * device like the rest of the room (D-0022) and never sent anywhere.
   */
  night: NightMode
  /** the pages' font (look.ts): Round titles by default */
  font: FontId
}

/** Night mode: by the clock, always on, or always off. */
export type NightMode = 'auto' | 'on' | 'off'

export const NIGHT_MODES: Array<{ id: NightMode; label: string }> = [
  { id: 'auto', label: 'Follow my phone' },
  { id: 'on', label: 'Always' },
  { id: 'off', label: 'Never' },
]

/**
 * Whether the pages are in night mode right now (D-0085). `deviceDark` is the phone's
 * own dark setting (`prefers-color-scheme: dark`), which `auto` follows, so the app is
 * dark exactly when everything else on her phone is. Hanna chose this over the clock on
 * 26 November 2026: a clock cannot know she is in a dark room at four in the afternoon.
 *
 * The 3D room keeps its own evening by the clock (D-0045, Day & night) and is untouched.
 */
export const isNightNow = (night: NightMode, deviceDark: boolean): boolean =>
  night === 'on' ? true : night === 'off' ? false : deviceDark

/** The cosy room extras, in the order they stand in the 🎨 panel (D-0045 §1). */
export const ROOM_EXTRAS: Array<{ key: RoomExtra; label: string }> = [
  { key: 'readingCorner', label: 'Reading corner' },
  { key: 'dayNight', label: 'Day & night' },
  { key: 'plant', label: 'Lemon tree' },
  { key: 'seasonal', label: 'Seasonal decorations' },
  // the cosy book room (D-0111 §1)
  { key: 'weatherWindow', label: 'Weather window' },
  { key: 'mug', label: 'Mug' },
  // the gallery wall replaced the framed favourites (T-0239), on the same switch
  { key: 'frames', label: 'Gallery wall' },
  { key: 'fireplace', label: 'Fireplace' },
  { key: 'cosyFloor', label: 'Rug, blanket & tea' },
  { key: 'eveningGlow', label: 'Fairy lights & candles' },
  // the rolling ladder and its tray of current reads, together (Hanna, 2 December 2026)
  { key: 'ladder', label: 'Library ladder & reading pile' },
]

export type RoomExtra = 'readingCorner' | 'dayNight' | 'plant' | 'seasonal' | 'weatherWindow' | 'mug' | 'frames' | 'fireplace' | 'ladder' | 'cosyFloor' | 'eveningGlow'

/** A town she picked for the weather window (D-0111 §2): only a name and a place, nothing else. */
export interface WeatherTown {
  name: string
  country?: string
  lat: number
  lon: number
}

/** The mug's pastels (T-0144 Design), lilac first. */
export type MugColour = 'lilac' | 'pink' | 'mint' | 'sky' | 'peach' | 'cream'

export const MUG_COLOURS: Record<MugColour, { label: string; hex: string }> = {
  lilac: { label: 'Lilac', hex: '#c9b1ea' },
  pink: { label: 'Pink', hex: '#f6c1d1' },
  mint: { label: 'Mint', hex: '#bfe8d4' },
  sky: { label: 'Sky', hex: '#bcd9f2' },
  peach: { label: 'Peach', hex: '#ffd3b0' },
  cream: { label: 'Cream', hex: '#f5ecd9' },
}

/** A saved town made safe: a name and a real latitude and longitude, or none. */
export function cleanTown(raw: unknown): WeatherTown | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const t = raw as Record<string, unknown>
  const name = typeof t.name === 'string' ? t.name.trim().slice(0, 100) : ''
  const lat = typeof t.lat === 'number' && Number.isFinite(t.lat) && Math.abs(t.lat) <= 90 ? t.lat : null
  const lon = typeof t.lon === 'number' && Number.isFinite(t.lon) && Math.abs(t.lon) <= 180 ? t.lon : null
  if (!name || lat === null || lon === null) return undefined
  const country = typeof t.country === 'string' && t.country.trim() ? t.country.trim().slice(0, 100) : undefined
  return { name, ...(country && { country }), lat, lon }
}

/**
 * The shelf nudges, in the order they stand under *Shelf nudges* in the 🎨 panel (D-0106 §2).
 * Their own group: a later *Looks* group goes beside it, not into it. The reading glow left the
 * list on 18 Dec 2026 (T-0227 review: the book she reads gets only its ribbon); its saved
 * `readingGlow` field stays, so older rooms still load.
 */
export const SHELF_NUDGES: Array<{ key: ShelfNudge; label: string }> = [
  { key: 'seriesGaps', label: 'See-through series gaps' },
  { key: 'readingSpot', label: 'Now-reading stack' },
  { key: 'souvenirs', label: 'Souvenirs in books' },
]

export type ShelfNudge = 'readingGlow' | 'seriesGaps' | 'readingSpot' | 'souvenirs'

/**
 * The decoration list's version (D-0133). 2: only the koala stands on the shelves by default, with
 * her favourite creature (chosen elsewhere) and anything she bought; the cat, the mug, the ivy and
 * the rest are off until she switches them on.
 */
export const DECOR_VERSION = 2
/** the free decorations that stay on by default (the favourite creature is chosen elsewhere) */
export const DECOR_ON_BY_DEFAULT: readonly DecorKind[] = ['koala']

export const DEFAULT_ROOM: Room = {
  wood: 'walnut',
  wallpaper: 'lavender',
  wallPattern: 'stars',
  // 'shelf-pet' is driven by her shelf choice (T-0033), not by Make-the-room-yours
  decor: DECOR.filter((d) => d.kind !== 'shelf-pet').map((d) => ({ kind: d.kind, on: DECOR_ON_BY_DEFAULT.includes(d.kind) })),
  decorVersion: DECOR_VERSION,
  detailedBooks: true,
  readingCorner: true,
  dayNight: true,
  plant: true,
  ladder: true,
  seasonal: true,
  calmSounds: false,
  soundMix: 'both',
  soundVolume: DEFAULT_VOLUME,
  readingGlow: true,
  seriesGaps: true,
  readingSpot: true,
  souvenirs: true,
  // the cosy book room (D-0111): all on, the window showing day and night until she types a town
  weatherWindow: true,
  mug: true,
  mugColour: 'lilac',
  frames: true,
  fireplace: true,
  cosyFloor: true,
  eveningGlow: true,
  // follows the phone by default: she reads in bed, and the pages were bright whatever the hour
  night: 'auto',
  font: DEFAULT_FONT,
}

const isKey = <T extends string>(o: Record<T, string>, v: unknown): v is T => typeof v === 'string' && Object.hasOwn(o, v)

/**
 * A saved room made safe: unknown values fall back to the defaults, every decoration exactly once.
 * The shop's decorations (T-0031 Design §11, review 2026-11-23: at the top) are in it only when
 * she owns them (`owned`, from her choices log): an owned one missing from the saved room joins
 * **at the top**, switched on (the first time this device sees the purchase, so it always has a
 * shelf); one she doesn't own is left out. Older saved rooms still load.
 */
export function cleanRoom(raw: unknown, owned: readonly ShopDecorKind[] = []): Room {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof Room, unknown>>
  const seen = new Set<DecorKind>()
  const decor: Room['decor'] = []
  // a list saved under older defaults: the small free decorations go off once (D-0133), the koala
  // and what she bought keep what she chose; from then on her own switches hold
  const older = Array.isArray(r.decor) && !(typeof r.decorVersion === 'number' && r.decorVersion >= DECOR_VERSION)
  for (const d of Array.isArray(r.decor) ? r.decor : []) {
    const kind = (d as { kind?: unknown })?.kind
    if (!isKey(DECOR_NAMES, kind) || kind === 'cassette' || seen.has(kind)) continue
    if (isShopDecor(kind) && !owned.includes(kind)) continue
    seen.add(kind)
    const on = (d as { on?: unknown }).on !== false
    decor.push({ kind, on: older && !isShopDecor(kind) && !DECOR_ON_BY_DEFAULT.includes(kind) ? false : on })
  }
  // decorations added later come in at the end, as the defaults have them
  for (const d of DEFAULT_ROOM.decor) if (!seen.has(d.kind)) decor.push({ ...d })
  // bought ones she hasn't seen on this device yet: at the TOP, switched on, so each gets a shelf
  const prepend: Room['decor'] = []
  for (const d of SHOP_DECOR) if (owned.includes(d.kind) && !seen.has(d.kind)) prepend.push({ kind: d.kind, on: true })
  decor.unshift(...prepend)
  const town = cleanTown(r.weatherTown)
  // something switched off has no pin
  const pins = cleanPins(r.pins).filter((k) => r[k] !== false)
  return {
    wood: isKey(WOODS, r.wood) ? r.wood : DEFAULT_ROOM.wood,
    wallpaper: isKey(WALLPAPERS, r.wallpaper) ? r.wallpaper : DEFAULT_ROOM.wallpaper,
    // a room saved before the patterns (T-0239), or an unknown one: stars
    wallPattern: isKey(WALL_PATTERNS, r.wallPattern) ? r.wallPattern : DEFAULT_ROOM.wallPattern,
    decor,
    decorVersion: DECOR_VERSION,
    // only a saved false turns them off: a room saved before the switch counts as on
    detailedBooks: r.detailedBooks !== false,
    // the same rule for every cosy extra (D-0045 §1): an older saved room has them all on
    readingCorner: r.readingCorner !== false,
    dayNight: r.dayNight !== false,
    plant: r.plant !== false,
    ladder: r.ladder !== false,
    seasonal: r.seasonal !== false,
    // calm sounds only with a saved true: off on a fresh device and in every older room (D-0128 §1)
    calmSounds: r.calmSounds === true,
    soundMix: r.soundMix === 'woodwinds' || r.soundMix === 'nature' ? r.soundMix : 'both',
    soundVolume: clampVolume(r.soundVolume),
    // the shelf nudges by the same rule (D-0106 §1): a room saved before them has all three on
    readingGlow: r.readingGlow !== false,
    souvenirs: r.souvenirs !== false,
    seriesGaps: r.seriesGaps !== false,
    readingSpot: r.readingSpot !== false,
    // the cosy book room (D-0111 §1): the same rule, and no town until she types one
    weatherWindow: r.weatherWindow !== false,
    ...(town && { weatherTown: town }),
    mug: r.mug !== false,
    mugColour: typeof r.mugColour === 'string' && Object.hasOwn(MUG_COLOURS, r.mugColour) ? (r.mugColour as MugColour) : DEFAULT_ROOM.mugColour,
    frames: r.frames !== false,
    fireplace: r.fireplace !== false,
    // the cosy floor (T-0239): an older saved room has it on
    cosyFloor: r.cosyFloor !== false,
    // warm evenings (T-0240): an older saved room has them on
    eveningGlow: r.eveningGlow !== false,
    ...(pins.length > 0 && { pins }),
    // a room saved before night mode existed follows the clock, like a new one (D-0085)
    night: r.night === 'on' || r.night === 'off' ? r.night : 'auto',
    // a room saved before the fonts has the first one; a colour theme saved before D-0149 is ignored
    font: cleanFont(r.font),
  }
}

/**
 * Reset in 🎨 (T-0274): the decorating back to the defaults. The settings that live on the ⚙️
 * Settings page now (font, night mode and the sounds) stay as she has them: she can't
 * see them in the panel, so Reset must not wipe them.
 */
export const resetDecorating = (room: Room): Room => ({
  ...DEFAULT_ROOM,
  font: room.font,
  night: room.night,
  calmSounds: room.calmSounds,
  soundMix: room.soundMix,
  soundVolume: room.soundVolume,
})

/** The decorations to put on the shelves, in order. */
export const shownDecor = (room: Room): DecorKind[] => room.decor.filter((d) => d.on).map((d) => d.kind)

/**
 * The decorations the shelf draws: the ones she shows, except the old *Mug of tea* while the cosy
 * room's own mug is on, so there is one mug (T-0144 review). Her choice for it is kept, nothing is
 * deleted: turning *Mug* off brings it back.
 */
export const drawnDecor = (room: Room): DecorKind[] => shownDecor(room).filter((k) => !(k === 'mug' && room.mug))

/** A decoration's line in 🎨: the old mug says it is hidden while the cosy mug is on. */
export const decorLabel = (room: Room, kind: DecorKind): string =>
  kind === 'mug' && room.mug ? `${DECOR_NAMES.mug} (hidden while Mug is on)` : DECOR_NAMES[kind]

export function toggleDecor(room: Room, kind: DecorKind): Room {
  return { ...room, decor: room.decor.map((d) => (d.kind === kind ? { ...d, on: !d.on } : d)) }
}

/** Moves a decoration one place up (-1, a shelf higher) or down (+1). */
export function moveDecor(room: Room, kind: DecorKind, by: -1 | 1): Room {
  const i = room.decor.findIndex((d) => d.kind === kind)
  const j = i + by
  if (i < 0 || j < 0 || j >= room.decor.length) return room
  const decor = [...room.decor]
  ;[decor[i], decor[j]] = [decor[j], decor[i]]
  return { ...room, decor }
}
