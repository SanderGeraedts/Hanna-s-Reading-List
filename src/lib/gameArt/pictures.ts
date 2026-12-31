import { useEffect, useSyncExternalStore } from 'react'
import { GAMES_ART } from './gameArt'
import { bookFile } from './names'
import { coloursOf, paintBook } from './paintBook'

/**
 * The pictures of the walled garden's things and of what goes in the box in Packing (T-0280, D-0172), rendered
 * beforehand by `scripts/render-games.mjs`. The offline worker (public/sw.js) keeps the folder for good, so the
 * address carries the version.
 *
 * Which pictures are in is kept here, for the whole visit, and never by the page that shows them: a page may go away
 * and come back, or stand empty first, and still shows what is there. Until a picture is in, or when it can't come,
 * the page draws the thing plainly.
 */
export const gameSrc = (file: string) => `/games/${file}.webp?v=${GAMES_ART}`

const there = new Map<string, HTMLImageElement>()
const asked = new Set<string>()
const failed = new Set<string>()
const watching = new Set<() => void>()

/** Asks for a picture once; one that failed is asked for again the next time, or when the signal is back. */
export function askFor(src: string) {
  if (there.has(src) || asked.has(src) || typeof Image === 'undefined') return
  asked.add(src)
  failed.delete(src)
  const img = new Image()
  const done = () => {
    there.set(src, img)
    asked.delete(src)
    for (const tell of [...watching]) tell()
  }
  img.onload = () => {
    if (img.decode) img.decode().then(done, done)
    else done()
  }
  img.onerror = () => {
    asked.delete(src)
    failed.add(src)
  }
  img.src = src
}

function watch(tell: () => void) {
  if (!watching.size) globalThis.addEventListener?.('online', again)
  watching.add(tell)
  return () => {
    watching.delete(tell)
    if (!watching.size) globalThis.removeEventListener?.('online', again)
  }
}
const again = () => [...failed].forEach(askFor)

/** A picture's address once it is in, null until then. */
export function useGamePicture(file: string | null): string | null {
  const src = file && gameSrc(file)
  useEffect(() => {
    if (src) askFor(src)
  }, [src])
  return useSyncExternalStore(
    watch,
    () => (src && there.has(src) ? src : null),
    () => null,
  )
}

/** Fetches what is about to be shown (the other way round, what two twins grow into), so nothing blinks. */
export function useGamePicturesSoon(files: readonly string[]) {
  const key = [...new Set(files)].sort().join(' ')
  useEffect(() => {
    if (key) for (const f of key.split(' ')) askFor(gameSrc(f))
  }, [key])
}

/** The painted books of this visit; the oldest goes when there are many. */
const painted = new Map<string, string>()
const MOST = 80

/** A book in its own colours as a picture's address; null when this browser can't paint it. */
export function paintedBook(img: HTMLImageElement, w: number, h: number, colour: string, accent?: string): string | null {
  const key = `${w}x${h} ${colour} ${accent ?? ''}`
  const had = painted.get(key)
  if (had) return had
  try {
    const c = document.createElement('canvas')
    c.width = img.naturalWidth
    c.height = img.naturalHeight
    const g = c.getContext('2d', { willReadFrequently: true })
    if (!g || !c.width) return null
    g.drawImage(img, 0, 0)
    const high = c.height / 4
    const { data } = g.getImageData(0, 0, c.width, c.height)
    c.height = high
    const page = g.createImageData(c.width, high)
    paintBook(data, c.width, high, coloursOf(colour, accent), page.data)
    g.putImageData(page, 0, 0)
    const url = c.toDataURL()
    if (painted.size >= MOST) painted.delete(painted.keys().next().value!)
    painted.set(key, url)
    return url
  } catch {
    return null
  }
}

/** A book's picture (w by h cells) in its colours once it is in, null until then. */
export function useBookPicture(w: number, h: number, colour: string, accent?: string): string | null {
  const src = useGamePicture(bookFile(w, h))
  const img = src && there.get(src)
  return img ? paintedBook(img, w, h, colour, accent) : null
}
