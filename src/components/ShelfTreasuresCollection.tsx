import { ON_SHELF, TREASURE_EMOJI, dogBookendEarned, splitTreasures } from '#/lib/shelfTreasures'
import type { Treasure } from '#/lib/shelfTreasures'

/**
 * The "Shelf treasures" collection (Hanna, 29 November 2026): every treasure she earned, the 12
 * newest that stand on the shelf and the older ones that moved here by themselves. Apart from the
 * Celebrations keepsakes. Worked out from her books; nothing is saved.
 */
export function ShelfTreasuresCollection({
  treasures,
  shelf: onShelf,
  dogPoints,
}: {
  treasures: readonly Treasure[]
  /** what really stands on the shelf (her arrangement and the holiday keepsakes, 5 Dec 2026); left out: the 12 newest */
  shelf?: readonly Treasure[]
  dogPoints?: number
}) {
  const split = splitTreasures(treasures)
  const shelf = onShelf ?? split.shelf
  const collection = onShelf ? treasures.filter((t) => !onShelf.some((s) => s.key === t.key)) : split.collection
  const dog = dogBookendEarned(dogPoints)

  // a page of the Souvenirs album, on 📚 Albums (Hanna, 5 Dec 2026)
  return (
    <div className="xmas-collection treasure-collection album-inline">
      <p className="small-text xmas-intro">
        Earned from your books: a keepsake from every 5-star read, a trophy for every series you finish, and a piece at 25, 50 and 100 finished books. The {ON_SHELF} newest stand on your shelf (or the ones you put there with Arrange treasures, in the 🎨 room panel); older ones move here. A holiday keepsake stands on your shelf until two weeks after its holiday.
      </p>
      {treasures.length === 0 && shelf.length === 0 && !dog && <p className="xmas-empty">Nothing yet: give a book 5 stars and its keepsake appears next to it on the shelf.</p>}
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
    </div>
  )
}

function Tile({ t }: { t: Treasure }) {
  return (
    <li className="xmas-tile treasure-tile">
      <span className="xmas-tile-emoji" aria-hidden>
        {t.emoji}
      </span>
      <span className="xmas-tile-name">{t.label}</span>
      {t.day && <span className="treasure-day muted">{prettyDay(t.day)}</span>}
    </li>
  )
}

const prettyDay = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
