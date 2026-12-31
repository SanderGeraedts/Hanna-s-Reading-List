import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode, RefObject } from 'react'

/**
 * The picture of a round toy where a flat drawing stood (T-0277, D-0170). The plain drawing is there
 * at once and stays until the picture is in, or for good when it can't come; a new picture (a fish that
 * falls asleep) takes over only when it is in as well. Only what comes near the screen is fetched.
 */

const there = new Set<string>()

/** `src` once it is in and `ref` is near the screen; the last one meanwhile, null when there is none yet. */
export function useToyPicture(src: string | undefined, ref: RefObject<Element | null>): string | null {
  const [shown, setShown] = useState<string | null>(null)
  const [near, setNear] = useState(false)
  useEffect(() => {
    if (near) return
    const el = ref.current
    // a piece of a drawing has no size of its own in every browser: its whole drawing has
    const box = el instanceof SVGElement ? (el.ownerSVGElement ?? el) : el
    if (!box || typeof IntersectionObserver === 'undefined') {
      setNear(true)
      return
    }
    const sight = new IntersectionObserver((all) => all.some((e) => e.isIntersecting) && setNear(true), { rootMargin: '300px' })
    sight.observe(box)
    return () => sight.disconnect()
  }, [near, ref])
  useEffect(() => {
    if (!near || !src) return
    if (there.has(src)) {
      setShown(src)
      return
    }
    let on = true
    const img = new Image()
    const done = () => {
      there.add(src)
      if (on) setShown(src)
    }
    img.onload = () => {
      if (img.decode) img.decode().then(done, done)
      else done()
    }
    img.src = src
    return () => {
      on = false
    }
  }, [near, src])
  return src ? shown : null
}

/** In the page. The box has the picture's size; the plain drawing stands in it as `plain` places it. */
export function ToyPicture({ src, plain, className = '', style }: { src?: string; plain?: ReactNode; className?: string; style?: CSSProperties }) {
  const ref = useRef<HTMLSpanElement>(null)
  const shown = useToyPicture(src, ref)
  return (
    <span ref={ref} className={`toy ${className}`} style={style} data-toy={shown ? 'picture' : 'plain'}>
      {shown ? <img src={shown} alt="" draggable={false} /> : plain}
    </span>
  )
}

/** In a drawing: the picture over the box (x, y, w, h), else the plain drawing as it is. */
export function ToyInDrawing({ src, x, y, w, h, children }: { src?: string; x: number; y: number; w: number; h: number; children?: ReactNode }) {
  const ref = useRef<SVGGElement>(null)
  const shown = useToyPicture(src, ref)
  return (
    <g ref={ref} className="toy-drawn" data-toy={shown ? 'picture' : 'plain'}>
      {shown ? <image href={shown} x={x} y={y} width={w} height={h} /> : children}
    </g>
  )
}
