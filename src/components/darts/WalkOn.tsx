import { useEffect, useRef } from 'react'
import type { Leg } from '#/lib/darts/game'
import { legStartLine } from '#/lib/darts/caller'
import { Bookworm } from './Bookworm'
import { Flights } from './Flights'
import { legWhere } from './Sections'

/**
 * The walk-on (T-0150 Design §5): once per new leg, over the Darts page only. It shows and goes:
 * after 4 s by itself, or at once on a tap, click, Enter, Space or Escape. Not a dialog; it asks
 * nothing (D-0013). Focus goes to it and back to the Darts heading when it goes.
 */
export const WALK_ON_MS = 4000
const KEY = 'hrl:darts:walkon'

/** the leg's key on this device */
export const legKey = (leg: Pick<Leg, 'match' | 'number' | 'start'>) => `${leg.match}-${leg.number}-${leg.start}`

export function walkOnSeen(leg: Pick<Leg, 'match' | 'number' | 'start'>): boolean {
  try {
    return localStorage.getItem(KEY) === legKey(leg)
  } catch {
    return false
  }
}

export function markWalkOnSeen(leg: Pick<Leg, 'match' | 'number' | 'start'>) {
  try {
    localStorage.setItem(KEY, legKey(leg))
  } catch {
    /* storage blocked: it shows again next visit */
  }
}

export function WalkOn({ leg, nick, worm, onDone }: { leg: Leg; nick: string; worm: string; onDone: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  const done = useRef(onDone)
  done.current = onDone
  useEffect(() => {
    box.current?.focus()
    const t = setTimeout(() => done.current(), WALK_ON_MS)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        e.preventDefault()
        done.current()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(t)
      window.removeEventListener('keydown', onKey)
    }
  }, [])
  const line = legStartLine(leg, nick)
  return (
    <div className="darts-walkon" ref={box} tabIndex={-1} role="status" onClick={() => done.current()} aria-label={`Leg ${leg.number}. ${nick} versus ${worm}. ${line}`}>
      <div className="darts-walkon-inner" aria-hidden>
        <p className="small-text">{legWhere(leg)}</p>
        <p className="darts-walkon-nick">
          <span className="darts-walkon-name">{nick}</span>
          <Flights size={36} />
        </p>
        <p className="darts-walkon-vs">
          vs {worm} <Bookworm head size={40} />
        </p>
        <p className="darts-walkon-line">{line}</p>
        <p className="small-text darts-walkon-skip">Tap to skip</p>
      </div>
    </div>
  )
}
