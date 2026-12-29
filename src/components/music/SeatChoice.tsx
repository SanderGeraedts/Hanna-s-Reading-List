import { useEffect, useId, useRef } from 'react'
import { INSTRUMENT_NAMES } from '#/lib/music/instruments'
import type { HerInstrument } from '#/lib/music/seat'
import { Kept } from '../settings/parts'

const CHOICES: readonly HerInstrument[] = ['oboe', 'clarinet']

/**
 * What she plays (T-0281 Design 1, 2 and 6): one line under the stage, and in this year the choice
 * between oboe and clarinet below it, opened by Change or by a tap on her own instrument. A pick
 * holds at once for the whole year; an earlier year only says what she played.
 */
export function SeatChoice({
  year,
  isNow,
  her,
  open,
  onOpen,
  onPick,
  ready,
  everywhere,
}: {
  year: number
  isNow: boolean
  her: HerInstrument
  open: boolean
  onOpen: (open: boolean) => void
  onPick: (instrument: HerInstrument) => void
  ready: boolean
  everywhere: boolean
}) {
  const id = useId()
  const box = useRef<HTMLDivElement>(null)
  const change = useRef<HTMLButtonElement>(null)
  const choice = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    // after a tap on the drawing the choice may be below the screen's edge
    choice.current?.scrollIntoView?.({ block: 'nearest' })
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      // only when she is here (or nowhere in particular, after a tap): not from a form or a dialog elsewhere
      const at = document.activeElement
      if (at && at !== document.body && !box.current?.contains(at)) return
      onOpen(false)
      change.current?.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onOpen])

  if (!isNow)
    return (
      <p className="small-text orchestra-seat-line">
        You played the {her} in {year}.
      </p>
    )
  return (
    <div className="orchestra-seat" ref={box}>
      <div className="orchestra-seat-row">
        <p className="orchestra-seat-line" aria-live="polite" aria-atomic="true">
          You play the <strong>{her}</strong>.
        </p>
        <button ref={change} type="button" className="btn small" aria-expanded={open} aria-controls={open ? id : undefined} disabled={!ready} onClick={() => onOpen(!open)}>
          {open ? 'Done' : 'Change'}
        </button>
      </div>
      {open && (
        <div className="orchestra-seat-choice" id={id} ref={choice}>
          <strong id={`${id}-q`}>What do you play?</strong>
          <div className="segmented" role="group" aria-labelledby={`${id}-q`}>
            {CHOICES.map((i) => (
              <button key={i} type="button" className={i === her ? 'active' : undefined} aria-pressed={i === her} onClick={() => onPick(i)}>
                {INSTRUMENT_NAMES[i]}
              </button>
            ))}
          </div>
          <p className="muted small-text">This year's orchestra changes with you. Earlier years keep what you played.</p>
          <Kept everywhere={everywhere} />
        </div>
      )}
    </div>
  )
}
