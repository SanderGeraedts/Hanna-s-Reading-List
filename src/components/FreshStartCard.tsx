import { useMemo, useState } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import type { MoreGoals } from '#/lib/moreGoalsStore'
import { STEPS, choices, freshStartDone, howItWent, lastYear, stepBase, withStep } from '#/lib/freshStart'
import type { StepId } from '#/lib/freshStart'
import { saveGoal } from '#/server/shelf'
import { goalKey, writeLocalGoal } from './DashboardExtras'
import { useYearGoal } from './useYearGoal'

const TITLES: Record<StepId, (year: number) => string> = {
  books: (y) => `Books in ${y}`,
  pages: (y) => `Pages in ${y}`,
  month: () => 'Your monthly goal',
  pile: (y) => `A smaller pile by the end of ${y}`,
}

/**
 * "Set your goals for <year>" in Waiting for you (Hanna, 9 December 2026, T-0174): four short
 * steps, each with last year's result, Cosy / Same / Stretch, her own number and Skip. Books for
 * the year are saved like the goal on the Challenges page (account first, then this browser);
 * the other three go into her more-goals. Finishing or skipping notes the year, so it goes away.
 */
export function FreshStartCard({
  books,
  goals,
  year,
  accountId,
  onGoals,
  today = localDay(),
}: {
  books: Book[]
  goals: MoreGoals | undefined
  year: number
  accountId: string | null
  /** save her more-goals (the monthly, pages and pile goals and the done mark) */
  onGoals: (change: (now: MoreGoals | undefined) => MoreGoals) => void
  today?: string
}) {
  const lastGoal = useYearGoal(accountId, year - 1)
  const ly = useMemo(() => lastYear(books, goals, lastGoal, year, today), [books, goals, lastGoal, year, today])
  const [at, setAt] = useState(0)
  const [draft, setDraft] = useState('')
  const [set, setSet] = useState<string[]>([])
  const step = STEPS[at]
  const { last, shape } = stepBase(ly, step)
  const c = choices(last, shape)
  const monthUnit = ly.month.kind === 'b' ? 'books a month' : 'pages a month'

  const went =
    step === 'books'
      ? howItWent(ly.books.done, ly.books.goal, 'books')
      : step === 'pages'
        ? howItWent(ly.pages.done, ly.pages.goal, 'pages')
        : step === 'month'
          ? `About ${Math.round(ly.month.perMonth).toLocaleString('en-GB')} ${monthUnit}${ly.month.goal ? ` (your goal: ${ly.month.goal.toLocaleString('en-GB')})` : ''}.`
          : ly.pile.goal
            ? howItWent(ly.pile.shrunk, ly.pile.goal, 'books off the pile')
            : `Your pile is ${ly.pile.shrunk} ${ly.pile.shrunk === 1 ? 'book' : 'books'} smaller than a year ago.`

  const next = () => {
    setDraft('')
    if (at + 1 < STEPS.length) setAt(at + 1)
    else onGoals((now) => freshStartDone(now, year))
  }

  const save = (n: number) => {
    if (step === 'books') {
      writeLocalGoal(goalKey(accountId, year), n)
      if (accountId) saveGoal({ data: { year, goal: n } }).catch(() => {})
    } else onGoals((now) => withStep(now, step, year, n))
    setSet((s) => [...s, `${TITLES[step](year)}: ${n.toLocaleString('en-GB')}`])
    next()
  }

  const own = Number(draft)
  const ownOk = Number.isInteger(own) && own > 0 && own <= (shape === 'pages' || shape === 'monthPages' ? 1_000_000 : 1000)

  return (
    <ul className="waiting-list fresh-start">
      <li>
        <span className="fresh-start-icon" aria-hidden>
          🎆
        </span>
        <div className="waiting-info">
          <p className="waiting-title">
            <strong>Set your goals for {year}</strong>{' '}
            <span className="muted small-text">
              · step {at + 1} of {STEPS.length}
            </span>
          </p>
          <h3 className="fresh-start-step">{TITLES[step](year)}</h3>
          <p className="muted small-text">
            {ly.year}: {went}
          </p>
          <div className="chips" role="group" aria-label={`Choose a goal for ${TITLES[step](year).toLowerCase()}`}>
            <button type="button" className="btn small tall" onClick={() => save(c.cosy)}>
              Cosy · {c.cosy.toLocaleString('en-GB')}
            </button>
            <button type="button" className="btn small tall" onClick={() => save(c.same)}>
              Same · {c.same.toLocaleString('en-GB')}
            </button>
            <button type="button" className="btn small primary tall" onClick={() => save(c.stretch)}>
              Stretch · {c.stretch.toLocaleString('en-GB')}
            </button>
          </div>
          <form
            className="fresh-start-own"
            onSubmit={(e) => {
              e.preventDefault()
              if (ownOk) save(own)
            }}
          >
            <label>
              <span className="muted small-text">Or your own number</span>
              <input className="input" type="number" min={1} inputMode="numeric" value={draft} onChange={(e) => setDraft(e.target.value)} />
            </label>
            <button className="btn small tall" disabled={!ownOk}>
              Use it
            </button>
            <button type="button" className="btn small tall" onClick={next}>
              Skip
            </button>
          </form>
          {set.length > 0 && <p className="muted small-text">Set so far: {set.join(' · ')}</p>}
        </div>
      </li>
    </ul>
  )
}
