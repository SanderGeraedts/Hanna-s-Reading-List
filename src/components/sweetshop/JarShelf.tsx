import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { breather } from '#/lib/breather'
import type { Jar } from '#/lib/sweetShop'
import { paintJar } from '#/lib/sweets/paintJar'
import type { Sheet } from '#/lib/sweets/paintJar'
import { dotsOf, frameOf, isThere, jarSrc, loadPicture, loadSheet, readySheet, shadowSpot, shadowSrc, twinklesOf } from '#/lib/sweets/pictures'
import { PlainJar } from './PlainJar'

/** Painted a little before it comes into sight. */
const AHEAD = 500
/** The pictures come in this softly; until then the plain jars stand under them. */
const FADE = 220

/** Whether the shelf is in or near sight, `first` when the page opens; without a way to tell, it always is. */
function useNear(first: boolean) {
  const ref = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(() => first || typeof IntersectionObserver === 'undefined')
  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const seen = new IntersectionObserver((all) => setNear(all[all.length - 1].isIntersecting), { root: el.closest('.dashboard'), rootMargin: `${AHEAD}px 0px` })
    seen.observe(el)
    return () => seen.disconnect()
  }, [])
  return { ref, near }
}

/** Bare spots into an ordinary see-through canvas; not through an ImageBitmap, which came out black on an iPhone (T-0311). */
function canvasOf(sheet: Sheet, colour: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  const g = canvas.getContext('2d')
  if (!g) throw new Error('no painting here')
  const spots = new ImageData(sheet.w, sheet.h)
  paintJar(sheet, colour, spots.data)
  canvas.width = sheet.w
  canvas.height = sheet.h
  g.putImageData(spots, 0, 0)
  return canvas
}

/** Shows a painted canvas. */
function Painting({ canvas }: { canvas: HTMLCanvasElement }) {
  const ref = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => ref.current?.replaceChildren(canvas), [canvas])
  return <span className="sweet-jar-picture" aria-hidden ref={ref} />
}

/**
 * What a shelf last painted: the canvases themselves, by book, with the key of the jars they show. They are
 * made and kept here, not by the page's drawing, so whatever comes and goes on the shelf, a jar that counts
 * as painted has its painting.
 */
interface Paintings {
  key: string
  dots: number
  fresh: boolean
  day: ReadonlyMap<string, HTMLCanvasElement>
}

interface Props {
  row: readonly Jar[]
  /** the year's pictures, by book (jarFiles) */
  files: ReadonlyMap<string, string>
  /** in sight when the page opens */
  first: boolean
  perShelf: number
  /** px per unit of a jar */
  unit: number
  glass: string
  open: string | null
  onTap: (id: string, jar: HTMLButtonElement) => void
  children?: ReactNode
}

/**
 * One shelf of jars. The plain jars stand there first; once the shelf comes near, its pictures are
 * fetched and the day reads' jars are painted in their covers' colours. A shelf changes as a whole or not at all.
 */
export function JarShelf({ row, files, first, perShelf, unit, glass, open, onTap, children }: Props) {
  const { ref, near } = useNear(first)
  const dots = unit * Math.min(3, typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1)
  const jars = row.map((j) => ({ id: j.book.id, file: files.get(j.book.id)!, size: j.size, sleep: j.sleep, colour: j.lid }))
  // her books are made anew all the time: only what shows on the shelf counts (T-0311)
  const key = JSON.stringify(jars)
  const [painted, setPainted] = useState<Paintings>({ key: '', dots: 0, fresh: false, day: new Map() })
  // in a window of another size the jars she has are fitted until they are painted again
  const done = painted.key === key && row.length > 0
  const wanted = near && row.length > 0 && !(done && painted.dots === dots)
  // far from sight nothing is drawn: a shop of a hundred books would hold thousands of little shapes
  const plain = near && (!done || painted.fresh)

  useLayoutEffect(() => {
    if (!wanted) return
    const list = JSON.parse(key) as typeof jars
    const day = list.filter((j) => !j.sleep).map((j) => ({ ...j, dots: dotsOf(j.size, dots) }))
    const others = [...list.map((j) => shadowSrc(j.size)), ...list.filter((j) => j.sleep).map((j) => jarSrc(j.file))]
    // another year whose pictures are here already stands there at once
    const box = ref.current?.getBoundingClientRect()
    const inSight = !!box && box.top < window.innerHeight && box.bottom > 0
    if (inSight && others.every(isThere) && day.every((j) => readySheet(j.file, j.dots))) {
      try {
        setPainted({ key, dots, fresh: false, day: new Map(day.map((j) => [j.id, canvasOf(readySheet(j.file, j.dots)!, j.colour)])) })
      } catch {
        // the plain jars stay
      }
      return
    }
    let gone = false
    const work = async () => {
      const [sheets] = await Promise.all([Promise.all(day.map((j) => loadSheet(j.file, j.size, j.dots))), Promise.all(others.map(loadPicture))])
      const pause = breather()
      const made = new Map<string, HTMLCanvasElement>()
      for (const [i, j] of day.entries()) {
        await pause()
        if (gone) return
        made.set(j.id, canvasOf(sheets[i], j.colour))
      }
      if (!gone) setPainted((was) => ({ key, dots, fresh: was.key !== key, day: made }))
    }
    work().catch(() => {})
    return () => {
      gone = true
    }
  }, [wanted, key, dots, ref])

  useEffect(() => {
    if (!painted.fresh) return
    const t = setTimeout(() => setPainted((p) => ({ ...p, fresh: false })), FADE)
    return () => clearTimeout(t)
  }, [painted.fresh, painted.key])

  return (
    <div className={`sweet-shelf${done && painted.fresh ? ' is-new' : ''}`} ref={ref} style={{ '--per-shelf': perShelf } as CSSProperties}>
      {row.map((jar, i) => {
        const { id, file } = jars[i]
        const f = frameOf(jar.size, jar.sleep)
        const s = shadowSpot(jar.size, jar.sleep)
        const units = (n: number) => `calc(${n} * var(--u))`
        return (
          <button key={id} type="button" className={`sweet-jar${open === id ? ' is-open' : ''}`} aria-label={jar.book.title} aria-expanded={open === id} onClick={(e) => onTap(id, e.currentTarget)}>
            <span className="sweet-jar-art" style={{ width: units(f.w), height: units(f.h) }}>
              {done && <img className="sweet-jar-shadow" src={shadowSrc(jar.size)} alt="" style={{ left: units(s.left), bottom: units(s.bottom), width: units(s.w), height: units(s.h) }} />}
              <span className="sweet-jar-lift">
                {plain && <PlainJar jar={jar} glass={glass} />}
                {done && (jar.sleep ? <img className="sweet-jar-picture" src={jarSrc(file)} alt="" /> : <Painting canvas={painted.day.get(id)!} />)}
                {jar.sleep && done && near && twinklesOf(file).map(([x, y]) => <span key={`${x} ${y}`} className="sweet-twinkle sweet-glint" style={{ left: `${x * 100}%`, top: `${y * 100}%` }} />)}
              </span>
            </span>
          </button>
        )
      })}
      {children}
    </div>
  )
}
