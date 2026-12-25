import { useEffect, useMemo, useState } from 'react'
import type { Book } from '#/lib/library'
import { shareBlob } from '#/lib/shareImage'
import { posterData, renderYearPoster } from '#/lib/yearPoster'
import type { PosterStyle } from '#/lib/yearPoster'

/**
 * The year poster slide (Hanna, 29 November): the poster drawn once when the slide opens, shown
 * small, with a switch between its styles (the cover grid, covers forming the year, or the rainbow of
 * covers round a colour wheel, T-0257), Share (the phone's own share menu: WhatsApp, Instagram, messages…) and Save picture.
 */
export function YearPosterSlide({ books, year }: { books: Book[]; year: number }) {
  const data = useMemo(() => posterData(books, year), [books, year])
  const [blob, setBlob] = useState<Blob | null>(null)
  const [url, setUrl] = useState<string | null>(null)
  const [state, setState] = useState<'drawing' | 'ready' | 'failed' | 'saved'>('drawing')
  const [style, setStyle] = useState<PosterStyle>('grid')
  useEffect(() => {
    let live = true
    let made: string | null = null
    setState('drawing')
    renderYearPoster(data, style)
      .then((b) => {
        if (!live) return
        made = URL.createObjectURL(b)
        setBlob(b)
        setUrl(made)
        setState('ready')
      })
      .catch(() => live && setState('failed'))
    return () => {
      live = false
      if (made) URL.revokeObjectURL(made)
    }
  }, [data, style])
  const title = `${year} in books`
  const text = `${data.books.length} books, ${data.pages.toLocaleString('en-GB')} pages`
  const send = async (save: boolean) => {
    if (!blob) return
    const how = await shareBlob(blob, title, text, save).catch(() => 'failed' as const)
    if (how === 'downloaded') setState('saved')
    if (how === 'failed') setState('failed')
  }
  return (
    <div className="year-poster" onClick={(e) => e.stopPropagation()}>
      <div className="year-poster-styles" role="group" aria-label="Poster style">
        <button type="button" className={`btn small${style === 'grid' ? ' primary' : ''}`} aria-pressed={style === 'grid'} onClick={() => setStyle('grid')}>
          Cover grid
        </button>
        <button type="button" className={`btn small${style === 'digits' ? ' primary' : ''}`} aria-pressed={style === 'digits'} onClick={() => setStyle('digits')}>
          Covers only
        </button>
        <button type="button" className={`btn small${style === 'rainbow' ? ' primary' : ''}`} aria-pressed={style === 'rainbow'} onClick={() => setStyle('rainbow')}>
          Rainbow
        </button>
      </div>
      {url ? <img className={`year-poster-img${style === 'digits' ? ' wide' : ''}`} src={url} alt={`Your ${year} poster: ${text}`} /> : <p className="muted">{state === 'failed' ? 'The poster could not be drawn.' : 'Drawing your poster…'}</p>}
      <div className="year-poster-buttons">
        <button type="button" className="btn small primary" disabled={!blob} onClick={() => send(false)}>
          Share
        </button>
        <button type="button" className="btn small" disabled={!blob} onClick={() => send(true)}>
          {state === 'saved' ? 'Saved ✓' : 'Save picture'}
        </button>
      </div>
    </div>
  )
}
