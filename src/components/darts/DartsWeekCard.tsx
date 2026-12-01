import { dartsDays, setDartsDay } from '#/lib/darts/store'
import { weekOf } from '#/lib/darts/nights'
import type { DartsState } from './useDarts'

/**
 * Monday ticks (T-0152 Design §2, D-0118 §4): the seven days of this week as toggle buttons, a
 * ticked day lilac with ✓. Days before today show but can't change; a tap saves at once. In Waiting
 * for you it comes with "No darts this week"; on the Darts tab it is the row "This week".
 */

const SHORT = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
const LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

const NONE_KEY = 'hannas-reading-list:darts-no-week'

/** "No darts this week" on this device, for the week starting `monday`. */
export function answeredNone(monday: string): boolean {
  try {
    return localStorage.getItem(NONE_KEY) === monday
  } catch {
    return false
  }
}

export function markNone(monday: string) {
  try {
    localStorage.setItem(NONE_KEY, monday)
  } catch {
    /* storage blocked: the card asks again next visit */
  }
}

export function DartsWeekDays({ state }: { state: DartsState }) {
  const week = weekOf(state.today)
  const days = dartsDays(state.darts)
  return (
    <div className="darts-week" role="group" aria-label="Darts this week">
      {week.map((day, i) => {
        const on = days.has(day)
        const past = day < state.today
        const date = Number(day.slice(8, 10))
        return (
          <button
            key={day}
            type="button"
            className={on ? 'darts-week-day on' : 'darts-week-day'}
            aria-pressed={on}
            aria-label={`${LONG[i]} ${date}${on ? ', ticked' : ''}`}
            disabled={past}
            onClick={() => state.save(setDartsDay(state.darts, day, !on, state.today))}
          >
            <span aria-hidden>{SHORT[i]}</span>
            <span className="darts-week-date" aria-hidden>
              {date}
              {on ? ' ✓' : ''}
            </span>
          </button>
        )
      })}
    </div>
  )
}

/** The section inside Waiting for you. */
export function DartsWeekCard({ state, onNone }: { state: DartsState; onNone: () => void }) {
  return (
    <div className="darts-week-card">
      <h3 className="waiting-subtitle">Darts this week?</h3>
      <DartsWeekDays state={state} />
      <button
        type="button"
        className="link-btn small-text"
        onClick={() => {
          markNone(weekOf(state.today)[0])
          onNone()
        }}
      >
        No darts this week
      </button>
    </div>
  )
}
