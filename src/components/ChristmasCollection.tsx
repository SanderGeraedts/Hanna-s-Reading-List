import { useMemo, useState } from 'react'
import { Dialog } from './Dialog'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { christmasCollection, christmasDays } from '#/lib/christmas'
import type { ChristmasBatch } from '#/lib/christmasBatches'

/**
 * The Christmas collection (T-0146 Design, D-0113 §7): every door decoration by batch year,
 * newest first, found, still to find (this December) or not found. Worked out from her reading
 * days; nothing is saved.
 */
export function ChristmasCollection({
  books,
  now,
  batches,
  onClose,
}: {
  books: Book[]
  now?: Date
  /** tests only: other batches */
  batches?: readonly ChristmasBatch[]
  onClose: () => void
}) {
  const today = localDay(now ?? new Date())
  const years = useMemo(() => christmasCollection(christmasDays(books), today, batches), [books, today, batches])
  const [shown, setShown] = useState<string | null>(null)

  return (
    <Dialog title="Christmas collection" size="wide" onClose={onClose}>
      <p className="small-text xmas-intro">In December your room shows this year&rsquo;s decorations and 6 older ones, a new pick each day.</p>
      {years.length === 0 && <p className="xmas-empty">Your first decoration is behind door 1, from 1 December.</p>}
      {years.map((y) => {
        const open = y.tiles.find((t) => `${y.batch.year}:${t.door}` === shown)
        return (
          <div key={y.batch.year} className="xmas-year">
            <h3>
              {y.batch.year} · {y.found} of {y.tiles.length}
            </h3>
            <ul className="xmas-tiles">
              {y.tiles.map((t) => {
                const key = `${y.batch.year}:${t.door}`
                if (t.state === 'found')
                  return (
                    <li key={key}>
                      <button
                        type="button"
                        className="xmas-tile found"
                        aria-pressed={shown === key}
                        aria-label={`${t.decoration.name}, ${y.batch.year}`}
                        onClick={() => setShown(shown === key ? null : key)}
                      >
                        <span className="xmas-tile-emoji" aria-hidden>
                          {t.decoration.emoji}
                        </span>
                        <span className="xmas-tile-name" aria-hidden>
                          {t.decoration.name}
                        </span>
                      </button>
                    </li>
                  )
                return (
                  <li key={key} className={`xmas-tile ${t.state}`}>
                    <span className="xmas-tile-emoji" aria-hidden>
                      ?
                    </span>
                    <span className="xmas-tile-name">
                      {t.state === 'to-find' ? (
                        <>
                          Door {t.door}
                          <span className="visually-hidden">, still to find</span>
                        </>
                      ) : (
                        'Not found'
                      )}
                    </span>
                  </li>
                )
              })}
            </ul>
            {open && (
              <div className="xmas-fact">
                <p className="small-text">
                  <strong>
                    Door {open.door} · {y.batch.year}
                  </strong>
                </p>
                <p className="fact-text">{open.fact}</p>
              </div>
            )}
          </div>
        )
      })}
    </Dialog>
  )
}
