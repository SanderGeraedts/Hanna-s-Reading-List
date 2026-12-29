import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react'
import { createPortal } from 'react-dom'
import type { Book } from '#/lib/library'
import { firstPageOf, isClosed, journalSpreads, pagesToDraw, spreadLabel, spreadOfPage, swipeTurn, turnTo } from '#/lib/journalBook'
import type { JournalMode } from '#/lib/journalBook'
import { journalEntries, journalYears } from '#/lib/readingJournal'
import type { JournalDrawer } from '#/lib/readingJournalRender'

/**
 * The 📔 Reading journal button next to 📄 PDF (Hanna, 17 December 2026): pick a year and the journal
 * opens as a real book in the app, two pages side by side on a computer and one at a time on a phone,
 * with a "Download PDF" inside that makes the same PDF as before. Drawn in the browser; nothing is
 * saved, and a failure only shows a note here.
 */
export function ReadingJournalButton({ books }: { books: Book[] }) {
  const [open, setOpen] = useState(false)
  const [year, setYear] = useState<number | null>(null)
  return (
    <>
      <button type="button" className="btn small shelf-pdf" onClick={() => setOpen(true)}>
        <span aria-hidden>📔</span> Reading journal
      </button>
      {open && <ReadingJournalDialog books={books} onClose={() => setOpen(false)} onOpen={(y) => (setOpen(false), setYear(y))} />}
      {year !== null && <JournalBook books={books} year={year} onClose={() => setYear(null)} />}
    </>
  )
}

export function ReadingJournalDialog({ books, onClose, onOpen }: { books: Book[]; onClose: () => void; onOpen: (year: number) => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const years = useMemo(() => journalYears(books), [books])
  const [year, setYear] = useState(years[0])
  const count = useMemo(() => journalEntries(books, year).length, [books, year])

  useEffect(() => {
    const d = dialog.current
    if (d && !d.open) d.showModal?.()
  }, [])

  return (
    <dialog
      ref={dialog}
      className="dialog book-list-pdf"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialog.current) dialog.current?.close()
      }}
    >
      <div className="dialog-body">
        <header className="dialog-header">
          <h2>Reading journal</h2>
          <button className="icon-btn" onClick={() => dialog.current?.close()} aria-label="Close">
            ×
          </button>
        </header>
        <p className="muted small-text">Your year as a felt journal: the year in numbers, a page for every book you finished, a night page for sleep reads, your series and a wall of covers. Leaf through it here, and download it as a PDF from inside.</p>
        <label className="pdf-case">
          <span>Year</span>
          <select className="input" value={year} onChange={(e) => setYear(Number(e.target.value))} aria-label="Year">
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          <span className="muted">{count === 1 ? '1 book' : `${count} books`}</span>
        </label>
        <div className="pdf-actions">
          <button type="button" className="btn primary" onClick={() => onOpen(year)}>
            Open my journal
          </button>
        </div>
      </div>
    </dialog>
  )
}

function useMedia(query: string) {
  const [on, setOn] = useState(() => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(query).matches)
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const m = window.matchMedia(query)
    const set = () => setOn(m.matches)
    set()
    m.addEventListener?.('change', set)
    return () => m.removeEventListener?.('change', set)
  }, [query])
  return on
}

/** The drawn pages are kept as pictures, at most this many, the oldest let go first. */
const KEEP = 8

/** The journal as a book: a felt cover and spine around the pages, turned by corners, ‹ ›, arrow keys or a swipe. */
export function JournalBook({ books, year, onClose }: { books: Book[]; year: number; onClose: () => void }) {
  const wide = useMedia('(min-width: 900px)')
  const reduce = useMedia('(prefers-reduced-motion: reduce)')
  const mode: JournalMode = wide ? 'spread' : 'single'
  const [drawer, setDrawer] = useState<JournalDrawer | null>(null)
  const [failed, setFailed] = useState(false)
  const [page, setPage] = useState(0)
  const [turn, setTurn] = useState<{ dir: -1 | 1; n: number } | null>(null)
  const [pics, setPics] = useState<ReadonlyMap<number, string>>(new Map())
  const [busy, setBusy] = useState(false)
  const [pdfFailed, setPdfFailed] = useState(false)
  const closeBtn = useRef<HTMLButtonElement>(null)

  // the drawing code loads only now, so it stays out of the shelf's first load; the journal is of
  // her books as they were when she opened it (the shelf hands down a new list on every change)
  const opened = useRef(books)
  useEffect(() => {
    let live = true
    import('#/lib/readingJournalRender')
      .then(({ journalDrawer }) => live && setDrawer(journalDrawer(opened.current, year)))
      .catch(() => live && setFailed(true))
    return () => {
      live = false
    }
  }, [year])

  const count = drawer?.count ?? 0
  const spreads = useMemo(() => journalSpreads(count, mode), [count, mode])
  const at = Math.min(spreadOfPage(page, mode), Math.max(0, spreads.length - 1))
  const spread = spreads[at] ?? ([null, null] as const)
  const closed = isClosed(spread)
  const lid = useRef<HTMLButtonElement>(null)
  const onBtn = useRef<HTMLButtonElement>(null)

  // the journal starts closed: once the cover is there, it has the focus, so Enter opens it
  const hasCover = count > 0
  useEffect(() => {
    if (hasCover) lid.current?.focus()
  }, [hasCover])

  // draw the open pages and the next opening's, one at a time, each once
  const drawing = useRef(new Set<number>())
  const kept = useRef<number[]>([])
  useEffect(() => {
    if (!drawer) return
    let live = true
    const want = pagesToDraw(spreads, at).filter((p) => !pics.has(p) && !drawing.current.has(p))
    ;(async () => {
      for (const p of want) {
        drawing.current.add(p)
        try {
          const c = document.createElement('canvas')
          await drawer.draw(p, c)
          const blob = await new Promise<Blob | null>((res) => (c.toBlob ? c.toBlob(res, 'image/jpeg', 0.85) : res(null)))
          if (!blob) throw new Error('no picture')
          const url = URL.createObjectURL(blob)
          kept.current.push(p)
          setPics((old) => {
            const next = new Map(old)
            next.set(p, url)
            while (kept.current.length > KEEP) {
              const gone = kept.current.shift()!
              const u = next.get(gone)
              if (u) URL.revokeObjectURL(u)
              next.delete(gone)
            }
            return next
          })
        } catch {
          if (live) setFailed(true)
        } finally {
          drawing.current.delete(p)
        }
      }
    })()
    return () => {
      live = false
    }
  }, [drawer, spreads, at, pics])

  // let every picture go when the book closes
  const picsRef = useRef(pics)
  picsRef.current = pics
  useEffect(() => () => picsRef.current.forEach((u) => URL.revokeObjectURL(u)), [])

  const go = useCallback(
    (by: -1 | 1) => {
      const next = turnTo(at, by, spreads.length)
      if (next === at) return
      setPage(firstPageOf(spreads[next]))
      // opening and closing the cover is the lid's swing, not a page turn
      setTurn((t) => (reduce || at === 0 || next === 0 ? null : { dir: by, n: (t?.n ?? 0) + 1 }))
      if (at === 0 && document.activeElement === lid.current) onBtn.current?.focus()
    },
    [at, spreads, reduce],
  )

  // the keyboard: arrows turn, Escape closes; focus starts on Close (then the cover) and goes back where it was
  const goRef = useRef(go)
  goRef.current = go
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null
    closeBtn.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        closeRef.current()
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault()
        goRef.current(e.key === 'ArrowRight' ? 1 : -1)
      }
    }
    window.addEventListener('keydown', onKey, true)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey, true)
      document.body.style.overflow = overflow
      back?.focus?.()
    }
  }, [])

  // a swipe across the pages
  const start = useRef<{ x: number; y: number } | null>(null)
  const down = (e: ReactPointerEvent) => {
    if (e.pointerType !== 'mouse') start.current = { x: e.clientX, y: e.clientY }
  }
  const up = (e: ReactPointerEvent) => {
    const s = start.current
    start.current = null
    if (!s) return
    const by = swipeTurn(e.clientX - s.x, e.clientY - s.y)
    if (by) go(by)
  }

  const download = async () => {
    if (!drawer) return
    setBusy(true)
    setPdfFailed(false)
    try {
      const { renderReadingJournal } = await import('#/lib/readingJournalRender')
      // the same drawer as the book's pages, so covers already loaded are not loaded again
      const { pdf, fileName } = await renderReadingJournal(opened.current, year, drawer)
      const url = URL.createObjectURL(new Blob([pdf as BlobPart], { type: 'application/pdf' }))
      const a = document.createElement('a')
      a.href = url
      a.download = fileName
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
    } catch {
      setPdfFailed(true)
    } finally {
      setBusy(false)
    }
  }

  const first = at === 0
  const last = at >= spreads.length - 1
  const label = count ? spreadLabel(spread, count) : 'Opening your journal'

  const leaf = (p: number | null, side: 'left' | 'right') => {
    if (p === null) return <div className={`journal-leaf ${side} blank`} aria-hidden="true" />
    const src = pics.get(p)
    return (
      <div className={`journal-leaf ${side}`}>
        {src ? <img src={src} alt={`Page ${p + 1}`} draggable={false} /> : <div className="journal-leaf-wait">Drawing page {p + 1}…</div>}
      </div>
    )
  }

  // the cover lies over "My year in numbers" (or the first page on a phone) and swings open from there
  const shown = at <= 1 && spreads.length > 1 ? spreads[1] : spread
  const coverPic = pics.get(0)

  if (typeof document === 'undefined') return null
  return createPortal(
    <div className="journal-book-backdrop">
      <section
        className={`journal-book ${mode}`}
        role="dialog"
        aria-modal="true"
        aria-label={`Reading journal ${year}`}
        style={drawer ? ({ '--journal-felt': drawer.felt } as CSSProperties) : undefined}
      >
        <header className="journal-book-bar">
          <h2>📔 {year}</h2>
          <button type="button" className="btn small" disabled={!drawer || busy} onClick={download}>
            {busy ? 'Making the PDF…' : 'Download PDF'}
          </button>
          <button type="button" ref={closeBtn} className="btn icon small" aria-label="Close the journal" onClick={onClose}>
            ×
          </button>
        </header>
        {pdfFailed && <p className="journal-book-note">The PDF could not be made this time. Nothing was changed; try again.</p>}
        {failed && <p className="journal-book-note">A page could not be drawn this time. Close the journal and open it again.</p>}
        <div className={`journal-cover${closed ? ' closed' : ''}`} onPointerDown={down} onPointerUp={up} onPointerCancel={() => (start.current = null)}>
          <div className={`journal-stage${closed ? ' closed' : ''}${count > 0 && at <= 1 ? ' lidded' : ''}`}>
            <div
              key={turn ? turn.n : 0}
              className={`journal-pages${turn ? (turn.dir > 0 ? ' turn-next' : ' turn-prev') : ''}`}
              aria-live="polite"
              aria-label={label}
              aria-hidden={closed || undefined}
              role="group"
            >
              {mode === 'spread' ? (
                <>
                  {leaf(shown[0], 'left')}
                  <div className="journal-spine" aria-hidden="true" />
                  {leaf(shown[1], 'right')}
                </>
              ) : (
                leaf(shown[0], 'right')
              )}
            </div>
            {count > 0 && at <= 1 && (
              <button
                type="button"
                ref={lid}
                className={`journal-lid${closed ? '' : ' open'}`}
                aria-label={`Open the journal: the cover, ${year}`}
                aria-hidden={!closed || undefined}
                tabIndex={closed ? 0 : -1}
                onClick={() => closed && go(1)}
              >
                <span className="journal-lid-front">
                  {coverPic ? <img src={coverPic} alt="" draggable={false} /> : <span className="journal-leaf-wait">Making the cover…</span>}
                </span>
                <span className="journal-lid-back" />
              </button>
            )}
          </div>
          {!first && !closed && <button type="button" className="journal-corner prev" aria-label="Previous page" onClick={() => go(-1)} />}
          {!last && !closed && <button type="button" className="journal-corner next" aria-label="Next page" onClick={() => go(1)} />}
        </div>
        <nav className="journal-book-nav" aria-label="Turn the page">
          <button type="button" className="btn icon" aria-label={at === 1 ? 'Close the cover' : 'Turn back'} disabled={first} onClick={() => go(-1)}>
            ‹
          </button>
          <span className="journal-book-at">{label}</span>
          <button type="button" ref={onBtn} className="btn icon" aria-label={closed ? 'Open the journal' : 'Turn on'} disabled={last} onClick={() => go(1)}>
            ›
          </button>
        </nav>
      </section>
    </div>,
    document.body,
  )
}
