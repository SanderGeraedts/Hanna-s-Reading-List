import { useMemo, useState } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { formatDuration } from '#/lib/listening'
import { nextSleepSuggestion, nightStats, startSleepPatch } from '#/lib/sleepNights'
import { MONTH_LETTERS, moonPath, moonText, sleepMoons } from '#/lib/bedtime'
import { Cover } from './common'

/**
 * Her nights (Hanna, 3 December 2026): the sleep series loop in Waiting for you and the Night card
 * on Stats. Worked out from her books (sleepNights.ts); "Pick another" lives only while the page
 * is open, so nothing new is saved.
 */

type Update = (id: string, patch: Partial<Book>) => void

/**
 * "Next sleep series: X — start book 1?" in Waiting for you, once the last book of a sleep series
 * is finished. Yes starts book 1 (a re-read when she has heard it before; no tokens); "Pick
 * another" goes on through the shuffle. `node` is null when nothing waits.
 */
export function useSleepLoopWaiting(books: Book[], onUpdate: Update, onShowBook: (id: string) => void) {
  const [picked, setPicked] = useState<{ sig: string; skip: number }>({ sig: '', skip: 0 })
  const first = useMemo(() => nextSleepSuggestion(books), [books])
  const sig = first ? `${first.ended.key}|${first.ended.books.at(-1)?.finished?.length ?? 0}` : ''
  const skip = picked.sig === sig ? picked.skip : 0
  const s = useMemo(() => (skip ? nextSleepSuggestion(books, skip) : first), [books, skip, first])
  if (!s) return { node: null }
  const node = (
    <ul className="waiting-list sleep-loop">
      <li>
        <button className="cover-btn" aria-label={`Open ${s.book.title}`} onClick={() => onShowBook(s.book.id)}>
          <Cover book={s.book} small />
        </button>
        <div className="waiting-info">
          <p className="waiting-title">
            <strong>Next sleep series:</strong> {s.next.name} — start book 1?
          </p>
          <p className="muted small-text">
            🌙 You finished {s.ended.name}. {s.book.title} is book 1.
          </p>
          <div className="chips">
            <button
              type="button"
              className="btn small primary tall"
              aria-label={`Yes, start ${s.book.title}`}
              onClick={() => onUpdate(s.book.id, startSleepPatch(s.book))}
            >
              Yes
            </button>
            {s.choices > 1 && (
              <button type="button" className="btn small tall" onClick={() => setPicked({ sig, skip: skip + 1 })}>
                Pick another
              </button>
            )}
          </div>
        </div>
      </li>
    </ul>
  )
  return { node }
}

const minutesText = (m: number) => (m > 0 ? formatDuration(m) : '0 min')

/** The Night card on Stats (TODO LIST part 4, item 14): her sleep reads in numbers. */
export function NightCard({ books, today = localDay() }: { books: Book[]; today?: string }) {
  const n = useMemo(() => nightStats(books, today), [books, today])
  if (!n.any) return null
  return (
    <section className="dash-card night-stats-card" aria-labelledby="night-title">
      <h2 id="night-title">Night 🌙</h2>
      <dl className="records">
        <div>
          <dt>Sleep listening this week</dt>
          <dd>{minutesText(n.week)}</dd>
        </div>
        <div>
          <dt>Sleep listening this month</dt>
          <dd>{minutesText(n.month)}</dd>
        </div>
        <div>
          <dt>Nights with a sleep read</dt>
          <dd>
            {n.nights.toLocaleString('en-GB')}
            {n.monthNights > 0 && <span className="muted small-text"> · {n.monthNights} this month</span>}
          </dd>
        </div>
        {n.favourite && (
          <div>
            <dt>Favourite sleep series</dt>
            <dd>
              {n.favourite.name}
              {n.favourite.listens > 0 && <span className="muted small-text"> · heard {n.favourite.listens}×</span>}
            </dd>
          </div>
        )}
      </dl>
      {n.relistened.length > 0 && (
        <>
          <p className="muted small-text">Listened to again</p>
          <ul className="hbars">
            {n.relistened.map((r) => (
              <li key={r.name}>
                <span className="hbar-label">{r.name}</span>
                <span className="hbar-track">
                  <span className="hbar" style={{ width: `${(r.times / n.relistened[0].times) * 100}%` }} />
                </span>
                <span className="hbar-value">{r.times}×</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

/**
 * Sleep on Stats (T-0226, Hanna 14 December 2026), beside the Night card: this year's 12 months
 * in a row, each a little moon that fills (crescent, half, full) with the nights she read herself
 * to sleep that month. Only with sleep reads on her shelf.
 */
export function SleepMoonsCard({ books, today = localDay() }: { books: Book[]; today?: string }) {
  const year = Number(today.slice(0, 4))
  const moons = useMemo(() => sleepMoons(books, year, today), [books, year, today])
  const any = useMemo(() => nightStats(books, today).any, [books, today])
  if (!any) return null
  const total = moons.reduce((n, m) => n + m.nights, 0)
  const r = 13
  return (
    <section className="dash-card sleep-moons-card" aria-labelledby="sleep-moons-title">
      <h2 id="sleep-moons-title">Sleep {year}</h2>
      <p className="muted small-text">
        {total === 0 ? 'No nights read to sleep yet this year.' : `${total} ${total === 1 ? 'night' : 'nights'} read to sleep this year. A full moon is every night of the month.`}
      </p>
      <ol className="sleep-moons">
        {moons.map((m) => (
          <li key={m.month} className={m.future ? 'is-future' : undefined} aria-label={moonText(m)} title={moonText(m)}>
            <svg viewBox={`${-r - 2} ${-r - 2} ${2 * r + 4} ${2 * r + 4}`} aria-hidden="true">
              <circle r={r} className="sleep-moon-dark" />
              {!m.future && m.fill > 0 && <path d={moonPath(m.fill, r)} className="sleep-moon-lit" />}
            </svg>
            <span className="sleep-moon-month" aria-hidden="true">
              {MONTH_LETTERS[m.month]}
            </span>
            <span className="sleep-moon-n" aria-hidden="true">
              {m.future ? '' : m.nights}
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}

/**
 * The Night block on the dashboard (Hanna, 6 December 2026): the short version of the Night card
 * on Stats, with a way there. Before her first sleep read, a quiet line.
 */
export function NightDashCard({ books, today = localDay(), onOpenStats }: { books: Book[]; today?: string; onOpenStats?: () => void }) {
  const n = useMemo(() => nightStats(books, today), [books, today])
  return (
    <section className="dash-card night-stats-card" aria-labelledby="night-dash-title">
      <h2 id="night-dash-title">Night 🌙</h2>
      {n.any ? (
        <dl className="records">
          <div>
            <dt>Sleep listening this week</dt>
            <dd>{minutesText(n.week)}</dd>
          </div>
          <div>
            <dt>Nights this month</dt>
            <dd>{n.monthNights.toLocaleString('en-GB')}</dd>
          </div>
          {n.favourite && (
            <div>
              <dt>Favourite sleep series</dt>
              <dd>{n.favourite.name}</dd>
            </div>
          )}
        </dl>
      ) : (
        <p className="muted small-text">Mark a book as a sleep read and your nights show up here.</p>
      )}
      {n.any && onOpenStats && (
        <p className="small-text">
          <button type="button" className="link-btn" onClick={onOpenStats}>
            All your night numbers ›
          </button>
        </p>
      )}
    </section>
  )
}
