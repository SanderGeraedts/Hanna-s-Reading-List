import type { Jar, Sweet } from '#/lib/sweetShop'
import { shade } from '#/lib/sweetShop'
import { SWEET_ART } from '#/lib/sweets/sweetArt'
import { frameOf } from '#/lib/sweets/pictures'

/** The plain jar (T-0279): it stands there until the pictures have come, and stays when they don't. */

function starPath(r: number, inner = 0.45): string {
  const pts: string[] = []
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2
    const rr = i % 2 ? r * inner : r
    pts.push(`${(Math.cos(a) * rr).toFixed(2)} ${(Math.sin(a) * rr).toFixed(2)}`)
  }
  return `M${pts.join('L')}Z`
}

/**
 * A crescent moon: the left half of a circle, closed by a flatter arc back up. The inner arc's
 * radius must be larger than `r` (a smaller one is stretched to `r` and retraces the outer half,
 * which drew nothing: fixed 26 Dec 2026).
 */
export const moonPath = (r: number) => `M0 ${-r}A${r} ${r} 0 1 0 0 ${r}A${(r * 1.3).toFixed(2)} ${(r * 1.3).toFixed(2)} 0 0 1 0 ${-r}Z`

function SweetShape({ s, cx, cy, rr }: { s: Sweet; cx: number; cy: number; rr: number }) {
  const common = { fill: s.fill, stroke: s.edge, strokeWidth: 0.7 }
  let body
  switch (s.shape) {
    case 'drop':
      body = <circle r={rr} {...common} />
      break
    case 'humbug':
      body = (
        <>
          <circle r={rr} {...common} />
          <path d={`M${-rr * 0.75} ${-rr * 0.25}Q0 ${rr * 0.45} ${rr * 0.75} ${-rr * 0.25}`} fill="none" stroke={shade(s.fill, 0.55)} strokeWidth={rr * 0.35} strokeLinecap="round" />
        </>
      )
      break
    case 'heart':
      body = <path d={`M0 ${rr * 0.85}C${-rr * 1.3} 0 ${-rr * 0.8} ${-rr * 1.05} 0 ${-rr * 0.35}C${rr * 0.8} ${-rr * 1.05} ${rr * 1.3} 0 0 ${rr * 0.85}Z`} {...common} />
      break
    case 'gem':
      body = <path d={`M0 ${-rr}L${rr * 0.95} ${-rr * 0.2}L${rr * 0.6} ${rr * 0.85}L${-rr * 0.6} ${rr * 0.85}L${-rr * 0.95} ${-rr * 0.2}Z`} {...common} />
      break
    case 'twist':
      body = (
        <>
          <path d={`M${-rr * 0.55} 0L${-rr * 1.1} ${-rr * 0.5}L${-rr * 1.1} ${rr * 0.5}ZM${rr * 0.55} 0L${rr * 1.1} ${-rr * 0.5}L${rr * 1.1} ${rr * 0.5}Z`} {...common} />
          <ellipse rx={rr * 0.7} ry={rr * 0.6} {...common} />
        </>
      )
      break
    case 'star':
      body = <path d={starPath(rr * 1.1)} {...common} />
      break
    case 'moon':
      body = <path d={moonPath(rr)} {...common} />
      break
  }
  return (
    <g transform={`translate(${cx.toFixed(2)} ${cy.toFixed(2)}) rotate(${s.rot})`} className={s.twinkle ? 'sweet-twinkle' : undefined}>
      {body}
    </g>
  )
}

/**
 * One jar, as large as its picture and with its lid, knob and glass in the same places: a lid in the
 * cover's colour (dark blue with a moon on a sleep read's), a string at the neck.
 */
export function PlainJar({ jar, glass }: { jar: Jar; glass: string }) {
  const f = frameOf(jar.size, jar.sleep)
  const [w, all] = SWEET_ART.JAR[jar.size]
  // the drawing's y goes down from the jar's foot
  const h = all * 0.86
  const neck = h - 3
  const lid = { w: w * 0.8, h: all * 0.14, y: -(h - 2.2 + all * 0.14 * 0.9) }
  const iw = w - 6
  return (
    <svg viewBox={`${f.left} ${-f.top} ${f.w} ${f.h}`} aria-hidden className="sweet-jar-plain">
      <rect x={-w / 2} y={-neck} width={w} height={neck + 2} rx={w * 0.2} fill={`url(#${glass})`} stroke="rgba(120, 140, 150, 0.35)" strokeWidth={0.8} />
      {jar.sweets.map((s, i) => (
        <SweetShape key={i} s={s} cx={(s.x - 0.5) * iw} cy={-1 - s.y * (neck - 3)} rr={s.r * iw} />
      ))}
      <rect x={-w * 0.32} y={-neck * 0.86} width={w * 0.08} height={neck * 0.6} rx={w * 0.04} fill="#fff" opacity={0.45} />
      <rect x={-w * 0.36} y={-neck - 1.4} width={w * 0.72} height={2} rx={1} fill="#c49a6c" />
      {jar.sleep ? (
        <path d={moonPath(5.4)} transform={`translate(1 ${lid.y - 5}) rotate(-20)`} fill="#f3dc8a" className="sweet-lid-moon" />
      ) : (
        <ellipse cx={0} cy={lid.y - 1} rx={2.9} ry={2.5} fill={shade(jar.lid, -0.08)} />
      )}
      <rect x={-lid.w / 2} y={lid.y} width={lid.w} height={lid.h} rx={2.6} fill={jar.lid} />
      <rect x={-lid.w / 2 - 0.9} y={lid.y + lid.h - 2} width={lid.w + 1.8} height={2} rx={1} fill={shade(jar.lid, -0.12)} />
    </svg>
  )
}
