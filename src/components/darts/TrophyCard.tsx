import { tournamentOf } from '#/lib/darts/tournaments'
import { useEffect } from 'react'
import type { Book } from '#/lib/library'
import type { CabinetTrophy } from '#/lib/darts/part2'
import { Cover } from '../common'

const day = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })

/** The room's small details card for a trophy in the cabinet (T-0151 Design §2); opens only on a tap. */
export function TrophyCard({
  trophy,
  books,
  worm,
  onOpenDarts,
  onClose,
}: {
  /** null: the empty cabinet was tapped */
  trophy: CabinetTrophy | null
  books: Book[]
  worm: string
  onOpenDarts: () => void
  onClose: () => void
}) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [onClose])
  // a tournament she won (T-0152): its name from the trophy's id, "t-<code>-<start>"
  // a Perfect board (Hanna, 29 November): "pb-<year>-<board>"
  const perfect = trophy?.id.startsWith('pb-') ? trophy.id.split('-')[2] : undefined
  // a prediction bracket she won (T-0170): "bk-<code>-<start>"
  const bracket = trophy?.id.startsWith('bk-') ? tournamentOf(trophy.id.split('-')[1] ?? '') : undefined
  const cup = trophy?.shelf === 'tournament' && !perfect && !bracket ? tournamentOf(trophy.id.split('-')[1] ?? '') : undefined
  const book = trophy?.bookId ? books.find((b) => b.id === trophy.bookId) : undefined
  return (
    <div className="quick-backdrop" onClick={onClose}>
      <section className="quick-sheet dart-trophy-card" role="dialog" aria-modal="true" aria-label="Trophy" onClick={(e) => e.stopPropagation()}>
        <div className="quick-head">
          <h2>{trophy ? (bracket ? `${bracket.short} bracket ${trophy.start.slice(0, 4)}` : perfect ?`Perfect board ${trophy.end.slice(0, 4)}${perfect !== '1' ? ` · ${perfect}` : ''}` : cup ? `${cup.full} ${trophy.end.slice(0, 4)}` : `Match ${trophy.match}`) : 'Trophy cabinet'}</h2>
          <button className="btn icon small" aria-label="Close" onClick={onClose}>
            ✕
          </button>
        </div>
        {trophy ? (
          <>
            {bracket ? (
              <p>{`Best predictions! 🔮 · ${bracket.full}, ${day(trophy.start)}`}</p>
            ) : perfect ? (
              <p>{`All 62 rings! 🎯 · ${day(trophy.start)} – ${day(trophy.end)}`}</p>
            ) : cup ? (
              <p>{`Champion! 🏆 · ${day(trophy.start)} – ${day(trophy.end)}`}</p>
            ) : (
            <p>{`${trophy.shelf === 'bookworm' ? `${worm} won` : 'Won'} ${Math.max(trophy.her, trophy.worm)}–${Math.min(trophy.her, trophy.worm)} · ${day(trophy.start)} – ${day(trophy.end)}`}</p>
            )}
            {book && (
              <div className="dart-trophy-book">
                <Cover book={book} small />
                <span>{`Book of the match: ${book.title}`}</span>
              </div>
            )}
          </>
        ) : (
          <p>{`No trophies yet. Beat ${worm}!`}</p>
        )}
        <button className="btn small" onClick={onOpenDarts}>
          Open the Darts tab
        </button>
      </section>
    </div>
  )
}
