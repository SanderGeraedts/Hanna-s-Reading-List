import type { Concert } from '#/lib/concerts'
import { GOOD_LUCK_LINE } from '#/lib/concerts'
import type { SpeciesId } from '#/lib/creatures/species'
import type { Stage } from '#/lib/creatures/creature'
import { creatureStill } from '../creatures/stillPaths'

/** One creature in the audience: her own pets, from their stills. */
export interface AudiencePet {
  id: string
  species: SpeciesId
  stage: Stage
  shiny: boolean
  name: string
}

/** With fewer than `AUDIENCE_FULL` pets of her own, a few of the garden's creatures fill the seats. */
const GUESTS: readonly SpeciesId[] = ['red-fox', 'hedgehog', 'koala', 'red-panda', 'otter', 'cat']
/** At most this many in the front rows, so the row stays one line on a phone. */
export const AUDIENCE_SEATS = 8
export const AUDIENCE_FULL = 6

/** The front rows: her own pets first, then guests of other kinds until the row looks full. */
export function audienceSeats(audience: readonly AudiencePet[]): AudiencePet[] {
  const own = audience.slice(0, AUDIENCE_SEATS)
  const have = new Set(own.map((p) => p.species))
  const guests = GUESTS.filter((s) => !have.has(s)).map((species) => ({ id: `guest-${species}`, species, stage: 'grown' as Stage, shiny: false, name: '' }))
  return [...own, ...guests.slice(0, Math.max(0, AUDIENCE_FULL - own.length))]
}

/**
 * Concert day on the 🎻 Orchestra page (Hanna, 5 December 2026): a gala. A red curtain drawn back,
 * stage lights, the concert's name and time, "Good luck tonight! 🎼", and her creatures in the
 * audience (their own stills, no 3D). ▶ plays a short medley of the pieces she unlocked; nothing
 * moves or plays by itself, and with reduced motion the lights stand still.
 */
export function ConcertGala({ concert, audience, playing, onPlay }: { concert: Concert; audience: readonly AudiencePet[]; playing: boolean; onPlay: () => void }) {
  const seats = audienceSeats(audience)
  return (
    <section className={`dash-card concert-gala${playing ? ' playing' : ''}`} aria-labelledby="concert-gala-title">
      <div className="gala-stage">
        <span className="gala-light left" aria-hidden />
        <span className="gala-light right" aria-hidden />
        <span className="gala-curtain left" aria-hidden />
        <span className="gala-curtain right" aria-hidden />
        <span className="gala-valance" aria-hidden />
        <div className="gala-title">
          <p className="gala-tonight small-text">Tonight{concert.t ? ` · ${concert.t}` : ''}</p>
          <h2 id="concert-gala-title">🎼 {concert.n}</h2>
          <p className="gala-luck">{GOOD_LUCK_LINE}</p>
          <button type="button" className="btn small primary gala-play" aria-pressed={playing} onClick={onPlay}>
            {playing ? '■ Stop' : '▶ Play the medley'}
          </button>
        </div>
      </div>
      <ul className="gala-audience" aria-label="Your creatures in the audience">
        {seats.map((p) => (
          <li key={p.id} title={p.name || undefined}>
            <img src={creatureStill(p.species, p.stage, p.shiny)} alt={p.name || ''} width={64} height={64} loading="lazy" />
          </li>
        ))}
      </ul>
      {playing && (
        <p className="visually-hidden" role="status">
          The orchestra is playing the medley.
        </p>
      )}
    </section>
  )
}
