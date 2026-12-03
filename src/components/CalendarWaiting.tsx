import { useMemo, useState } from 'react'
import type { Book } from '#/lib/library'
import { localDay, statusPatch } from '#/lib/library'
import { nextDay, plannedDue, releaseReminders, releaseSeenKey, releaseText } from '#/lib/plannedDays'
import { canUpNext, isUpNext } from '#/lib/upNext'
import { Cover } from './common'

type Update = (id: string, patch: Partial<Book>) => void

const SEEN = 'release-reminders-seen'

function readSeen(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(SEEN) ?? '[]')
    return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

function writeSeen(list: string[]) {
  try {
    localStorage.setItem(SEEN, JSON.stringify(list.slice(-60)))
  } catch {
    /* storage blocked: it stays away for this visit */
  }
}

/**
 * Waiting for you, from the Calendar (Hanna, 29 November 2026): "Today you planned to start …"
 * with Start and Not today (moves it to tomorrow, no guilt), and a reminder a week before a
 * wanted book comes out and on the day, with Start / Add to Up next.
 */
export function useCalendarWaiting(
  books: Book[],
  onUpdate: Update,
  onShowBook: (id: string) => void,
  onAddUpNext?: (book: Book) => void,
  today = localDay(),
) {
  const [seen, setSeen] = useState<string[]>(readSeen)
  const due = useMemo(() => plannedDue(books, today), [books, today])
  const releases = useMemo(() => releaseReminders(books, today).filter((r) => !seen.includes(releaseSeenKey(r))), [books, today, seen])
  const putAway = (key: string) => {
    const next = [...seen, key]
    setSeen(next)
    writeSeen(next)
  }

  const node =
    due.length > 0 || releases.length > 0 ? (
      <ul className="waiting-list calendar-waiting">
        {due.map((b) => (
          <li key={`plan-${b.id}`}>
            <button className="cover-btn" aria-label={`Open ${b.title}`} onClick={() => onShowBook(b.id)}>
              <Cover book={b} small />
            </button>
            <div className="waiting-info">
              <p className="waiting-title">
                <span aria-hidden>📅 </span>
                {b.planned === today ? 'Today' : 'On ' + shortDate(b.planned!)} you planned to start <strong>{b.title}</strong>
              </p>
              <div className="chips">
                <button
                  type="button"
                  className="btn small primary tall"
                  aria-label={`Start ${b.title}`}
                  onClick={() => onUpdate(b.id, { ...statusPatch(b, 'reading'), planned: undefined })}
                >
                  Start
                </button>
                <button type="button" className="btn small tall" aria-label={`Not today: move ${b.title} to tomorrow`} onClick={() => onUpdate(b.id, { planned: nextDay(today) })}>
                  Not today
                </button>
              </div>
            </div>
          </li>
        ))}
        {releases.map((r) => (
          <li key={`out-${releaseSeenKey(r)}`}>
            <button className="cover-btn" aria-label={`Open ${r.book.title}`} onClick={() => onShowBook(r.book.id)}>
              <Cover book={r.book} small />
            </button>
            <div className="waiting-info">
              <p className="waiting-title">
                <span aria-hidden>{r.days === 0 ? '🎉 ' : '🗓️ '}</span>
                <strong>{releaseText(r)}</strong> {r.book.title}
                {r.book.authors.length > 0 && <span className="muted small-text"> · {r.book.authors.join(', ')}</span>}
              </p>
              <div className="chips">
                {r.days === 0 && !r.book.wish && (
                  <button
                    type="button"
                    className="btn small primary tall"
                    aria-label={`Start ${r.book.title}`}
                    onClick={() => {
                      onUpdate(r.book.id, { ...statusPatch(r.book, 'reading'), planned: undefined })
                      putAway(releaseSeenKey(r))
                    }}
                  >
                    Start
                  </button>
                )}
                {onAddUpNext && canUpNext(r.book, books) && !isUpNext(r.book) && (
                  <button
                    type="button"
                    className="btn small tall"
                    aria-label={`Add ${r.book.title} to Up next`}
                    onClick={() => {
                      onAddUpNext(r.book)
                      putAway(releaseSeenKey(r))
                    }}
                  >
                    🎀 Add to Up next
                  </button>
                )}
                <button type="button" className="btn small tall" aria-label={`Put the reminder for ${r.book.title} away`} onClick={() => putAway(releaseSeenKey(r))}>
                  OK
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    ) : null

  return { node }
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** "5 December" */
export function shortDate(day: string): string {
  return `${Number(day.slice(8, 10))} ${MONTHS[Number(day.slice(5, 7)) - 1]}`
}
