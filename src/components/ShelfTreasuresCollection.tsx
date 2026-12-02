import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { ON_SHELF, TREASURE_EMOJI, dogBookendEarned, splitTreasures } from '#/lib/shelfTreasures'
import type { Treasure } from '#/lib/shelfTreasures'

/**
 * The "Shelf treasures" collection (Hanna, 29 November 2026): every treasure she earned, the 12
 * newest that stand on the shelf and the older ones that moved here by themselves. Apart from the
 * Celebrations keepsakes. Worked out from her books; nothing is saved. Opens over the page like
 * the Christmas collection, closes with × and Esc, and gives the focus back to what opened it.
 */
export function ShelfTreasuresCollection({ treasures, dogPoints, onClose }: { treasures: readonly Treasure[]; dogPoints?: number; onClose: () => void }) {
  const { shelf, collection } = splitTreasures(treasures)
  const dog = dogBookendEarned(dogPoints)
  const heading = useRef<HTMLHeadingElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    const back = document.activeElement as HTMLElement | null
    heading.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      closeRef.current()
    }
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      back?.focus?.()
    }
  }, [])

  return createPortal(
    <div className="quick-backdrop xmas-backdrop" onClick={onClose}>
      <section className="quick-sheet xmas-collection treasure-collection" role="dialog" aria-modal="true" aria-labelledby="treasure-collection-title" onClick={(e) => e.stopPropagation()}>
        <div className="quick-head">
          <h2 id="treasure-collection-title" ref={heading} tabIndex={-1}>
            Shelf treasures
          </h2>
          <button type="button" className="btn icon small" aria-label="Close" onClick={onClose}>
            ×
          </button>
        </div>
        <p className="small-text xmas-intro">
          Earned from your books: a keepsake from every 5-star read, a trophy for every series you finish, and a piece at 25, 50 and 100 finished books. The {ON_SHELF} newest stand on your shelf; older ones move here.
        </p>
        {treasures.length === 0 && !dog && <p className="xmas-empty">Nothing yet: give a book 5 stars and its keepsake appears next to it on the shelf.</p>}
        {(shelf.length > 0 || dog) && (
          <div className="xmas-year">
            <h3>On your shelf</h3>
            <ul className="xmas-tiles">
              {shelf.map((t) => (
                <Tile key={t.key} t={t} />
              ))}
              {dog && (
                <li className="xmas-tile treasure-tile">
                  <span className="xmas-tile-emoji" aria-hidden>
                    {TREASURE_EMOJI.dog}
                  </span>
                  <span className="xmas-tile-name">Your dog as a bookend, for Best friend</span>
                </li>
              )}
            </ul>
          </div>
        )}
        {collection.length > 0 && (
          <div className="xmas-year">
            <h3>In the collection · {collection.length}</h3>
            <ul className="xmas-tiles">
              {collection.map((t) => (
                <Tile key={t.key} t={t} />
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>,
    document.body,
  )
}

function Tile({ t }: { t: Treasure }) {
  return (
    <li className="xmas-tile treasure-tile">
      <span className="xmas-tile-emoji" aria-hidden>
        {TREASURE_EMOJI[t.kind]}
      </span>
      <span className="xmas-tile-name">{t.label}</span>
      {t.day && <span className="treasure-day muted">{prettyDay(t.day)}</span>}
    </li>
  )
}

const prettyDay = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
