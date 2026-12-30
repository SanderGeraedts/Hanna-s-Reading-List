import { useCallback, useEffect, useRef, useState } from 'react'
import type { Painted, Painter } from '#/lib/blanket/painter'
import type { MacaronModel } from '#/lib/macaron/paintMacaron'
import type { Macaron } from '#/lib/macarons'

/**
 * The crocheted macarons, painted (T-0303): the page is there first, with plain macarons; then the painter
 * and its artwork come and the yarn fades in, a whole year at once, stand and boxes. When it can't come there is no message:
 * the plain ones stay, and the next year she opens, or the next visit, tries again.
 */

/** Device px of the artwork, the most a macaron is painted with (MACARON_SHEETS, which only the painter loads). */
export const MOST: Record<MacaronModel, number> = { stand: 216, card: 448 }
/** The same in a closed gift box, where they are small and many: together with an opened box they fit in KEEP. */
const MOST_IN_BOX = 110
/** What is painted stays for this visit, up to this many bytes; what is on show always does. */
const KEEP = 8 * 1024 * 1024
/** The fade's length: after it the plain macaron under the yarn is taken away. */
const FADE = 200
/** While the window is being pulled wider, the yarn she has is fitted. */
const RESIZE_PAUSE = 200

export const deviceScale = () => Math.min(3, window.devicePixelRatio || 1)

/** Where it lies when not on the stand or a label: in a closed gift box, or in the open one. There it is shown in another size. */
export type Place = 'box' | 'open'

/** One macaron painted, for one place: everything that shows on it. Another day or title is the same picture. */
export const yarnKey = (m: Macaron, model: MacaronModel, place?: Place) => [model, place, m.book.id, m.face.eyes, m.face.glasses, ...Object.values(m.colours)].join()

export interface Wanted {
  macaron: Macaron
  model: MacaronModel
  place?: Place
  /** CSS px across. */
  width: number
}

export interface Yarn {
  canvasOf: (key: string) => HTMLCanvasElement | undefined
  /** Just there: it fades in over the plain one. */
  isNew: (key: string) => boolean
  /** Paints what isn't there yet at this size; the answer stops it. `stay` = these are on the page until the next ones. */
  want: (list: Wanted[], stay?: boolean) => () => void
}

export function useMacaronYarn(): Yarn {
  const kept = useRef(new Map<string, HTMLCanvasElement>())
  const onPage = useRef<ReadonlySet<string>>(new Set())
  /** An opened box and a label, for as long as they are open. */
  const onShow = useRef(new Set<ReadonlySet<string>>())
  const painter = useRef<Painter | null>(null)
  const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set())
  const [, redraw] = useState(0)

  // lent for as long as the page is open: the first label shouldn't wait for a new painter
  useEffect(
    () => () => {
      painter.current?.close()
      painter.current = null
    },
    [],
  )

  const want = useCallback((list: Wanted[], stay = false) => {
    const all = list.map(({ macaron, model, place, width }) => ({ key: yarnKey(macaron, model, place), macaron, model, px: Math.min(place === 'box' ? MOST_IN_BOX : MOST[model], Math.round(width * deviceScale())) }))
    const keys = new Set(all.map((a) => a.key))
    if (stay) onPage.current = keys
    else onShow.current.add(keys)
    const letGo = () => void onShow.current.delete(keys)
    for (const { key } of all) {
      // the longest unused one goes first
      const had = kept.current.get(key)
      if (had) kept.current.set(key, (kept.current.delete(key), had))
    }
    const todo = all.filter((a) => a.px > 0 && kept.current.get(a.key)?.width !== a.px)
    if (!todo.length) return letGo
    let gone = false
    const paint = async () => {
      if (typeof createImageBitmap === 'undefined') throw new Error('no painting here')
      const [{ borrowPainter }, { breather }] = await Promise.all([import('#/lib/blanket/painter'), import('#/lib/blanket/loadArt')])
      if (gone) return
      const p = (painter.current ??= borrowPainter())
      const done = await Promise.allSettled(todo.map(({ macaron, model, px }) => p.paint({ do: 'macaron', model, px, colours: macaron.colours, face: macaron.face })))
      const made = done.map((d) => (d.status === 'fulfilled' ? d.value : null))
      // a year comes as a whole or not at all
      if (gone || made.includes(null)) return made.forEach((m) => m?.bitmap.close())
      const pause = breather()
      const put: [string, HTMLCanvasElement][] = []
      for (const [i, m] of (made as Painted[]).entries()) {
        put.push([todo[i].key, canvasWith(m.bitmap)])
        await pause()
      }
      if (gone) return
      const added = new Set(put.map(([key]) => key).filter((key) => !kept.current.has(key)))
      for (const [key, c] of put) kept.current.set(key, (kept.current.delete(key), c))
      tidy(kept.current, [onPage.current, ...onShow.current])
      setFresh(added)
      redraw((n) => n + 1)
      if (added.size) setTimeout(() => setFresh((now) => (now === added ? new Set() : now)), FADE + 50)
    }
    const start = () => void paint().catch(() => {})
    // two frames later: what she sees first is drawn by then
    let frame = 0
    const wait = todo.every((a) => kept.current.has(a.key)) ? setTimeout(start, RESIZE_PAUSE) : void (frame = requestAnimationFrame(() => (frame = requestAnimationFrame(start))))
    return () => {
      gone = true
      letGo()
      clearTimeout(wait ?? undefined)
      cancelAnimationFrame(frame)
    }
  }, [])

  return { canvasOf: (key) => kept.current.get(key), isNew: (key) => fresh.has(key), want }
}

/** The painted picture moves into a canvas as it is, without a copy. */
function canvasWith(bitmap: ImageBitmap): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = bitmap.width
  c.height = bitmap.height
  c.getContext('bitmaprenderer')!.transferFromImageBitmap(bitmap)
  return c
}

function tidy(kept: Map<string, HTMLCanvasElement>, stay: ReadonlySet<string>[]) {
  let bytes = 0
  for (const c of kept.values()) bytes += c.width * c.height * 4
  for (const [key, c] of kept) {
    if (bytes <= KEEP) break
    if (stay.some((keys) => keys.has(key)) || c.isConnected) continue
    bytes -= c.width * c.height * 4
    kept.delete(key)
    c.width = c.height = 0
  }
}
