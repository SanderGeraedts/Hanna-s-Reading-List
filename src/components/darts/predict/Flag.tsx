import { createContext, useContext } from 'react'
import type { ReactNode } from 'react'
import { countryName } from '#/lib/darts/countries'
import { TOP32 } from '#/lib/darts/top32'
import type { TopList } from '#/lib/darts/top32'

/**
 * Small drawn flags (Hanna, 6 Dec 2026): Windows shows flag emoji as letters, so these are simple
 * drawings on a 30 × 20 grid, close enough to know the country at a glance.
 */
const h3 = (a: string, b: string, c: string) => (
  <>
    <rect width="30" height="7" fill={a} />
    <rect y="6.67" width="30" height="6.67" fill={b} />
    <rect y="13.33" width="30" height="6.67" fill={c} />
  </>
)
const v3 = (a: string, b: string, c: string) => (
  <>
    <rect width="10" height="20" fill={a} />
    <rect x="10" width="10" height="20" fill={b} />
    <rect x="20" width="10" height="20" fill={c} />
  </>
)
const nordic = (field: string, cross: string, inner?: string) => (
  <>
    <rect width="30" height="20" fill={field} />
    <rect x="8" width="5" height="20" fill={cross} />
    <rect y="7.5" width="30" height="5" fill={cross} />
    {inner && (
      <>
        <rect x="9.5" width="2" height="20" fill={inner} />
        <rect y="9" width="30" height="2" fill={inner} />
      </>
    )}
  </>
)
/** a star with `n` points (Hanna, 6 Dec 2026: real stars, not dots) */
function star(cx: number, cy: number, r: number, fill: string, n = 5, stroke?: string) {
  const pts = Array.from({ length: n * 2 }, (_, i) => {
    const a = (Math.PI * i) / n - Math.PI / 2
    const d = i % 2 ? r * 0.45 : r
    return `${(cx + d * Math.cos(a)).toFixed(2)},${(cy + d * Math.sin(a)).toFixed(2)}`
  }).join(' ')
  return <polygon key={`${cx},${cy}`} points={pts} fill={fill} stroke={stroke} strokeWidth={stroke ? 0.35 : undefined} />
}

/** a small Union Jack for a canton */
const union = (
  <svg width="15" height="10" viewBox="0 0 15 10" overflow="hidden">
    <rect width="15" height="10" fill="#012169" />
    <path d="M0 0L15 10M15 0L0 10" stroke="#fff" strokeWidth="2" />
    <path d="M0 0L15 10M15 0L0 10" stroke="#C8102E" strokeWidth="0.8" />
    <path d="M7.5 0V10M0 5H15" stroke="#fff" strokeWidth="3" />
    <path d="M7.5 0V10M0 5H15" stroke="#C8102E" strokeWidth="1.6" />
  </svg>
)

const FLAGS: Record<string, ReactNode> = {
  eng: (
    <>
      <rect width="30" height="20" fill="#fff" />
      <rect x="13" width="4" height="20" fill="#CE1124" />
      <rect y="8" width="30" height="4" fill="#CE1124" />
    </>
  ),
  sco: (
    <>
      <rect width="30" height="20" fill="#005EB8" />
      <path d="M0 0L30 20M30 0L0 20" stroke="#fff" strokeWidth="3.5" />
    </>
  ),
  wal: (
    <>
      <rect width="30" height="10" fill="#fff" />
      <rect y="10" width="30" height="10" fill="#00AB39" />
      {/* the red dragon: body, raised wing, head to the left, legs and a curled tail */}
      <path d="M9 12.5c1.5-1.2 4-1.6 7-1.2l1.2-4.3 1.6 2.6 1.4-3 0.6 3.6 1.4-1.6-0.3 3.4c1.3 0.6 2 1.5 2.1 2.6-1.4-0.4-2.6-0.3-3.6 0.3l-0.4 2.6h-1.3l-0.1-2.1-3.3 0.4-0.7 1.8h-1.3l0.4-2.1c-1.6-0.2-2.9-0.8-3.7-1.6l-1.9 0.4 0.4-1.2-1.4-0.2z" fill="#D30731" />
      <path d="M23.4 13.9c1.6 0.4 2.6 1.6 2.3 2.8-0.3 1-1.5 1.2-2.1 0.4" fill="none" stroke="#D30731" strokeWidth="0.9" />
    </>
  ),
  nir: (
    <>
      <rect width="30" height="20" fill="#fff" />
      <rect x="13" width="4" height="20" fill="#CE1124" />
      <rect y="8" width="30" height="4" fill="#CE1124" />
      {/* the Ulster banner: a white six-pointed star with the red hand, a gold crown above */}
      <path d="M15 4.2l1.7 2.9h3.3l-1.7 2.9 1.7 2.9h-3.3L15 15.8l-1.7-2.9h-3.3l1.7-2.9-1.7-2.9h3.3z" fill="#fff" />
      <path d="M14 8.2h2v1.2l0.6-0.6v2.6c0 1-0.7 1.6-1.6 1.6s-1.6-0.6-1.6-1.6v-1.8l0.6 0.4z" fill="#CE1124" />
      <path d="M12.6 3.8l0.8-1.6 0.8 0.9 0.8-1.2 0.8 1.2 0.8-0.9 0.8 1.6z" fill="#F2C14E" />
    </>
  ),
  ie: v3('#169B62', '#fff', '#FF883E'),
  nl: h3('#AE1C28', '#fff', '#21468B'),
  be: v3('#000', '#FDDA24', '#EF3340'),
  de: h3('#000', '#DD0000', '#FFCE00'),
  at: h3('#C8102E', '#fff', '#C8102E'),
  ch: (
    <>
      <rect width="30" height="20" fill="#DA291C" />
      <rect x="13" y="4" width="4" height="12" fill="#fff" />
      <rect x="9" y="8" width="12" height="4" fill="#fff" />
    </>
  ),
  fr: v3('#002395', '#fff', '#ED2939'),
  es: (
    <>
      <rect width="30" height="20" fill="#AA151B" />
      <rect y="5" width="30" height="10" fill="#F1BF00" />
    </>
  ),
  pt: (
    <>
      <rect width="30" height="20" fill="#DA291C" />
      <rect width="12" height="20" fill="#046A38" />
      <circle cx="12" cy="10" r="3.5" fill="#FFE900" />
    </>
  ),
  it: v3('#009246', '#fff', '#CE2B37'),
  pl: (
    <>
      <rect width="30" height="10" fill="#fff" />
      <rect y="10" width="30" height="10" fill="#DC143C" />
    </>
  ),
  cz: (
    <>
      <rect width="30" height="10" fill="#fff" />
      <rect y="10" width="30" height="10" fill="#D7141A" />
      <path d="M0 0L15 10L0 20z" fill="#11457E" />
    </>
  ),
  hu: h3('#CE2939', '#fff', '#477050'),
  hr: (
    <>
      {h3('#FF0000', '#fff', '#171796')}
      <rect x="12" y="5" width="6" height="7" fill="#fff" stroke="#FF0000" strokeWidth="0.4" />
      {[0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => ((r + c) % 2 === 0 ? <rect key={`${r}${c}`} x={12 + c * 2} y={5 + r * (7 / 3)} width="2" height={7 / 3} fill="#FF0000" /> : null)))}
    </>
  ),
  lv: (
    <>
      <rect width="30" height="20" fill="#9E3039" />
      <rect y="8" width="30" height="4" fill="#fff" />
    </>
  ),
  lt: h3('#FDB913', '#006A44', '#C1272D'),
  ee: h3('#0072CE', '#000', '#fff'),
  se: nordic('#006AA7', '#FECC02'),
  dk: nordic('#C8102E', '#fff'),
  no: nordic('#BA0C2F', '#fff', '#00205B'),
  fi: nordic('#fff', '#002F6C'),
  au: (
    <>
      <rect width="30" height="20" fill="#012169" />
      {union}
      {star(7.5, 15, 2.6, '#fff', 7)}
      {star(23, 4.6, 1.5, '#fff', 7)}
      {star(19.6, 9.6, 1.5, '#fff', 7)}
      {star(26.4, 8.4, 1.5, '#fff', 7)}
      {star(24.3, 11.6, 0.8, '#fff')}
      {star(23, 16.2, 1.6, '#fff', 7)}
    </>
  ),
  nz: (
    <>
      <rect width="30" height="20" fill="#012169" />
      {union}
      {star(23, 4.6, 1.7, '#C8102E', 5, '#fff')}
      {star(19.8, 9.8, 1.7, '#C8102E', 5, '#fff')}
      {star(26.2, 8.6, 1.5, '#C8102E', 5, '#fff')}
      {star(23, 16, 1.9, '#C8102E', 5, '#fff')}
    </>
  ),
  ca: (
    <>
      <rect width="30" height="20" fill="#fff" />
      <rect width="7.5" height="20" fill="#D80621" />
      <rect x="22.5" width="7.5" height="20" fill="#D80621" />
      <path d="M15 4l1.3 2.6 2-1-0.6 3.6 2.3-1.3-0.7 2.3 1.7 0.8-3.6 2.4 0.5 1.6-2.9-0.4V17h-0.8v-2.4l-2.9 0.4 0.5-1.6-3.6-2.4 1.7-0.8-0.7-2.3 2.3 1.3-0.6-3.6 2 1z" fill="#D80621" />
    </>
  ),
  us: (
    <>
      <rect width="30" height="20" fill="#fff" />
      {[0, 2, 4, 6, 8, 10, 12].map((i) => (
        <rect key={i} y={(i * 20) / 13} width="30" height={20 / 13} fill="#B22234" />
      ))}
      <rect width="12" height={(20 * 7) / 13} fill="#3C3B6E" />
      {/* the stars, fewer than 50 so they still show at this size */}
      {[0, 1, 2, 3, 4].flatMap((r) => (r % 2 ? [1, 2, 3, 4] : [0, 1, 2, 3, 4]).map((c) => star(1.3 + c * 2.35 + (r % 2 ? 0 : 0), 1.3 + r * 2.2, 0.75, '#fff')))}
    </>
  ),
  za: (
    <>
      <rect width="30" height="10" fill="#E03C31" />
      <rect y="10" width="30" height="10" fill="#001489" />
      <path d="M0 0L13 10L0 20" fill="#fff" />
      <path d="M0 2.5L10 10L0 17.5z" fill="#FFB81C" />
      <path d="M0 4L8 10L0 16z" fill="#000" />
      <path d="M0 0L13 8.5H30V11.5H13L0 20" fill="none" stroke="#007749" strokeWidth="3" />
    </>
  ),
  jp: (
    <>
      <rect width="30" height="20" fill="#fff" />
      <circle cx="15" cy="10" r="5.5" fill="#BC002D" />
    </>
  ),
  ph: (
    <>
      <rect width="30" height="10" fill="#0038A8" />
      <rect y="10" width="30" height="10" fill="#CE1126" />
      <path d="M0 0L16 10L0 20z" fill="#fff" />
      <circle cx="5.5" cy="10" r="2.2" fill="#FCD116" />
    </>
  ),
  hk: (
    <>
      <rect width="30" height="20" fill="#DE2910" />
      <circle cx="15" cy="10" r="5" fill="#fff" />
      <circle cx="15" cy="10" r="1.6" fill="#DE2910" />
    </>
  ),
  cn: (
    <>
      <rect width="30" height="20" fill="#DE2910" />
      <path d="M6 3l1.2 3.6H11l-3 2.2 1.1 3.6L6 10.2 2.9 12.4 4 8.8 1 6.6h3.8z" fill="#FFDE00" />
    </>
  ),
  tr: (
    <>
      <rect width="30" height="20" fill="#E30A17" />
      <circle cx="12" cy="10" r="5" fill="#fff" />
      <circle cx="13.3" cy="10" r="4" fill="#E30A17" />
      <path d="M17.2 10l3.3-1.1-2 2.8V8.3l2 2.8z" fill="#fff" />
    </>
  ),
  mo: (
    <>
      <rect width="30" height="20" fill="#00785E" />
      <path d="M11 12c1-3 3-4 4-4s3 1 4 4c-1 0-2 1-4 1s-3-1-4-1z" fill="#fff" />
      <path d="M10.5 14h9M11.5 15.4h7" stroke="#fff" strokeWidth="0.7" />
      {[10.5, 12.5, 15, 17.5, 19.5].map((x, i) => (
        <circle key={i} cx={x} cy={i === 2 ? 4.5 : i % 2 ? 5.2 : 6.4} r={i === 2 ? 1.1 : 0.7} fill="#FBD116" />
      ))}
    </>
  ),
  ke: (
    <>
      <rect width="30" height="20" fill="#fff" />
      <rect width="30" height="6" fill="#000" />
      <rect y="7.2" width="30" height="5.6" fill="#BB0000" />
      <rect y="14" width="30" height="6" fill="#006600" />
      <ellipse cx="15" cy="10" rx="2.4" ry="5" fill="#BB0000" stroke="#000" strokeWidth="0.6" />
      <ellipse cx="15" cy="10" rx="0.8" ry="2.6" fill="#fff" />
    </>
  ),
  ar: (
    <>
      <rect width="30" height="20" fill="#74ACDF" />
      <rect y="6.67" width="30" height="6.67" fill="#fff" />
      <circle cx="15" cy="10" r="2" fill="#F6B40E" stroke="#85340A" strokeWidth="0.3" />
    </>
  ),
  in: (
    <>
      {h3('#FF9933', '#fff', '#138808')}
      <circle cx="15" cy="10" r="2.4" fill="none" stroke="#000080" strokeWidth="0.7" />
    </>
  ),
}

/** A name's remembered country (from the bracket's flags), given by the bracket page and the dashboard block. */
export const FlagsContext = createContext<(name?: string) => string | null>(() => null)

/** A draw slot's seed (Hanna, 6 Dec 2026), given by the bracket page and the dashboard block. */
export const SeedsContext = createContext<(slot: number) => number | null>(() => null)

/** The top 32 in use (`activeTop`: a newer saved one, else the built-in one; D-0137), given by the bracket page. */
export const TopContext = createContext<TopList>(TOP32)

/** A player's seed as a small number before the name, if one was typed in. */
export function SlotSeed({ slot }: { slot: number }) {
  const seedFor = useContext(SeedsContext)
  const seed = slot >= 0 ? seedFor(slot) : null
  return seed ? (
    <span className="bracket-seed" title={`Seed ${seed}`} aria-label={`seed ${seed}`}>
      {seed}
    </span>
  ) : null
}

/** The flag of a player's name, if one was picked. */
export function NameFlag({ name }: { name?: string }) {
  const flagFor = useContext(FlagsContext)
  return <Flag code={flagFor(name)} />
}

/** A player's flag, or nothing when no country is known. */
export function Flag({ code }: { code?: string | null }) {
  if (!code || !FLAGS[code]) return null
  return (
    <svg className="bracket-flag" viewBox="0 0 30 20" role="img" aria-label={countryName(code)}>
      <title>{countryName(code)}</title>
      {FLAGS[code]}
    </svg>
  )
}
