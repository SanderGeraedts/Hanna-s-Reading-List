import { useEffect, useState } from 'react'
import type { Book } from '#/lib/library'
import type { Programme } from '#/lib/darts/programme'
import type { Career, SeasonReview } from '#/lib/darts/career'
import type { PuzzleLog } from '#/lib/darts/puzzleStats'
import { readLog } from '#/lib/darts/puzzleStats'
import { isRival, nicknameOf } from '#/lib/darts/rivals'
import { CHECKOUT_EVENT, useCheckoutSolved } from './CheckoutPuzzle'
import { RivalName } from './Rivals'

/**
 * The match programme, the season review and the career on the Darts tab (Hanna, 29 November).
 * The checkout puzzle's record lives on this device only (`puzzleStats.ts`), so the puzzle rows
 * count what this device knows.
 */

/** The checkout puzzle's record on this device, kept up to date. */
export function usePuzzleLog(): PuzzleLog {
  const [log, setLog] = useState<PuzzleLog>({})
  useEffect(() => {
    const read = () => setLog(readLog())
    read()
    window.addEventListener(CHECKOUT_EVENT, read)
    return () => window.removeEventListener(CHECKOUT_EVENT, read)
  }, [])
  return log
}

function BookLine({ book, onShowBook }: { book: Book; onShowBook?: (id: string) => void }) {
  return onShowBook ? (
    <button type="button" className="link-btn" onClick={() => onShowBook(book.id)}>
      {book.title}
    </button>
  ) : (
    <>{book.title}</>
  )
}

/** Tonight's programme, on a darts day. */
export function MatchProgramme({
  programme,
  pileBook,
  nick,
  today,
  onShowBook,
}: {
  programme: Programme
  pileBook: Book | null
  nick: string
  today: string
  onShowBook?: (id: string) => void
}) {
  const solved = useCheckoutSolved(today)
  const { tournament, round, opponent, genre, walkOn, checkout } = programme
  const toPuzzle = () => document.getElementById('dart-checkout-title')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  return (
    <section className="dash-card darts-wide darts-programme" aria-labelledby="darts-programme-title">
      <p className="darts-programme-kicker small-text">Tonight&apos;s programme</p>
      <h2 id="darts-programme-title">{tournament}</h2>
      <p className="darts-programme-round">{round}</p>
      <dl className="darts-facts">
        <div>
          <dt>Opponent</dt>
          <dd>
            {opponent === null ? (
              <span className="muted">{round.startsWith('Out') ? 'Watching from the crowd tonight' : 'No match tonight'}</span>
            ) : (
              <>
                <RivalName p={opponent} nick={nick} />
                {isRival(opponent) && <span className="muted small-text"> · {nicknameOf(opponent)}</span>}
              </>
            )}
          </dd>
        </div>
        {genre && (
          <div>
            <dt>Genre of the night</dt>
            <dd>
              {genre} <span className="muted small-text">· pages ×1.25</span>
              {pileBook && (
                <span className="darts-programme-sub small-text">
                  From your pile: <BookLine book={pileBook} onShowBook={onShowBook} />
                </span>
              )}
            </dd>
          </div>
        )}
        <div>
          <dt>Walk-on book</dt>
          <dd>{walkOn ? <BookLine book={walkOn} onShowBook={onShowBook} /> : <span className="muted">Start a book to walk on with it</span>}</dd>
        </div>
        <div>
          <dt>Checkout of the day</dt>
          <dd>
            {checkout}{' '}
            {solved ? (
              <span className="small-text">✓ solved</span>
            ) : (
              <button type="button" className="link-btn small-text" onClick={toPuzzle}>
                Solve it
              </button>
            )}
          </dd>
        </div>
      </dl>
    </section>
  )
}

const vs = (r: { you: number; worm: number }, worm: string) => `You ${r.you} – ${r.worm} ${worm}`

/** The short review of the season that just ended (after the Worlds). */
export function SeasonReviewCard({ review, worm }: { review: SeasonReview; worm: string }) {
  const rows: Array<[string, string]> = [
    ['Matches won', `${review.won} of ${review.played}`],
    ['Trophies', String(review.trophies)],
  ]
  if (review.bestCheckout) rows.push(['Best checkout', `${review.bestCheckout.score} · ${review.bestCheckout.title}`])
  rows.push(['Order of Merit', review.place ? `#${review.place}` : '–'])
  if (review.pcPlace) rows.push(['Players Championship', `#${review.pcPlace}`])
  rows.push([`Against ${worm}`, vs(review.worm, worm)])
  rows.push(['Checkout puzzles solved', String(review.puzzles)])
  return (
    <section className="dash-card darts-wide darts-review" aria-labelledby="darts-review-title">
      <h2 id="darts-review-title">Season {review.name} in review</h2>
      <p className="muted small-text">The season ended with the Worlds. The board and the Players Championship start fresh; trophies stay.</p>
      {review.titles.length > 0 && <p className="darts-review-titles">🏆 {review.titles.join(' · ')}</p>}
      <dl className="darts-facts">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

/** Her darts career across every season. */
export function CareerCard({ c, worm }: { c: Career; worm: string }) {
  const [open, setOpen] = useState(false)
  const rows: Array<[string, string]> = [
    ['Seasons', String(c.seasons)],
    ['Highest Order of Merit place', c.highestPlace ? `#${c.highestPlace}` : '–'],
    ['Nine-darters', String(c.nineDarters)],
    ['180s', String(c.oneEighties)],
  ]
  if (c.bestCheckout) rows.push(['Best checkout', `${c.bestCheckout.score} · ${c.bestCheckout.title}`])
  rows.push([
    'Checkout puzzles',
    `${c.puzzles.solved} solved · ${c.puzzles.noHint} without a hint${c.puzzles.bestRun > 1 ? ` · best run ${c.puzzles.bestRun} days` : ''}`,
  ])
  rows.push([`Matches against ${worm}`, vs(c.worm, worm)])
  return (
    <section className="dash-card darts-career" aria-labelledby="darts-career-title">
      <h2 id="darts-career-title">Career</h2>
      <p className="darts-merit-place">
        <span className="darts-big">{c.titles.length}</span> <span className="muted">{c.titles.length === 1 ? 'title' : 'titles'}</span>
      </p>
      {c.titles.length > 0 && (
        <ul className="darts-career-titles small-text">
          {(open ? c.titles : c.titles.slice(0, 5)).map((t, i) => (
            <li key={`${t}-${i}`}>🏆 {t}</li>
          ))}
        </ul>
      )}
      {c.titles.length > 5 && (
        <button type="button" className="link-btn small-text" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Show less' : `Show all ${c.titles.length}`}
        </button>
      )}
      <dl className="darts-facts">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {c.bestRuns.length > 0 && (
        <details className="small-text">
          <summary>Best runs</summary>
          <ul className="darts-career-runs">
            {c.bestRuns.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}
