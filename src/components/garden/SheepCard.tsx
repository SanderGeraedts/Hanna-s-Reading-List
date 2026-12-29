import { SHEEP_HOW, SHEEP_NAME, flockLine, fullDay, rareAlbum, sheepName } from '#/lib/garden/sheep'
import type { Flock } from '#/lib/garden/sheep'
import { SHEEP_STILL_SIZE, daySheep } from '../sheep/sheepStillPaths'

/**
 * Counting sheep (TODO LIST part 11): the counter and a small album of the rare sheep, on the
 * 🌙 Night page (it moved there from the Garden, 4 Dec 2026). Just collecting: no rewards, nothing
 * to do. The first rare sheep of each kind shows its made-up name (Lavender, Twinkle…). Each kind she
 * has shows its toy's picture, awake in daylight (T-0276).
 */

const dayName = (day: string) => fullDay(day)

export function SheepCard({ flock }: { flock: Flock }) {
  const album = rareAlbum(flock)
  return (
    <section className="dash-card garden-sheep" aria-labelledby="garden-sheep-title">
      <div className="dash-card-head">
        <h2 id="garden-sheep-title">🐑 Counting sheep</h2>
        <span className="muted small-text garden-sheep-count">{flock.sheep.length}</span>
      </div>
      <p className="small-text">{flockLine(flock)}</p>
      <ul className="garden-sheep-album" aria-label="Rare sheep">
        {album.map((a) => (
          <li key={a.kind} className={a.count ? 'garden-sheep-tile' : 'garden-sheep-tile missing'} data-kind={a.kind}>
            {a.count ? (
              <img className="garden-sheep-picture" src={daySheep(a.kind, 'awake')} alt="" width={SHEEP_STILL_SIZE} height={SHEEP_STILL_SIZE} loading="lazy" decoding="async" draggable={false} />
            ) : (
              <span className="garden-sheep-picture" aria-hidden="true">
                ?
              </span>
            )}
            <span className="small-text">
              <strong>{SHEEP_NAME[a.kind]}</strong>
              {a.first && <span className="garden-sheep-name"> · {sheepName({ day: a.first, kind: a.kind })}</span>}
              <br />
              <span className="muted">{a.count ? `${a.count > 1 ? `×${a.count}, first on ` : 'on '}${dayName(a.first!)}` : SHEEP_HOW[a.kind]}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
