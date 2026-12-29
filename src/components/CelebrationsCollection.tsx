import { useMemo, useState } from 'react'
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
export function CelebrationsCollection({ books, settings, now }: { books: Book[]; settings: CelebrationSettings; now?: Date }) {
  const today = localDay(now ?? new Date())
  const years = useMemo(() => celebrationCollection(christmasDays(books), today, settings), [books, today, settings])
  const [xmasOpen, setXmasOpen] = useState(false)

  // a page of the Celebrations album, on 📚 Albums (Hanna, 5 Dec 2026)
  return (
    <div className="xmas-collection album-inline">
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
    </div>
  )
}
