import type { ArtSize, SizedArt } from './loadArt'
import { artAt, breather, loadArtwork, loadPicture } from './loadArt'
import type { At } from './flatBlanket'
import { SquareStore, paintFlat } from './flatBlanket'
import type { InBasket } from './paintBasket'
import { paintBasket } from './paintBasket'
import type { BedJob } from './paintBed'
import { paintBed } from './paintBed'
import type { Square } from './paintBook'
import { paintBall, paintProgress } from './paintBook'
import type { Slice } from './yarnArt'
import type { MacaronJob } from '../macaron/paintMacaron'
import type { QuiltJob } from '../night/paintQuilt'

/**
 * Paints everything of yarn away from the page (T-0293): in a worker, so that nothing on the page waits
 * for it. A browser without the canvas a worker needs (Safari before 16.4), or whose worker doesn't
 * start, paints on the page itself, in short pieces.
 */

export interface PieceJob {
  size: ArtSize
  /** Device px per square. */
  px: number
  cols: number
  rows: number
  /** The squares row by row, with one more all round: what lies next to the piece decides on its border. */
  squares: (Square | undefined)[]
  sparkles: number
}
export type Job =
  | ({ do: 'piece' } & PieceJob)
  | ({ do: 'bed' } & BedJob)
  | { do: 'basket'; books: InBasket[]; waiting: Square[]; width: number }
  /** A square still on the hook, flat. */
  | { do: 'progress'; size: ArtSize; px: number; book: InBasket }
  | { do: 'ball'; size: ArtSize; px: number; colour: string; which: 'ball' | 'ball2' | 'ball3' }
  /** The Night page's sheep quilt, whole; its artwork and its part of the painter are only fetched for it. */
  | ({ do: 'quilt' } & QuiltJob)
/** One macaron of the Macarons page is fetched in the same way, but answered differently: see Painter.macaron. */
type AnyJob = Job | ({ do: 'macaron' } & MacaronJob)

export interface Painted {
  bitmap: ImageBitmap
  /** Where its top left belongs, in device px. */
  x: number
  y: number
  /** Of a piece: the spots per square and of the border round it. */
  side: number
  rim: number
  /** The same picture as a file, when the job asks for one and it is painted in the worker. */
  file?: Blob
}
/** What a job gives: a macaron's bare spots, of everything else a picture. */
type Made = Painted | ImageData
export interface Painter {
  load: (size: ArtSize) => Promise<unknown>
  paint: (job: Job) => Promise<Painted>
  /**
   * One macaron as bare spots, not as an ImageBitmap (T-0311): on Hanna's iPhone one came out on a solid
   * black square. Small enough to copy, and how see-through each spot is can't get lost on the way.
   */
  macaron: (job: MacaronJob) => Promise<ImageData>
  close: () => void
}

/** The painting itself, on whichever side it runs. The last few sizes of the artwork are kept. */
export function painting(pause?: Slice) {
  const store = new SquareStore()
  const sized = new Map<string, Promise<SizedArt>>()
  let pictures: Promise<[ImageBitmap, ImageBitmap]> | undefined
  const artOf = (size: ArtSize, px: number): Promise<SizedArt> => {
    const key = `${size}${px}`
    let art = sized.get(key)
    if (!art) {
      art = loadArtwork(size).then((a) => artAt(a, px, pause))
      art.catch(() => sized.delete(key))
      sized.set(key, art)
      if (sized.size > 3) sized.delete(sized.keys().next().value!)
    }
    return art
  }
  return async (job: AnyJob): Promise<Made> => {
    const done = async (from: ImageBitmapSource, x = 0, y = 0, side = 0, rim = 0) => ({ bitmap: await createImageBitmap(from), x, y, side, rim })
    switch (job.do) {
      case 'piece': {
        const a = await artOf(job.size, job.px)
        const w = job.cols + 2
        const at: At = (c, r) => job.squares[(r + 1) * w + c + 1]
        return done(await paintFlat(a, at, 0, 0, job.cols, job.rows, store, pause, job.sparkles), -a.rim, -a.rim, a.side, a.rim)
      }
      case 'bed': {
        const { picture, x, y } = await paintBed(await loadArtwork('small'), job, pause)
        return done(picture, x, y)
      }
      case 'basket': {
        pictures ??= Promise.all([loadPicture('basket'), loadPicture('hook')])
        pictures.catch(() => (pictures = undefined))
        const [art, [basket, hook]] = await Promise.all([loadArtwork('small'), pictures])
        return done(await paintBasket(art, { basket, hook }, job.books, job.waiting, job.width, pause))
      }
      case 'progress': {
        const a = await artOf(job.size, job.px)
        return done(await paintProgress(a, job.book, job.book.parts, pause), 0, 0, a.side)
      }
      case 'ball':
        return done(await paintBall((await loadArtwork(job.size)).balls[job.which], job.colour, job.px))
      case 'quilt': {
        const { paintQuilt } = await import('../night/paintQuilt')
        const { picture, side, rim } = await paintQuilt(job, pause)
        // a page that moves lets a file wait for seconds, a worker makes it at once
        const file = job.file && 'convertToBlob' in picture ? await picture.convertToBlob() : undefined
        return { ...(await done(picture, -rim, -rim, side, rim)), file }
      }
      case 'macaron': {
        const { paintMacaron } = await import('../macaron/paintMacaron')
        return paintMacaron(job, pause)
      }
    }
  }
}

export type Ask = { id: number; job?: AnyJob; load?: ArtSize }
export type Answer = { id: number; painted?: Made; failed?: string }

/** The two kinds of answers, told apart by what was asked. */
const asking = (make: (job: AnyJob) => Promise<Made>): Pick<Painter, 'paint' | 'macaron'> => ({
  paint: (job) => make(job) as Promise<Painted>,
  macaron: (job) => make({ do: 'macaron', ...job }) as Promise<ImageData>,
})


export function makePainter(): Painter {
  if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return { load: loadArtwork, ...asking(painting(breather())), close: () => {} }
  const worker = new Worker(new URL('./painter.worker.ts', import.meta.url), { type: 'module' })
  const waiting = new Map<number, { what: Omit<Ask, 'id'>; done: (p?: Made) => void; fail: (e: Error) => void }>()
  let id = 0
  /** Set when the worker itself is broken: from then on the page paints. */
  let page: ((job: AnyJob) => Promise<Made>) | undefined
  const here = ({ job, load }: Omit<Ask, 'id'>): Promise<Made | undefined> => (job ? page!(job) : loadArtwork(load!).then(() => undefined))
  worker.onmessage = ({ data }: MessageEvent<Answer>) => {
    const w = waiting.get(data.id)
    waiting.delete(data.id)
    if (data.failed) w?.fail(new Error(data.failed))
    else w?.done(data.painted)
  }
  worker.onerror = (e) => {
    e.preventDefault()
    page ??= painting(breather())
    worker.terminate()
    for (const w of waiting.values()) here(w.what).then(w.done, w.fail)
    waiting.clear()
  }
  const ask = (what: Omit<Ask, 'id'>) =>
    page
      ? here(what)
      : new Promise<Made | undefined>((done, fail) => {
          waiting.set(++id, { what, done, fail })
          worker.postMessage({ id, ...what } satisfies Ask)
        })
  return { load: (load) => ask({ load }), ...asking(async (job) => (await ask({ job }))!), close: () => worker.terminate() }
}

let shared: { painter: Painter; users: number; timer?: ReturnType<typeof setTimeout> } | undefined
/** How long an unused painter keeps its artwork: she often opens the next thing right away. */
const REST = 20_000

/**
 * The one painter of the page, shared by the bed, the basket and the pop-ups, so the artwork is unpacked
 * once. `close` gives it back; it stops when nobody has used it for a while.
 */
export function borrowPainter(): Painter {
  const now = (shared ??= { painter: makePainter(), users: 0 })
  clearTimeout(now.timer)
  now.users++
  let closed = false
  return {
    load: now.painter.load,
    paint: now.painter.paint,
    macaron: now.painter.macaron,
    close: () => {
      if (closed) return
      closed = true
      if (--now.users > 0) return
      now.timer = setTimeout(() => {
        now.painter.close()
        if (shared === now) shared = undefined
      }, REST)
    },
  }
}
