import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import type { Book } from '#/lib/library'
import { analyzeCover, coverUrlForId, spineFromCover } from '#/lib/cover'
import { getCoverChoices } from '#/server/openLibrary'
import { shrinkImage } from '#/lib/coverPhoto'
import { useLookAttr } from './OldLook'

interface Props {
  book: Book
  onChange: (patch: Pick<Book, 'coverUrl' | 'coverAspect' | 'color' | 'accent'>) => void
  onClose: () => void
}

/**
 * Pick a different front cover: another edition's cover from Open Library,
 * or a photo / image file of your own.
 */
export function CoverPicker({ book, onChange, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const look = useLookAttr()
  const [choices, setChoices] = useState<number[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  useEffect(() => {
    let cancelled = false
    const query = `${book.title.split(/[:(]/)[0]} ${book.authors[0] ?? ''}`.trim()
    getCoverChoices({ data: { workKey: book.workKey, query } })
      .then((ids) => !cancelled && setChoices(ids))
      .catch(() => !cancelled && (setChoices([]), setError('Could not reach Open Library.')))
    return () => {
      cancelled = true
    }
  }, [book.workKey, book.title, book.authors])

  const apply = async (url: string, key: string) => {
    setBusy(key)
    setError(null)
    const analysis = await analyzeCover(url)
    setBusy(null)
    if (!analysis) {
      setError('That image could not be loaded. Try another one.')
      return
    }
    // her new cover gives its main colour and its second colour (D-0027: her own action)
    onChange({ coverUrl: url, coverAspect: analysis.aspect, ...spineFromCover(analysis), accent: analysis.accent })
    dialog.current?.close()
  }

  const upload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Choose an image file.')
      return
    }
    setBusy('upload')
    try {
      const url = await shrinkImage(file)
      await apply(url, 'upload')
    } catch {
      setBusy(null)
      setError('That image could not be read. Try a JPEG or PNG.')
    }
  }

  return (
    <dialog
      ref={dialog}
      className="dialog"
      {...look}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialog.current) dialog.current?.close()
      }}
    >
      <div className="dialog-body">
        <header className="dialog-header">
          <h2>Change cover</h2>
          <button className="icon-btn" onClick={() => dialog.current?.close()} aria-label="Close">
            ×
          </button>
        </header>
        <p className="muted">
          Pick another edition's cover for <em>{book.title}</em>, or use your own picture.
        </p>

        <label className="btn upload-btn">
          {busy === 'upload' ? 'Loading…' : 'Upload a picture…'}
          <input type="file" accept="image/*" onChange={upload} hidden />
        </label>

        {error && <p className="error">{error}</p>}

        {choices === null ? (
          <p className="muted">Looking for covers…</p>
        ) : choices.length === 0 ? (
          <p className="muted">Open Library has no other covers for this book.</p>
        ) : (
          <ul className="cover-grid">
            {choices.map((id) => {
              const url = coverUrlForId(id)
              const current = book.coverUrl === url
              return (
                <li key={id}>
                  <button
                    className={`cover-choice${current ? ' current' : ''}`}
                    disabled={!!busy}
                    aria-label={current ? 'Current cover' : 'Use this cover'}
                    aria-pressed={current}
                    onClick={() => apply(url, String(id))}
                  >
                    <img src={coverUrlForId(id, 'M')} alt="" loading="lazy" />
                    {busy === String(id) && <span className="cover-busy">…</span>}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </dialog>
  )
}
