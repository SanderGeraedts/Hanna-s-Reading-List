import { useEffect, useMemo, useState } from 'react'
import { checkoutOfTheDay, practiceCheckout } from '#/lib/darts/checkout'
import { checkWithRoutes, dartLabel, dartValue, resultLine, throwDone, wayToShow } from '#/lib/darts/checkoutPuzzle'
import type { PuzzleDart, PuzzleResult, Ring } from '#/lib/darts/checkoutPuzzle'
import { CHECKOUT_EVENT, changeCheckout, checkoutNow } from '#/lib/darts/checkoutLive'
import { hinted, logOf, played, routesOf, solved as solvedOn, viewOf, withView } from '#/lib/darts/checkoutStore'
import type { CheckoutRecord, CheckoutView } from '#/lib/darts/checkoutStore'
import { PUZZLE_BADGES, bookwormOn, headToHead, hintsFor, puzzleStats, readLog } from '#/lib/darts/puzzleStats'
import type { PuzzleLog } from '#/lib/darts/puzzleStats'
import { useRepairedDays } from '../StreakContext'

type Result = PuzzleResult | { kind: 'used'; route: string }
type View = CheckoutView

export { CHECKOUT_EVENT }

/** The puzzle's record, synced across her devices (3 December 2026), kept up to date. */
export function useCheckoutRecord(): CheckoutRecord | undefined {
  const [rec, setRec] = useState(checkoutNow)
  useEffect(() => {
    const read = () => setRec(checkoutNow())
    read()
    window.addEventListener(CHECKOUT_EVENT, read)
    return () => window.removeEventListener(CHECKOUT_EVENT, read)
  }, [])
  return rec
}

/** Whether today's puzzle is solved, on any of her devices. */
export function useCheckoutSolved(today: string): boolean {
  const mark = logOf(useCheckoutRecord())[today]
  return mark === 'n' || mark === 'h'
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
 * three darts (a ring, then a number, or 25 / Bull); the last dart checks it by itself (3 December) and the app says "Game shot! ✓" or a
 * gentle try-again. Hints come step by step (first dart, finishing double, a whole way). Solving
 * shows the pros' route and how The Bookworm did. "Practice" gives random numbers that don't
 * count. Everything is synced across her devices (3 December 2026). Used on the Darts tab and in the Fact card.
 */
export function CheckoutPuzzle({ today, compact = false }: { today: string; compact?: boolean }) {
  const daily = useMemo(() => checkoutOfTheDay(today), [today])
  const [practice, setPractice] = useState<{ score: number; route: string } | null>(null)
  const { score, route } = practice ?? daily
  const [darts, setDarts] = useState<PuzzleDart[]>([])
  const [ring, setRing] = useState<Ring>('S')
  const [result, setResult] = useState<Result>({ kind: 'empty' })
  const [hintStep, setHintStep] = useState(0)
  const rec = useCheckoutRecord()
  const view: View = viewOf(rec)
  const solvedToday = useCheckoutSolved(today)
  const solved = practice ? result.kind === 'shot' : solvedToday
  // a new number: a clean board
  useEffect(() => {
    setDarts([])
    setResult({ kind: 'empty' })
    setHintStep(0)
  }, [score, today])
  // the way the hints point to: the pros' route unless she used it, worked out once per number
  const way = useMemo(() => wayToShow(score, route, routesOf(checkoutNow())), [score, route])
  const hints = hintsFor(way)

  const check = (thrownDarts: PuzzleDart[]) => {
    const r = checkWithRoutes(score, thrownDarts, routesOf(checkoutNow()))
    setResult(r)
    if (practice) return
    if (r.kind === 'shot') changeCheckout((now) => solvedOn(now, today, score, thrownDarts))
    else changeCheckout((now) => played(now, today))
  }
  // checked by itself as soon as the last dart is in (Hanna, 3 December: no Check button)
  const add = (d: PuzzleDart) => {
    if (throwDone(score, darts)) return
    const next = [...darts, d]
    setDarts(next)
    if (throwDone(score, next)) check(next)
    else setResult({ kind: 'empty' })
  }
  const hint = () => {
    setHintStep(Math.min(hintStep + 1, hints.length))
    // a hint on any device counts for the day (Hanna, 3 December); after solving it changes nothing
    if (!practice && !solved) changeCheckout((now) => hinted(now, today))
  }
  const chooseView = (v: View) => changeCheckout((now) => withView(now, v))

  const thrown = darts.reduce((t, d) => t + dartValue(d), 0)
  const labels = darts.map(dartLabel).join(' · ')
  const progress = !darts.length ? null : view === 'thrown' ? `${labels} = ${thrown}` : view === 'left' ? `${labels} · ${score - thrown} left` : labels
  const line = result.kind === 'used' ? `You've used ${result.route} for ${score} before — find another way!` : resultLine(result)
  const ringName = RINGS.find(([r]) => r === ring)![1]
  const full = throwDone(score, darts)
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
        <button
          type="button"
          className="btn small"
          disabled={!darts.length}
          onClick={() => {
            setDarts([])
            setResult({ kind: 'empty' })
          }}
        >
          Clear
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
 * days, the head-to-head with The Bookworm, and the badges. Synced across her devices.
 */
export function CheckoutStats({ today }: { today: string }) {
  const [log, setLog] = useState<PuzzleLog>({})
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
