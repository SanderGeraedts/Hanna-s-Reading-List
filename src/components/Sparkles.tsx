import { useEffect, useRef, useState } from 'react'

/**
 * Little magic moments: a burst of golden sparkles when Hanna finishes a book
 * or makes a wish. `sparkle()` can be called from anywhere; the one
 * `<SparkleLayer />` on the page draws the burst. Our own design, no
 * characters or logos.
 */

const EVENT = 'hannas-reading-list:sparkle'

/** A burst of sparkles, by default in the middle of the screen (where a taken-out book shows). */
export function sparkle(at?: { x: number; y: number } | null, kind: 'gold' | 'dust' = 'gold') {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { at: at ?? null, kind } }))
}

/** A little puff of dust, blown off a book that waited long on her pile (dust.ts). */
export const puffDust = () => sparkle(null, 'dust')

interface Burst {
  id: number
  x: number
  y: number
  dust: boolean
  bits: Array<{ dx: number; dy: number; size: number; delay: number; star: boolean }>
}

const BITS = 26
const LIFE_MS = 1400

function makeBurst(id: number, x: number, y: number, dust = false): Burst {
  const bits = Array.from({ length: BITS }, (_, i) => {
    const angle = (i / BITS) * Math.PI * 2 + Math.random() * 0.4
    const dist = 60 + Math.random() * 90
    return {
      dx: Math.cos(angle) * dist,
      // a little upward drift, like fairy dust
      dy: Math.sin(angle) * dist - 30,
      size: 6 + Math.random() * 10,
      delay: Math.random() * 180,
      star: !dust && i % 3 === 0,
    }
  })
  return { id, x, y, dust, bits }
}

export function SparkleLayer() {
  const [bursts, setBursts] = useState<Burst[]>([])
  useEffect(() => {
    let next = 0
    const on = (e: Event) => {
      const { at, kind } = (e as CustomEvent<{ at: { x: number; y: number } | null; kind: 'gold' | 'dust' }>).detail
      const id = next++
      const b = makeBurst(id, at?.x ?? window.innerWidth / 2, at?.y ?? window.innerHeight * 0.45, kind === 'dust')
      setBursts((list) => [...list, b])
      window.setTimeout(() => setBursts((list) => list.filter((x) => x.id !== id)), LIFE_MS + 300)
    }
    window.addEventListener(EVENT, on)
    return () => window.removeEventListener(EVENT, on)
  }, [])
  // an open pop-up lies over everything, whatever its z-index: each burst goes on top of it again
  const layer = useRef<HTMLDivElement>(null)
  const last = bursts[bursts.length - 1]?.id
  useEffect(() => {
    const el = layer.current
    if (last === undefined || !el || typeof el.showPopover !== 'function') return
    if (el.matches(':popover-open')) el.hidePopover()
    el.showPopover()
  }, [last])
  if (!bursts.length) return null
  return (
    <div className="sparkle-layer" ref={layer} popover="manual" aria-hidden>
      {bursts.map((b) => (
        <div key={b.id} className={b.dust ? 'sparkle-burst dust' : 'sparkle-burst'} style={{ left: b.x, top: b.y }}>
          {!b.dust && <span className="sparkle-glow" />}
          {b.bits.map((s, i) => (
            <span
              key={i}
              className={s.star ? 'sparkle-bit star' : 'sparkle-bit'}
              style={
                {
                  '--dx': `${s.dx}px`,
                  '--dy': `${s.dy}px`,
                  '--size': `${s.size}px`,
                  animationDelay: `${s.delay}ms`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      ))}
    </div>
  )
}
