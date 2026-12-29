import { useEffect, useRef, useState } from 'react'
import type { Book } from '#/lib/library'
import { ROUND } from './Dialog'
import { markNewYearSeen, msToMidnight, newYearDue, readNewYearSeen, yearTotals } from '#/lib/newYear'

/**
 * New Year's fireworks (Hanna, 12 December 2026, T-0204): at midnight, or the first time she opens
 * the site on 1 January, a few seconds of pastel fireworks over the shelf, then a "2027!" card with
 * the year that just ended. Once per device. A light 2D canvas, no 3D; with reduced motion only the
 * card. A tap ends the fireworks; the card is small and closes with ✕, so the shelf stays hers.
 */

/** how long the fireworks last */
export const FIREWORKS_MS = 4500

const PASTELS = ['#f2b8d4', '#a8e6c9', '#c9b3f0', '#ffe8a3', '#a7d3f2', '#ffc9a8']

const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** On the dev server only: `?preview=new-year` shows them on every visit. */
const previewing = () => !!import.meta.env.DEV && typeof window !== 'undefined' && (window as unknown as Record<string, unknown>).__hrlDevPreview === 'new-year'

const storage = () => (typeof localStorage === 'undefined' ? undefined : localStorage)

/** The new year whose fireworks are due now on this device, checked again at midnight and when the page comes back into view. */
function useNewYearDue(): number | null {
  const [due, setDue] = useState<number | null>(null)
  useEffect(() => {
    const check = () => setDue(newYearDue(new Date(), previewing() ? null : readNewYearSeen(storage())))
    check()
    const now = new Date()
    const midnight = now.getMonth() === 11 && now.getDate() === 31 ? setTimeout(check, msToMidnight(now) + 500) : undefined
    const seen = () => document.visibilityState === 'visible' && check()
    document.addEventListener('visibilitychange', seen)
    return () => {
      if (midnight) clearTimeout(midnight)
      document.removeEventListener('visibilitychange', seen)
    }
  }, [])
  return due
}

interface Spark {
  x: number
  y: number
  vx: number
  vy: number
  color: string
  born: number
}

/** A few bursts of pastel sparks on a canvas, for `ms`; then `onDone`. */
function Fireworks({ onDone }: { onDone: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const done = useRef(onDone)
  done.current = onDone
  useEffect(() => {
    const c = canvas.current
    const ctx = c?.getContext?.('2d')
    const end = setTimeout(() => done.current(), FIREWORKS_MS)
    if (!c || !ctx || typeof requestAnimationFrame === 'undefined') return () => clearTimeout(end)
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const w = c.clientWidth || window.innerWidth
    const h = c.clientHeight || window.innerHeight
    c.width = w * dpr
    c.height = h * dpr
    ctx.scale(dpr, dpr)
    const sparks: Spark[] = []
    // seven bursts, one every half second, across the top of the room
    const bursts = Array.from({ length: 7 }, (_, i) => ({ at: i * 480, x: w * (0.15 + Math.random() * 0.7), y: h * (0.15 + Math.random() * 0.35), color: PASTELS[i % PASTELS.length] }))
    const start = performance.now()
    let fired = 0
    let frame = 0
    const tick = () => {
      // by the clock, not by frames: a slow phone shows the same fireworks, only fewer frames of them
      const now = performance.now()
      const age = now - start
      while (fired < bursts.length && bursts[fired].at <= age) {
        const b = bursts[fired++]
        for (let k = 0; k < 44; k++) {
          const a = (k / 44) * Math.PI * 2
          const v = 110 + Math.random() * 90
          sparks.push({ x: b.x, y: b.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, color: k % 5 === 0 ? '#fffaf3' : b.color, born: start + b.at })
        }
      }
      ctx.clearRect(0, 0, w, h)
      for (const s of sparks) {
        const dt = (now - s.born) / 1000
        const life = dt / 1.5
        if (life >= 1 || dt < 0) continue
        // out fast, slowing down, then drifting down
        const spread = (1 - Math.exp(-2.2 * dt)) / 2.2
        const x = s.x + s.vx * spread
        const y = s.y + s.vy * spread + 45 * dt * dt
        const r = 3.6 * (1 - life * 0.5)
        ctx.fillStyle = s.color
        // a soft glow round each spark, then the spark
        ctx.globalAlpha = (1 - life) * 0.3
        ctx.beginPath()
        ctx.arc(x, y, r * 2.4, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = 1 - life
        ctx.beginPath()
        ctx.arc(x, y, r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
      if (age < FIREWORKS_MS) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      clearTimeout(end)
      cancelAnimationFrame(frame)
    }
  }, [])
  return (
    <div className="ny-fireworks" aria-hidden onClick={() => done.current()}>
      <canvas ref={canvas} className="ny-fireworks-canvas" />
    </div>
  )
}

/** The "2027!" card: the year that just ended, and its year story. */
export function NewYearCard({ year, books, onStory, onClose }: { year: number; books: readonly Book[]; onStory?: (year: number) => void; onClose: () => void }) {
  const last = year - 1
  const t = yearTotals(books, last)
  return (
    <section className="ny-card" aria-labelledby="ny-card-title">
      <button type="button" className={`${ROUND} ny-card-close`} aria-label="Close" onClick={onClose}>
        ×
      </button>
      <h2 id="ny-card-title">{year}!</h2>
      <p>Happy New Year! 🎆</p>
      <p className="small-text">
        Your {last}: {t.books} {t.books === 1 ? 'book' : 'books'} finished and {t.pages.toLocaleString('en-GB')} pages.
      </p>
      {onStory && (
        <button
          type="button"
          className="btn small"
          onClick={() => {
            onStory(last)
            onClose()
          }}
        >
          Play your {last} story
        </button>
      )}
    </section>
  )
}

/** Mounted over the shelf; `shown`: the shelf is on screen, so they wait until she is on it. */
export function NewYearFireworks({ books, shown, onStory }: { books: readonly Book[]; shown: boolean; onStory?: (year: number) => void }) {
  const due = useNewYearDue()
  const [phase, setPhase] = useState<'wait' | 'fireworks' | 'card' | 'done'>('wait')
  useEffect(() => {
    if (due === null || !shown || phase !== 'wait') return
    markNewYearSeen(storage(), due)
    setPhase(reducedMotion() ? 'card' : 'fireworks')
  }, [due, shown, phase])
  if (due === null || phase === 'wait' || phase === 'done') return null
  return (
    <>
      {phase === 'fireworks' && <Fireworks onDone={() => setPhase('card')} />}
      <NewYearCard year={due} books={books} onStory={onStory} onClose={() => setPhase('done')} />
    </>
  )
}
