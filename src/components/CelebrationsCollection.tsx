import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { christmasDays } from '#/lib/christmas'
import type { CelebrationSettings } from '#/lib/celebrations'
import { celebrationCollection } from '#/lib/celebrationExtras'
import { ChristmasCollection } from './ChristmasCollection'

/**
 * The Celebrations collection (Hanna, 29 November 2026): every celebration's keepsake by year,
 * newest first, found, still to find (it is on now) or not found, and the way into the Christmas
 * collection, which keeps its own year sections. Worked out from her reading days; nothing is saved.
 */
export function CelebrationsCollection({ books, settings, now, onClose, inline = false }: { books: Book[]; settings: CelebrationSettings; now?: Date; onClose?: () => void; inline?: boolean }) {
  const today = localDay(now ?? new Date())
  const years = useMemo(() => celebrationCollection(christmasDays(books), today, settings), [books, today, settings])
  const [xmasOpen, setXmasOpen] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  const xmasRef = useRef(xmasOpen)
  xmasRef.current = xmasOpen

  useEffect(() => {
    if (inline) return
    const back = document.activeElement as HTMLElement | null
    heading.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !xmasRef.current) {
        e.stopPropagation()
        closeRef.current?.()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      back?.focus?.()
    }
  }, [inline])

  const body = (
    <>
      <p className="small-text xmas-intro">Read on a celebration day to find its keepsake. Every year brings new ones.</p>
      <button type="button" className="link-btn small-text" onClick={() => setXmasOpen(true)}>
        🎄 Christmas collection ›
      </button>
      {years.length === 0 && <p className="xmas-empty">Your first keepsake comes with the next celebration day.</p>}
      {years.map((g) => (
        <div key={g.year} className="xmas-year">
          <h3>
            {g.year} · {g.entries.filter((e) => e.state === 'found').length} of {g.entries.length}
          </h3>
          <ul className="xmas-tiles">
            {g.entries.map((e) => (
              <li key={e.id} className={`xmas-tile ${e.state}`} aria-label={e.state === 'found' ? `${e.keepsake.name}, ${e.name} ${g.year}` : `${e.name} ${g.year}, ${e.state === 'to-find' ? 'still to find' : 'not found'}`}>
                <span className="xmas-tile-emoji" aria-hidden>
                  {e.state === 'found' ? e.keepsake.emoji : '?'}
                </span>
                <span className="xmas-tile-name" aria-hidden>
                  {e.state === 'found' ? e.keepsake.name : e.state === 'to-find' ? `${e.name}: read today` : `${e.name}: not found`}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
      {xmasOpen && <ChristmasCollection books={books} now={now} onClose={() => setXmasOpen(false)} />}
    </>
  )
  // on the 📚 Albums page (Hanna, 5 Dec 2026): the same collection as a page of the Celebrations album
  if (inline) return <div className="xmas-collection album-inline">{body}</div>
  return createPortal(
    <div className="quick-backdrop xmas-backdrop" onClick={onClose}>
      <section className="quick-sheet xmas-collection" role="dialog" aria-modal="true" aria-labelledby="celebrations-title" onClick={(e) => e.stopPropagation()}>
        <div className="quick-head">
          <h2 id="celebrations-title" ref={heading} tabIndex={-1}>
            Celebrations collection
          </h2>
          <button type="button" className="btn icon small" aria-label="Close" onClick={onClose}>
            ×
          </button>
        </div>
        {body}
      </section>
    </div>,
    document.body,
  )
}
