import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { readingDays } from '#/lib/keptDays'
import type { Pet } from '#/lib/creatures/creature'
import {
  PIECES_PER_COTTAGE,
  builderMood,
  cottagePop,
  daysSinceReading,
  materialCount,
  materialLine,
  nextPiece,
  plotLine,
  readCottageSeen,
  showsComingSoon,
  village,
  writeCottageSeen,
} from '#/lib/cottage'
import type { CottagePop } from '#/lib/cottage'
import { BUILDINGS, comingSoon, openedLine, villagerOf } from '#/lib/surprise'
import { isNight } from '#/lib/garden/seasons'
import { useStreakDays } from './StreakContext'
import { CottageArt, MiniCottage } from './CottageArt'
import { MiniBuilding } from './BuildingArt'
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

/** The evening (windows light up) and the night (the lighthouse glows), by the clock here. */
export function timeOfDay(hour = new Date().getHours()) {
  return { evening: hour >= 17 || hour < 7, night: isNight(hour) }
}

/**
 * The cottage builder (Hanna, 4 December 2026; in its own Village block since 5 December): a calm
 * drawn building plot where every book finished from her pile adds the next piece, the stack of
 * materials beside it (one per pile book), a little builder who naps on days without reading, and
 * her village of finished buildings in a row that scrolls sideways, newest first. About one plot in
 * five turns out to be a surprise building (surprise.ts). A tap on the plot or the album button
 * opens the village album on the 📚 Albums page. Worked out from her books; only a device "seen"
 * mark is kept, so a new piece pops in once (never with reduced motion).
 */
export function CottagePlot({
  books,
  pets = [],
  today = localDay(),
  aboveRow,
  highlight,
  keepsakes,
  rowless = false,
  hour,
}: {
  books: Book[]
  pets?: readonly Pet[]
  today?: string
  /** the village album (with its books) is on the 📚 Albums page now; kept for the callers */
  onShowBook?: (id: string) => void
  /** shown just above the village row (the villager's suggestion) */
  aboveRow?: ReactNode
  /** the building (plot number) to scroll into view in the row */
  highlight?: number
  /** keepsakes per building (plot number) */
  keepsakes?: ReadonlyMap<number, number>
  /** on the 🏡 Village page (T-0173): only the plot; the village stands along the lane */
  rowless?: boolean
  /** the hour the drawing goes by (the Village page's clock); else now */
  hour?: number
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
  const row = useRef<HTMLUListElement>(null)
  const clock = timeOfDay(hour)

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

  // the suggesting villager's building scrolled into view in the row (sideways only)
  useEffect(() => {
    const list = row.current
    if (!list || highlight === undefined) return
    const item = list.querySelector<HTMLElement>(`[data-plot="${highlight}"]`)
    if (item) list.scrollLeft = Math.max(0, item.offsetLeft - list.clientWidth / 2 + item.offsetWidth / 2)
  }, [highlight, v.done.length])

  const current = v.current
  const newest = v.done.at(-1)
  const newcomer = pop?.movedIn && newest ? (newest.surprise ? undefined : cottageResident(newest, pets)) : undefined
  const opened = pop?.movedIn && newest?.surprise ? villagerOf(newest.surprise.kind, newest.surprise.round) : undefined
  const soon = showsComingSoon(current) ? comingSoon(current.surprise!.kind) : ''
  const line = plotLine(current)
  const builderLine =
    mood === 'napping' ? 'Zzz… the little builder is napping on the bricks' : mood === 'drowsy' ? 'The little builder is having a rest' : ''
  const label = [
    `Your cottage: ${line}.`,
    current.pieces > 0 && current.pieces < PIECES_PER_COTTAGE ? `Next: ${nextPiece(current).label}.` : '',
    soon,
    `${materialLine(materials)}.`,
    builderLine && `${builderLine}.`,
    'Open your village album in your albums.',
  ]
    .filter(Boolean)
    .join(' ')
  const homes = v.done.length
  const rowItems = [...v.done].reverse()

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
          surprise={current.surprise}
          evening={clock.evening}
          night={clock.night}
        />
      </button>
      <p className="small-text cottage-line">{line}</p>
      {current.pieces > 0 && <p className="muted small-text">Next: {nextPiece(current).label}</p>}
      {soon && <p className="small-text cottage-soon">🪧 {soon}</p>}
      {newcomer && (
        <p className="small-text cottage-newcomer" role="status">
          🏡 Cottage {newest!.index + 1} is finished: {newcomer.name} moved in and waves hello!
        </p>
      )}
      {opened && (
        <p className="small-text cottage-newcomer" role="status">
          🎉 {openedLine(opened)}
        </p>
      )}
      <p className="muted small-text">{materialLine(materials)}</p>
      {builderLine && <p className="muted small-text">{builderLine}</p>}
      {aboveRow}
      {!rowless && homes === 0 && <p className="muted small-text cottage-hint">Tap the plot for your village album</p>}
      {!rowless && homes > 0 && (
        <ul className="village-row" ref={row} aria-label={`Your village: ${homes} ${homes === 1 ? 'building' : 'buildings'}, newest first`}>
          {rowItems.map((c) => {
            const name = c.surprise ? BUILDINGS[c.surprise.kind].name.replace(/^the /, 'The ') : `Cottage ${c.index + 1}`
            const gifts = keepsakes?.get(c.index) ?? 0
            return (
              <li key={c.index} data-plot={c.index} className={`village-home${highlight === c.index ? ' active' : ''}`} title={name}>
                {c.surprise ? <MiniBuilding kind={c.surprise.kind} palette={c.palette} /> : <MiniCottage palette={c.palette} />}
                <span className="visually-hidden">
                  {name}
                  {gifts > 0 ? `, ${gifts} ${gifts === 1 ? 'keepsake' : 'keepsakes'}` : ''}
                </span>
                {gifts > 0 && (
                  <span className="village-home-gift" aria-hidden="true">
                    ✦
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      )}
      {!rowless && homes > 0 && (
        <button type="button" className="btn village-album-btn" onClick={() => openAlbum('village')}>
          🏡 Open the village album
        </button>
      )}
    </div>
  )
}
