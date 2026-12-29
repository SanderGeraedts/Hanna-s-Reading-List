import { useEffect, useMemo, useState } from 'react'
import type { Book } from '#/lib/library'
import { rankingBooks, rankingState } from '#/lib/darts/ranking'
import type { DartsState } from './useDarts'
import { Cover } from '../common'
import { useSecondTap } from '../useSecondTap'

/**
 * The darts ranking of her books (T-0152 Design §7): one match at a time, two covers, each a big
 * button; Back undoes the last pick. Picks stay on this device while she plays; the champion is
 * saved (D-0117 `w`).
 */

const KEY = (year: string) => `hannas-reading-list:darts-ranking:${year}`

function readPicks(year: string): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY(year)) ?? '[]')
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, 15) : []
  } catch {
    return []
  }
}

function writePicks(year: string, picks: string[]) {
  try {
    if (picks.length) localStorage.setItem(KEY(year), JSON.stringify(picks))
    else localStorage.removeItem(KEY(year))
  } catch {
    /* storage blocked: the picks last while the page is open */
  }
}

export function BookRanking({ books, state, onShowBook }: { books: Book[]; state: DartsState; onShowBook?: (id: string) => void }) {
  const year = state.today.slice(0, 4)
  const field = useMemo(() => rankingBooks(books, year), [books, year])
  const byId = useMemo(() => new Map(books.map((b) => [b.id, b])), [books])
  // the next pair stands where this one did: a double tap picks once
  const secondTap = useSecondTap()
  const [picks, setPicks] = useState<string[]>(() => readPicks(year))
  const ids = field.map((b) => b.id)
  const r = rankingState(ids, picks)
  const saved = state.darts.w?.[year]

  // a new champion is saved once
  useEffect(() => {
    if (r.champion && r.champion !== saved) state.save({ ...state.darts, w: { ...(state.darts.w ?? {}), [year]: r.champion } })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [r.champion])

  const pick = (id: string) => {
    const next = [...picks.slice(0, r.used), id]
    setPicks(next)
    writePicks(year, next)
  }
  const back = () => {
    const next = picks.slice(0, Math.max(0, r.used - 1))
    setPicks(next)
    writePicks(year, next)
  }
  const again = () => {
    setPicks([])
    writePicks(year, [])
  }
  const champion = (r.champion && byId.get(r.champion)) || (saved && byId.get(saved)) || null
  const earlier = Object.entries(state.darts.w ?? {})
    .filter(([y]) => y < year)
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([y, id]) => [y, byId.get(id)?.title] as const)
    .filter(([, t]) => t)

  return (
    <section className="dash-card darts-wide" aria-labelledby="darts-ranking-title">
      <h2 id="darts-ranking-title">Book ranking {year}</h2>
      {field.length < 2 ? (
        <p className="muted small-text">Finish 2 books this year to start your ranking.</p>
      ) : (
        <>
          <p className="small-text">Your top {field.length} of the year, head to head.</p>
          {r.match ? (
            <>
              <p className="small-text">
                {r.match.round} · match {r.match.number} of {r.match.of}
              </p>
              <div className="darts-ranking-pair">
                {[r.match.a, r.match.b].map((id) => {
                  const b = byId.get(id)!
                  return (
                    <button key={id} type="button" className="darts-ranking-pick" aria-label={`Pick ${b.title}`} onClick={(e) => secondTap(e) || pick(id)}>
                      <Cover book={b} small />
                      <span className="small-text">{b.title}</span>
                    </button>
                  )
                })}
              </div>
            </>
          ) : (
            champion && (
              <div className="darts-ranking-champion">
                <button type="button" className="cover-btn" aria-label={champion.title} onClick={() => onShowBook?.(champion.id)}>
                  <Cover book={champion} small />
                </button>
                <p>
                  <strong>Champion: {champion.title} 🏆</strong>
                </p>
              </div>
            )
          )}
          <div className="chips">
            {picks.length > 0 && !r.champion && (
              <button type="button" className="btn small" onClick={back}>
                Back
              </button>
            )}
            {r.champion && (
              <>
                <button type="button" className="btn small" onClick={back}>
                  Back
                </button>
                <button type="button" className="btn small" onClick={again}>
                  Play again
                </button>
              </>
            )}
          </div>
          {!r.champion && saved && byId.get(saved) && <p className="muted small-text">Champion so far: {byId.get(saved)!.title}</p>}
        </>
      )}
      {earlier.map(([y, t]) => (
        <p key={y} className="muted small-text">
          {y} champion: {t}
        </p>
      ))}
    </section>
  )
}
