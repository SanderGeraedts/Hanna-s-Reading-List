import { useEffect, useState } from 'react'

/**
 * A short confetti burst when Hanna finishes a challenge (D-0064 §4, §5):
 * little paper rectangles in the medal colours falling from the top of the
 * page, once, then gone. `confetti()` can be called from anywhere; the one
 * `<ConfettiLayer />` on the page draws it.
 *
 * It asks nothing, takes no focus and closes itself, so it is not a pop-up
 * (D-0013). With `prefers-reduced-motion: reduce` it draws nothing at all:
 * the ring is already gold with a check, which is the state; the burst is only
 * the party. Our own design, no library, no sound.
 */

const EVENT = 'hannas-reading-list:confetti'

/**
 * One burst of confetti. `gold`: the bigger party for the last book of a series (T-0134,
 * D-0102 §4): golds only, a little more of it, a little longer.
 */
export function confetti(opts: { gold?: boolean } = {}) {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { gold: !!opts.gold } }))
}

interface Bit {
  /** where it starts, as a percentage of the width */
  left: number
  /** how far it falls, as a percentage of the height */
  fall: number
  drift: number
  width: number
  height: number
  spin: number
  delay: number
  colour: string
}

interface Burst {
  id: number
  bits: Bit[]
  /** how long each bit falls */
  ms: number
}

const BITS = 34
export const CONFETTI_MS = 1600
const COLOURS = ['var(--accent)', 'var(--text)', 'var(--medal-bronze)', 'var(--medal-silver)']
/** the gold burst (T-0134): golds only, more of it, longer */
export const GOLD_BITS = 52
export const GOLD_CONFETTI_MS = 2400
export const GOLD_COLOURS = ['var(--accent)', 'var(--medal-gold)', '#f3d98b', '#b9852c']

function makeBurst(id: number, gold = false): Burst {
  const colours = gold ? GOLD_COLOURS : COLOURS
  const count = gold ? GOLD_BITS : BITS
  const bits = Array.from({ length: count }, (_, i) => ({
    left: Math.round(((i + 0.5) / count) * 100 + (Math.random() * 6 - 3)),
    fall: 60 + Math.random() * 15,
    drift: Math.random() * 60 - 30,
    width: 5 + Math.random() * 6,
    height: 8 + Math.random() * 6,
    spin: Math.round(Math.random() * 720 - 360),
    delay: Math.round(Math.random() * 260),
    colour: colours[i % colours.length],
  }))
  return { id, bits, ms: gold ? GOLD_CONFETTI_MS : CONFETTI_MS }
}

export function ConfettiLayer() {
  const [bursts, setBursts] = useState<Burst[]>([])
  useEffect(() => {
    let next = 0
    const on = (e: Event) => {
      // no party for anyone who asked for less movement (D-0064 §4)
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
      const id = next++
      const burst = makeBurst(id, !!(e as CustomEvent<{ gold?: boolean } | null>).detail?.gold)
      setBursts((list) => [...list, burst])
      window.setTimeout(() => setBursts((list) => list.filter((b) => b.id !== id)), burst.ms + 400)
    }
    window.addEventListener(EVENT, on)
    return () => window.removeEventListener(EVENT, on)
  }, [])
  if (!bursts.length) return null
  return (
    <div className="confetti-layer" aria-hidden>
      {bursts.map((b) => (
        <div key={b.id} className={b.ms === CONFETTI_MS ? 'confetti-burst' : 'confetti-burst gold'}>
          {b.bits.map((bit, i) => (
            <span
              key={i}
              className="confetti-bit"
              style={
                {
                  left: `${bit.left}%`,
                  background: bit.colour,
                  '--fall': `${bit.fall}vh`,
                  '--drift': `${bit.drift}px`,
                  '--spin': `${bit.spin}deg`,
                  '--w': `${bit.width}px`,
                  '--h': `${bit.height}px`,
                  animationDelay: `${bit.delay}ms`,
                  animationDuration: `${b.ms}ms`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      ))}
    </div>
  )
}
