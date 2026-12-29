import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import type { Garden } from '#/lib/garden/garden'
import { startYear, yearOf } from '#/lib/garden/garden'
import { countLine, gardenSentence, nextLine, seasonChip } from '#/lib/garden/words'
import { weatherChip } from '#/lib/garden/weather'
import { useSeen } from './garden/useSeen'
import { newsLine } from '#/lib/garden/seen'
import { OpenLink } from './OpenLink'

const GardenCorner = lazy(() => import('./garden/GardenCorner'))

/** True from the moment it is near the screen (or at once where the browser can't tell). */
function useNear(ref: React.RefObject<HTMLElement | null>) {
  const [near, setNear] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || near) return
    if (typeof IntersectionObserver === 'undefined') return setNear(true)
    const watch = new IntersectionObserver((seen) => seen.some((s) => s.isIntersecting) && setNear(true), { rootMargin: '300px' })
    watch.observe(el)
    return () => watch.disconnect()
  }, [ref, near])
  return near
}

/**
 * The dashboard block "Valley garden" (T-0065; its name since T-0274): this season's corner of the garden
 * (T-0288 Design §10), how many plants it has and how many are in bloom, the season and what is next to
 * unlock. Open › goes to the Garden tab. The painter and its pictures are only fetched when the block
 * comes near the screen.
 */

export function GardenCard({ garden, onOpen }: { garden: Garden; onOpen?: () => void }) {
  const stage = useRef<HTMLDivElement>(null)
  const near = useNear(stage)
  const news = newsLine(useSeen(garden, false).plants)
  // the block is a glance at the plants (T-0135 Design §8): a year with only a path has nothing for it to show
  const planted = { ...garden, years: garden.years.filter((y) => y.plants.length > 0) }
  const year = yearOf(planted, startYear(planted))
  if (!year) return null
  return (
    <section className="dash-card garden-block" aria-labelledby="garden-title">
      <div className="dash-card-head">
        <h2 id="garden-title">Valley garden</h2>
        <OpenLink onOpen={onOpen} label="Valley garden" />
      </div>
      <div ref={stage} className={`garden-block-stage ${garden.season}`}>
        {/* the block shows the day's own weather and scenery, and never follows a look (D-0071 §6, D-0083 §1) */}
        {near && (
          <Suspense fallback={null}>
            <GardenCorner garden={garden} year={year} />
          </Suspense>
        )}
      </div>
      <p className="visually-hidden">{gardenSentence(year, garden.season, garden.weather, garden.scenery)}</p>
      <p className="garden-counts">
        <span className="garden-season">
          {seasonChip(garden.season)} · {weatherChip(garden.weather)}
        </span>{' '}
        <span>{countLine(year, false)}</span>
      </p>
      {/* the garden's lines go to the Garden page in one tap (Hanna, 3 Dec 2026) */}
      {news && <p className="small-text garden-news">{onOpen ? <button type="button" className="link-btn ink-inherit" onClick={onOpen}>{news}</button> : news}</p>}
      <p className="small-text garden-next">
        {onOpen ? (
          <button type="button" className="link-btn ink-inherit" onClick={onOpen}>
            {nextLine(garden)}
          </button>
        ) : (
          nextLine(garden)
        )}
      </p>
    </section>
  )
}
