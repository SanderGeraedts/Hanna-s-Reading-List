import type { Art } from './paintGarden'

/**
 * The garden's pictures, fetched and unpacked outside the page's own time and kept while the app is open
 * (T-0288 Design §9). A picture that failed is `null`; the next garden tries it again.
 */

const kept = new Map<string, Art | null>()
const under = new Map<string, Promise<void>>()

/** Fetches one picture as a bitmap, so painting never has to unpack it; an old browser takes the long way. */
async function fetchArt(src: string): Promise<Art> {
  if (typeof createImageBitmap === 'function') {
    const r = await fetch(src)
    if (!r.ok) throw new Error(`No picture at ${src}`)
    return createImageBitmap(await r.blob())
  }
  const img = new Image()
  img.src = src
  await img.decode()
  return img
}

function get(src: string): Promise<void> {
  if (kept.get(src)) return Promise.resolve()
  let p = under.get(src)
  if (!p) {
    p = fetchArt(src)
      .then(
        (a) => void kept.set(src, a),
        () => void kept.set(src, null),
      )
      .finally(() => under.delete(src))
    under.set(src, p)
  }
  return p
}

/** A picture that is there. */
export const artOf = (src: string): Art | null | undefined => kept.get(src)
/** A picture that is still on its way. */
export const isWaiting = (src: string) => under.has(src)

/** Fetches them all; true when they have all come or failed, false when some still hadn't after `within` ms. */
export async function loadArt(srcs: readonly string[], within?: number): Promise<boolean> {
  const all = Promise.all(srcs.map(get)).then(() => true)
  if (within === undefined) return all
  return Promise.race([all, new Promise<boolean>((r) => setTimeout(() => r(false), within))])
}
