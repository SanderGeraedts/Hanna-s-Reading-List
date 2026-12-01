import type { Creatures } from '#/lib/creatures/creature'
import { EggName, SERIES_EGG_NAME, eggName, eggReason, nextEggLine, seriesEggSay, speciesWord } from '#/lib/creatures/words'
import { SeriesDots, SeriesEggPicture } from './SeriesEgg'
import { Still } from './bits'
import { creatureStill, eggStill } from './stillPaths'

/**
 * The Eggs card (T-0030 Design §2): a duplicate waiting for her choice, the
 * oldest egg with Hatch and the ones after it, or the next-egg line.
 */
export function EggsCard({
  c,
  headingRef,
  busy,
  onHatch,
  onChoose,
}: {
  c: Creatures
  headingRef: React.RefObject<HTMLHeadingElement | null>
  /** a hatch is playing: no Hatch button meanwhile */
  busy: boolean
  onHatch: () => void
  onChoose: (egg: string) => void
}) {
  const dup = c.waiting[0]
  const egg = c.eggs[0]
  const rest = c.eggs.slice(1)
  return (
    <section className="dash-card eggs-card" aria-labelledby="eggs-title">
      <h2 id="eggs-title" ref={headingRef} tabIndex={-1}>
        Eggs
      </h2>
      {dup && !busy && (
        <div className="eggs-row">
          <span className="eggs-tile">
            <Still src={creatureStill(dup.species, 'baby')} size={96} />
          </span>
          <div className="eggs-info">
            <p>
              <strong>Your new {speciesWord(dup.species)} is waiting</strong>
            </p>
            <div className="chips">
              <button type="button" className="btn primary" aria-label={`Choose for your new ${speciesWord(dup.species)}`} onClick={() => onChoose(dup.egg)}>
                Choose
              </button>
            </div>
          </div>
        </div>
      )}
      {egg && (
        <div className="eggs-row">
          <span className="eggs-tile">
            {egg.kind === 'seriesEgg' ? <SeriesEggPicture size={72} ready /> : <Still src={eggStill(egg.tier)} size={96} />}
          </span>
          <div className="eggs-info">
            <p>
              <strong>{egg.kind === 'seriesEgg' ? SERIES_EGG_NAME : EggName(egg.tier)}</strong>
            </p>
            <p className="muted small-text">{eggReason(egg)}</p>
            {!busy && (
              <div className="chips">
                <button
                  type="button"
                  className="btn primary"
                  aria-label={egg.kind === 'seriesEgg' ? 'Hatch the series egg' : `Hatch the ${egg.tier} egg`}
                  onClick={onHatch}
                >
                  Hatch
                </button>
              </div>
            )}
          </div>
        </div>
      )}
      {/* series eggs still growing (T-0136 Design §2), oldest first: nothing to press */}
      {c.seriesEggs.length > 0 && (
        <div className="series-eggs">
          <p className="small-text muted series-eggs-head">Series eggs</p>
          <ul>
            {c.seriesEggs.map((e) => (
              <li key={e.id} className="series-egg-row">
                <SeriesEggPicture size={36} wobble={e.wobble} />
                <span className="series-egg-text">
                  <span className="visually-hidden">{seriesEggSay(e.label, e.read, e.out)}</span>
                  <span className="series-egg-name" aria-hidden="true">
                    {e.label}
                  </span>
                  <span className="small-text" aria-hidden="true">
                    <SeriesDots read={e.read} out={e.out} /> {e.read} of {e.out}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {rest.length > 0 && (
        <div className="eggs-then">
          <span className="small-text muted">Then:</span>
          <ul className="eggs-small">
            {rest.slice(0, 5).map((e) => (
              <li key={e.id}>
                {e.kind === 'seriesEgg' ? <SeriesEggPicture size={30} ready /> : <Still src={eggStill(e.tier)} size={40} />}
                <span className="visually-hidden">{e.kind === 'seriesEgg' ? SERIES_EGG_NAME : eggName(e.tier)}</span>
              </li>
            ))}
            {rest.length > 5 && <li className="small-text muted">+{rest.length - 5}</li>}
          </ul>
        </div>
      )}
      {!egg && !dup && (c.next ? <p className="next-egg">🥚 {nextEggLine(c.next)}</p> : <p className="muted small-text">No eggs waiting.</p>)}
    </section>
  )
}
