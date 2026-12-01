import { useEffect, useRef, useState } from 'react'
import { localDay } from '#/lib/library'
import { usePractice } from '../PracticeContext'

/** What the polite status says after a change (T-0156 Design A1). */
export const practiceStatus = (on: boolean) => `Practised today, ${on ? 'ticked' : 'not ticked'}`

/**
 * "🎵 Practised today" (T-0156 Design A1, D-0125): one line in Reading today, a toggle for today
 * only. No count, no streak, nothing about missed days.
 */
export function PracticeLine({ today = localDay() }: { today?: string }) {
  const { days, tick, ready } = usePractice()
  const on = ready && days.has(today)
  const [status, setStatus] = useState('')
  const [hop, setHop] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  return (
    <>
      <button
        type="button"
        className={`practice-line small-text${on ? ' on' : ''}${hop ? ' hop' : ''}`}
        aria-pressed={on}
        aria-label="Practised today"
        disabled={!ready}
        onClick={() => {
          tick(!on)
          setStatus(practiceStatus(!on))
          if (!on) {
            setHop(true)
            clearTimeout(timer.current)
            timer.current = setTimeout(() => setHop(false), 600)
          }
        }}
      >
        <span className="practice-tick" aria-hidden>
          {on ? '✓' : ''}
        </span>
        <span aria-hidden>
          <span className="practice-note">🎵</span> Practised today
        </span>
      </button>
      <span className="visually-hidden" role="status" aria-live="polite">
        {status}
      </span>
    </>
  )
}
