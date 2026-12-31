import { useEffect, useRef, useState } from 'react'
import { usePageVisible, usePhoneAtOnce, useReducedMotion, webglAvailable } from '../creatures/pageHooks'
import type { Stage } from './toyStage'

/** What a stage of moving toys gets from the page (`toyStage.ts`). */
export interface StageAt {
  canvas: HTMLCanvasElement
  /** the box the canvas fills */
  host: HTMLElement
  phone: boolean
  going: () => boolean
  onReady: () => void
  onLost: () => void
}

/** Later than the page itself: the pictures stand by then. */
const WAIT = 400
/** How often a canvas the phone took away is asked for again. */
const TRIES = 3

/**
 * The canvas over a few pictures in which their toys move (T-0277, D-0170). Three.js is fetched only
 * here. Nothing with reduced motion or without WebGL: the pictures are the whole of it then.
 * `start` fetches the stage and starts it; another `of` starts it anew.
 */
export function MovingToys({ of, start, onMoving, className = '' }: { of: string; start: (at: StageAt) => Promise<Stage>; onMoving: (yes: boolean) => void; className?: string }) {
  const still = useReducedMotion()
  const visible = usePageVisible()
  const phone = usePhoneAtOnce()
  const host = useRef<HTMLSpanElement>(null)
  const stage = useRef<Stage | null>(null)
  const [round, setRound] = useState(0)
  const now = useRef({ visible, start, onMoving })
  now.current = { visible, start, onMoving }

  useEffect(() => {
    const el = host.current
    if (still || !el) return
    let on = true
    let mine: Stage | null = null
    let canvas: HTMLCanvasElement | null = null
    const gone = () => {
      if (!on) return
      now.current.onMoving(false)
      canvas?.remove()
      // taken away while she was elsewhere: once more, from the start
      if (round < TRIES) setRound(round + 1)
    }
    const timer = window.setTimeout(() => {
      if (!webglAvailable()) return
      canvas = document.createElement('canvas')
      el.append(canvas)
      now.current
        .start({ canvas, host: el, phone, going: () => now.current.visible, onReady: () => on && now.current.onMoving(true), onLost: gone })
        .then(
          (s) => {
            if (!on) return s.stop()
            mine = s
            stage.current = s
          },
          // offline, or no room on the graphics card: the pictures stay
          () => canvas?.remove(),
        )
    }, WAIT)
    return () => {
      on = false
      window.clearTimeout(timer)
      now.current.onMoving(false)
      mine?.stop()
      stage.current = null
      canvas?.remove()
    }
  }, [of, still, phone, round])
  useEffect(() => {
    if (visible) stage.current?.wake()
  }, [visible])
  return still ? null : <span ref={host} className={`toys-moving ${className}`} aria-hidden="true" />
}
