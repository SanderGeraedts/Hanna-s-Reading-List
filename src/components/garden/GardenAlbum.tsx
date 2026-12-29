import { useEffect, useMemo, useState } from 'react'
import type { Book } from '#/lib/library'
import type { Garden } from '#/lib/garden/garden'
import { markSeen, newPage, nextPageLine, pageLine, readSeen, yearAlbum } from '#/lib/garden/album'
import type { AlbumPage } from '#/lib/garden/album'
import { snapshotBlob } from '#/lib/garden/snapshotImage'
import { shareBlob } from '#/lib/shareImage'

/** px wide for a picture she looks at; the one she shares is bigger */
const LOOK_W = 720

/**
 * The garden album (Garden part 2): a picture of her garden at the end of every season, a small
 * album per reading year. Worked out and drawn again each time it is opened; nothing is stored but
 * a "seen" mark on this device, so a new picture says so once. The pictures are only drawn when she
 * opens the album, so the garden page stays as light as it was.
 */
export function GardenAlbum({ books, garden, year, startOpen = false }: { books: readonly Book[]; garden: Garden; year: number; startOpen?: boolean }) {
  const path = garden.years.find((y) => y.year === year)?.path
  const pages = useMemo(() => yearAlbum(books, path, year, garden.today), [books, path, year, garden.today])
  const [fresh] = useState(() => newPage(pages, readSeen()))
  const last = pages[pages.length - 1]?.day
  useEffect(() => {
    if (last) markSeen(last)
  }, [last])
  // opened at once as a page of the 📚 Albums page (Hanna, 5 Dec 2026)
  const [open, setOpen] = useState(startOpen)
  const [pics, setPics] = useState<Record<string, string>>({})
  const [picked, setPicked] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // what the pictures depend on: her finishes and her reading days up to the last page
  const key = pages.map((p) => `${p.id}:${pageLine(p)}`).join()
  // draw the pictures when the album is opened, and let them go when it closes or the year changes
  useEffect(() => {
    if (!open || !pages.length) return
    let gone = false
    const urls: string[] = []
    void (async () => {
      for (const p of pages) {
        const blob = await snapshotBlob(garden, p, LOOK_W).catch(() => null)
        if (gone || !blob) return
        const url = URL.createObjectURL(blob)
        urls.push(url)
        setPics((was) => ({ ...was, [p.id]: url }))
      }
    })()
    return () => {
      gone = true
      for (const u of urls) URL.revokeObjectURL(u)
      setPics({})
    }
    // the garden is a new object when a cover is filled in: the pictures stay as they are
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, key])

  if (!year) return null
  const page = pages.find((p) => p.id === picked) ?? null
  const next = nextPageLine(year, garden.today)
  const share = async (p: AlbumPage, save: boolean) => {
    setBusy(true)
    try {
      const blob = await snapshotBlob(garden, p)
      if (blob) await shareBlob(blob, `Garden ${p.label}`, `My reading garden, ${p.label}: ${pageLine(p)}`, save)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="dash-card garden-album" aria-labelledby="garden-album-title">
      <details open={open} onToggle={(e) => setOpen((e.currentTarget as HTMLDetailsElement).open)}>
        <summary>
          <h2 id="garden-album-title" style={{ display: 'inline' }}>
            📸 Garden album {year}
          </h2>
          <span className="muted small-text"> · {pages.length === 1 ? '1 picture' : `${pages.length} pictures`}</span>
        </summary>
        {pages.length === 0 ? (
          <p className="small-text">Your first picture of this garden comes at the end of the season.</p>
        ) : (
          <div className="chips garden-album-pages" role="group" aria-label={`Garden album ${year}`}>
            {pages.map((p) => (
              <button
                key={p.id}
                type="button"
                className={picked === p.id ? 'btn small active garden-album-page' : 'btn small garden-album-page'}
                aria-pressed={picked === p.id}
                onClick={() => setPicked(picked === p.id ? null : p.id)}
              >
                {pics[p.id] && <img src={pics[p.id]} alt="" width={54} height={108} style={{ display: 'block', borderRadius: 6, margin: '0 auto 4px' }} />}
                {p.label}
              </button>
            ))}
          </div>
        )}
        {page && (
          <figure className="garden-album-picture" style={{ margin: '12px 0 0' }}>
            {pics[page.id] ? (
              <img src={pics[page.id]} alt={`Your garden, ${page.label}: ${pageLine(page)}`} style={{ width: '100%', maxWidth: 360, borderRadius: 12, display: 'block' }} />
            ) : (
              <p className="small-text">{page.label}</p>
            )}
            <figcaption className="small-text">{pageLine(page)}</figcaption>
            <div className="chips">
              <button type="button" className="btn small" disabled={busy} onClick={() => void share(page, false)}>
                Share
              </button>
              <button type="button" className="btn small" disabled={busy} onClick={() => void share(page, true)}>
                Save picture
              </button>
            </div>
          </figure>
        )}
        {next && <p className="small-text muted">{next}</p>}
      </details>
      {fresh && !open && <p className="small-text garden-arrived">📸 New in your garden album: {fresh.label}.</p>}
    </section>
  )
}
