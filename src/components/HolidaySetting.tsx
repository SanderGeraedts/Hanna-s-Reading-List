import { useMemo, useState } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { addDays } from '#/lib/creatures/days'
import type { Holiday } from '#/lib/holidayStore'
import { HOLIDAY_GOAL_MAX, HOLIDAY_MAX_DAYS, MAX_PACKED } from '#/lib/holidayStore'
import {
  clearHoliday,
  endHoliday,
  holidayDates,
  holidayGoal,
  holidayLength,
  holidayPhase,
  holidayReads,
  holidayStatusLine,
  packSuggestions,
  setHolidayDates,
  suggestedGoal,
  togglePacked,
} from '#/lib/holiday'

/**
 * Holiday mode, on the ⚙️ Settings page since T-0274 (Hanna, 29 November 2026): the holiday's dates, which switch it on and off
 * by themselves; ending it early; the goal suggested from her pace (hers to change); and "Pack
 * your books" from her pile, ticked books becoming her holiday reads. Nothing pauses.
 */
export function HolidaySetting({
  books,
  holiday,
  onChange,
  today = localDay(),
}: {
  books: Book[]
  holiday: Holiday | undefined
  /** one change, made on the holiday as it is at that moment */
  onChange: (change: (now: Holiday | undefined) => Holiday | undefined) => void
  today?: string
}) {
  const phase = holidayPhase(holiday, today)
  const active = phase === 'upcoming' || phase === 'on'
  // what she picked, until it is saved; before that the dates follow the saved holiday, which may
  // come in after the page opens (T-0274)
  const [picked, setPicked] = useState<{ from?: string; to?: string }>({})
  const from = picked.from ?? ((active && holiday?.f) || addDays(today, 1))
  const to = picked.to ?? ((active && holiday?.t) || addDays(today, 10))
  const setFrom = (v: string) => setPicked((p) => ({ ...p, from: v }))
  const setTo = (v: string) => setPicked((p) => ({ ...p, to: v }))
  const [editing, setEditing] = useState(false)
  /** the goal box while she types: kept until it is a valid number, the saved goal again on leaving it */
  const [goalDraft, setGoalDraft] = useState<string | null>(null)
  const days = to >= from ? holidayLength(from, to) : 0
  const valid = days > 0 && days <= HOLIDAY_MAX_DAYS && to >= today
  const suggested = useMemo(() => (holiday?.f && holiday.t ? suggestedGoal(books, holidayLength(holiday.f, holiday.t), today < holiday.f ? today : addDays(holiday.f, -1)) : 1), [books, holiday?.f, holiday?.t, today])
  const goal = holiday && active ? holidayGoal(holiday, books, today) : suggested
  const picks = useMemo(() => (active ? packSuggestions(books, today) : []), [active, books, today])
  const packed = useMemo(() => holidayReads(holiday, books), [holiday, books])
  // packed books first (also ones the list no longer suggests), then the suggestions
  const rows = [...packed.map((book) => ({ book, why: [] as string[] })), ...picks.filter((p) => !packed.includes(p.book))]
  const full = (holiday?.p?.length ?? 0) >= MAX_PACKED
  const status = holidayStatusLine(holiday, today)

  const save = () => {
    if (!valid) return
    onChange((now) => setHolidayDates(now, from, to) ?? now)
    setPicked({})
    setEditing(false)
  }

  return (
    <div className="room-row holiday-setting" role="group" aria-label="Holiday">
      <span className="muted small-text">Holiday 🏖️</span>
      {active && holiday && !editing ? (
        <>
          <p className="holiday-when">
            <strong>{holidayDates(holiday)}</strong>
            {status && <span className="muted small-text"> · {status}</span>}
          </p>
          <div className="chips">
            <button type="button" className="btn small" onClick={() => setEditing(true)}>
              Change dates
            </button>
            {phase === 'on' ? (
              <button type="button" className="btn small" onClick={() => onChange((now) => (now ? endHoliday(now, today) : now))}>
                End holiday now
              </button>
            ) : (
              <button type="button" className="btn small" onClick={() => onChange((now) => clearHoliday(now))}>
                No holiday after all
              </button>
            )}
          </div>
          <label className="room-toggle holiday-goal">
            <span>Holiday goal</span>
            <input
              type="number"
              min={1}
              max={HOLIDAY_GOAL_MAX}
              value={goalDraft ?? String(goal)}
              aria-describedby="holiday-goal-hint"
              onChange={(e) => {
                // what she types stays in the box until it is a valid number (tester, 30 November)
                setGoalDraft(e.target.value)
                const n = Math.round(Number(e.target.value))
                if (e.target.value === '' || !(n >= 1 && n <= HOLIDAY_GOAL_MAX)) return
                onChange((now) => (now ? { ...now, g: n } : now))
              }}
              onBlur={() => setGoalDraft(null)}
            />
            <span>{goal === 1 ? 'book' : 'books'}</span>
          </label>
          <p id="holiday-goal-hint" className="muted small-text room-hint">
            Suggested from your pace: {holidayLength(holiday.f!, holiday.t!)} days → {suggested} {suggested === 1 ? 'book' : 'books'}. Reach it for the beach badge.
          </p>
          <div className="holiday-pack" role="group" aria-label="Pack your books">
            <span className="small-text">
              <strong>Pack your books</strong>
            </span>
            {rows.length === 0 ? (
              <p className="muted small-text">Nothing on your pile to pack yet.</p>
            ) : (
              <ul className="holiday-pack-list">
                {rows.map(({ book, why }) => {
                  const on = holiday.p?.includes(book.id) ?? false
                  return (
                    <li key={book.id}>
                      <label className="room-toggle">
                        <input type="checkbox" checked={on} disabled={!on && full} onChange={() => onChange((now) => (now ? togglePacked(now, book.id) : now))} />
                        <span>
                          {book.title}
                          {why.length > 0 && <span className="muted small-text"> · {why.join(', ')}</span>}
                        </span>
                      </label>
                    </li>
                  )
                })}
              </ul>
            )}
            <p className="muted small-text room-hint">Ticked books show as your holiday reads. Everything else carries on as normal.</p>
          </div>
        </>
      ) : (
        <>
          {status && <p className="muted small-text">{status}</p>}
          <div className="holiday-dates">
            <label>
              <span className="small-text">From</span>
              <input className="input" type="date" value={from} min={today} onChange={(e) => setFrom(e.target.value)} />
            </label>
            <label>
              <span className="small-text">To</span>
              <input className="input" type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} />
            </label>
          </div>
          {!valid && <p className="muted small-text">{days > HOLIDAY_MAX_DAYS ? `A holiday is at most ${HOLIDAY_MAX_DAYS} days.` : 'Pick a last day on or after the first.'}</p>}
          <div className="chips">
            <button type="button" className="btn small primary" disabled={!valid} onClick={save}>
              {editing ? 'Save dates' : 'Set holiday'}
            </button>
            {editing && (
              <button
                type="button"
                className="btn small"
                onClick={() => {
                  setPicked({})
                  setEditing(false)
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </>
      )}
    </div>
  )
}
