import { openSheet } from '../blanket/loadArt'
import type { LightCount } from '../blanket/paintSquare'
import { byteOf, yarnTable } from '../blanket/paintSquare'
import type { Slice, YarnArt } from '../blanket/yarnArt'
import { emptyArt, resample } from '../blanket/yarnArt'
import type { MacaronColours, MacaronFace } from '../macarons'
import type { MacaronSheet } from './macaronArt'
import { MACARON_ART, MACARON_SHEETS } from './macaronArt'

/**
 * Paints one crocheted macaron with its face (T-0303, D-0164) with the blanket's yarn painter, from artwork
 * of its own. Fetched by painter.ts only for a macaron. What the face means, and the colours, are in
 * macarons.ts; how the artwork is made in scripts/blanket-art/macaron.js.
 */

/** `stand` = thick stitches and a large face, for the cake stand; `card` = the approved one, large, for the label. */
export type MacaronModel = 'stand' | 'card'
export interface MacaronJob {
  model: MacaronModel
  /** Device px across; never more than the artwork has. */
  px: number
  colours: MacaronColours
  face: MacaronFace
}

export interface MacaronPieces extends Pick<MacaronSheet, 'side' | 'off'> {
  pieces: Record<string, YarnArt>
}

const sheets = new Map<MacaronModel, Promise<MacaronPieces>>()
/** One download per model; a failed one is tried again the next time. */
function loadPieces(model: MacaronModel): Promise<MacaronPieces> {
  let p = sheets.get(model)
  if (!p) {
    p = read(model)
    sheets.set(model, p)
    p.catch(() => sheets.delete(model))
  }
  return p
}
async function read(model: MacaronModel): Promise<MacaronPieces> {
  const { side, at, off } = MACARON_SHEETS[model]
  const { read: piece, close } = await openSheet(`macaron-${model}`, at, MACARON_ART)
  const pieces: MacaronPieces['pieces'] = {}
  for (const name of Object.keys(at)) pieces[name] = await piece(name)
  close()
  return { side, off, pieces }
}

/** A piece at the size asked for, and where its top left belongs on the macaron. */
interface Placed extends YarnArt {
  x: number
  y: number
  counts: [LightCount, LightCount]
  tables: Map<string, Float32Array>
}
export type SizedMacaron = (name: string, pause?: Slice) => Promise<Placed>

/** The macaron `px` spots wide. Each piece is made when first asked for. */
export function macaronAt({ side, off, pieces }: MacaronPieces, px: number): SizedMacaron {
  const made = new Map<string, Promise<Placed>>()
  const step = side / px
  const make = async (name: string, pause?: Slice): Promise<Placed> => {
    const art = pieces[name]
    const [ox, oy] = off[name]
    // the whole new spots that it touches, and a few old ones of nothing round it
    const [x, y] = [Math.floor(ox / step), Math.floor(oy / step)]
    const [w, h] = [Math.min(px, Math.ceil((ox + art.w) / step)) - x, Math.min(px, Math.ceil((oy + art.h) / step)) - y]
    const room = Math.ceil(step) + 2
    const wide = emptyArt(art.w + 2 * room, art.h + 2 * room)
    if (name.endsWith('-shade')) {
      wide.light.fill(255)
      wide.cover.fill(255)
    }
    for (let r = 0; r < art.h; r++) for (const k of ['light', 'odd', 'cover'] as const) wide[k].set(art[k].subarray(r * art.w, (r + 1) * art.w), (r + room) * wide.w + room)
    const out = await resample(wide, { x: x * step - ox + room, y: y * step - oy + room, w: w * step, h: h * step }, w, h, pause)
    const counts: Placed['counts'] = [new Float32Array(256), new Float32Array(256)]
    for (let p = 0; p < w * h; p++) {
      counts[0][out.light[p]] += (out.cover[p] * out.odd[p]) / 65025
      counts[1][out.light[p]] += (out.cover[p] * (255 - out.odd[p])) / 65025
    }
    return { ...out, x, y, counts, tables: new Map() }
  }
  return (name, pause) => {
    let p = made.get(name)
    if (!p) made.set(name, (p = make(name, pause)))
    return p
  }
}

/** A round thing turns a whole side to the light, so it is painted a little darker; the thin thread of a face needs less contrast in itself. */
const TOY = { least: 1.5, darker: 3 }
const SEWN = { least: 1.25, darker: 0 }

/** Which pieces lie on the macaron, from below to above, with their one or two colours. */
export function piecesOf(face: MacaronFace, c: MacaronColours): [name: string, colours: [string, string?]][] {
  const eyes: [string, [string, string?]] = {
    open: ['open', [c.thread, c.shine]],
    happy: [face.glasses ? 'behind' : 'happy', [c.thread]],
    closed: ['closed', [c.thread, c.moon]],
  }[face.eyes] as [string, [string, string?]]
  return [['cheeks', [c.cheek]], eyes, ...(face.glasses ? ([['glasses', [c.glasses]]] as [string, [string]][]) : [])]
}

/** The painting itself: the yarn is solid, everything round it see-through. */
export async function paintMacaronWith(at: SizedMacaron, { px, colours, face }: Omit<MacaronJob, 'model'>, pause?: Slice): Promise<ImageData> {
  // linear light, already multiplied by how much of the spot is yarn
  const sum = new Float32Array(px * px * 4)
  const lay = async (name: string, [one, two = one]: [string, string?], { least, darker }: typeof TOY) => {
    const art = await at(name, pause)
    const table = (hex: string, part: 0 | 1) => {
      const key = part + hex
      let t = art.tables.get(key)
      if (!t) art.tables.set(key, (t = yarnTable(hex, art.counts[part], least, undefined, darker).linear))
      return t
    }
    const [a, b] = [table(one, 0), table(two, 1)]
    for (let y = 0, p = 0; y < art.h; y++)
      for (let x = 0, q = ((art.y + y) * px + art.x) * 4; x < art.w; x++, p++, q += 4) {
        const cover = art.cover[p] / 255
        if (!cover) continue
        const f = (art.odd[p] / 255) * cover
        const g = cover - f
        const i = art.light[p] * 3
        for (let c = 0; c < 3; c++) sum[q + c] = sum[q + c] * (1 - cover) + f * a[i + c] + g * b[i + c]
        sum[q + 3] = sum[q + 3] * (1 - cover) + cover
      }
    if (pause) await pause()
  }
  const shade = async (name: string) => {
    const art = await at(`${name}-shade`, pause)
    for (let y = 0, p = 0; y < art.h; y++)
      for (let x = 0, q = ((art.y + y) * px + art.x) * 4; x < art.w; x++, p++, q += 4) {
        const s = art.light[p] / 255
        for (let c = 0; c < 3; c++) sum[q + c] *= s
      }
  }
  await lay('macaron', [colours.shell, colours.middle], TOY)
  for (const [name, own] of piecesOf(face, colours)) {
    await shade(name)
    await lay(name, own, SEWN)
  }
  const image = new ImageData(px, px)
  for (let q = 0; q < sum.length; q += 4) {
    const cover = sum[q + 3]
    if (!cover) continue
    for (let c = 0; c < 3; c++) image.data[q + c] = byteOf(sum[q + c] / cover)
    image.data[q + 3] = Math.round(cover * 255)
  }
  return image
}

/** The last few sizes are kept: a stand has four, a label one. */
const sized = new Map<string, Promise<SizedMacaron>>()
export async function paintMacaron(job: MacaronJob, pause?: Slice): Promise<ImageData> {
  const px = Math.min(job.px, MACARON_SHEETS[job.model].side)
  const key = job.model + px
  let at = sized.get(key)
  if (!at) {
    at = loadPieces(job.model).then((p) => macaronAt(p, px))
    at.catch(() => sized.delete(key))
    sized.set(key, at)
    if (sized.size > 6) sized.delete(sized.keys().next().value!)
  }
  return paintMacaronWith(await at, { ...job, px }, pause)
}
