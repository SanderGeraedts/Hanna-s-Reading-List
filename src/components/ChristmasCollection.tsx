import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLookAttr } from './OldLook'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { christmasCollection, christmasDays } from '#/lib/christmas'
import type { ChristmasBatch } from '#/lib/christmasBatches'

/**
 * The Christmas collection (T-0146 Design, D-0113 §7): every door decoration by batch year,
 * newest first, found, still to find (this December) or not found. Worked out from her reading
 * days; nothing is saved. Opens over the page like Add book, closes with × and Esc, keeps the
 * focus inside while open and gives it back to whatever opened it.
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
  const sheet = useRef<HTMLElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const look = useLookAttr()
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    const back = document.activeElement as HTMLElement | null
    heading.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        closeRef.current()
        return
      }
      if (e.key !== 'Tab' || !sheet.current) return
      // Tab stays inside while it is open
      const items = [...sheet.current.querySelectorAll<HTMLElement>('button, [href], [tabindex="0"]')]
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && (document.activeElement === first || document.activeElement === heading.current)) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      back?.focus?.()
    }
  }, [])

  // over the whole page, not inside the card that opened it (a card can be a containing block)
  return createPortal(
    <div className="quick-backdrop xmas-backdrop" {...look} onClick={onClose}>
      <section
        ref={sheet}
        className="quick-sheet xmas-collection"
        role="dialog"
        aria-modal="true"
        aria-labelledby="xmas-collection-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="quick-head">
          <h2 id="xmas-collection-title" ref={heading} tabIndex={-1}>
            Christmas collection
          </h2>
          <button type="button" className="btn icon small" aria-label="Close" onClick={onClose}>
            ×
          </button>
        </div>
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
      </section>
    </div>,
    document.body,
  )
}
