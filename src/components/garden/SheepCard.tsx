import { SHEEP_HOW, SHEEP_NAME, flockLine, rareAlbum } from '#/lib/garden/sheep'
import type { Flock } from '#/lib/garden/sheep'
import { SheepIcon } from './SheepFlat'

/**
 * Counting sheep (TODO LIST part 11): the counter and a small album of the rare sheep, on the
 * Garden page under the garden. Just collecting: no rewards, nothing to do.
 */

const dayName = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })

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
            <svg viewBox="-12 -20 26 22" width={44} height={38} aria-hidden="true">
              {a.count ? (
                <SheepIcon kind={a.kind} />
              ) : (
                <text x={1} y={-4} fontSize={14} textAnchor="middle" fill="currentColor" opacity={0.5}>
                  ?
                </text>
              )}
            </svg>
            <span className="small-text">
              <strong>{SHEEP_NAME[a.kind]}</strong>
              <br />
              <span className="muted">{a.count ? `${a.count > 1 ? `×${a.count}, first on ` : 'on '}${dayName(a.first!)}` : SHEEP_HOW[a.kind]}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
