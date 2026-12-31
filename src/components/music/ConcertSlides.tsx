import type { YearMusic } from '#/lib/garden/music'
import { concertFrom, concertName, programmeInterludes, programmeOrchestra, programmePieces, programmeShare } from '#/lib/music/concert'
import { concertStage, fitName, INSTRUMENT_BOX, orchestraWords } from '#/lib/music/concertStage'
import { OBOE_CHAIR } from '#/lib/music/seat'
import { practiceDaysLine } from '#/lib/practice'
import { ShareButton } from '../ShareButton'
import { useNear } from '../useNear'
import { orchestraPicture } from '#/lib/music/instrumentPictures'
import { InstrumentPiece, Ribbon, ribbonAt, ribbonSize } from './ConcertInstruments'

/**
 * The year's concert and its programme (T-0156 Design B4, B5), in the wrap-up story and on the
 * Orchestra tab: a 2D night scene by lantern light, under the bandstand's lilac roof once she has
 * one. Since 2 December 2026 (Hanna) no figures: big, recognisable instruments stand in a row on
 * the stage, each with its musician's colour as a satin ribbon and the name underneath; her own
 * oboe (or clarinet, T-0281) in the middle, a little bigger, with a star. They sway gently and notes rise from them
 * (from every one while ▶ Play plays); still with reduce motion. Silent.
 */

const WOOD_FLOOR = '#9a6844'
const WOOD_LIP = '#c8925c'
const GRASS = '#2e4a3e'
const GRASS_LIP = '#3f6352'

/** The page's own scroll box; the window for the wrap-up story, which lies over the page and which that box never sees. */
const scrollBox = (el: Element) => (el.closest('.story-backdrop') ? null : el.closest('.dashboard'))

/** `onHer`: a tap on her own instrument in the drawing (T-0281), a shortcut for the pointer only. */
export function ConcertSlide({ music, playing = false, onHer }: { music: YearMusic; playing?: boolean; onHer?: () => void }) {
  const { at, near } = useNear('500px 0px', scrollBox)
  const days = practiceDaysLine(music.practiceDays)
  if (music.bandstand === null && music.musicians.length === 0) return null
  const stage = concertStage(music.musicians, music.her)
  const { width: W, height: H, font } = stage
  const roof = music.bandstand !== null
  const floor = roof ? WOOD_FLOOR : GRASS
  const lip = roof ? WOOD_LIP : GRASS_LIP
  // the rows' risers, from the back one down to the front
  const risers = [...stage.rows].reverse()
  const her = stage.places.find((p) => p.her)
  const scallop = (W - 8) / 12
  const herH = her ? INSTRUMENT_BOX[her.instrument].h * her.scale : 0
  return (
    <div ref={at} className={`concert-slide${playing ? ' playing' : ''}`}>
      {/* with a tap the box is the drawing's own shape, so her place in it is a plain percentage */}
      <div className={onHer && 'concert-tappable'} style={onHer && { aspectRatio: `${W} / ${H}`, maxWidth: `calc(46vh * ${W / H})` }}>
      <svg className="concert-scene" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${concertName(music)}. ${orchestraWords(music.musicians, music.her)}`}>
        <rect x={0} y={0} width={W} height={H} fill="#3b3566" />
        {Array.from({ length: 24 }, (_, i) => (
          <circle key={i} cx={8 + ((i * 0.37) % 1) * (W - 16)} cy={6 + ((i * 0.53) % 1) * 46} r={0.9 + (i % 3) * 0.35} fill="#fff7d6" opacity={0.75} />
        ))}
        {!roof && <circle cx={W - 34} cy={22} r={10} fill="#fff3c4" opacity={0.9} />}
        {risers.map((y, i) => (
          <g key={y}>
            <rect x={0} y={y} width={W} height={H - y} fill={floor} />
            <rect x={0} y={y} width={W} height={2.5} fill={lip} />
            {i > 0 && <rect x={0} y={y - 1.2} width={W} height={1.2} fill="#000" opacity={0.18} />}
          </g>
        ))}
        {her && <ellipse cx={her.x} cy={her.y} rx={her.slot * 0.9} ry={8} fill="#f3c76a" opacity={0.22} />}
        {roof && (
          <g>
            {[10, W - 10].map((x) => (
              <rect key={x} x={x - 3} y={24} width={6} height={stage.rows[0] - 24} rx={2} fill="#f7efe0" stroke="#d9c9a8" strokeWidth={1} />
            ))}
            <path
              d={`M4 24 Q${W / 2} -14 ${W - 4} 24 ${Array.from({ length: 12 }, (_, i) => `Q${W - 4 - (i + 0.5) * scallop} 32 ${W - 4 - (i + 1) * scallop} 24`).join(' ')} Z`}
              fill="#b9a3d8"
              stroke="#9d84c6"
              strokeWidth={1.2}
            />
            <text x={W / 2} y={13} fontSize={12} textAnchor="middle" fill="#e2b53c" stroke="#8a6414" strokeWidth={0.4}>
              ♪
            </text>
          </g>
        )}
        {(roof ? [26, W - 26] : [12, W - 12]).map((x) => (
          <g key={x} transform={`translate(${x} ${H - 3})`}>
            <circle r={14} cy={-22} fill="#f3c76a" opacity={0.18} />
            <rect x={-1} y={-20} width={2} height={20} fill="#5a4a3a" />
            <circle cy={-22} r={3.6} fill="#f3c76a" />
          </g>
        ))}
        {stage.places.map((p, i) => {
          const box = INSTRUMENT_BOX[p.instrument]
          const [rx, ry] = ribbonAt[p.instrument]
          const picture = orchestraPicture(p.instrument)
          const [from, to] = picture.foot
          return (
            <g key={p.id} data-instrument={p.instrument} data-place={p.id} transform={`translate(${p.x} ${p.y})`}>
              <ellipse cx={((from + to) / 2) * p.scale} cy={0} rx={((to - from) / 2 + 2.5) * p.scale} ry={2.4 * p.scale} fill="#120c22" opacity={0.3} />
              <g className="concert-instrument" style={{ animationDelay: `${(i % 5) * 0.45}s` }}>
                <g transform={`scale(${p.scale})`}>
                  <InstrumentPiece picture={picture} wanted={near} />
                  <g transform={`translate(${rx} ${ry})`}>
                    <Ribbon colour={p.colour} size={ribbonSize(p.instrument, p.her)} />
                  </g>
                  {p.her && (
                    <text className="concert-star" x={0} y={-box.h - 4} fontSize={14} textAnchor="middle" fill="#f7d774" stroke="#8a6414" strokeWidth={0.6}>
                      ★
                    </text>
                  )}
                </g>
              </g>
              {(playing || i % 2 === 0 || p.id === OBOE_CHAIR) && (
                <text className="concert-rise" x={p.slot * 0.25} y={-box.h * p.scale * 0.72} fontSize={font * 1.3} fill={p.colour} style={{ animationDelay: `${0.4 + (i % 4) * 0.7}s` }}>
                  {p.her ? '♫' : p.id === OBOE_CHAIR ? 'A' : '♪'}
                </text>
              )}
              <text className="concert-name" x={0} y={11} fontSize={font} textAnchor="middle" fill="#fff7d6" fontWeight={p.her ? 700 : 500}>
                {fitName(p.name, p.slot + 4, font)}
              </text>
            </g>
          )
        })}
      </svg>
      {onHer && her && (
        <div
          className="concert-her-tap"
          aria-hidden
          onClick={onHer}
          style={{ left: `${(her.x / W) * 100}%`, top: `${((her.y - herH / 2) / H) * 100}%`, width: `${(her.slot / W) * 100}%`, height: `${(herH / H) * 100}%` }}
        />
      )}
      </div>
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
        {programmePieces(music.musicians).length > 0 && (
          <>
            <h3>Pieces</h3>
            <ul className="programme-list">
              {programmePieces(music.musicians).map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </>
        )}
        {programmeInterludes(music).length > 0 && (
          <>
            <h3>Interludes</h3>
            <ul className="programme-list">
              {programmeInterludes(music).map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </>
        )}
        <h3>Orchestra</h3>
        <ul className="programme-list">
          {programmeOrchestra(music.musicians, music.her).map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </div>
      <ShareButton spec={() => programmeShare(year, music)} label={`your ${year} concert programme`} text="Save the programme" />
    </div>
  )
}
