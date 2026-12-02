import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { readingDays } from '#/lib/keptDays'
import {
  daysSinceReading,
  monsterChange,
  monsterMood,
  monsterNow,
  monsterScale,
  monsterSpines,
  munchLine,
  readMonsterSeen,
  writeMonsterSeen,
} from '#/lib/pileMonster'
import type { MonsterChange } from '#/lib/pileMonster'
import { useStreakDays } from './StreakContext'

/** Width of the monster at full size, in px. */
const FULL_PX = 150

/** useLayoutEffect in the browser (no flash of the new size before a munch), useEffect on the server. */
const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

const reducedMotion = () => {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

type Anim = { kind: 'munch' | 'gulp' | 'tap'; n: number }

/**
 * The pile monster (Hanna, 2 December 2026) in the pile block: a friendly little monster made of
 * her pile books' spines, as big as her pile (src/lib/pileMonster.ts). It munches and shrinks after
 * a finish from the pile, gulps and grows when a book joins, gets sleepy on days without reading,
 * wiggles and burps pages when tapped, and throws a party when the pile is empty. Plays once per
 * device (a localStorage mark); with reduced motion it just shows the new size.
 */
export function PileMonster({ books, today = localDay() }: { books: Book[]; today?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const now = useMemo(() => monsterNow(books, today), [books, today])
  const spines = useMemo(() => monsterSpines(books), [books])
  const streakDays = useStreakDays()
  const daysWithout = useMemo(() => daysSinceReading(readingDays(books, streakDays), today), [books, streakDays, today])
  const mood = monsterMood(now.count, daysWithout)

  const [shownCount, setShownCount] = useState(now.count)
  const [anim, setAnim] = useState<Anim | null>(null)
  const [party, setParty] = useState(false)
  const handled = useRef<{ key: string; change: MonsterChange } | null>(null)
  const counter = useRef(0)
  const loaded = books.length > 0

  useBrowserLayoutEffect(() => {
    // no books yet (still loading, or a brand-new shelf): nothing to remember
    if (!loaded) {
      setShownCount(now.count)
      return
    }
    const key = `${now.count}/${now.finishes}/${now.joins}`
    // worked out once per change, so StrictMode's second run doesn't lose the munch
    if (handled.current?.key !== key) {
      const change = monsterChange(readMonsterSeen(), now)
      writeMonsterSeen(change.seen)
      handled.current = { key, change }
    }
    const change = handled.current.change
    if (change.party) setParty(true)
    if (change.event === 'none' || reducedMotion()) {
      setShownCount(now.count)
      return
    }
    setShownCount(change.fromCount)
    setAnim({ kind: change.event, n: ++counter.current })
    const grow = window.setTimeout(() => setShownCount(now.count), change.event === 'munch' ? 900 : 250)
    const done = window.setTimeout(() => setAnim(null), 1900)
    return () => {
      window.clearTimeout(grow)
      window.clearTimeout(done)
    }
  }, [loaded, now])

  useEffect(() => {
    if (anim?.kind !== 'tap') return
    const t = window.setTimeout(() => setAnim(null), 1100)
    return () => window.clearTimeout(t)
  }, [anim])

  const tap = () => {
    if (anim && anim.kind !== 'tap') return
    setAnim({ kind: 'tap', n: ++counter.current })
  }

  const width = Math.round(FULL_PX * monsterScale(shownCount))
  const line = munchLine(now.count)
  const sleepyWords = mood === 'sleepy' ? ' It is very sleepy.' : mood === 'drowsy' ? ' It is a bit sleepy.' : ''

  return (
    <div className={`pile-monster mood-${mood}`}>
      <div className="pile-monster-stage">
        <button
          type="button"
          className="pile-monster-btn"
          onClick={tap}
          aria-label={`Your pile monster: ${line}.${sleepyWords} Tap to tickle it.`}
          style={{ width }}
        >
          <span className={`pm-inner${anim ? ` pm-${anim.kind}` : ''}`} key={anim?.n ?? 0}>
          <MonsterSvg uid={uid} spines={spines} mood={mood} />
          {anim?.kind === 'tap' && (
            <span className="pm-bubble" aria-hidden="true">
              *burp*
            </span>
          )}
          {anim?.kind === 'munch' && (
            <span className="pm-bubble" aria-hidden="true">
              munch!
            </span>
          )}
          {anim?.kind === 'gulp' && (
            <span className="pm-bubble" aria-hidden="true">
              gulp
            </span>
          )}
          </span>
        </button>
        {party && (
          <div className="pm-confetti" aria-hidden="true">
            {CONFETTI.map((c, i) => (
              <span key={i} style={{ left: `${c.x}%`, background: c.colour, animationDelay: `${c.delay}s` }} />
            ))}
          </div>
        )}
      </div>
      <p className="small-text pile-monster-line">{line}</p>
      {(mood === 'drowsy' || mood === 'sleepy') && <p className="muted small-text">Zzz… a page or two wakes it up</p>}
    </div>
  )
}

const CONFETTI = [
  { x: 8, colour: '#f4a6c0', delay: 0 },
  { x: 20, colour: '#9fd8b8', delay: 0.15 },
  { x: 32, colour: '#c8b6ef', delay: 0.05 },
  { x: 44, colour: '#ffd98a', delay: 0.3 },
  { x: 56, colour: '#a8d4f5', delay: 0.1 },
  { x: 68, colour: '#f4a6c0', delay: 0.25 },
  { x: 80, colour: '#9fd8b8', delay: 0.4 },
  { x: 92, colour: '#ffd98a', delay: 0.2 },
  { x: 14, colour: '#a8d4f5', delay: 0.5 },
  { x: 50, colour: '#c8b6ef', delay: 0.6 },
  { x: 86, colour: '#f4a6c0', delay: 0.55 },
]

const BODY = 'M22 72 C22 32 46 16 70 16 C94 16 118 32 118 72 C118 104 102 118 70 118 C38 118 22 104 22 72 Z'
const EYES = [
  { cx: 53, cy: 60 },
  { cx: 87, cy: 60 },
]
const EYE_R = 13

function MonsterSvg({ uid, spines, mood }: { uid: string; spines: string[]; mood: string }) {
  const stripe = 96 / spines.length
  const lid = mood === 'sleepy' ? 16 : mood === 'drowsy' ? 11 : 0
  return (
    <svg className="pm-svg" viewBox="0 0 140 130" aria-hidden="true">
      <defs>
        <clipPath id={`pm-body-${uid}`}>
          <path d={BODY} />
        </clipPath>
        <clipPath id={`pm-eyes-${uid}`}>
          {EYES.map((e) => (
            <circle key={e.cx} cx={e.cx} cy={e.cy} r={EYE_R} />
          ))}
        </clipPath>
      </defs>
      <ellipse cx={70} cy={124} rx={40} ry={4} className="pm-shadow" />
      {/* little feet */}
      <ellipse cx={52} cy={118} rx={10} ry={6} fill={spines[0]} className="pm-edge" />
      <ellipse cx={88} cy={118} rx={10} ry={6} fill={spines[spines.length - 1]} className="pm-edge" />
      {/* little arms */}
      <path d="M24 78 Q12 82 14 92" className="pm-arm" />
      <path d="M116 78 Q128 82 126 92" className="pm-arm" />
      {/* two little book-corner horns */}
      <rect x={42} y={10} width={9} height={14} rx={3} transform="rotate(-18 46 17)" fill={spines[Math.min(1, spines.length - 1)]} className="pm-edge" />
      <rect x={89} y={10} width={9} height={14} rx={3} transform="rotate(18 93 17)" fill={spines[Math.max(0, spines.length - 2)]} className="pm-edge" />
      <g className="pm-body">
        <g clipPath={`url(#pm-body-${uid})`}>
          {spines.map((c, i) => (
            <g key={i}>
              <rect x={22 + i * stripe} y={10} width={stripe + 0.6} height={112} fill={c} />
              <rect x={22 + i * stripe} y={34} width={stripe + 0.6} height={2.5} className="pm-band" />
              <rect x={22 + i * stripe} y={100} width={stripe + 0.6} height={2.5} className="pm-band" />
              {i > 0 && <line x1={22 + i * stripe} y1={10} x2={22 + i * stripe} y2={122} className="pm-seam" />}
            </g>
          ))}
          <ellipse cx={50} cy={36} rx={22} ry={12} className="pm-shine" />
        </g>
        <path d={BODY} className="pm-outline" />
      </g>
      {/* big friendly eyes */}
      {EYES.map((e) => (
        <g key={e.cx} className="pm-eye">
          <circle cx={e.cx} cy={e.cy} r={EYE_R} className="pm-eye-white" />
          <circle cx={e.cx + 1.5} cy={e.cy + 2} r={6.5} className="pm-pupil" />
          <circle cx={e.cx + 3.5} cy={e.cy - 0.5} r={2.2} className="pm-sparkle" />
        </g>
      ))}
      {lid > 0 && (
        <g clipPath={`url(#pm-eyes-${uid})`}>
          {EYES.map((e) => (
            <rect key={e.cx} x={e.cx - EYE_R} y={e.cy - EYE_R} width={EYE_R * 2} height={lid} fill={spines[0]} className="pm-lid" />
          ))}
        </g>
      )}
      <ellipse cx={40} cy={80} rx={7} ry={4} className="pm-cheek" />
      <ellipse cx={100} cy={80} rx={7} ry={4} className="pm-cheek" />
      {/* the mouth: a smile, and an open mouth for munching and burping */}
      <path d={mood === 'party' ? 'M58 82 Q70 98 82 82 Z' : 'M61 84 Q70 92 79 84'} className={mood === 'party' ? 'pm-smile pm-smile-big' : 'pm-smile'} />
      <g className="pm-mouth-open">
        <ellipse cx={70} cy={88} rx={10} ry={8} className="pm-mouth" />
        <ellipse cx={70} cy={92} rx={6} ry={3} className="pm-tongue" />
      </g>
      {/* the book being munched */}
      <rect x={104} y={70} width={14} height={18} rx={2} fill={spines[0]} className="pm-snack pm-edge" />
      {/* pages it burps */}
      <g className="pm-pages">
        <rect x={64} y={80} width={8} height={10} rx={1} className="pm-page pm-page-1" />
        <rect x={66} y={80} width={8} height={10} rx={1} className="pm-page pm-page-2" />
        <rect x={68} y={80} width={8} height={10} rx={1} className="pm-page pm-page-3" />
      </g>
      {mood === 'sleepy' && (
        <g className="pm-zzz">
          <text x={112} y={30}>z</text>
          <text x={120} y={18}>z</text>
          <text x={128} y={8}>Z</text>
        </g>
      )}
      {mood === 'party' && <path d="M61 18 L70 0 L79 18 Z" className="pm-hat" />}
    </svg>
  )
}
