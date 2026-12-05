import { useEffect, useMemo, useRef, useState } from 'react'
import type { Book } from '#/lib/library'
import type { BookcaseId } from '#/lib/shelfFilter'
import { PDF_BOOKCASES, bookListFileName, bookListSections, buildBookListPdf, longDate } from '#/lib/bookListPdf'

/**
 * The 📄 PDF button above the shelf (Hanna, 5 December 2026): tick bookcases, download a PDF
 * listing their books. Everything happens in the browser; nothing is saved.
 */
export function BookListPdfButton({ books, bookcase }: { books: Book[]; bookcase: BookcaseId }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className="btn small shelf-pdf" onClick={() => setOpen(true)}>
        <span aria-hidden>📄</span> PDF
      </button>
      {open && <BookListPdfDialog books={books} start={bookcase === 'all' ? 'read' : bookcase} onClose={() => setOpen(false)} />}
    </>
  )
}

export function BookListPdfDialog({ books, start, onClose }: { books: Book[]; start: BookcaseId; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [ticked, setTicked] = useState<BookcaseId[]>([start])
  const counts = useMemo(() => new Map(bookListSections(books, PDF_BOOKCASES.map((c) => c.id)).map((s, i) => [PDF_BOOKCASES[i].id, s.books.length])), [books])

  useEffect(() => {
    const d = dialog.current
    if (d && !d.open) d.showModal?.()
  }, [])

  const toggle = (id: BookcaseId) => setTicked((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id]))

  const download = () => {
    const now = new Date()
    const pdf = buildBookListPdf(bookListSections(books, ticked), { title: "Hanna's books", date: longDate(now) })
    const url = URL.createObjectURL(new Blob([pdf as BlobPart], { type: 'application/pdf' }))
    const a = document.createElement('a')
    a.href = url
    a.download = bookListFileName(now)
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
    dialog.current?.close()
  }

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
          <h2>Book list PDF</h2>
          <button className="icon-btn" onClick={() => dialog.current?.close()} aria-label="Close">
            ×
          </button>
        </header>
        <p className="muted small-text">Tick the bookcases to put in the list. Each one gets its own heading, with the books by title A–Z.</p>
        <fieldset className="pdf-cases">
          <legend>Bookcases</legend>
          {PDF_BOOKCASES.map(({ id, label }) => (
            <label key={id} className="pdf-case">
              <input type="checkbox" checked={ticked.includes(id)} onChange={() => toggle(id)} />
              <span>{label}</span>
              <span className="muted">{counts.get(id) ?? 0}</span>
            </label>
          ))}
        </fieldset>
        <div className="pdf-actions">
          <button type="button" className="btn primary" disabled={ticked.length === 0} onClick={download}>
            Download PDF
          </button>
        </div>
      </div>
    </dialog>
  )
}
