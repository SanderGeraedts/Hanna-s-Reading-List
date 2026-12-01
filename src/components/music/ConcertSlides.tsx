import type { YearMusic } from '#/lib/garden/music'
import { yearLayout } from '#/lib/garden/pathView'
import { MUSICIAN_SIZE, musicPlaces } from '#/lib/garden/musicView'
import { concertFrom, concertName, programmeOrchestra, programmePieces, programmeShare } from '#/lib/music/concert'
import { practiceDaysLine } from '#/lib/practice'
import { BandstandShape, MusicianShape, seatTint } from '../garden/MusicFlat'
import { ShareButton } from '../ShareButton'

/**
 * The year's concert and its programme in the wrap-up story (T-0156 Design B4, B5): a 2D night
 * scene with the orchestra in the bandstand by lantern light (on the grass without one), then the
 * programme as a cream leaflet that saves as a picture. Silent; still with reduce motion.
 */

export function ConcertSlide({ music }: { music: YearMusic }) {
  const layout = yearLayout(1, 1, false, true, true)
  const places = musicPlaces(layout, music)
  const days = practiceDaysLine(music.practiceDays)
  if (!places) return null
  const { x0, x1, z0, z1 } = places.lawn
  const top = z0 - 1.5
  const w = x1 - x0 + 0.6
  const h = z1 - top + 0.3
  const lanterns = [x0, x1, (x0 + x1) / 2 - 1.1, (x0 + x1) / 2 + 1.1]
  return (
    <div className="concert-slide">
      <svg className="concert-scene" viewBox={`${x0 - 0.3} ${top} ${w} ${h}`} role="img" aria-label={concertName(music)}>
        <rect x={x0 - 0.3} y={top} width={w} height={h} fill="#3b3566" />
        <rect x={x0 - 0.3} y={z0 - 0.2} width={w} height={h} fill="#2e4a3e" />
        {Array.from({ length: 18 }, (_, i) => (
          <circle key={i} cx={x0 - 0.2 + ((i * 0.37) % 1) * w} cy={top + 0.1 + ((i * 0.53) % 1) * 1.1} r={0.025} fill="#fff7d6" opacity={0.8} />
        ))}
        {lanterns.map((x, i) => (
          <g key={i} transform={`translate(${x} ${z1 - 0.1})`}>
            <circle r={0.32} cy={-0.36} fill="#f3c76a" opacity={0.18} />
            <rect x={-0.02} y={-0.3} width={0.04} height={0.3} fill="#5a4a3a" />
            <circle cy={-0.36} r={0.07} fill="#f3c76a" />
          </g>
        ))}
        {places.bandstand && (
          <g transform={`translate(${places.bandstand.x} ${places.bandstand.z})`}>
            <circle r={places.bandstand.r * 1.6} fill="#f3c76a" opacity={0.12} />
            <BandstandShape r={places.bandstand.r} />
          </g>
        )}
        {[...places.seats]
          .sort((a, b) => a.z - b.z)
          .map((s) => (
            <g key={s.id} transform={`translate(${s.x} ${s.z - MUSICIAN_SIZE * 0.5}) scale(${MUSICIAN_SIZE})`}>
              <MusicianShape seat={s} tint={seatTint(s)} cushion={s.id === 'her'} />
            </g>
          ))}
        {[0, 1, 2, 3].map((i) => (
          <text key={i} className="concert-drift" x={x0 + 0.6 + i * 1.0} y={z0 - 0.4 - (i % 2) * 0.3} fontSize={0.3} fill="#e8dcff" style={{ animationDelay: `${i * 0.6}s` }}>
            ♪
          </text>
        ))}
      </svg>
      <p className="story-label">{concertFrom(music.musicians)}</p>
      {days && <p className="story-label">{days}</p>}
    </div>
  )
}

export function ProgrammeSlide({ year, music }: { year: number; music: YearMusic }) {
  return (
    <div className="programme" onClick={(e) => e.stopPropagation()}>
      <div className="programme-card">
        <p className="programme-title">Concert programme</p>
        <p className="programme-year">{year}</p>
        <h3>Pieces</h3>
        <ul className="programme-list">
          {programmePieces(music.musicians).map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
        <h3>Orchestra</h3>
        <ul className="programme-list">
          {programmeOrchestra(music.musicians).map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </div>
      <ShareButton spec={() => programmeShare(year, music)} label={`your ${year} concert programme`} text="Save the programme" />
    </div>
  )
}
