import type { Musician } from '../garden/music'
import { FAMILY_OF, FAMILY_TINT, HER_TINT, INSTRUMENT_NAMES } from './instruments'
import type { Family, Instrument } from './instruments'
import { OBOE_CHAIR, oboeChair } from './seat'
import type { HerInstrument } from './seat'

/**
 * The concert view as instruments (Hanna, 2 December 2026): no figures any more, only big,
 * recognisable instruments standing in a row on the stage, each with its musician's colour as a
 * satin ribbon and the musician's name underneath; her own oboe in the middle of the front row, a
 * little bigger, with a star; when she plays the clarinet the oboe stands right of her (T-0281). Only arithmetic: `ConcertSlide` draws from it.
 */

/** Each instrument's drawing, in units of 100 = a woodwind's height: its width and how far it reaches above the floor. */
export const INSTRUMENT_BOX: Record<Instrument, { w: number; h: number }> = {
  oboe: { w: 30, h: 100 },
  clarinet: { w: 32, h: 100 },
  bassoon: { w: 44, h: 114 },
  flute: { w: 96, h: 62 },
  violin: { w: 54, h: 100 },
  cello: { w: 46, h: 106 },
  doubleBass: { w: 56, h: 118 },
  harp: { w: 62, h: 106 },
  trumpet: { w: 86, h: 66 },
  frenchHorn: { w: 76, h: 80 },
  tuba: { w: 58, h: 102 },
  glockenspiel: { w: 78, h: 72 },
  timpani: { w: 74, h: 74 },
}

/** The stage is this wide, in the drawing's own units. */
export const STAGE_W = 440
/** Her instrument is this much bigger than the rest. */
export const HER_SCALE = 1.15
/** At most this many instruments in one row; more go on a riser behind. */
export const PER_ROW = 7
const SIDE = 22
const GAP = 6
/** A name needs at least this much room, in units at scale 1. */
const NAME_ROOM = 48
const SKY = 44
const NAME_BAND = 16

const FAMILY_ORDER: Family[] = ['strings', 'woodwinds', 'brass', 'percussion']

export interface StagePlace {
  /** 'her' for her own instrument, OBOE_CHAIR for the oboe beside her clarinet, else the musician's id */
  id: string
  instrument: Instrument
  /** the ribbon's colour: the musician's family tint, hers lilac */
  colour: string
  /** the name underneath: the series, or "You" */
  name: string
  /** the instrument's middle, on the floor */
  x: number
  y: number
  /** units per drawing unit (100 = a woodwind's height) */
  scale: number
  /** the room for its name */
  slot: number
  her: boolean
}

export interface Stage {
  width: number
  height: number
  /** the floor line of each row, front row first */
  rows: number[]
  places: StagePlace[]
  /** the size of the names */
  font: number
}

/** "Your orchestra: oboe (you), glockenspiel (Dune), violin (Emma)", for a screen reader. */
export function orchestraWords(musicians: readonly Musician[], her: HerInstrument = 'oboe'): string {
  return `Your orchestra: ${[`${INSTRUMENT_NAMES[her].toLowerCase()} (you)`, ...(oboeChair(her, musicians.length) ? ['oboe (gives the A)'] : []), ...musicians.map((m) => `${INSTRUMENT_NAMES[m.instrument].toLowerCase()} (${m.series})`)].join(', ')}`
}

/** A name cut to fit its room: "The Lord of t…". */
export function fitName(name: string, room: number, font: number): string {
  const most = Math.max(4, Math.floor(room / (font * 0.56)))
  return name.length <= most ? name : `${name.slice(0, most - 1).trimEnd()}…`
}

/** Where every instrument stands: rows of at most 7, hers in the middle of the front row. */
export function concertStage(musicians: readonly Musician[], plays: HerInstrument = 'oboe'): Stage {
  const others = [...musicians].sort((a, b) => FAMILY_ORDER.indexOf(FAMILY_OF[a.instrument]) - FAMILY_ORDER.indexOf(FAMILY_OF[b.instrument]))
  // the oboe's chair beside her clarinet: one place more, in her own row
  const chair = oboeChair(plays, others.length) ? 1 : 0
  const n = others.length + 1 + chair
  const rowCount = Math.ceil(n / PER_ROW)
  // her row in front holds its share; the rest stand on risers behind
  const frontCount = Math.ceil(n / rowCount)
  const front = others.slice(0, frontCount - 1 - chair)
  const behind = others.slice(frontCount - 1 - chair)
  const left = front.slice(0, Math.floor((front.length + chair) / 2))
  const right = front.slice(left.length)
  type Item = { id: string; instrument: Instrument; colour: string; name: string; her: boolean }
  const item = (m: Musician): Item => ({ id: m.id, instrument: m.instrument, colour: FAMILY_TINT[FAMILY_OF[m.instrument]], name: m.series, her: false })
  const her: Item = { id: 'her', instrument: plays, colour: HER_TINT, name: 'You', her: true }
  const oboe: Item[] = chair ? [{ id: OBOE_CHAIR, instrument: 'oboe', colour: FAMILY_TINT.woodwinds, name: INSTRUMENT_NAMES.oboe, her: false }] : []
  const rowsOf: Item[][] = [[...left.map(item), her, ...oboe, ...right.map(item)]]
  const per = Math.ceil(behind.length / Math.max(1, rowCount - 1))
  for (let i = 0; i < behind.length; i += per) rowsOf.push(behind.slice(i, i + per).map(item))

  // one scale for the whole stage: as big as fits the widest row
  const avail = STAGE_W - 2 * SIDE
  const widthAt = (row: Item[], s: number) => row.reduce((sum, it) => sum + Math.max(INSTRUMENT_BOX[it.instrument].w * (it.her ? HER_SCALE : 1) * s, NAME_ROOM * Math.min(1, s)), 0) + GAP * (row.length - 1)
  let scale = rowCount === 1 ? 1.05 : 0.82
  while (scale > 0.3 && Math.max(...rowsOf.map((r) => widthAt(r, scale))) > avail) scale *= 0.95
  const font = Math.max(6, Math.min(9, 9 * scale))
  const tallest = (row: Item[]) => Math.max(...row.map((it) => INSTRUMENT_BOX[it.instrument].h * (it.her ? HER_SCALE : 1))) * scale
  const band = (row: Item[]) => tallest(row) + NAME_BAND + (row.some((it) => it.her) ? 14 * scale : 6)
  // rows from the back down to the front
  let y = SKY
  const floors: number[] = []
  for (let r = rowsOf.length - 1; r >= 0; r--) {
    y += band(rowsOf[r])
    floors[r] = y - NAME_BAND
  }
  const height = Math.max(y + 8, STAGE_W / 2.3)
  // with fewer rows than room, the stage rests on the floor at the bottom
  const drop = height - (y + 8)
  const rows = floors.map((f) => f + drop)
  const places: StagePlace[] = []
  rowsOf.forEach((row, r) => {
    const fit = Math.min(1, avail / widthAt(row, scale))
    const slots = row.map((it) => Math.max(INSTRUMENT_BOX[it.instrument].w * (it.her ? HER_SCALE : 1) * scale, NAME_ROOM * Math.min(1, scale)) * fit)
    const total = slots.reduce((a, b) => a + b, 0) + GAP * (row.length - 1)
    let x = (STAGE_W - total) / 2
    row.forEach((it, i) => {
      places.push({ ...it, x: x + slots[i] / 2, y: rows[r], scale: scale * fit * (it.her ? HER_SCALE : 1), slot: slots[i] })
      x += slots[i] + GAP
    })
  })
  return { width: STAGE_W, height, rows, places, font }
}
