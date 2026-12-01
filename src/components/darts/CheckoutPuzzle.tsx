import { useEffect, useMemo, useState } from 'react'
import { checkoutOfTheDay, practiceCheckout } from '#/lib/darts/checkout'
import { MAX_DARTS, checkWithRoutes, dartLabel, dartValue, resultLine, routesKey, solvedKey, wayToShow, withSolved } from '#/lib/darts/checkoutPuzzle'
import type { PuzzleDart, PuzzleResult, Ring, SolvedRoutes } from '#/lib/darts/checkoutPuzzle'
import { PUZZLE_BADGES, bookwormOn, headToHead, hintsFor, marked, puzzleStats, readLog, writeLog } from '#/lib/darts/puzzleStats'
import type { DayMark } from '#/lib/darts/puzzleStats'
import { useRepairedDays } from '../StreakContext'

type Result = PuzzleResult | { kind: 'used'; route: string }
type View = 'thrown' | 'left' | 'off'

/** Fired on the window when the daily puzzle's record changes, so the stats and the dashboard line follow. */
export const CHECKOUT_EVENT = 'hrl-checkout-changed'

const viewKey = 'hannas-reading-list:checkout-view'

/** Her solved routes on this device; nothing if storage is off or the value is odd. */
function readRoutes(): SolvedRoutes {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(routesKey) ?? '{}')
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as SolvedRoutes) : {}
  } catch {
    return {}
  }
}

function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* no storage: kept for now only */
  }
}

/** Whether today's puzzle is solved on this device, kept up to date. */
export function useCheckoutSolved(today: string): boolean {
  const [solved, setSolved] = useState(false)
  useEffect(() => {
    const read = () => {
      try {
        setSolved(localStorage.getItem(solvedKey(today)) === '1')
      } catch {
        setSolved(false)
      }
    }
    read()
    window.addEventListener(CHECKOUT_EVENT, read)
    return () => window.removeEventListener(CHECKOUT_EVENT, read)
  }, [today])
  return solved
}

const RINGS: Array<[Ring, string]> = [
  ['S', 'Single'],
  ['D', 'Double'],
  ['T', 'Treble'],
]

const VIEWS: Array<[View, string]> = [
  ['thrown', 'Thrown so far'],
  ['left', "What's left"],
  ['off', 'Off'],
]

const HINT_BUTTON = ['A hint', 'Another hint', 'Show a way']

/**
 * The Checkout of the day as a puzzle (Hanna, 29 November): the number only; she throws up to
 * three darts (a ring, then a number, or 25 / Bull), Check, and the app says "Game shot! ✓" or a
 * gentle try-again. Hints come step by step (first dart, finishing double, a whole way). Solving
 * shows the pros' route and how The Bookworm did. "Practice" gives random numbers that don't
 * count. Everything is remembered on this device. Used on the Darts tab and in the Fact card.
 */
export function CheckoutPuzzle({ today, compact = false }: { today: string; compact?: boolean }) {
  const daily = useMemo(() => checkoutOfTheDay(today), [today])
  const [practice, setPractice] = useState<{ score: number; route: string } | null>(null)
  const { score, route } = practice ?? daily
  const [darts, setDarts] = useState<PuzzleDart[]>([])
  const [ring, setRing] = useState<Ring>('S')
  const [result, setResult] = useState<Result>({ kind: 'empty' })
  const [hintStep, setHintStep] = useState(0)
  const [view, setView] = useState<View>('thrown')
  const solvedToday = useCheckoutSolved(today)
  const solved = practice ? result.kind === 'shot' : solvedToday
  useEffect(() => {
    try {
      const v = localStorage.getItem(viewKey)
      if (v === 'thrown' || v === 'left' || v === 'off') setView(v)
    } catch {
      /* default view */
    }
  }, [])
  // a new number: a clean board
  useEffect(() => {
    setDarts([])
    setResult({ kind: 'empty' })
    setHintStep(0)
  }, [score, today])
  // the way the hints point to: the pros' route unless she used it, worked out once per number
  const way = useMemo(() => wayToShow(score, route, readRoutes()), [score, route])
  const hints = hintsFor(way)

  const record = (mark: DayMark) => {
    if (practice) return
    writeLog(marked(readLog(), today, mark))
    window.dispatchEvent(new Event(CHECKOUT_EVENT))
  }
  const add = (d: PuzzleDart) => {
    if (darts.length >= MAX_DARTS) return
    setDarts([...darts, d])
    setResult({ kind: 'empty' })
  }
  const check = () => {
    const routes = readRoutes()
    const r = checkWithRoutes(score, darts, routes)
    setResult(r)
    if (r.kind === 'shot') {
      if (!practice) {
        save(solvedKey(today), '1')
        save(routesKey, JSON.stringify(withSolved(routes, score, darts)))
      }
      record(hintStep > 0 ? 'h' : 'n')
    } else record('x')
  }
  const hint = () => {
    const next = Math.min(hintStep + 1, hints.length)
    setHintStep(next)
    if (next === hints.length && !solved) record('x') // shown the whole way: she gave up today
  }
  const chooseView = (v: View) => {
    setView(v)
    save(viewKey, v)
  }

  const thrown = darts.reduce((t, d) => t + dartValue(d), 0)
  const labels = darts.map(dartLabel).join(' · ')
  const progress = !darts.length ? null : view === 'thrown' ? `${labels} = ${thrown}` : view === 'left' ? `${labels} · ${score - thrown} left` : labels
  const line = result.kind === 'used' ? `You've used ${result.route} for ${score} before — find another way!` : resultLine(result)
  const ringName = RINGS.find(([r]) => r === ring)![1]
  const full = darts.length >= MAX_DARTS
  const worm = !practice && (solved || hintStep >= hints.length) ? bookwormOn(today) : null
  return (
    <div className={`checkout-puzzle${compact ? ' compact' : ''}`}>
      <p className="checkout-target">
        {practice ? 'Practice' : 'Checkout of the day'}: <strong>{score}</strong>
        {practice && <span className="muted small-text"> (doesn't count)</span>}
      </p>
      {!practice && solvedToday && result.kind !== 'shot' && <p className="checkout-solved small-text">Solved today ✓</p>}
      <p className="checkout-darts" aria-live="polite">
        {progress ?? <span className="muted">{view === 'left' ? `${score} left` : 'Your darts…'}</span>}
      </p>
      <div className="checkout-rings" role="group" aria-label="Ring">
        {RINGS.map(([r, name]) => (
          <button key={r} type="button" className={`btn small${ring === r ? ' active' : ''}`} aria-pressed={ring === r} onClick={() => setRing(r)}>
            {name}
          </button>
        ))}
      </div>
      <div className="checkout-numbers" role="group" aria-label="Number">
        {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => (
          <button key={n} type="button" className="btn small" disabled={full} aria-label={`${ringName} ${n}`} onClick={() => add({ ring, n })}>
            {n}
          </button>
        ))}
        <button type="button" className="btn small" disabled={full} aria-label="Outer bull, 25" onClick={() => add({ bull: 25 })}>
          25
        </button>
        <button type="button" className="btn small" disabled={full} aria-label="Bullseye, 50" onClick={() => add({ bull: 50 })}>
          Bull
        </button>
      </div>
      <div className="checkout-actions">
        <button type="button" className="btn small primary" disabled={!darts.length} onClick={check}>
          Check
        </button>
        <button
          type="button"
          className="btn small"
          disabled={!darts.length}
          onClick={() => {
            setDarts(darts.slice(0, -1))
            setResult({ kind: 'empty' })
          }}
        >
          Undo
        </button>
        {hintStep < hints.length && (
          <button type="button" className="link-btn small-text" onClick={hint}>
            {HINT_BUTTON[Math.min(hintStep, HINT_BUTTON.length - 1)]}
          </button>
        )}
      </div>
      {line && (
        <p className={`checkout-result${result.kind === 'shot' ? ' shot' : ''}`} role="status">
          {line}
        </p>
      )}
      {hintStep > 0 && (
        <ol className="checkout-hints muted small-text">
          {hints.slice(0, hintStep).map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ol>
      )}
      {result.kind === 'shot' && <p className="muted small-text">{`Pros go ${route} for ${score}.`}</p>}
      {worm && <p className="muted small-text checkout-worm">{worm.solved ? `The Bookworm solved it: ${worm.route.split(' ').join(', ')}.` : 'The Bookworm missed this one.'}</p>}
      {!compact && (
        <div className="checkout-foot">
          <div className="checkout-rings" role="group" aria-label="While solving, show">
            {VIEWS.map(([v, name]) => (
              <button key={v} type="button" className={`btn small${view === v ? ' active' : ''}`} aria-pressed={view === v} onClick={() => chooseView(v)}>
                {name}
              </button>
            ))}
          </div>
          <div className="checkout-actions">
            <button type="button" className="btn small" onClick={() => setPractice(practiceCheckout())}>
              {practice ? 'New number' : 'Practice'}
            </button>
            {practice && (
              <button type="button" className="link-btn small-text" onClick={() => setPractice(null)}>
                Back to today's
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * The puzzle's record on the Darts tab (Hanna, 29 November): solved, without hints, the run of
 * days, the head-to-head with The Bookworm, and the badges. On this device only.
 */
export function CheckoutStats({ today }: { today: string }) {
  const [log, setLog] = useState<Record<string, DayMark>>({})
  useEffect(() => {
    const read = () => setLog(readLog())
    read()
    window.addEventListener(CHECKOUT_EVENT, read)
    return () => window.removeEventListener(CHECKOUT_EVENT, read)
  }, [])
  // a repaired day (skip days) keeps the puzzle run going
  const repaired = useRepairedDays()
  const s = puzzleStats(log, today, repaired)
  const h2h = headToHead(log)
  if (!Object.keys(log).length) return null
  const earned = PUZZLE_BADGES.filter((b) => b.earned(s))
  const next = PUZZLE_BADGES.find((b) => !b.earned(s))
  return (
    <div className="checkout-stats small-text">
      <p>{`Solved ${s.solved} · without a hint ${s.noHint} · ${s.run} ${s.run === 1 ? 'day' : 'days'} in a row (best ${s.bestRun})`}</p>
      <p>{`Checkouts: you ${h2h.you} – Bookworm ${h2h.worm}`}</p>
      {earned.length > 0 && <p className="checkout-badges">{earned.map((b) => `🏅 ${b.name}`).join('  ')}</p>}
      {next && <p className="muted">{`Next badge: ${next.name} — ${next.hint.toLowerCase()}`}</p>}
    </div>
  )
}
