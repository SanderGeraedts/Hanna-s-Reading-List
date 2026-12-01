import { useMemo, useState } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { monthProgress, pileProgress, suggestMonthly, yearPages } from '#/lib/moreGoals'
import type { MoreGoals } from '#/lib/moreGoals'
import { personalRecords } from '#/lib/personalRecords'
import { monthName } from './common'

const fmt = (n: number) => n.toLocaleString('en-GB')

/** A small progress ring, like the year goal's. */
export function Ring({ done, goal, label, unit }: { done: number; goal: number; label: string; unit?: string }) {
  const r = 42
  const c = 2 * Math.PI * r
  const share = Math.min(1, goal > 0 ? done / goal : 0)
  return (
    <svg className="goal-ring" viewBox="0 0 100 100" role="img" aria-label={label}>
      <circle className="goal-track" cx="50" cy="50" r={r} />
      <circle className="goal-fill" cx="50" cy="50" r={r} strokeDasharray={`${c * share} ${c}`} transform="rotate(-90 50 50)" />
      <text x="50" y="48" textAnchor="middle" className="goal-number">
        {done >= 10_000 ? `${Math.round(done / 1000)}k` : fmt(done)}
      </text>
      <text x="50" y="64" textAnchor="middle" className="goal-of">
        of {goal >= 10_000 ? `${Math.round(goal / 1000)}k` : fmt(goal)}
        {unit ? ` ${unit}` : ''}
      </text>
    </svg>
  )
}

/** The monthly goal's ring on the dashboard: this month's books or pages. */
export function MonthGoalCard({ books, goals, onOpen }: { books: Book[]; goals?: MoreGoals; onOpen?: () => void }) {
  const today = localDay()
  const month = monthName(Number(today.slice(5, 7)))
  if (!goals?.m)
    return (
      <section className="dash-card month-goal-card" aria-labelledby="monthgoal-title">
        <h2 id="monthgoal-title">Goal for {month}</h2>
        <p className="muted small-text">Set a goal for every month, in books or pages, on the Challenges page.</p>
        {onOpen && (
          <button type="button" className="link-btn small-text" onClick={onOpen}>
            Set a monthly goal ›
          </button>
        )}
      </section>
    )
  const p = monthProgress(books, goals.m, today)
  const unit = goals.m.k === 'b' ? 'books' : 'pages'
  return (
    <section className="dash-card month-goal-card" aria-labelledby="monthgoal-title">
      <div className="dash-card-head">
        <h2 id="monthgoal-title">Goal for {month}</h2>
      </div>
      <div className="goal-body">
        <Ring done={p.done} goal={p.goal} label={`${p.done} of ${p.goal} ${unit} this month`} unit={goals.m.k === 'p' ? 'p.' : undefined} />
        <p className="goal-pace">{p.done >= p.goal ? 'Goal reached! 🎉' : `${fmt(p.goal - p.done)} ${unit} to go`}</p>
      </div>
    </section>
  )
}

/**
 * More goals (Hanna, 29 November): set on the Challenges page (`onSave`), shown read-only on the
 * Stats page. The monthly goal, the pages goal for the year and the pile goal.
 */
export function MoreGoalsCard({ books, goals, year, onSave }: { books: Book[]; goals?: MoreGoals; year: number; onSave?: (next: MoreGoals | undefined) => void }) {
  const today = localDay()
  const y = String(year)
  const [editing, setEditing] = useState(false)
  const [kind, setKind] = useState<'b' | 'p'>(goals?.m?.k ?? 'b')
  const [monthN, setMonthN] = useState(goals?.m ? String(goals.m.n) : '')
  const [pagesN, setPagesN] = useState(goals?.p?.[y] ? String(goals.p[y]) : '')
  const [pileN, setPileN] = useState(goals?.pile?.[y] ? String(goals.pile[y]) : '')
  const suggestion = useMemo(() => suggestMonthly(books, kind, today), [books, kind, today])
  const pages = useMemo(() => yearPages(books, year), [books, year])
  const pile = useMemo(() => pileProgress(books, year, today), [books, year, today])

  const save = () => {
    const num = (s: string, max: number) => {
      const n = Number(s)
      return Number.isInteger(n) && n > 0 && n <= max ? n : undefined
    }
    const m = num(monthN, kind === 'b' ? 100 : 100_000)
    const p = num(pagesN, 1_000_000)
    const pl = num(pileN, 1000)
    const next: MoreGoals = {
      ...(m && { m: { k: kind, n: m } }),
      ...((p || Object.keys(goals?.p ?? {}).some((k) => k !== y)) && { p: { ...Object.fromEntries(Object.entries(goals?.p ?? {}).filter(([k]) => k !== y)), ...(p && { [y]: p }) } }),
      ...((pl || Object.keys(goals?.pile ?? {}).some((k) => k !== y)) && { pile: { ...Object.fromEntries(Object.entries(goals?.pile ?? {}).filter(([k]) => k !== y)), ...(pl && { [y]: pl }) } }),
    }
    onSave?.(Object.keys(next).length ? next : undefined)
    setEditing(false)
  }

  const pagesGoal = goals?.p?.[y]
  const pileGoal = goals?.pile?.[y]
  const nothing = !goals?.m && !pagesGoal && !pileGoal

  if (editing && onSave)
    return (
      <section className="dash-card more-goals-card" aria-labelledby="moregoals-title">
        <h2 id="moregoals-title">More goals</h2>
        <form
          className="more-goals-form"
          onSubmit={(e) => {
            e.preventDefault()
            save()
          }}
        >
          <div className="wish-row" role="group" aria-label="Monthly goal in">
            <span className="muted small-text">Every month</span>
            <div className="segmented">
              {(['b', 'p'] as const).map((k) => (
                <button type="button" key={k} className={kind === k ? 'active' : ''} aria-pressed={kind === k} onClick={() => setKind(k)}>
                  {k === 'b' ? 'Books' : 'Pages'}
                </button>
              ))}
            </div>
          </div>
          <label>
            <span className="muted small-text">
              {kind === 'b' ? 'Books' : 'Pages'} a month <span className="more-goals-hint">(your pace: about {fmt(suggestion)})</span>
            </span>
            <input className="input" type="number" min={1} inputMode="numeric" value={monthN} placeholder={String(suggestion)} onChange={(e) => setMonthN(e.target.value)} />
          </label>
          <label>
            <span className="muted small-text">Pages in {year}</span>
            <input className="input" type="number" min={1} inputMode="numeric" value={pagesN} placeholder="15000" onChange={(e) => setPagesN(e.target.value)} />
          </label>
          <label>
            <span className="muted small-text">Make my pile smaller by (books, in {year})</span>
            <input className="input" type="number" min={1} inputMode="numeric" value={pileN} placeholder="10" onChange={(e) => setPileN(e.target.value)} />
          </label>
          <p className="muted small-text">Leave a box empty for no goal. Listening counts as pages too.</p>
          <div className="more-goals-buttons">
            <button className="btn small primary">Save</button>
            <button type="button" className="btn small" onClick={() => setEditing(false)}>
              Cancel
            </button>
          </div>
        </form>
      </section>
    )

  return (
    <section className="dash-card more-goals-card" aria-labelledby="moregoals-title">
      <div className="dash-card-head">
        <h2 id="moregoals-title">More goals {year}</h2>
        {onSave && (
          <button className="btn small" onClick={() => setEditing(true)}>
            {nothing ? 'Set' : 'Change'}
          </button>
        )}
      </div>
      {nothing && <p className="muted small-text">A goal for every month, a pages goal for the year, or a smaller pile.{onSave ? '' : ' Set them on the Challenges page.'}</p>}
      <div className="more-goals-rings">
        {goals?.m && (
          <div>
            <Ring done={monthProgress(books, goals.m, today).done} goal={goals.m.n} label={`This month: ${monthProgress(books, goals.m, today).done} of ${goals.m.n}`} />
            <p className="small-text">This month ({goals.m.k === 'b' ? 'books' : 'pages'})</p>
          </div>
        )}
        {pagesGoal && (
          <div>
            <Ring done={pages} goal={pagesGoal} label={`${fmt(pages)} of ${fmt(pagesGoal)} pages in ${year}`} />
            <p className="small-text">Pages in {year}</p>
          </div>
        )}
        {pileGoal && (
          <div>
            <Ring done={pile.shrunk} goal={pileGoal} label={`Pile ${pile.shrunk} of ${pileGoal} books smaller`} />
            <p className="small-text">
              Pile smaller ({pile.start} → {pile.now})
            </p>
          </div>
        )}
      </div>
    </section>
  )
}

/** Personal bests of all time (Hanna, 29 November): listed on the Stats page. */
export function PersonalBestsCard({ books, kept, onShowBook }: { books: Book[]; kept?: ReadonlySet<string>; onShowBook: (id: string) => void }) {
  const r = useMemo(() => personalRecords(books, new Date(), kept), [books, kept])
  const when = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  const rows: Array<[string, React.ReactNode]> = []
  if (r.pagesDay) rows.push(['Most pages in a day', `${fmt(r.pagesDay.pages)} · ${when(r.pagesDay.day)}`])
  if (r.streak) rows.push(['Longest streak', `${r.streak} ${r.streak === 1 ? 'day' : 'days'} in a row`])
  if (r.booksMonth) rows.push(['Most books in a month', `${r.booksMonth.books} · ${monthName(Number(r.booksMonth.month.slice(5)))} ${r.booksMonth.month.slice(0, 4)}`])
  const bookBtn = (b: Book, text: string) => (
    <>
      <button className="link-btn" onClick={() => onShowBook(b.id)}>
        {b.title}
      </button>{' '}
      <span className="muted">{text}</span>
    </>
  )
  if (r.fastest) rows.push(['Fastest book', bookBtn(r.fastest.book, r.fastest.days === 1 ? 'in one day' : `in ${r.fastest.days} days`)])
  if (r.longest) rows.push(['Longest book', bookBtn(r.longest.book, `${fmt(r.longest.pages)} pages`)])
  return (
    <section className="dash-card" aria-labelledby="bests-title">
      <h2 id="bests-title">Personal bests</h2>
      {rows.length === 0 ? (
        <p className="muted small-text">Your records show up here once you have logged some reading.</p>
      ) : (
        <dl className="records">
          {rows.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  )
}
