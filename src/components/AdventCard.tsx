import { useEffect, useMemo, useRef, useState } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import {
  DOORS,
  DOOR_TREAT,
  batchFor,
  batchLine,
  calendarStatus,
  christmasCollection,
  christmasDays,
  collectionCount,
  doorDate,
  doorState,
  christmasSeason,
  openDoors,
  openedToday,
} from '#/lib/christmas'
import type { ChristmasBatch } from '#/lib/christmasBatches'
import { confetti } from './Confetti'
import { ChristmasCollection } from './ChristmasCollection'

/** Door colours: every other door lilac, the rest turning through pink, mint, sky, peach and cream (T-0146 Design). */
const TURN = ['#f6c1d1', '#bfe8d4', '#bcd9f2', '#ffd3b0', '#f5ecd9']
export const doorColour = (door: number) => (door === DOORS ? '#f5ecd9' : door % 2 === 1 ? '#c9b1ea' : TURN[(door / 2 - 1) % TURN.length])

/** The confetti for door 24 shows once per device and year. */
const CONFETTI_KEY = 'hannas-reading-list:advent-confetti'

/**
 * The Advent calendar card (T-0146 Design, D-0113): 24 doors that her reading opens, the newest
 * open door's decoration, fact and cookies, the new-batch line and the way into the Christmas
 * collection. Shown 1 to 31 December. Nothing opens on its own and nothing is saved: the doors
 * come from her books and the date.
 */
export function AdventCard({
  books,
  loaded = true,
  seasonal = true,
  onDressUp,
  now,
  batches,
}: {
  books: Book[]
  /** before her books have loaded: all doors closed, no status line */
  loaded?: boolean
  /** the room's Seasonal decorations switch */
  seasonal?: boolean
  /** opens the creatures page at the shop's outfits */
  onDressUp?: () => void
  /** tests and screenshots: a pinned clock */
  now?: Date
  batches?: readonly ChristmasBatch[]
}) {
  const today = localDay(now ?? new Date())
  const year = Number(today.slice(0, 4))
  const days = useMemo(() => (loaded ? christmasDays(books) : new Set<string>()), [books, loaded])
  const n = openDoors(days, year, today)
  const status = loaded ? calendarStatus(days, today) : null
  const batch = batchFor(year, batches)
  const count = useMemo(() => collectionCount(christmasCollection(days, today, batches)), [days, today, batches])
  const line = batchLine(today, n, batches)
  const fresh = openedToday(days, today)
  const [picked, setPicked] = useState<number | null>(null)
  const [collectionOpen, setCollectionOpen] = useState(false)
  const shown = picked !== null && picked <= n ? picked : n
  const door = shown > 0 && batch ? { n: shown, decoration: batch.decorations[shown - 1], fact: batch.facts[shown - 1] } : null

  // door 24's confetti, once, the day it opens (Confetti draws nothing with reduced motion)
  const confettiDone = useRef(false)
  useEffect(() => {
    if (confettiDone.current || !fresh || fresh.to !== DOORS) return
    confettiDone.current = true
    try {
      if (localStorage.getItem(CONFETTI_KEY) === String(year)) return
      localStorage.setItem(CONFETTI_KEY, String(year))
    } catch {
      /* storage blocked: show it anyway */
    }
    confetti({ gold: true })
  }, [fresh, year])

  if (!christmasSeason(today) || !batch) return null

  // the soft swing of the door the status line names, on a computer without reduced motion (CSS decides)
  const swing = fresh ? fresh.to : 0

  return (
    <section className="dash-card advent-card" aria-labelledby="advent-title">
      <h2 id="advent-title">Advent calendar</h2>
      <p className="advent-status" aria-live="polite">
        {status ?? ''}
      </p>
      <ul className="advent-doors" aria-label="Advent doors">
        {Array.from({ length: DOORS }, (_, i) => {
          const d = i + 1
          const state = doorState(d, n, today)
          const style = { '--door': doorColour(d) } as React.CSSProperties
          const cls = `advent-door ${state}${d === DOORS ? ' gold' : ''}${d === swing ? ' swing' : ''}`
          if (state === 'open') {
            const deco = batch.decorations[i]
            return (
              <li key={d}>
                <button
                  type="button"
                  className={cls}
                  style={style}
                  aria-pressed={shown === d}
                  aria-label={`Door ${d}, open: ${deco.name}`}
                  onClick={() => setPicked(d)}
                >
                  <span className="advent-num" aria-hidden>
                    {d}
                  </span>
                  <span className="advent-emoji" aria-hidden>
                    {deco.emoji}
                  </span>
                </button>
              </li>
            )
          }
          return (
            <li key={d} className={cls} style={style} aria-label={state === 'waiting' ? `Door ${d}, waiting: read to open it` : `Door ${d}, opens on ${doorDate(d)}`}>
              <span className="advent-num" aria-hidden>
                {d === DOORS && <span className="advent-star">★</span>}
                {d}
              </span>
            </li>
          )
        })}
      </ul>
      {!seasonal && <p className="small-text advent-note">Seasonal decorations are off in 🎨, so your room stays plain.</p>}
      {door && (
        <div className="advent-open">
          <p className="advent-open-title">
            <span aria-hidden>{door.decoration.emoji} </span>
            <strong>
              Door {door.n} · {door.decoration.name}
            </strong>
          </p>
          <p className="small-text">{seasonal ? 'Now in your book room.' : 'In your Christmas collection.'}</p>
          <p className="fact-text">{door.fact}</p>
          <p className="small-text">
            +{DOOR_TREAT} <span aria-hidden>🍪</span>
            <span className="visually-hidden"> cookies</span> for your creatures
          </p>
          {door.n === DOORS && (
            <>
              <p className="advent-outfit">
                <span aria-hidden>🎅 </span>A Christmas outfit for your creatures{' '}
                {onDressUp && (
                  <button type="button" className="btn small primary advent-dress" onClick={onDressUp}>
                    Dress up ›
                  </button>
                )}
              </p>
              <p className="small-text">The tree is fully lit.</p>
            </>
          )}
        </div>
      )}
      {line && <p className="small-text advent-batch">{line}</p>}
      <button type="button" className="link-btn small-text" onClick={() => setCollectionOpen(true)}>
        Christmas collection ({count}) ›
      </button>
      {collectionOpen && <ChristmasCollection books={books} now={now} batches={batches} onClose={() => setCollectionOpen(false)} />}
    </section>
  )
}
