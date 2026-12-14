import { Suspense, lazy, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { countLine, currentGlobe, globeLabel, globeYears, snowGlobes } from '#/lib/snowGlobes'
import type { GlobeYear } from '#/lib/snowGlobes'
import { useKeptDays } from '../KeptDaysContext'
import { GlobeButton, askTilt, tiltNeedsAsking, useReducedMotion } from './GlobeArt'

const GlobeRoom = lazy(() => import('./GlobeRoom').then((m) => ({ default: m.GlobeRoom })))

const WIDE = '(min-width: 700px)'
const subscribeWide = (cb: () => void) => {
  const m = typeof window !== 'undefined' ? window.matchMedia?.(WIDE) : undefined
  m?.addEventListener?.('change', cb)
  return () => m?.removeEventListener?.('change', cb)
}
const readWide = () => typeof window !== 'undefined' && !!window.matchMedia?.(WIDE).matches
const readPointerFine = () => typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: fine)').matches

interface Props {
  books: Book[]
  /** for tests: the day it is */
  today?: string
}

/**
 * The ❄️ Snow globes page (Hanna, 14 December 2026, T-0222, D-0141): this season's globe to
 * shake, worked out from her reading every time, and the way into the globe room.
 */
export function GlobesPage({ books, today = localDay() }: Props) {
  const kept = useKeptDays()
  const globes = useMemo(() => snowGlobes(books, today, kept), [books, today, kept])
  const globe = currentGlobe(globes, today)
  const reduce = useReducedMotion()
  const wide = useSyncExternalStore(subscribeWide, readWide, () => false)
  const [tiltAsk, setTiltAsk] = useState(false)
  useEffect(() => setTiltAsk(tiltNeedsAsking() && !!window.matchMedia?.("(pointer: coarse)").matches), [])
  const [room, setRoom] = useState(false)
  const opener = useRef<HTMLButtonElement | null>(null)
  const years = useMemo<GlobeYear[]>(() => globeYears(globes), [globes])
  const [demoYears, setDemoYears] = useState<GlobeYear[] | null>(null)
  // the dev demo's made-up past globe years (dev server only, ?globes=demo)
  useEffect(() => {
    if (import.meta.env.DEV) void import('#/lib/snowGlobesDemo').then((m) => setDemoYears(m.demoGlobeYears(window.localStorage, years)))
  }, [years])

  const closeRoom = () => {
    setRoom(false)
    requestAnimationFrame(() => opener.current?.focus())
  }
  const hint = wide || readPointerFine() ? 'Click or drag to shake it.' : 'Tap, drag or tilt your phone to shake it.'

  return (
    <div className="dashboard">
      <div className="aq-page globes-page">
        <header className="challenges-head">
          <h1>❄️ Snow globes</h1>
        </header>
        <section className="aq-card globes-card" aria-labelledby="globes-season">
          <h2 id="globes-season" className="aq-year">
            {globeLabel(globe.season, globe.year)}
          </h2>
          <div className="globes-stage">
            <GlobeButton globe={globe} size={wide ? 420 : 280} live={!reduce} />
          </div>
          <p className="globes-count">{countLine(globe)}</p>
          {!reduce && <p className="muted small-text globes-hint">{hint}</p>}
          {!reduce && tiltAsk && (
            <button
              type="button"
              className="btn small globes-tilt"
              onClick={() => {
                void askTilt().then((ok) => ok && setTiltAsk(false))
              }}
            >
              Shake by tilting
            </button>
          )}
        </section>
        <div className="globes-actions">
          <button ref={opener} type="button" className="btn primary" onClick={() => setRoom(true)}>
            Open the globe room
          </button>
        </div>
      </div>
      {room &&
        createPortal(
        <Suspense
          fallback={
            <div className="globe-room" role="dialog" aria-modal="true" aria-label="Globe room">
              <p className="globe-room-loading">Setting out the globes…</p>
            </div>
          }
        >
          <GlobeRoom years={demoYears ?? years} current={globe} onClose={closeRoom} reduce={reduce} />
        </Suspense>,
          document.body,
        )}
    </div>
  )
}
