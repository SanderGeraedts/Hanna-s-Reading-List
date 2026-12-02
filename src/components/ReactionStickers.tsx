import type { Book } from '#/lib/library'
import { REACTIONS, reactionsOf, toggleReaction } from '#/lib/reactions'

/**
 * The ten reaction stickers (Hanna, 29 November): tap to add, tap again to remove, several per
 * book. In a finished book's panel and on the rating step after finishing it.
 */
export function ReactionStickers({ book, onUpdate }: { book: Book; onUpdate: (patch: Partial<Book>) => void }) {
  const on = reactionsOf(book)
  return (
    <div className="reaction-stickers" role="group" aria-label={`Stickers for ${book.title}`}>
      {REACTIONS.map((r) => {
        const pressed = on.includes(r.id)
        return (
          <button
            key={r.id}
            type="button"
            className={`reaction-sticker${pressed ? ' on' : ''}`}
            aria-pressed={pressed}
            aria-label={r.label}
            title={r.label}
            onClick={() => onUpdate(toggleReaction(book, r.id))}
          >
            {r.emoji}
          </button>
        )
      })}
    </div>
  )
}
