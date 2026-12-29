import { useMemo, useState } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { christmasDays } from '#/lib/christmas'
import { isOn } from '#/lib/celebrations'
import type { CelebrationSettings } from '#/lib/celebrations'
import {
  canPutShoeOut,
  liedjeMornings,
  pepernotenTally,
  pepernotenToday,
  shoeInRoom,
  shoeSurprise,
  sintOffset,
  surpriseBook,
  surpriseBookDay,
  surpriseRhyme,
} from '#/lib/sinterklaasShoe'
import { sinterklaasLiedjes } from '#/lib/music/seasonMusic'
import { withBookUnwrapped, withShoeOut } from '#/lib/sintStore'
import type { SintRecord } from '#/lib/sintStore'
import { ROUND } from './Dialog'
import { upNextList } from '#/lib/upNext'

/** On the dev server only: `?preview=sinterklaas-evening` and the like count today as a reading day. */
export const sintPreviewRead = () => import.meta.env.DEV && typeof window !== 'undefined' && /^sinterklaas/.test(String((window as unknown as Record<string, unknown>).__hrlDevPreview ?? ''))

/**
 * Her Sinterklaas weeks in the book room (Hanna, 5 December 2026): one small pill at the bottom
 * left, above the 📖 button, that opens into a little card.
 * - a shoe evening (from 18:00 on a day she read): "👞 Put your shoe out?", one tap;
 * - the morning after: "Look in your shoe!", and what Sinterklaas left in it;
 * - 5 December: a wrapped present: Sinterklaas picked a book from her pile, with a rhyme, and
 *   "Put it on top of Up next";
 * - the pepernoten she collected from the shelf: "Pepernoten: 23".
 * Everything she does here is kept in her synced extras (`onChange`); nothing shows outside the
 * Sinterklaas weeks or while Sinterklaas is switched off.
 */
export function SintCorner({
  books,
  rec,
  now,
  settings,
  onChange,
  onShowBook,
  onAddUpNext,
}: {
  books: Book[]
  rec: SintRecord | undefined
  now: Date
  settings: CelebrationSettings
  onChange: (change: (rec: SintRecord | undefined) => SintRecord) => void
  onShowBook: (id: string) => void
  onAddUpNext: (book: Book, top?: boolean) => void
}) {
  const [open, setOpen] = useState(false)
  const today = localDay(now)
  const year = Number(today.slice(0, 4))
  const on = isOn('sinterklaas', settings) && sintOffset(today) !== null
  const readToday = useMemo(() => sintPreviewRead() || christmasDays(books).has(today), [books, today])
  const present = useMemo(() => (on && surpriseBookDay(today) ? surpriseBook(books, year) : null), [on, today, books, year])
  if (!on) return null

  const canShoe = canPutShoeOut(now, readToday, rec)
  const shoe = shoeInRoom(now, rec)
  const surprise = shoe === 'morning' ? shoeSurprise(today) : null
  const liedje = surprise?.kind === 'liedje' ? sinterklaasLiedjes(liedjeMornings(rec, year).filter((d) => d <= today), year).at(-1) : undefined
  const tally = pepernotenTally(rec, year)
  const hiding = pepernotenToday(today, readToday, rec).length
  const unwrapped = rec?.y === year && rec.b === 1
  const onTop = present ? upNextList(books)[0]?.id === present.id : false
  if (!canShoe && !shoe && !present && !tally && !hiding) return null

  const putOut = () => {
    const o = sintOffset(today)
    if (o !== null) onChange((r) => withShoeOut(r, year, o))
  }
  const pill = canShoe
    ? { icon: '👞', text: 'Put your shoe out?', act: putOut }
    : shoe === 'morning'
      ? { icon: '👞', text: 'Look in your shoe!', act: () => setOpen(true) }
      : present && !unwrapped
        ? { icon: '🎁', text: 'A present from Sinterklaas', act: () => setOpen(true) }
        : shoe === 'evening'
          ? { icon: '👞', text: tally ? `Your shoe is out · Pepernoten: ${tally}` : 'Your shoe is out', act: () => setOpen(true) }
          : { icon: '🍪', text: `Pepernoten: ${tally}`, act: () => setOpen(true) }

  if (!open)
    return (
      <div className="sint-corner">
        <button type="button" className="sint-pill" onClick={pill.act}>
          <span aria-hidden>{pill.icon} </span>
          {pill.text}
        </button>
      </div>
    )
  return (
    <div className="sint-corner">
      <section className="sint-card" aria-label="Sinterklaas">
        <button type="button" className={`${ROUND} sint-close`} aria-label="Close" onClick={() => setOpen(false)}>
          ×
        </button>
        {canShoe && (
          <p>
            <button type="button" className="btn small primary" onClick={putOut}>
              👞 Put your shoe out
            </button>
          </p>
        )}
        {shoe === 'evening' && <p className="small-text">Your shoe is out by the fire. Sleep well: Sinterklaas comes by tonight!</p>}
        {surprise && (
          <p className="small-text sint-surprise">
            <span aria-hidden>{surprise.emoji} </span>
            In your shoe: <strong>{surprise.name}</strong>
            {liedje && (
              <>
                {': '}
                <em>{liedje.title}</em>. Your orchestra can play it now.
              </>
            )}
          </p>
        )}
        {present && !unwrapped && (
          <button type="button" className="sint-present" onClick={() => onChange((r) => withBookUnwrapped(r, year))}>
            <span className="sint-present-box" aria-hidden>
              🎁
            </span>
            <span>Sinterklaas picked a book from your pile. Tap to unwrap!</span>
          </button>
        )}
        {present && unwrapped && (
          <div className="sint-book">
            <p className="small-text">
              <span aria-hidden>🎁 </span>Sinterklaas picked{' '}
              <button type="button" className="link-btn" onClick={() => onShowBook(present.id)}>
                {present.title}
              </button>
            </p>
            <blockquote className="celebration-poem">
              {surpriseRhyme(present, year).map((l, i, all) => (
                <span key={i}>
                  {l}
                  {i < all.length - 1 && <br />}
                </span>
              ))}
            </blockquote>
            {onTop ? (
              <p className="small-text muted">It is on top of Up next.</p>
            ) : (
              <button type="button" className="btn small" onClick={() => onAddUpNext(present, true)}>
                Put it on top of Up next
              </button>
            )}
          </div>
        )}
        <p className="small-text muted">
          <span aria-hidden>🍪 </span>Pepernoten: {tally}
          {hiding > 0 ? ` · ${hiding} still hiding between your books today` : readToday ? '' : ' · read today and a few hide between your books'}
        </p>
      </section>
    </div>
  )
}
