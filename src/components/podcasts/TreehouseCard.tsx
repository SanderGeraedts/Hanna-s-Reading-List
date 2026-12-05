import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { PIECES_PER_TREEHOUSE, forestOf, nextPiece, readTreeSeen, treeLine, treePop, writeTreeSeen } from '#/lib/podcasts/treehouse'
import type { TreePop, Treehouse } from '#/lib/podcasts/treehouse'
import { longDay } from '#/lib/cottage'
import { openPodcasts } from '#/lib/podcasts/sheet'
import { MiniTreehouse, TreehouseArt } from './TreehouseArt'

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

const reducedMotion = () => {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

/** Finished treehouses shown in the forest row; more show as "+N". */
const ROW_MAX = 8

/**
 * The Treehouse block on the dashboard (Hanna, 5 December 2026): every podcast episode she marks
 * as heard one by one adds a piece; after 20 a forest animal moves in and a new tree starts. The
 * treehouse is saved with her podcasts (treehouse.ts); only a device "seen" mark is kept here, so a
 * new piece pops in once (never with reduced motion).
 */
export function TreehouseCard({ treehouse, hasPodcasts }: { treehouse: Treehouse | undefined; hasPodcasts: boolean }) {
  const forest = useMemo(() => forestOf(treehouse), [treehouse])
  const [pop, setPop] = useState<TreePop | null>(null)
  const handled = useRef<{ total: number; pop: TreePop } | null>(null)

  useBrowserLayoutEffect(() => {
    if (handled.current?.total !== forest.total) {
      const p = treePop(readTreeSeen(), forest)
      writeTreeSeen(p.seen)
      handled.current = { total: forest.total, pop: p }
    }
    const p = handled.current.pop
    if (p.piece === undefined && !p.movedIn) return setPop(null)
    if (p.piece !== undefined && reducedMotion()) return
    setPop(p)
  }, [forest])

  const newest = forest.done.at(-1)
  const showFinished = !!(pop?.movedIn && newest)
  const line = treeLine(forest)

  return (
    <section className="dash-card treehouse-card" aria-labelledby="treehouse-title">
      <div className="dash-card-head">
        <h2 id="treehouse-title">
          <span aria-hidden>🌳 </span>Treehouse
        </h2>
      </div>
      <div className="treehouse">
        {showFinished ? (
          <TreehouseArt pieces={PIECES_PER_TREEHOUSE} resident={newest!.animal.emoji} />
        ) : (
          <TreehouseArt pieces={forest.pieces} ghostNext popPiece={pop?.piece} />
        )}
        {showFinished ? (
          <p className="small-text treehouse-newcomer" role="status">
            🌳 Treehouse {newest!.index + 1} is finished: {newest!.animal.name} moved in and waves hello!
          </p>
        ) : (
          <>
            <p className="small-text treehouse-line">{line}</p>
            {forest.pieces > 0 && <p className="muted small-text">Next: {nextPiece(forest.pieces).label}</p>}
          </>
        )}
        {forest.total === 0 &&
          (hasPodcasts ? (
            <p className="muted small-text">Hear an episode to lay the first plank: every episode you mark as heard adds a piece.</p>
          ) : (
            <p className="muted small-text">
              Add a podcast, and every episode you hear builds your treehouse.{' '}
              <button type="button" className="link-btn" onClick={() => openPodcasts('add')}>
                Add one
              </button>
            </p>
          ))}
        {forest.done.length > 0 && (
          <details className="treehouse-forest">
            <summary aria-label={`Your forest: ${forest.done.length} ${forest.done.length === 1 ? 'treehouse' : 'treehouses'}. Show who lives there.`}>
              <span className="treehouse-row">
                {forest.done.slice(-ROW_MAX).map((t) => (
                  <MiniTreehouse key={t.index} animal={t.animal.emoji} />
                ))}
                {forest.done.length > ROW_MAX && <span className="small-text">+{forest.done.length - ROW_MAX}</span>}
              </span>
              <span className="small-text">Your forest</span>
            </summary>
            <ul className="treehouse-list small-text">
              {[...forest.done].reverse().map((t) => (
                <li key={t.index}>
                  <span aria-hidden>{t.animal.emoji}</span> Treehouse {t.index + 1}: {t.animal.name}
                  {t.day && <span className="muted"> · {longDay(t.day)}</span>}
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </section>
  )
}
