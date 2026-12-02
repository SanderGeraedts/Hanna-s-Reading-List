import { useState } from 'react'
import type { Book } from '#/lib/library'
import { AWARDS, awardBooks, finishYear, nominated, nominees, pickWinner, toggleNomination } from '#/lib/awards'
import type { Awards } from '#/lib/awards'
import { Cover } from './common'
import { useOwnChallenges } from './OwnChallenges'

/**
 * Her year awards (Hanna, 29 November 2026; see awards.ts): nominate a finished book in its panel
 * or right after rating it, and pick the winners on award night (20 December – 31 January).
 * Saved with her small settings (the extras entry, D-0107), on this device and in her account.
 */
export function useAwards(accountId: string | null) {
  const [, , , extras, , , , updateExtras] = useOwnChallenges(accountId)
  const update = (change: (now: Awards | undefined) => Awards) =>
    updateExtras((now) => {
      const awards = change(now.awards)
      const { awards: _old, ...rest } = now
      return Object.keys(awards).length ? { ...rest, awards } : rest
    })
  return { awards: extras.awards, update }
}

/** "Nominate 🏆" (book panel) or "Nominate for an award?" (after rating): the eight awards as chips. */
export function AwardNominate({ book, accountId, prompt = false }: { book: Book; accountId: string | null; prompt?: boolean }) {
  const { awards, update } = useAwards(accountId)
  const year = finishYear(book)
  const [open, setOpen] = useState(false)
  if (!year) return null
  const won = AWARDS.filter((a) => awards?.[year]?.w?.[a.id] === book.id)
  const count = AWARDS.filter((a) => nominated(awards, year, a.id, book.id)).length
  return (
    <div className="award-nominate">
      {won.length > 0 && (
        <p className="award-won small-text">
          {won.map((a) => `🏆 ${a.name} ${year}`).join(' · ')}
        </p>
      )}
      <button type="button" className="btn small" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {prompt ? 'Nominate for an award? 🏆' : `Nominate 🏆${count ? ` · ${count}` : ''}`}
      </button>
      {open && (
        <div className="award-chips" role="group" aria-label={`Awards ${year} for ${book.title}`}>
          {AWARDS.map((a) => {
            const on = nominated(awards, year, a.id, book.id)
            return (
              <button key={a.id} type="button" className="format-chip" aria-pressed={on} onClick={() => update((now) => toggleNomination(now, year, a.id, book.id))}>
                {a.emoji} {a.name}
              </button>
            )
          })}
          <span className="muted small-text">Award night opens on 20 December.</span>
        </div>
      )}
    </div>
  )
}

/** Whether award night has anything to show for `year`. */
export const hasAwardNight = (books: Book[], year: number | null): year is number => year !== null && awardBooks(books, year).length > 0

/** "Award night is open!" in Waiting for you: tap open, then tap a nominee to make it the winner. */
export function AwardNightCard({ books, year, accountId, onShowBook }: { books: Book[]; year: number; accountId: string | null; onShowBook: (id: string) => void }) {
  const { awards, update } = useAwards(accountId)
  const [open, setOpen] = useState(false)
  const picked = AWARDS.filter((a) => awards?.[year]?.w?.[a.id]).length
  return (
    <ul className="waiting-list award-night">
      <li>
        <span className="award-night-icon" aria-hidden>
          🏆
        </span>
        <div className="waiting-info">
          <p className="waiting-title">
            <strong>Award night is open!</strong>
            <span className="muted small-text">
              {' '}
              · pick your {year} winners{picked ? ` (${picked} of ${AWARDS.length} picked)` : ''}. You can change them until 31 January.
            </span>
          </p>
          <div className="chips">
            <button type="button" className="btn small primary" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
              {open ? 'Close award night' : 'Open award night'}
            </button>
          </div>
          {open && (
            <div className="award-list">
              {AWARDS.map((a) => {
                const list = nominees(books, awards, year, a)
                if (!list.length) return null
                const winner = awards?.[year]?.w?.[a.id]
                return (
                  <section key={a.id} className="award-row" aria-label={a.name}>
                    <h4>
                      {a.emoji} {a.name}
                    </h4>
                    <div className="award-nominees">
                      {list.map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          className={`award-nominee${winner === b.id ? ' won' : ''}`}
                          aria-pressed={winner === b.id}
                          aria-label={`${b.title}${winner === b.id ? ', the winner' : ''}`}
                          onClick={() => update((now) => pickWinner(now, year, a.id, b.id))}
                          onDoubleClick={() => onShowBook(b.id)}
                        >
                          <Cover book={b} small />
                          {winner === b.id && <span className="award-badge">🏆</span>}
                        </button>
                      ))}
                    </div>
                    <p className="muted small-text">{winner ? `Winner: ${books.find((b) => b.id === winner)?.title ?? ''}` : 'Tap the winner. Skip it if none fits.'}</p>
                  </section>
                )
              })}
              <p className="muted small-text">Your winners show in your {year} story.</p>
            </div>
          )}
        </div>
      </li>
    </ul>
  )
}
