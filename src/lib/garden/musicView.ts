import type { GardenLayout } from './view'
import { MUSIC_LAWN } from './pathView'
import { BANDSTAND_SEATS } from './music'
import type { Musician, YearMusic } from './music'
import type { Family, Instrument } from '../music/instruments'
import { OBOE_CHAIR, oboeChair } from '../music/seat'

/**
 * Where the bandstand and the orchestra stand (T-0156 Design A6, B1), in garden units: on the
 * music lawn below the beds (`yearLayout(…, lawn)`), clear of the beds, their spot buttons, the
 * path and the shed and beehive in the corners. Only arithmetic: both garden views draw from it.
 */

/** A musician is drawn about a lantern's size. */
export const MUSICIAN_SIZE = 0.36
/** The bandstand's radius. */
export const BANDSTAND_R = 0.72
/** In 3D only the bandstand's 16 are drawn; more wait on the grass in the flat view and the Musicians list, so a full orchestra and a full year of stones keep D-0051's budget. */
export const AROUND_3D = 0
/** Clear of the potting shed and the beehive in the bottom corners. */
const SIDE = 1.35
/** The lawn ends above the brook. */
const BROOK = 0.55

export interface Seat {
  /** 'her' for her own seat, OBOE_CHAIR for the oboe beside her clarinet, else the musician's id */
  id: string
  musician: Musician | null
  /** what is played in it */
  instrument: Instrument
  x: number
  z: number
  /** seated in the bandstand (else standing on the grass) */
  inside: boolean
}

export interface MusicPlaces {
  lawn: { x0: number; z0: number; x1: number; z1: number }
  bandstand: { x: number; z: number; r: number } | null
  /** her seat first (then the oboe's chair, when she plays the clarinet), then the musicians */
  seats: Seat[]
}

const FAMILY_ORDER: Family[] = ['strings', 'woodwinds', 'brass', 'percussion']

/** The music lawn: the strip of grass the music lawn added above the brook. */
export function lawnBox(layout: GardenLayout) {
  return { x0: SIDE, z0: layout.stripZ - MUSIC_LAWN, x1: layout.width - SIDE, z1: layout.stripZ - BROOK }
}

/** Seats spread over an arc behind the middle, from the left (strings) to the right. */
function arc(n: number, cx: number, cz: number, radius: number): Array<{ x: number; z: number }> {
  if (n <= 0) return []
  const from = (165 * Math.PI) / 180
  const to = (15 * Math.PI) / 180
  return Array.from({ length: n }, (_, i) => {
    const t = n === 1 ? 0.5 : i / (n - 1)
    const a = from + (to - from) * t
    return { x: cx + Math.cos(a) * radius, z: cz - Math.sin(a) * radius * 0.85 }
  })
}

/** Where everything musical in a year's garden stands; null when there is nothing to draw. */
export function musicPlaces(layout: GardenLayout, music: YearMusic | undefined): MusicPlaces | null {
  if (!music || (music.bandstand === null && music.musicians.length === 0)) return null
  const lawn = lawnBox(layout)
  const cx = (lawn.x0 + lawn.x1) / 2
  const cz = (lawn.z0 + lawn.z1) / 2
  const hers = music.her ?? 'oboe'
  const her: Seat[] = music.herSeat ? [{ id: 'her', musician: null, instrument: hers, x: cx, z: cz, inside: false }] : []
  if (music.herSeat && oboeChair(hers, music.musicians.length)) her.push({ id: OBOE_CHAIR, musician: null, instrument: 'oboe', x: cx, z: cz, inside: false })
  const all = [...her, ...music.musicians.map((m): Seat => ({ id: m.id, musician: m, instrument: m.instrument, x: cx, z: cz, inside: false }))]

  if (music.bandstand !== null) {
    const r = BANDSTAND_R
    const inside = all.slice(0, BANDSTAND_SEATS)
    const around = all.slice(BANDSTAND_SEATS)
    // her seat front and centre; strings left, woodwinds in the middle behind her, brass and percussion at the back
    const rest = inside.filter((s) => s.musician).sort((a, b) => FAMILY_ORDER.indexOf(a.musician!.family) - FAMILY_ORDER.indexOf(b.musician!.family))
    const front = rest.filter((s) => s.musician!.family === 'strings' || s.musician!.family === 'woodwinds')
    const back = rest.filter((s) => s.musician!.family === 'brass' || s.musician!.family === 'percussion')
    // keep both rows to at most 8, so a big string section spills to the back row
    while (front.length > 8) back.unshift(front.pop()!)
    while (back.length > 8) front.push(back.shift()!)
    const herSeat = inside.find((s) => s.id === 'her')
    if (herSeat) Object.assign(herSeat, { x: cx, z: cz + r * 0.32, inside: true })
    const oboe = inside.find((s) => s.id === OBOE_CHAIR)
    if (oboe) Object.assign(oboe, { x: cx + MUSICIAN_SIZE * 1.1, z: cz + r * 0.32, inside: true })
    arc(front.length, cx, cz, r * 0.54).forEach((p, i) => Object.assign(front[i], p, { inside: true }))
    arc(back.length, cx, cz, r * 0.84).forEach((p, i) => Object.assign(back[i], p, { inside: true }))
    // the rest wait on the grass either side of it
    around.forEach((s, i) => {
      const side = i % 2 === 0 ? -1 : 1
      const k = Math.floor(i / 2)
      const col = k % 3
      const row = Math.floor(k / 3)
      s.x = cx + side * (r + 0.3 + col * 0.38)
      s.z = cz - 0.35 + (row % 3) * 0.35
    })
    return { lawn, bandstand: { x: cx, z: cz, r }, seats: [...inside.filter((s) => s.id === 'her'), ...inside.filter((s) => s.id !== 'her'), ...around] }
  }

  // no bandstand yet: a loose row on the grass by the path, her lilac seat first
  const width = lawn.x1 - lawn.x0
  const perRow = Math.max(1, Math.floor(width / 0.42) + 1)
  const rows = Math.ceil(all.length / perRow)
  const gapZ = Math.min(0.42, (lawn.z1 - lawn.z0 - 0.3) / Math.max(1, rows - 1 || 1))
  all.forEach((s, i) => {
    const row = Math.floor(i / perRow)
    const inRow = Math.min(perRow, all.length - row * perRow)
    const col = i - row * perRow
    const step = inRow > 1 ? Math.min(0.42, width / (inRow - 1)) : 0
    s.x = cx + (col - (inRow - 1) / 2) * step + (row % 2) * 0.1
    s.z = cz + (row - (rows - 1) / 2) * gapZ
  })
  return { lawn, bandstand: null, seats: all }
}

/** The oboe always gives the tuning A: hers, or the one beside her clarinet (D-0150 §3). */
export const givesTheA = (s: Pick<Seat, 'musician' | 'instrument'>) => !s.musician && s.instrument === 'oboe'

/** The seats drawn in 3D: at most the bandstand's 16 (D-0127 §5), with or without a bandstand; the flat view draws them all. */
export const seats3d = (p: MusicPlaces) => p.seats.slice(0, BANDSTAND_SEATS + AROUND_3D)
