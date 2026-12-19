import { useEffect, useRef, useState } from 'react'
import { LULLABY_BEAT, isLate, lullaby, lullabyLength, nightStageLine } from '#/lib/music/nightStage'
import type { NightInstrument, NightInstrumentId, NightStage as Stage } from '#/lib/music/nightStage'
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

/**
 * The cream running stitch along each instrument's main shape (or 1 unit inside a filled one), for
 * the felt-cord look on the 🌙 Night page (T-0229).
 */
const FELT_STITCH: Record<NightInstrumentId, string> = {
  harp: 'M-8 0 L-8 -24 Q4 -26 9 -12 L4 0 Z',
  lyre: 'M-7 0 Q-11 -14 -6 -24 M7 0 Q11 -14 6 -24',
  celesta: 'M-9 -15 H9 V-7 H-9 Z',
  vibraphone: 'M-9 -14 H9',
  'music-box': 'M-8 -11 H8 V-1 H-8 Z',
  glockenspiel: 'M-9 -9 V-1',
  kalimba: 'M-5 -17 H5 Q7 -17 7 -15 V-3 Q7 -1 5 -1 H-5 Q-7 -1 -7 -3 V-15 Q-7 -17 -5 -17 Z',
  'wind-chimes': 'M-9 -24 H9',
  'singing-bowl': 'M-9 -9.4 Q-8 -2 0 -2 Q8 -2 9 -9.4',
  ocarina: 'M-9 -8 A9 5.5 0 1 0 9 -8 A9 5.5 0 1 0 -9 -8 Z',
  // the flute lies tilted: its stitch is drawn in its own turn below
  'lullaby-flute': 'M-11 -9.4 H11',
  dulcimer: 'M-9.8 -5 L-6.4 -15 L6.4 -15 L9.8 -5 Z',
}

/**
 * A night instrument, drawn about 22 wide and 26 tall, standing on y = 0. With `felt` (the Night
 * page only, T-0229) it looks like felt cord: outlines 1.3 times as wide with round caps and joins,
 * and a cream running stitch along its main shape. Without it (the Music page) it is unchanged.
 */
export function NightInstrumentIcon({ id, tint, felt = false }: { id: NightInstrumentId; tint: string; felt?: boolean }) {
  if (!felt) return <InstrumentShape id={id} tint={tint} k={1} />
  return (
    <g className="night-instrument-felt" strokeLinecap="round" strokeLinejoin="round">
      <InstrumentShape id={id} tint={tint} k={1.3} />
      <path
        d={FELT_STITCH[id]}
        transform={id === 'lullaby-flute' ? 'rotate(-25 0 -10)' : undefined}
        fill="none"
        stroke="#fbf5ea"
        strokeWidth={0.5}
        strokeDasharray="1.2 1"
        strokeLinecap="round"
        opacity={0.75}
      />
    </g>
  )
}

function InstrumentShape({ id, tint, k }: { id: NightInstrumentId; tint: string; k: number }) {
  const line = '#2a2440'
  switch (id) {
    case 'harp':
    case 'lyre':
      return (
        <g>
          <path d={id === 'harp' ? 'M-8 0 L-8 -24 Q4 -26 9 -12 L4 0 Z' : 'M-7 0 Q-11 -14 -6 -24 M7 0 Q11 -14 6 -24 M-7 -20 L7 -20 M-7 0 L7 0'} fill="none" stroke={tint} strokeWidth={2.2 * k} strokeLinejoin="round" />
          {[-5, -2, 1, 4].map((x) => (
            <line key={x} x1={x} y1={id === 'harp' ? -22 + (x + 5) * 0.9 : -20} x2={x} y2={0} stroke="#fff7d6" strokeWidth={0.5 * k} opacity={0.8} />
          ))}
        </g>
      )
    case 'celesta':
    case 'vibraphone':
      return (
        <g>
          <rect x={-10} y={-16} width={20} height={id === 'celesta' ? 10 : 4} rx={1.5} fill={tint} stroke={line} strokeWidth={0.6 * k} />
          {[-8, -4, 0, 4, 8].map((x) => (
            <rect key={x} x={x - 1.4} y={-18} width={2.8} height={3} fill="#fff7d6" />
          ))}
          <rect x={-8} y={-6} width={1.6} height={6} fill={line} />
          <rect x={6.4} y={-6} width={1.6} height={6} fill={line} />
        </g>
      )
    case 'music-box':
      return (
        <g>
          <rect x={-9} y={-12} width={18} height={12} rx={1.5} fill={tint} stroke={line} strokeWidth={0.6 * k} />
          <path d="M-9 -12 L-7 -20 L11 -20 L9 -12 Z" fill="#f7d6e0" stroke={line} strokeWidth={0.6 * k} />
          <circle cx={10.5} cy={-6} r={2} fill="#e2b53c" />
          <text x={0} y={-3} fontSize={7} textAnchor="middle" fill={line}>
            ♪
          </text>
        </g>
      )
    case 'glockenspiel':
      return (
        <g>
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x={-10 + i * 4.2} y={-10 + i * 0.8} width={3.2} height={10 - i * 1.6} rx={0.6} fill={i % 2 ? '#d8e4f4' : tint} stroke={line} strokeWidth={0.4 * k} />
          ))}
          <line x1={2} y1={-14} x2={9} y2={-22} stroke={line} strokeWidth={0.8 * k} />
          <circle cx={9} cy={-22} r={1.6} fill="#e98fa8" />
        </g>
      )
    case 'kalimba':
      return (
        <g>
          <rect x={-8} y={-18} width={16} height={18} rx={4} fill={tint} stroke={line} strokeWidth={0.6 * k} />
          <circle cx={0} cy={-5} r={2.4} fill={line} />
          {[-6, -3, 0, 3, 6].map((x, i) => (
            <rect key={x} x={x - 0.6} y={-17} width={1.2} height={6 + (i === 2 ? 2 : Math.abs(i - 2))} fill="#e8e4ef" />
          ))}
        </g>
      )
    case 'wind-chimes':
      return (
        <g>
          <line x1={-9} y1={-24} x2={9} y2={-24} stroke={line} strokeWidth={1.2 * k} />
          {[-7, -3.5, 0, 3.5, 7].map((x, i) => (
            <g key={x}>
              <line x1={x} y1={-24} x2={x} y2={-20} stroke={line} strokeWidth={0.4 * k} />
              <rect x={x - 0.9} y={-20} width={1.8} height={8 + (i % 3) * 3} rx={0.8} fill={tint} />
            </g>
          ))}
          <line x1={0} y1={-24} x2={0} y2={-28} stroke={line} strokeWidth={0.6 * k} />
        </g>
      )
    case 'singing-bowl':
      return (
        <g>
          <ellipse cx={0} cy={-1} rx={9} ry={2} fill="#7a2e3a" />
          <path d="M-10 -10 Q-9 -1 0 -1 Q9 -1 10 -10 Z" fill={tint} stroke={line} strokeWidth={0.6 * k} />
          <ellipse cx={0} cy={-10} rx={10} ry={2.2} fill="#f3d48a" stroke={line} strokeWidth={0.5 * k} />
          <line x1={6} y1={-16} x2={12} y2={-8} stroke="#8a6a4a" strokeWidth={1.6 * k} strokeLinecap="round" />
        </g>
      )
    case 'lullaby-flute':
    case 'ocarina':
      return id === 'ocarina' ? (
        <g>
          <ellipse cx={0} cy={-8} rx={10} ry={6.5} fill={tint} stroke={line} strokeWidth={0.6 * k} />
          <rect x={7} y={-12} width={5} height={3} rx={1} fill={tint} stroke={line} strokeWidth={0.5 * k} />
          {[-5, -1.5, 2].map((x) => (
            <circle key={x} cx={x} cy={-9} r={1} fill={line} />
          ))}
        </g>
      ) : (
        <g transform="rotate(-25 0 -10)">
          <rect x={-12} y={-12} width={24} height={3.4} rx={1.6} fill={tint} stroke={line} strokeWidth={0.6 * k} />
          {[-6, -2, 2, 6].map((x) => (
            <circle key={x} cx={x} cy={-10.3} r={0.8} fill={line} />
          ))}
        </g>
      )
    case 'dulcimer':
      return (
        <g>
          <path d="M-11 -4 L-7 -16 L7 -16 L11 -4 Z" fill={tint} stroke={line} strokeWidth={0.6 * k} />
          {[-13.5, -11.5, -9.5, -7.5, -5.5].map((y) => (
            <line key={y} x1={-9} y1={y} x2={9} y2={y} stroke="#fff7d6" strokeWidth={0.35 * k} />
          ))}
          <rect x={-8} y={-4} width={1.4} height={4} fill={line} />
          <rect x={6.6} y={-4} width={1.4} height={4} fill={line} />
        </g>
      )
  }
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
              {late && <ellipse className="night-stage-halo" cx={0} cy={-11} rx={14} ry={15} fill={inst.tint} opacity={0.25} />}
              <NightInstrumentIcon id={inst.id} tint={inst.tint} />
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
