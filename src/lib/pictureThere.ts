/**
 * Which pictures are there: a drawing shows a broken-picture sign for one that doesn't come, so each is asked for
 * once, unpacked, and only then drawn (T-0304, D-0167; shared with the instruments since T-0282).
 */
const there = new Set<string>()
const asked = new Set<string>()
const waiting = new Set<() => void>()

export const isThere = (src: string) => there.has(src)

/** Asks for a picture, and tells everybody once it is there. One that fails is asked for again the next time. */
export function fetchPicture(src: string, tell: () => void): () => void {
  waiting.add(tell)
  if (!there.has(src) && !asked.has(src)) {
    asked.add(src)
    const img = new Image()
    const done = () => {
      there.add(src)
      for (const w of [...waiting]) w()
    }
    img.onload = () => {
      if (img.decode) img.decode().then(done, done)
      else done()
    }
    img.onerror = () => asked.delete(src)
    img.src = src
  }
  return () => waiting.delete(tell)
}
