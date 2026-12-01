import type { CSSProperties } from 'react'

/**
 * The series egg (T-0136 Design §2): its own egg, not a tier colour, so the creature's tier stays
 * a surprise. A deep teal shell with gold spots and a thin gold band round its middle, drawn
 * here so the Eggs card, the party and the dashboard share one look.
 *
 * It rocks on its base more as more of the series is read: still at 0, a 4° tilt with a long
 * rest just above 0, up to 14° with a short rest with one book left, and every 1.5 s once it is
 * ready. With reduced motion it never moves (the styles switch the animation off); the dots
 * under it carry the meaning.
 */

export const SERIES_SHELL = '#3f6f7a'
export const SERIES_GOLD = '#f4d68c'

/** The rock for a wobble (0..1): tilt in degrees and the time between rocks in seconds; null for still. */
export function seriesRock(wobble: number, ready: boolean): { tilt: number; period: number } | null {
  if (ready) return { tilt: 14, period: 1.5 }
  if (wobble <= 0) return null
  const k = Math.min(1, wobble)
  return { tilt: Math.round(4 + 10 * k), period: Math.round((6 - 4 * k) * 10) / 10 }
}

export function SeriesEggPicture({ size = 48, wobble = 0, ready = false, className = '' }: { size?: number; wobble?: number; ready?: boolean; className?: string }) {
  const rock = seriesRock(wobble, ready)
  const style = rock ? ({ '--tilt': `${rock.tilt}deg`, '--period': `${rock.period}s` } as CSSProperties) : undefined
  return (
    <svg
      className={['series-egg', rock ? 'rocking' : '', className].filter(Boolean).join(' ')}
      style={style}
      width={size}
      height={Math.round(size * 1.2)}
      viewBox="0 0 50 60"
      aria-hidden="true"
      focusable="false"
    >
      <ellipse cx="25" cy="57" rx="14" ry="2.5" fill="rgba(0,0,0,0.18)" />
      <path d="M25 3 C38 3 46 24 46 37 C46 50 37 57 25 57 C13 57 4 50 4 37 C4 24 12 3 25 3 Z" fill={SERIES_SHELL} />
      <path d="M5.2 33 C18 37 32 37 44.8 33 L45.6 37.5 C32 41.5 18 41.5 4.4 37.5 Z" fill={SERIES_GOLD} />
      <circle cx="18" cy="16" r="2.6" fill={SERIES_GOLD} />
      <circle cx="31" cy="12" r="1.8" fill={SERIES_GOLD} />
      <circle cx="35" cy="24" r="2.4" fill={SERIES_GOLD} />
      <circle cx="13" cy="27" r="1.7" fill={SERIES_GOLD} />
      <circle cx="24" cy="25" r="1.5" fill={SERIES_GOLD} />
      <circle cx="16" cy="48" r="2" fill={SERIES_GOLD} />
      <circle cx="33" cy="48" r="2.4" fill={SERIES_GOLD} />
      <path d="M15 10 C17 7 20 6 22 6" stroke="rgba(255,255,255,0.35)" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  )
}

/** One dot per book of the series that is out, read ones gold (`●●○○`); past 10 books, a bar that fills. */
export function SeriesDots({ read, out }: { read: number; out: number }) {
  if (out > 10)
    return (
      <span className="series-bar" aria-hidden="true">
        <span style={{ width: `${Math.round((Math.min(read, out) / out) * 100)}%` }} />
      </span>
    )
  return (
    <span className="series-dots" aria-hidden="true">
      {Array.from({ length: out }, (_, i) => (
        <span key={i} className={i < read ? 'dot read' : 'dot'} />
      ))}
    </span>
  )
}
