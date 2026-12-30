import { useEffect, useRef, useState } from 'react'
import type { Painted } from '#/lib/blanket/painter'
import { quiltJob, quiltKey } from '#/lib/night/quiltJob'
import type { Quilt } from '#/lib/night/quilt'

/**
 * The crocheted sheep quilt, painted (T-0302): the page is there first, with the plain quilt; then the
 * painter and its artwork come, and the yarn fades in over it. When they can't come there is no message:
 * the plain quilt stays, and the next visit tries again.
 */

type Squares = Pick<Quilt, 'squares'>

/** More than 3 device px per px can't be seen, and costs memory. The blanket has the same; importing it would bring the painter along. */
export const deviceScale = () => Math.min(3, window.devicePixelRatio || 1)

/** Asks for one picture of the quilt, `px` device px per square. */
export async function paintQuilt(quilt: Squares, px: number, onGrass: boolean, file = false): Promise<Painted> {
  if (typeof createImageBitmap === 'undefined') throw new Error('no painting here')
  const { borrowPainter } = await import('#/lib/blanket/painter')
  const painter = borrowPainter()
  try {
    return await painter.paint({ do: 'quilt', ...quiltJob(quilt, px, onGrass), file })
  } finally {
    painter.close()
  }
}

/** The fade's length: after it the plain quilt under the yarn is taken away. */
const FADE = 200

/** What `make` makes of the painted quilt, for as long as it is this very quilt; `settled` once it has faded in. */
export function useQuiltYarn<T>(quilt: Squares, px: number, onGrass: boolean, make: (p: Painted) => Promise<T>, drop?: (made: T) => void) {
  const key = quiltKey(quilt)
  const [yarn, setYarn] = useState<{ key: string; made: T } | null>(null)
  const [settled, setSettled] = useState<string | null>(null)
  const last = useRef<T | null>(null)
  useEffect(() => () => void (last.current && drop?.(last.current)), []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!px) return
    let gone = false
    // two frames later: what she sees first is drawn by then
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        // on the grass it goes into a drawing, which wants a file
        paintQuilt(quilt, px, onGrass, onGrass)
          .then(async (p) => {
            if (gone) return p.bitmap.close()
            const made = await make(p)
            if (gone) return drop?.(made)
            const old = last.current
            last.current = made
            setYarn({ key, made })
            // once the new one is on the page
            if (old) setTimeout(() => drop?.(old), 1000)
          })
          .catch(() => {
            // offline: the plain quilt stays
          })
      })
    })
    return () => {
      gone = true
      cancelAnimationFrame(frame)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, px])
  // never the yarn of one season with the sheep of another
  const made = yarn?.key === key ? yarn.made : null
  const there = made !== null
  useEffect(() => {
    if (!there) return setSettled(null)
    const t = setTimeout(() => setSettled(key), FADE + 50)
    return () => clearTimeout(t)
  }, [there, key])
  return { made, settled: there && settled === key }
}
