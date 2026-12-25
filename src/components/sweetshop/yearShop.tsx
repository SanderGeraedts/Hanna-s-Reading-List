import { useEffect, useMemo, useRef, useState } from 'react'
import type { Book } from '#/lib/library'
import { finishedLabel, shopYearList, starRow } from '#/lib/sweetShop'

/**
 * The pieces the Sweet shop (T-0265) and the Macarons page (T-0266) share: one page per year with
 * arrows through the years she finished a book in, and a label card for the book she taps.
 */

/** The year shown, and the years the arrows go to (null when there is none). */
export function useYearFlip(books: readonly Book[], current: number) {
  const years = useMemo(() => shopYearList(books, current), [books, current])
  const [year, setYear] = useState(current)
  const shown = years.includes(year) ? year : current
  const at = years.indexOf(shown)
  const earlier = at > 0 ? years[at - 1] : null
  const later = at >= 0 && at < years.length - 1 ? years[at + 1] : null
  return { shown, earlier, later, setYear }
}

/**
 * The open label: one at a time, closed by Escape, a tap outside it (but not on an item matching
 * `itemSelector`, which toggles itself) or flipping the year.
 */
export function useOpenLabel(itemSelector: string, shown: number) {
  const [open, setOpen] = useState<string | null>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  useEffect(() => setOpen(null), [shown])
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null)
    }
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node | null
      if (!t) return
      if (cardRef.current?.contains(t)) return
      if (t instanceof Element && t.closest(itemSelector)) return
      setOpen(null)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
    }
  }, [open, itemSelector])
  return { open, setOpen, cardRef }
}

/** "‹  Sweet shop · 2026  ›": an arrow only where there is an earlier or later year. */
export function YearSign({ title, earlier, later, onGo }: { title: string; earlier: number | null; later: number | null; onGo: (year: number) => void }) {
  return (
    <div className="sweet-sign-row">
      {earlier !== null ? (
        <button type="button" className="sweet-arrow" aria-label={`Earlier year: ${earlier}`} title={`${earlier}`} onClick={() => onGo(earlier)}>
          ‹
        </button>
      ) : (
        <span className="sweet-arrow-space" />
      )}
      <h2 className="sweet-sign">{title}</h2>
      {later !== null ? (
        <button type="button" className="sweet-arrow" aria-label={`Later year: ${later}`} title={`${later}`} onClick={() => onGo(later)}>
          ›
        </button>
      ) : (
        <span className="sweet-arrow-space" />
      )}
    </div>
  )
}

/** The label card's width on a wide screen, in px (matches .sweet-label.is-beside). */
export const LABEL_W = 280

/** Is the screen wide enough for the label to stand next to the tapped item (not the bottom sheet)? */
export const wideScreen = () => typeof window !== 'undefined' && window.innerWidth >= 640

/**
 * Where the label stands next to a tapped item, in px inside its nearest `wrapSelector`: right of
 * it, or left of it when the wrapper ends first; `top` is the item's own top.
 */
export function besideOf(item: HTMLElement, wrapSelector: string): { left: number; top: number } | null {
  const wrap = item.closest(wrapSelector) as HTMLElement | null
  if (!wrap) return null
  const a = item.getBoundingClientRect()
  const w = wrap.getBoundingClientRect()
  const right = a.right - w.left + 8
  const left = right + LABEL_W <= w.width ? right : Math.max(0, a.left - w.left - 8 - LABEL_W)
  return { left, top: a.top - w.top }
}

/**
 * The label card: title, author, finish day, stars, a sleep read's moon and "Open book". With `at`
 * (a wide screen) it stands next to the tapped item; without it, it is the phone's bottom sheet
 * above the tab bar.
 */
export function LabelCard({
  item,
  onShowBook,
  onClose,
  cardRef,
  at = null,
}: {
  item: { book: Book; day: string; sleep: boolean }
  onShowBook?: (id: string) => void
  onClose: () => void
  cardRef: React.Ref<HTMLDivElement>
  at?: { left: number; top?: number } | null
}) {
  const { book } = item
  const stars = starRow(book.rating)
  return (
    <div className={`sweet-label${at ? ' is-beside' : ''}`} style={at ? { left: at.left, ...(at.top !== undefined ? { top: at.top } : {}) } : undefined} role="dialog" aria-label={book.title} ref={cardRef}>
      <button type="button" className="sweet-label-close" aria-label="Close" onClick={onClose}>
        ×
      </button>
      <h3 className="sweet-label-title">{book.title}</h3>
      {book.authors.length > 0 && <p className="sweet-label-author">{book.authors.join(', ')}</p>}
      <p className="sweet-label-day">{finishedLabel(item.day)}</p>
      {stars && (
        <p className="sweet-label-stars" aria-label={`${Math.floor(book.rating!)}${book.rating! % 1 >= 0.5 ? '½' : ''} stars`}>
          {stars}
        </p>
      )}
      {item.sleep && <p className="sweet-label-sleep">🌙 A sleep read</p>}
      <button type="button" className="sweet-label-open" onClick={() => onShowBook?.(book.id)}>
        Open book
      </button>
    </div>
  )
}
