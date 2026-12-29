import type { Garden } from '#/lib/garden/garden'
import { startYear, yearOf } from '#/lib/garden/garden'
import { countLine, gardenSentence, nextLine, seasonChip } from '#/lib/garden/words'
import { weatherChip } from '#/lib/garden/weather'
import { GardenFlat } from './garden/GardenFlat'
import { gardenLayout } from '#/lib/garden/view'
import { useReducedMotion } from './creatures/pose'
import { useSeen } from './garden/useSeen'
import { newsLine } from '#/lib/garden/seen'
import { OpenLink } from './OpenLink'

/**
 * The dashboard block "Valley garden" (T-0065; its name since T-0274): a small flat drawing of this year's
 * garden, how many plants it has and how many are in bloom, the season and what
 * is next to unlock. Open › goes to the Garden tab. Always the flat drawing,
 * never 3D: a block is not a scene.
 */

export function GardenCard({ garden, onOpen }: { garden: Garden; onOpen?: () => void }) {
  const reduce = useReducedMotion()
  const news = newsLine(useSeen(garden, false).plants)
  // the block is a glance at the plants (T-0135 Design §8): a year with only a path has nothing for it to show
  const planted = { ...garden, years: garden.years.filter((y) => y.plants.length > 0) }
  const year = yearOf(planted, startYear(planted))
  if (!year) return null
  // the block draws at most two beds, side by side and with no item strip
  const small = gardenLayout(Math.min(2, year.beds), 2, false)
  return (
    <section className="dash-card garden-block" aria-labelledby="garden-title">
      <div className="dash-card-head">
        <h2 id="garden-title">Valley garden</h2>
        <OpenLink onOpen={onOpen} label="Valley garden" />
      </div>
      <div className="garden-block-stage" style={{ aspectRatio: `${small.width} / ${small.depth}` }}>
        {/* the block shows the day's own weather and scenery, and never follows a look (D-0071 §6, D-0083 §1) */}
        <GardenFlat year={year} season={garden.season} compact reduce={reduce} weather={garden.weather} scenery={garden.scenery} />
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
