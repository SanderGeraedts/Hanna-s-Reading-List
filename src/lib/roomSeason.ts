import type { Room, RoomExtra } from './room'
import type { Season } from './garden/seasons'
import { lookSeason } from './seasonLook'

/**
 * A few extras at a time (T-0287, D-0174; Hanna, 31 December 2026): on top of what is always in the
 * room, four extras take turns with the season. What she pinned stays all year on top of the four;
 * what she switched off never comes, and nothing takes its place. Only what is drawn changes: her
 * switches and pins are saved as she set them, and nothing here saves anything.
 */

/** Each season's four. */
export const SEASON_FOUR: Record<Season, readonly RoomExtra[]> = {
  winter: ['seasonal', 'fireplace', 'eveningGlow', 'mug'],
  spring: ['seasonal', 'plant', 'frames', 'ladder'],
  summer: ['seasonal', 'plant', 'frames', 'mug'],
  autumn: ['seasonal', 'fireplace', 'eveningGlow', 'ladder'],
}

/** Where the room is drawn (usePhoneRoom, useUpright). */
export interface Screen {
  /** a phone, upright or held sideways: no ladder there (D-0160) */
  phone?: boolean
  /** the narrow upright view: no fireplace and no reading corner there */
  upright?: boolean
}

/** The season's four on this screen: on a phone the mug stands in for the ladder, which is never drawn there. */
export const seasonFour = (season: Season, phone = false): readonly RoomExtra[] =>
  phone ? SEASON_FOUR[season].map((key) => (key === 'ladder' ? 'mug' : key)) : SEASON_FOUR[season]

const YEAR: readonly Season[] = ['spring', 'summer', 'autumn', 'winter']

/** The extras that take turns, so the ones with a pin; the others are always here. */
export const PINNABLE: readonly RoomExtra[] = [...new Set(YEAR.flatMap((s) => SEASON_FOUR[s]))]

/** Can this screen show it at all? */
const canShow = (key: RoomExtra, { phone, upright }: Screen): boolean => !(phone && key === 'ladder') && !(upright && (key === 'fireplace' || key === 'readingCorner'))

/** the three seasons after this one, in order */
const after = (season: Season): Season[] => [1, 2, 3].map((n) => YEAR[(YEAR.indexOf(season) + n) % 4])
/** the coming seasons that have it */
const comesBack = (key: RoomExtra, season: Season, phone?: boolean) => after(season).filter((s) => seasonFour(s, phone).includes(key))

export const canPin = (key: RoomExtra): boolean => PINNABLE.includes(key)

/** Which season it is in the Netherlands, whatever time zone the device is in, and the year it began in. */
export function dutchSeason(now: Date): { season: Season; since: string } {
  const day = dutchDay(now)
  const season = lookSeason(day)
  const [y, m] = day.split('-').map(Number)
  const first = { spring: '03', summer: '06', autumn: '09', winter: '12' }[season]
  return { season, since: `${season === 'winter' && m < 12 ? y - 1 : y}-${first}-01` }
}

/** The Dutch calendar day (yyyy-mm-dd) at a moment. */
export function dutchDay(now: Date): string {
  const part = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now).map((p) => [p.type, p.value]),
  )
  return `${part.year}-${part.month}-${part.day}`
}

export const isPinned = (room: Room, key: RoomExtra): boolean => !!room[key] && !!room.pins?.includes(key)

/** Is it in the room this season? */
export const isHere = (room: Room, key: RoomExtra, season: Season, phone = false): boolean =>
  !!room[key] && (!canPin(key) || isPinned(room, key) || seasonFour(season, phone).includes(key))

/** The room as it is drawn this season: the extras that wait for theirs are off. */
export function seasonRoom(room: Room, season: Season, phone = false): Room {
  const away = PINNABLE.filter((key) => room[key] && !isHere(room, key, season, phone))
  return away.length === 0 ? room : { ...room, ...Object.fromEntries(away.map((key) => [key, false])) }
}

/** Her tick for an extra: off also takes its pin off. */
export function tickExtra(room: Room, key: RoomExtra): Room {
  const on = !room[key]
  return { ...withPins(room, on ? room.pins : room.pins?.filter((k) => k !== key)), [key]: on }
}

/** Her pin for an extra: pinning one that is off also ticks it. */
export const pinExtra = (room: Room, key: RoomExtra): Room =>
  isPinned(room, key) ? withPins(room, room.pins!.filter((k) => k !== key)) : { ...withPins(room, [...(room.pins ?? []).filter((k) => k !== key), key]), [key]: true }

function withPins(room: Room, pins: RoomExtra[] | undefined): Room {
  const { pins: _, ...rest } = room
  return pins?.length ? { ...rest, pins } : rest
}

/** Saved pins made safe: only extras that take turns, each once. */
export const cleanPins = (raw: unknown): RoomExtra[] => (Array.isArray(raw) ? PINNABLE.filter((k) => raw.includes(k)) : [])

/** The small line under an extra's name in the panel; Day & night is a light, not a thing, and has none. */
export function extraLine(room: Room, key: RoomExtra, season: Season, screen: Screen = {}): string | null {
  if (key === 'dayNight') return null
  if (!room[key]) return 'off'
  if (!canShow(key, screen)) return 'on a computer or a phone held sideways'
  if (!canPin(key)) return 'always here'
  if (isPinned(room, key)) return 'pinned: always here'
  if (seasonFour(season, screen.phone).includes(key)) return `here this ${season}`
  return `comes back in ${comesBack(key, season, screen.phone).join(' and ')}`
}

/**
 * What waits for its season now, by when it comes back, soonest first (the one-time note). `room` is her saved room;
 * only what she has ticked and what this screen can show at all is named.
 */
export function waiting(room: Room, season: Season, screen: Screen = {}): Array<{ season: Season; keys: RoomExtra[] }> {
  const away = PINNABLE.filter((key) => room[key] && canShow(key, screen) && !isHere(room, key, season, screen.phone))
  return after(season)
    .map((s) => ({ season: s, keys: away.filter((key) => comesBack(key, season, screen.phone)[0] === s) }))
    .filter((w) => w.keys.length > 0)
}
