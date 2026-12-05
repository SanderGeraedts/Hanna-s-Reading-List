import { useId } from 'react'
import type { ReactNode } from 'react'
import { FOILS, PLATE, RIBBONS, clothHex } from '#/lib/bookbinding'
import type { Design } from '#/lib/bookbinding'
import type { Book } from '#/lib/library'

/**
 * Bookbinding's pictures (Hanna, T-0167): the cosy bindery, a special edition's front and its
 * spine, as flat pastel SVG drawn here (original art, nothing fetched). The title is always in
 * foil on a dark plate, so every foil reads on every cloth (bookbinding.test.ts checks 4.5:1).
 */

type BookLook = Pick<Book, 'title' | 'color'>

/** The title in up to `max` lines of about `width` characters; a longer one ends in "…". */
export function titleLines(title: string, width: number, max: number): string[] {
  const words = title.trim().split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let line = ''
  for (const w of words) {
    const next = line ? `${line} ${w}` : w
    if (next.length <= width || !line) line = next
    else {
      lines.push(line)
      line = w
    }
  }
  if (line) lines.push(line)
  const out = lines.slice(0, max).map((l) => (l.length > width ? `${l.slice(0, width - 1)}…` : l))
  if (lines.length > max) out[max - 1] = `${out[max - 1].replace(/…$/, '').slice(0, width - 1)}…`
  return out
}

const shade = (hex: string, by: number) => {
  const n = parseInt(hex.slice(1), 16)
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(by < 0 ? v * (1 + by) : v + (255 - v) * by)))
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => f(v).toString(16).padStart(2, '0')).join('')}`
}

/** The cloth's look as a pattern over its colour: linen threads, velvet sheen, leather grain, a floral print. */
function ClothPattern({ id, look, cloth }: { id: string; look: number; cloth: string }) {
  if (look === 1)
    return (
      <radialGradient id={id} cx="35%" cy="30%" r="80%">
        <stop offset="0" stopColor={shade(cloth, 0.28)} />
        <stop offset="0.55" stopColor={cloth} />
        <stop offset="1" stopColor={shade(cloth, -0.22)} />
      </radialGradient>
    )
  if (look === 2)
    return (
      <pattern id={id} width="14" height="14" patternUnits="userSpaceOnUse">
        <rect width="14" height="14" fill={shade(cloth, -0.08)} />
        <circle cx="3" cy="4" r="0.9" fill={shade(cloth, -0.25)} />
        <circle cx="10" cy="9" r="1.1" fill={shade(cloth, -0.22)} />
        <circle cx="6" cy="12" r="0.7" fill={shade(cloth, 0.12)} />
        <circle cx="12" cy="2" r="0.6" fill={shade(cloth, 0.1)} />
      </pattern>
    )
  if (look === 3)
    return (
      <pattern id={id} width="22" height="22" patternUnits="userSpaceOnUse">
        <rect width="22" height="22" fill={cloth} />
        <g fill={shade(cloth, 0.45)}>
          <circle cx="6" cy="6" r="1.6" />
          <circle cx="6" cy="3.6" r="1.4" />
          <circle cx="6" cy="8.4" r="1.4" />
          <circle cx="3.6" cy="6" r="1.4" />
          <circle cx="8.4" cy="6" r="1.4" />
        </g>
        <circle cx="6" cy="6" r="1" fill={shade(cloth, -0.2)} />
        <path d="M15 15 q2 -3 4 0 q-2 3 -4 0" fill={shade(cloth, -0.15)} />
        <circle cx="17" cy="17.5" r="0.9" fill={shade(cloth, 0.4)} />
      </pattern>
    )
  return (
    <pattern id={id} width="4" height="4" patternUnits="userSpaceOnUse">
      <rect width="4" height="4" fill={cloth} />
      <path d="M0 1 H4 M1 0 V4" stroke={shade(cloth, -0.12)} strokeWidth="0.6" />
      <path d="M0 3 H4" stroke={shade(cloth, 0.12)} strokeWidth="0.5" />
    </pattern>
  )
}

/** The six little emblems, drawn in a 24 by 24 box. */
export function EmblemShape({ emblem, fill }: { emblem: number; fill: string }) {
  switch (emblem) {
    case 1:
      return <path d="M12 21 C5 15 2 11.5 2 8 a5 5 0 0 1 10 -1.5 a5 5 0 0 1 10 1.5 c0 3.5 -3 7 -10 13z" fill={fill} />
    case 2:
      return <path d="M15 2 a10 10 0 1 0 7 15 a8 8 0 1 1 -7 -15z" fill={fill} />
    case 3:
      return (
        <g fill={fill}>
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx="12" cy="6.5" rx="3.6" ry="5" transform={`rotate(${a} 12 12)`} />
          ))}
          <circle cx="12" cy="12" r="3" fill={PLATE} opacity={0.35} />
        </g>
      )
    case 4:
      return <path d="M2 18 L4 7 L8.5 12 L12 4 L15.5 12 L20 7 L22 18 Z M3 20 H21 V22 H3 Z" fill={fill} />
    case 5:
      return (
        <path
          d="M7 7 a5 5 0 1 1 0 10 a5 5 0 1 1 0 -10z M7 10 a2 2 0 1 0 0 4 a2 2 0 1 0 0 -4z M12 10.5 H22.5 V13.5 H22 V17 H20 V13.5 H18.5 V16 H16.5 V13.5 H12z"
          fill={fill}
          fillRule="evenodd"
          transform="rotate(-35 12 12)"
        />
      )
    default:
      return <path d="M12 2 L14.9 8.6 L22 9.3 L16.6 14 L18.2 21 L12 17.3 L5.8 21 L7.4 14 L2 9.3 L9.1 8.6 Z" fill={fill} />
  }
}

/** A special edition's front: cloth, the title in foil, corners, the emblem and the ribbon. */
export function EditionFront({ design, book, width = 180, label }: { design: Design; book: BookLook; width?: number; label?: string }) {
  const id = useId().replace(/:/g, '')
  const W = 120
  const H = 170
  const cloth = clothHex(design, book)
  const foil = FOILS[design.foil]?.hex ?? FOILS[0].hex
  const ribbon = RIBBONS[design.ribbon]?.hex ?? RIBBONS[0].hex
  const lines = titleLines(book.title, 13, 3)
  const plateH = 14 + lines.length * 12
  return (
    <svg className="bb-front" viewBox={`-4 -4 ${W + 8} ${H + 22}`} width={width} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <defs>
        <ClothPattern id={`c${id}`} look={design.look} cloth={cloth} />
      </defs>
      {/* the ribbon, peeking out below */}
      <path d={`M${W - 34} ${H - 4} v18 l5 -5 l5 5 v-18 z`} fill={ribbon} stroke="rgba(40,30,40,0.35)" strokeWidth={0.8} />
      {/* pages, then the board */}
      <rect x={4} y={2} width={W - 2} height={H - 2} rx={4} fill="#fbf4e6" stroke="rgba(60,40,60,0.25)" />
      <rect x={0} y={0} width={W} height={H} rx={5} fill={`url(#c${id})`} stroke="rgba(40,28,40,0.45)" strokeWidth={1.2} />
      {design.look === 2 && <rect x={5} y={5} width={W - 10} height={H - 10} rx={3} fill="none" stroke={shade(cloth, -0.3)} strokeWidth={1} strokeDasharray="3 2" />}
      <rect x={0} y={0} width={10} height={H} rx={4} fill="rgba(40,28,40,0.12)" />
      {/* the title plate, in foil */}
      <rect x={16} y={26} width={W - 26} height={plateH} rx={3} fill={PLATE} stroke={foil} strokeWidth={1.2} />
      {lines.map((l, i) => (
        <text key={i} x={16 + (W - 26) / 2} y={26 + 17 + i * 12} textAnchor="middle" className="bb-foil-text" fill={foil}>
          {l}
        </text>
      ))}
      {/* the emblem */}
      <g transform={`translate(${W / 2 - 13 + 5} ${H - 58}) scale(1.1)`}>
        <circle cx="12" cy="12" r="14" fill={PLATE} opacity={0.9} />
        <g transform="translate(3 3) scale(0.75)">
          <EmblemShape emblem={design.emblem} fill={foil} />
        </g>
      </g>
      {/* corners */}
      {design.corner === 1 &&
        [
          `M${W} 0 h-16 l16 16 z`,
          `M${W} ${H} h-16 l16 -16 z`,
          `M10 0 h16 l-16 16 z`,
          `M10 ${H} h16 l-16 -16 z`,
        ].map((d) => <path key={d} d={d} fill={foil} stroke="rgba(40,28,40,0.4)" strokeWidth={0.8} />)}
    </svg>
  )
}

/** A special edition's spine on the shelf: cloth, the title in foil down a plate, the ribbon peeking out. */
export function EditionSpine({ design, book, height = 150 }: { design: Design; book: BookLook; height?: number }) {
  const id = useId().replace(/:/g, '')
  const W = 44
  const H = 150
  const cloth = clothHex(design, book)
  const foil = FOILS[design.foil]?.hex ?? FOILS[0].hex
  const ribbon = RIBBONS[design.ribbon]?.hex ?? RIBBONS[0].hex
  const title = titleLines(book.title, 16, 1)[0] ?? ''
  return (
    <svg className="bb-spine" viewBox={`0 0 ${W} ${H + 10}`} height={height} aria-hidden="true">
      <defs>
        <ClothPattern id={`s${id}`} look={design.look} cloth={cloth} />
      </defs>
      <path d={`M${W / 2 - 3} ${H - 2} v11 l3 -3 l3 3 v-11 z`} fill={ribbon} />
      <rect x={0.5} y={0.5} width={W - 1} height={H - 1} rx={3} fill={`url(#s${id})`} stroke="rgba(40,28,40,0.45)" />
      <path d={`M2 12 H${W - 2} M2 ${H - 12} H${W - 2}`} stroke={foil} strokeWidth={1.4} />
      <rect x={5} y={22} width={W - 10} height={H - 50} rx={2} fill={PLATE} />
      <text x={0} y={0} transform={`translate(${W / 2 + 3.5} ${22 + (H - 50) / 2}) rotate(-90)`} textAnchor="middle" className="bb-spine-text" fill={foil}>
        {title}
      </text>
      <g transform={`translate(${W / 2 - 7} ${H - 26}) scale(0.58)`}>
        <EmblemShape emblem={design.emblem} fill={foil} />
      </g>
    </svg>
  )
}

/** The Special editions album's page (Hanna, T-0167): the fronts of her special shelf, newest first. */
export function SpecialEditionsAlbum({ items, onShowBook }: { items: { edition: Design & { key: string }; book: BookLook & { id: string } }[]; onShowBook?: (id: string) => void }) {
  return (
    <ul className="bb-album">
      {[...items].reverse().map(({ edition, book }) => (
        <li key={edition.key}>
          <EditionFront design={edition} book={book} width={110} />
          {onShowBook ? (
            <button type="button" className="link-btn" onClick={() => onShowBook(book.id)}>
              {book.title}
            </button>
          ) : (
            <span>{book.title}</span>
          )}
        </li>
      ))}
    </ul>
  )
}

/** The cosy bindery: a wall with rolls of cloth, a lamp, a wooden workbench; the book in the middle. */
export function Bindery({ children }: { children: ReactNode }) {
  const rolls = ['#f4b6cf', '#a6dfc4', '#c8b1ee', '#f2dc8e', '#a8cbf2', '#f7c09c']
  return (
    <div className="bb-bindery">
      <svg className="bb-room" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="400" height="300" fill="#f6ead8" />
        <rect y="0" width="400" height="8" fill="#ead6bd" />
        {/* the cloth rack on the wall */}
        <rect x="24" y="36" width="150" height="6" rx="3" fill="#b88a62" />
        {rolls.map((c, i) => (
          <g key={c} transform={`translate(${32 + i * 23} 42)`}>
            <rect width="18" height={58 + (i % 3) * 10} rx="3" fill={c} />
            <rect width="18" height="7" rx="3" fill="rgba(255,255,255,0.45)" />
            <path d={`M3 ${58 + (i % 3) * 10} v10 l6 -4 l6 4 v-10`} fill={c} opacity={0.85} />
          </g>
        ))}
        {/* a little frame and a spool */}
        <rect x="300" y="40" width="64" height="50" rx="4" fill="#fffaf0" stroke="#d9b38c" strokeWidth="4" />
        <path d="M312 78 l12 -14 l9 9 l7 -6 l12 11 z" fill="#c8b1ee" />
        <circle cx="350" cy="56" r="5" fill="#f2dc8e" />
        {/* the lamp */}
        <path d="M232 0 V40" stroke="#8a6a52" strokeWidth="2" />
        <path d="M212 62 Q232 30 252 62 Z" fill="#f2b48f" />
        <ellipse cx="232" cy="62" rx="20" ry="4" fill="#e39d78" />
        <path d="M200 66 L264 66 L300 240 L164 240 Z" fill="rgba(255,236,170,0.28)" />
        {/* the workbench */}
        <rect x="0" y="228" width="400" height="18" fill="#c99a6b" />
        <rect x="0" y="246" width="400" height="54" fill="#b0825a" />
        <path d="M0 246 H400" stroke="#9c7049" strokeWidth="2" />
        <rect x="28" y="246" width="16" height="54" fill="#9c7049" />
        <rect x="356" y="246" width="16" height="54" fill="#9c7049" />
        {/* tools on the bench: a bone folder, a needle and thread, a glue pot */}
        <rect x="40" y="218" width="54" height="9" rx="4.5" fill="#fffaf0" stroke="#d9c8a8" />
        <path d="M322 226 q16 -26 34 -6" fill="none" stroke="#f4b6cf" strokeWidth="2" />
        <rect x="318" y="206" width="26" height="22" rx="5" fill="#a8cbf2" />
        <rect x="316" y="202" width="30" height="7" rx="3" fill="#8fb4de" />
      </svg>
      <div className="bb-on-bench">{children}</div>
    </div>
  )
}
