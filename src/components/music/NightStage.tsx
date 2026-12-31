import { useEffect, useId, useRef, useState } from 'react'
import { LULLABY_BEAT, isLate, lullaby, lullabyLength, nightStageLine } from '#/lib/music/nightStage'
import type { NightInstrument, NightInstrumentId, NightStage as Stage } from '#/lib/music/nightStage'
import { nightPicture } from '#/lib/music/instrumentPictures'
import { InstrumentPiece } from './ConcertInstruments'
import { playLullaby } from './playLullaby'

/**
 * The night stage (TODO LIST parts 16 and 17): a small moonlit stage of its own beside the
 * orchestra's, under a crescent-moon arch, with the year's night instruments (one per 30
 * sleep-read nights). After 22:00 they glow and sway gently (still with reduce motion). ▶ Play:
 * the whole night stage plays Brahms' lullaby together, each instrument a part, at her own
 * calm-sounds volume. Nothing ever plays by itself.
 */

const W = 160
const H = 120

/** A night instrument as a picture of its 3D model, about 26 tall, standing on y = 0 (T-0282, D-0171). */
export function NightInstrumentIcon({ id, share }: { id: NightInstrumentId; share?: boolean }) {
  return <InstrumentPiece picture={nightPicture(id)} share={share} />
}

/** The glow behind a night instrument: its own soft colour, fading out to all sides. */
export function NightHalo({ tint }: { tint: string }) {
  const id = useId()
  return (
    <>
      <radialGradient id={id}>
        <stop offset="0" stopColor={tint} />
        <stop offset="0.45" stopColor={tint} stopOpacity={0.55} />
        <stop offset="1" stopColor={tint} stopOpacity={0} />
      </radialGradient>
      <ellipse className="night-stage-halo" cx={0} cy={-12} rx={20} ry={20} fill={`url(#${id})`} opacity={0.25} />
    </>
  )
}

/** Where each instrument stands: one row up to six, two rows after that (the back row higher, smaller). */
function places(n: number): Array<{ x: number; y: number; scale: number }> {
  const front = Math.min(n, 6)
  const back = n - front
  const row = (count: number, y: number, scale: number, span: number) =>
    Array.from({ length: count }, (_, i) => ({ x: W / 2 + (count === 1 ? 0 : (i / (count - 1) - 0.5) * span), y, scale }))
  return [...row(back, 88, 0.72, 84), ...row(front, 106, 0.95, front <= 2 ? 48 : 108)]
}

export function NightStageScene({ instruments, late, playing }: { instruments: readonly NightInstrument[]; late: boolean; playing: boolean }) {
  const spots = places(instruments.length)
  const label = instruments.length
    ? `The night stage under a crescent moon: ${instruments.map((i) => i.name.toLowerCase()).join(', ')}.`
    : 'The night stage under a crescent moon, still empty.'
  return (
    <svg className={`night-stage-scene${late ? ' late' : ''}${playing ? ' playing' : ''}`} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      <defs>
        <radialGradient id="night-stage-glow" cx="50%" cy="85%" r="60%">
          <stop offset="0%" stopColor="#f3e6b0" stopOpacity={late ? 0.35 : 0.18} />
          <stop offset="100%" stopColor="#f3e6b0" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect x={0} y={0} width={W} height={H} fill="#1d2244" />
      {Array.from({ length: 18 }, (_, i) => (
        <circle key={i} cx={6 + ((i * 0.41) % 1) * (W - 12)} cy={5 + ((i * 0.67) % 1) * 40} r={0.6 + (i % 3) * 0.3} fill="#fff7d6" opacity={0.7} />
      ))}
      {/* the crescent-moon arch over the stage */}
      <path
        className="night-stage-moon"
        d={`M18 ${H - 14} A62 62 0 0 1 ${W - 18} ${H - 14} L${W - 24} ${H - 14} A48 50 0 0 0 44 ${H - 14} Z`}
        fill="#f3e6b0"
        opacity={0.92}
      />
      <rect x={0} y={0} width={W} height={H} fill="url(#night-stage-glow)" />
      {/* the little round stage, moonlit */}
      <ellipse cx={W / 2} cy={H - 9} rx={W / 2 - 14} ry={10} fill="#3a3568" />
      <ellipse cx={W / 2} cy={H - 11} rx={W / 2 - 16} ry={8} fill="#4b4585" />
      {instruments.map((inst, i) => {
        const p = spots[i]
        return (
          <g key={`${inst.id}-${i}`} transform={`translate(${p.x} ${p.y}) scale(${p.scale})`} data-night-instrument={inst.id}>
            <g className="night-stage-instrument" style={{ animationDelay: `${(i % 4) * 0.6}s` }}>
              {late && <NightHalo tint={inst.tint} />}
              <NightInstrumentIcon id={inst.id} />
            </g>
          </g>
        )
      })}
    </svg>
  )
}

export function NightStage({ stage, volume, hour, onPlay }: { stage: Stage; volume: number; hour?: number; onPlay?: () => void }) {
  const [now, setNow] = useState(() => hour ?? new Date().getHours())
  useEffect(() => {
    if (hour !== undefined) return setNow(hour)
    const t = setInterval(() => setNow(new Date().getHours()), 60_000)
    return () => clearInterval(t)
  }, [hour])
  const late = isLate(now)

  const [playing, setPlaying] = useState(false)
  const stop = useRef<(() => void) | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const end = () => {
    stop.current?.()
    stop.current = null
    clearTimeout(timer.current)
    setPlaying(false)
  }
  useEffect(() => end, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const onHide = () => document.hidden && end()
    document.addEventListener('visibilitychange', onHide)
    return () => document.removeEventListener('visibilitychange', onHide)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // another year's stage: stop
  useEffect(() => end, [stage.year]) // eslint-disable-line react-hooks/exhaustive-deps

  const n = stage.instruments.length
  const play = () => {
    if (playing) return end()
    onPlay?.()
    const notes = lullaby(n)
    stop.current = playLullaby(
      notes,
      stage.instruments.map((i) => i.voice),
      volume,
    )
    setPlaying(true)
    timer.current = setTimeout(end, (lullabyLength(notes) + LULLABY_BEAT * 3) * 1000)
  }

  return (
    <div className="night-stage">
      <NightStageScene instruments={stage.instruments} late={late} playing={playing} />
      <div className="night-stage-foot">
        <span className="small-text night-stage-title">🌙 Night stage</span>
        {n > 0 && (
          <button type="button" className="btn small night-stage-play" aria-pressed={playing} onClick={play}>
            {playing ? '■ Stop' : "▶ Brahms' lullaby"}
          </button>
        )}
      </div>
      <p className="small-text muted night-stage-line">{nightStageLine(stage)}</p>
      {playing && (
        <p className="visually-hidden" role="status">
          The night stage is playing Brahms' lullaby.
        </p>
      )}
    </div>
  )
}
