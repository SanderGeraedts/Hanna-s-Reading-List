import { useEffect, useState } from 'react'
import { localDay } from '#/lib/library'
import { christmasDarts, christmasDartsPreview } from '#/lib/darts/christmasDarts'
import type { ChristmasDarts } from '#/lib/darts/christmasDarts'

/**
 * Christmas in darts (Hanna, 12 December 2026, T-0203): a tiny red-and-white hat, pastel-friendly,
 * for the creature players and the Bookworm from 20 to 26 December.
 */

const NONE: ChristmasDarts = { hats: false, breakSign: false }

/** Christmas in darts today (or on `day`), worked out after the first paint so the server and the page agree. */
export function useChristmasDarts(day?: string): ChristmasDarts {
  const [on, setOn] = useState<ChristmasDarts>(NONE)
  useEffect(() => {
    const next = christmasDarts(day ?? localDay(), christmasDartsPreview())
    setOn((now) => (now.hats === next.hats && now.breakSign === next.breakSign ? now : next))
  }, [day])
  return on
}

/** The hat's shapes, for an SVG drawing: a cone over a head whose top is at (`x`, `y`), `w` wide. */
export function HatShapes({ x, y, w }: { x: number; y: number; w: number }) {
  const h = w * 0.9
  return (
    <g className="darts-xmas-hat">
      <path d={`M${x - w * 0.42} ${y} Q${x - w * 0.05} ${y - h * 1.05} ${x + w * 0.36} ${y - h * 0.78} L${x + w * 0.42} ${y} Z`} fill="#e8848f" />
      <rect x={x - w / 2} y={y - w * 0.08} width={w} height={w * 0.2} rx={w * 0.1} fill="#fffaf3" />
      <circle cx={x + w * 0.38} cy={y - h * 0.8} r={w * 0.11} fill="#fffaf3" />
    </g>
  )
}

/** A small hat on its own, for a name or an emoji face (`size` in px). */
export function ChristmasHat({ size = 16, className }: { size?: number; className?: string }) {
  return (
    <svg className={`darts-xmas-hat-icon${className ? ` ${className}` : ''}`} width={size} height={size} viewBox="0 0 20 20" aria-hidden>
      <HatShapes x={10} y={17} w={14} />
    </svg>
  )
}

/** An emoji face with a hat on top while the hats are on. */
export function HattedFace({ face, hat }: { face: string; hat: boolean }) {
  if (!hat) return <>{face}</>
  return (
    <span className="darts-hatted">
      {face}
      <ChristmasHat className="on-face" />
    </span>
  )
}
