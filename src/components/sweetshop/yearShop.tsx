import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode, Ref } from 'react'
import type { Book } from '#/lib/library'
import type { Accent } from '#/lib/look'
import { finishedLabel, shopYearList, starRow } from '#/lib/sweetShop'
import { Dialog, DialogFoot, ROUND, SidePanel } from '../Dialog'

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
 * The open label: one at a time. The frame closes it (Dialog.tsx); beside the item so does a press
 * anywhere else, but not on an item matching `itemSelector`, which toggles itself. So does flipping
 * the year.
 */
export function useOpenLabel(itemSelector: string, shown: number) {
  const [open, setOpen] = useState<string | null>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  useEffect(() => setOpen(null), [shown])
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node | null
      // on a phone it is a pop-up: that hears its own presses
      if (!t || !cardRef.current || cardRef.current.contains(t)) return
      if (t instanceof Element && t.closest(itemSelector)) return
      setOpen(null)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open, itemSelector])
  return { open, setOpen, cardRef }
}

/** "‹  Sweet shop · 2026  ›": the page's title, on the shop's own sign; an arrow only where there is an earlier or later year. */
export function YearSign({ title, earlier, later, onGo }: { title: string; earlier: number | null; later: number | null; onGo: (year: number) => void }) {
  return (
    <div className="sweet-sign-row">
      {earlier !== null ? (
        <button type="button" className={ROUND} aria-label={`Earlier year: ${earlier}`} title={`${earlier}`} onClick={() => onGo(earlier)}>
          ‹
        </button>
      ) : (
        <span className="sweet-arrow-space" />
      )}
      <h1 className="sweet-sign">{title}</h1>
      {later !== null ? (
        <button type="button" className={ROUND} aria-label={`Later year: ${later}`} title={`${later}`} onClick={() => onGo(later)}>
          ›
        </button>
      ) : (
        <span className="sweet-arrow-space" />
      )}
    </div>
  )
}

/** The label's width on a wide screen, in px (matches .sweet-label). */
export const LABEL_W = 280

/** Between the label and what it belongs to, and between it and an edge. */
export const LABEL_GAP = 10
export const LABEL_PAD = 8

/** Is the screen wide enough for the label to stand next to the tapped item (not the bottom sheet)? */
const wideScreen = () => typeof window !== 'undefined' && window.innerWidth >= 640

/**
 * Has the window room for the label beside the item? In a low one, as on a phone held sideways, it doesn't
 * fit under the page's tabs: there it is the pop-up, as on a phone held upright (T-0303).
 */
export const roomBeside = () => wideScreen() && window.innerHeight >= 620

/** Where the label stands on a wide screen, in px inside the page; `under` when neither side has room. */
export interface LabelSpot {
  left: number
  top: number
  under?: { top: number; bottom: number }
}

/**
 * The label's top, kept fully inside a page `pageH` tall: flipped above the item when it doesn't fit under it.
 * Then it slides up until its foot, with `Open book`, is above `seen`, the window's bottom, but never higher
 * than just under `tabs`, the bottom of the page's tabs, which lie over it: its close button must stay free,
 * even if it then covers the item (T-0303). All in px inside the page.
 */
export function fitTop(spot: LabelSpot, cardH: number, pageH: number, seen = pageH, tabs = 0): number {
  let top = spot.top
  if (spot.under && top + cardH > pageH - LABEL_PAD) top = spot.under.top - LABEL_GAP - cardH
  return Math.max(tabs + LABEL_PAD, Math.min(Math.max(LABEL_PAD, top), Math.min(seen, pageH) - cardH - LABEL_PAD))
}

/** `fitTop` for the page as it is scrolled now. */
export function placeLabel(spot: LabelSpot, card: HTMLElement, page: HTMLElement): number {
  const from = page.getBoundingClientRect().top
  const tabs = document.querySelector('.hub-tabs')?.getBoundingClientRect().bottom ?? from
  return fitTop(spot, card.offsetHeight, page.clientHeight, window.innerHeight - from, tabs - from)
}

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

interface BodyProps {
  item: { book: Book; day: string; sleep: boolean }
  onShowBook?: (id: string) => void
  onClose: () => void
  /** on top, before the author: the macaron itself (T-0303) */
  picture?: ReactNode
}

/** What a label says, inside its pop-up or panel, with "Open book" in that one's foot. */
export function LabelBody({ item, onShowBook, onClose, picture }: BodyProps) {
  const { book } = item
  const stars = starRow(book.rating)
  return (
    <>
      <div className="sweet-label-lines">
        {picture}
        {book.authors.length > 0 && <p>{book.authors.join(', ')}</p>}
        <p className="sweet-label-day">{finishedLabel(item.day)}</p>
        {stars && (
          <p className="sweet-label-stars" role="img" aria-label={`${Math.floor(book.rating!)}${book.rating! % 1 >= 0.5 ? '½' : ''} stars`}>
            {stars}
          </p>
        )}
        {item.sleep && <p>🌙 A sleep read</p>}
      </div>
      <DialogFoot>
        <button
          type="button"
          className="btn primary"
          onClick={() => {
            onClose()
            onShowBook?.(book.id)
          }}
        >
          Open book
        </button>
      </DialogFoot>
    </>
  )
}

/**
 * The label of a jar or a macaron: author, finish day, stars, a sleep read's moon and "Open book"
 * (T-0292). With `at` (a wide screen) it is a panel beside the item, which gives another item's
 * label in its place; without it, on a phone, a pop-up from the bottom that Back closes.
 */
export function LabelCard({
  item,
  accent,
  onShowBook,
  onClose,
  itemOf,
  cardRef,
  at = null,
  picture,
}: BodyProps & {
  /** the page's own (look.ts) */
  accent: Accent
  /** the jar or macaron, for the focus afterwards: Safari doesn't give it a pressed button */
  itemOf: () => HTMLElement | null
  /** where it stands beside the item */
  cardRef: Ref<HTMLDivElement>
  at?: { left: number; top?: number } | null
}) {
  const { book } = item
  const frame = { title: <span className="sweet-label-title">{book.title}</span>, accent, onClose, returnFocus: itemOf }
  const label = <LabelBody item={item} onShowBook={onShowBook} onClose={onClose} picture={picture} />
  if (!at)
    return (
      <Dialog size="small" {...frame}>
        {label}
      </Dialog>
    )
  return (
    <div className="sweet-label" style={at} ref={cardRef}>
      {/* a panel of its own per book, so the focus goes to the new title */}
      <SidePanel key={book.id} className="sweet-label-card" {...frame}>
        {label}
      </SidePanel>
    </div>
  )
}
