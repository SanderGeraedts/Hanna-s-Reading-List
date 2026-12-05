import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { readingDays } from '#/lib/keptDays'
import type { Pet } from '#/lib/creatures/creature'
import {
  PIECES,
  builderMood,
  cottagePop,
  daysSinceReading,
  materialCount,
  materialLine,
  nextPiece,
  plotLine,
  readCottageSeen,
  village,
  writeCottageSeen,
} from '#/lib/cottage'
import type { CottagePop } from '#/lib/cottage'
import { useStreakDays } from './StreakContext'
import { CottageArt, MiniCottage } from './CottageArt'
import { cottageResident } from './VillageAlbum'
import { openAlbum } from './albums/openAlbum'

/** useLayoutEffect in the browser (no flash before the pop-in), useEffect on the server. */
const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

const reducedMotion = () => {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

/** Village cottages shown in the little row under the plot; more show as "+N". */
const ROW_MAX = 8

/**
 * The cottage builder in the pile block (Hanna, 4 December 2026), in place of the pile monster:
 * a calm drawn building plot where every book finished from her pile adds the next piece, the
 * stack of materials beside it (one per pile book), a little builder who naps on days without
 * reading, and her village of finished cottages. A tap opens the village album on the 📚 Albums
 * page (Hanna, 5 Dec 2026). Worked out from
 * her books; only a device "seen" mark is kept, so a new piece pops in once (never with reduced
 * motion).
 */
export function CottagePlot({
  books,
  pets = [],
  today = localDay(),
}: {
  books: Book[]
  pets?: readonly Pet[]
  today?: string
  /** the village album (with its books) is on the 📚 Albums page now; kept for the callers */
  onShowBook?: (id: string) => void
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const v = useMemo(() => village(books, today), [books, today])
  const materials = useMemo(() => materialCount(books), [books])
  const streakDays = useStreakDays()
  const daysWithout = useMemo(() => daysSinceReading(readingDays(books, streakDays), today), [books, streakDays, today])
  const mood = builderMood(daysWithout)
  const [pop, setPop] = useState<CottagePop | null>(null)
  const handled = useRef<{ total: number; pop: CottagePop } | null>(null)
  const loaded = books.length > 0

  useBrowserLayoutEffect(() => {
    if (!loaded) return
    // worked out once per change, so StrictMode's second run doesn't lose the pop-in
    if (handled.current?.total !== v.total) {
      const p = cottagePop(readCottageSeen(), v)
      writeCottageSeen(p.seen)
      handled.current = { total: v.total, pop: p }
    }
    const p = handled.current.pop
    if (p.piece === undefined && !p.movedIn) return
    if (p.piece !== undefined && reducedMotion()) return
    setPop(p)
  }, [loaded, v])

  const current = v.current
  const newest = v.done.at(-1)
  const newcomer = pop?.movedIn && newest ? cottageResident(newest, pets) : undefined
  const line = plotLine(current)
  const builderLine =
    mood === 'napping' ? 'Zzz… the little builder is napping on the bricks' : mood === 'drowsy' ? 'The little builder is having a rest' : ''
  const label = [
    `Your cottage: ${line}.`,
    current.pieces > 0 && current.pieces < PIECES.length ? `Next: ${nextPiece(current).label}.` : '',
    `${materialLine(materials)}.`,
    builderLine && `${builderLine}.`,
    'Open your village album in your albums.',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={`cottage-plot mood-${mood}`}>
      <button type="button" className="cottage-btn" onClick={() => openAlbum('village')} aria-label={label}>
        <CottageArt
          uid={uid}
          palette={current.palette}
          pieces={current.pieces}
          ghostNext
          popPiece={pop?.piece}
          materials={materials}
          builder={mood}
        />
      </button>
      <p className="small-text cottage-line">{line}</p>
      {current.pieces > 0 && <p className="muted small-text">Next: {nextPiece(current).label}</p>}
      {newcomer && (
        <p className="small-text cottage-newcomer" role="status">
          🏡 Cottage {newest!.index + 1} is finished: {newcomer.name} moved in and waves hello!
        </p>
      )}
      <p className="muted small-text">{materialLine(materials)}</p>
      {builderLine && <p className="muted small-text">{builderLine}</p>}
      {v.done.length === 0 && <p className="muted small-text cottage-hint">Tap the plot for your village album</p>}
      {v.done.length > 0 && (
        <button type="button" className="village-row" onClick={() => openAlbum('village')} aria-label={`Your village: ${v.done.length} ${v.done.length === 1 ? 'cottage' : 'cottages'}. Open the album.`}>
          {v.done.slice(-ROW_MAX).map((c) => (
            <MiniCottage key={c.index} palette={c.palette} />
          ))}
          {v.done.length > ROW_MAX && <span className="small-text">+{v.done.length - ROW_MAX}</span>}
          <span className="small-text village-row-word">Your village</span>
        </button>
      )}
    </div>
  )
}
