import { useMemo, useState } from 'react'
import type { Book } from '#/lib/library'
import { albumTitle, bingoAlbum } from '#/lib/bingoAlbum'
import { Cover } from './common'

/**
 * The bingo album (Hanna, 29 Nov 2026): every full card, one page at a time,
 * to flip through with ‹ ›. Each square shows the cover of the book that
 * filled it; tapping it opens that book.
 */
export function BingoAlbum({
  books,
  year,
  swaps,
  onShowBook,
}: {
  books: Book[]
  /** opens on this year's newest full card; later years' cards are left out */
  year: number
  swaps?: ReadonlyMap<string, string>
  onShowBook?: (id: string) => void
}) {
  const cards = useMemo(() => bingoAlbum(books, undefined, swaps).filter((c) => c.year <= year), [books, swaps, year])
  const [at, setAt] = useState<number | null>(null)
  if (cards.length === 0) return null
  const i = Math.min(at ?? cards.length - 1, cards.length - 1)
  const c = cards[i]
  return (
    <section className="bingo-album" aria-label="Bingo album">
      <div className="bingo-album-head">
        <h3 className="waiting-subtitle">
          <span aria-hidden>📒</span> Bingo album
        </h3>
        <div className="period-pick" role="group" aria-label="Flip through full cards">
          <button className="btn icon small" aria-label="Previous card" disabled={i === 0} onClick={() => setAt(i - 1)}>
            ‹
          </button>
          <span className="small-text muted" aria-live="polite">
            {i + 1} of {cards.length}
          </span>
          <button
            className="btn icon small"
            aria-label="Next card"
            disabled={i === cards.length - 1}
            onClick={() => setAt(i + 1)}
          >
            ›
          </button>
        </div>
      </div>
      <p className="small-text">{albumTitle(c)} 🎉</p>
      <div className="bingo" role="group" aria-label={albumTitle(c)}>
        {c.squares.map((s) => {
          const how = s.book ? `${s.label}: ${s.book.title}` : s.label
          return s.book ? (
            <button
              key={s.id}
              type="button"
              className="bingo-square on auto bingo-album-square"
              title={how}
              aria-label={`${how}, open the book`}
              onClick={() => s.book && onShowBook?.(s.book.id)}
            >
              <span className="bingo-cover" aria-hidden>
                <Cover book={s.book} small />
              </span>
              <span className="bingo-label">{s.label}</span>
            </button>
          ) : (
            <div key={s.id} className="bingo-square on auto" role="img" title={how} aria-label={how}>
              <span className="bingo-tick" aria-hidden>
                ✓
              </span>
              <span className="bingo-label">{s.label}</span>
            </div>
          )
        })}
      </div>
    </section>
  )
}
