import { useEffect, useRef, useState } from 'react'
import type { Leg } from '#/lib/darts/game'
import { legStartLine } from '#/lib/darts/caller'
import { WORLDS_FACTS, markFactSaid, recentFacts, worldsFact } from '#/lib/darts/worldsFacts'
import { Bookworm } from './Bookworm'
import { Flights } from './Flights'
import { legWhere } from './Sections'

/**
 * The walk-on (T-0150 Design §5): once per new leg, over the Darts page only. It shows and goes:
 * after 4 s by itself, or at once on a tap, click, Enter, Space or Escape. Not a dialog; it asks
 * nothing (D-0013). Focus goes to it and back to the Darts heading when it goes.
 */
export const WALK_ON_MS = 4000
/** a little longer when the Bookworm tells a World Championship fact (T-0215), to read it */
export const WALK_ON_FACT_MS = 8000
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
  const [fact] = useState(() => worldsFact(leg, recentFacts()))
  const done = useRef(onDone)
  done.current = onDone
  useEffect(() => {
    box.current?.focus()
    if (fact !== null) markFactSaid(fact)
    const t = setTimeout(() => done.current(), fact === null ? WALK_ON_MS : WALK_ON_FACT_MS)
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
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per walk-on
  }, [])
  const line = legStartLine(leg, nick)
  // the Bookworm tells the fact, not the caller (Hanna, 13 Dec 2026)
  const said = fact === null ? "" : ` ${worm} says: ${WORLDS_FACTS[fact]}`
  return (
    <div className="darts-walkon" ref={box} tabIndex={-1} role="status" onClick={() => done.current()} aria-label={`Leg ${leg.number}. ${nick} versus ${worm}. ${line}${said}`}>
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
        {fact !== null && (
          <div className="darts-walkon-fact">
            <Bookworm head size={30} />
            <p className="darts-walkon-bubble">
              <span className="darts-walkon-who">{worm}:</span> <span>{WORLDS_FACTS[fact]}</span>
            </p>
          </div>
        )}
        <p className="small-text darts-walkon-skip">Tap to skip</p>
      </div>
    </div>
  )
}
