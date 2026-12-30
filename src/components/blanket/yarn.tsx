import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { InBasket } from '#/lib/blanket/paintBasket'
import type { Square } from '#/lib/blanket/paintBook'
import { lookOf } from '#/lib/blanket/paintBook'
import type { Job, Painted } from '#/lib/blanket/painter'
import { borrowPainter } from '#/lib/blanket/painter'
import { glowingStarAt, sparklesOf, starAt } from '#/lib/blanket/sparkles'
import { SHEETS } from '#/lib/blanket/blanketArt'
import { CREAM, yarnColours } from '#/lib/blanket/yarnColours'

/** The small pieces of yarn that the bed, the basket and the opened blanket share (T-0293). */

export const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
/** More than 3 device px per px can't be seen, and costs memory. */
export const deviceScale = () => Math.min(3, (typeof window !== 'undefined' && window.devicePixelRatio) || 1)

/** Puts a painted piece on a canvas, without a copy; `scale` = its device px per CSS px. */
export function putOn(canvas: HTMLCanvasElement, p: Painted, scale: number) {
  canvas.width = p.bitmap.width
  canvas.height = p.bitmap.height
  canvas.style.width = `${canvas.width / scale}px`
  canvas.style.height = `${canvas.height / scale}px`
  canvas.style.left = `${p.x / scale}px`
  canvas.style.top = `${p.y / scale}px`
  canvas.getContext('bitmaprenderer')?.transferFromImageBitmap(p.bitmap)
}

/** Half the width of rings 1 to 4, as a share of the square. */
export const RINGS = [0.163, 0.254, 0.345, 0.39] as const

/** A finished square before the yarn is there: its rings as plain squares, cream round them. */
export function FlatSquare({ square }: { square: Square }) {
  const { rings } = lookOf(square).colours
  return (
    <svg className="yarn-flat" viewBox="-0.5 -0.5 1 1" aria-hidden="true" focusable="false">
      <rect x={-0.5} y={-0.5} width={1} height={1} fill={CREAM} />
      {[3, 2, 1, 0].map((r) => (
        <rect key={r} x={-RINGS[r]} y={-RINGS[r]} width={RINGS[r] * 2} height={RINGS[r] * 2} fill={rings[r]} />
      ))}
    </svg>
  )
}

/** The same for a square on the hook: only the sides that are there. */
function FlatProgress({ book }: { book: InBasket }) {
  const { rings } = yarnColours(book)
  const side = (r: number, s: number) => {
    const [o, i] = [RINGS[r], r ? RINGS[r - 1] : 0]
    const d = [`M${-o} ${-o}H${o}L${i} ${-i}H${-i}Z`, `M${-o} ${-o}V${o}L${-i} ${i}V${-i}Z`, `M${-o} ${o}H${o}L${i} ${i}H${-i}Z`, `M${o} ${-o}V${o}L${i} ${i}V${-i}Z`][s]
    return <path key={`${r}${s}`} d={d} fill={rings[r]} />
  }
  return (
    <svg className="yarn-flat" viewBox="-0.5 -0.5 1 1" aria-hidden="true" focusable="false">
      {Array.from({ length: book.parts }, (_, p) => side(p >> 2, p % 4))}
    </svg>
  )
}

const stars = new Map<string, string>()
/** One soft star as a picture, made once per colour. */
function starPicture(colour: string, glow = ''): string {
  const had = stars.get(colour + glow)
  if (had !== undefined) return had
  let url = ''
  try {
    const n = 96
    const c = document.createElement('canvas')
    c.width = c.height = n
    const g = c.getContext('2d')!
    const im = g.createImageData(n, n)
    const rgbOf = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
    const [rgb, gold] = [rgbOf(colour), glow && rgbOf(glow)]
    for (let y = 0, p = 0; y < n; y++)
      for (let x = 0; x < n; x++, p += 4) {
        const [u, v] = [((x + 0.5) / n) * 2 - 1, ((y + 0.5) / n) * 2 - 1]
        if (gold) {
          const s = glowingStarAt(u, v)
          const all = s.core + s.glow * (1 - s.core)
          im.data.set(rgb.map((c, i) => (all ? (c * s.core + gold[i] * s.glow * (1 - s.core)) / all : c)), p)
          im.data[p + 3] = 255 * all
        } else {
          im.data.set(rgb, p)
          im.data[p + 3] = 255 * starAt(u, v)
        }
      }
    g.putImageData(im, 0, 0)
    url = `url(${c.toDataURL()})`
  } catch {
    // no canvas here: a sleep read still has its moon
  }
  stars.set(colour + glow, url)
  return url
}

/** At most this many sparkles move at a time; the rest stand still. */
export const MOST_TWINKLING = 40

/**
 * One sleep read's sparkles, over its square. `place` puts one somewhere else than flat on the square (on
 * the bed). How many of them twinkle is told by \`twinkle\`.
 */
export function Sparkles({ square, many = 10, twinkle = 10, place, className = '' }: { square: Square; many?: number; twinkle?: number; place?: (x: number, y: number) => { x: string; y: string; size: number }; className?: string }) {
  const list = useMemo(() => sparklesOf(square.id, lookOf(square).colours.main, many), [square, many])
  const least = 4.4 / deviceScale()
  return (
    <span className={`yarn-sparkles ${className}`.trim()} aria-hidden="true">
      {list.map((s, i) => {
        const at = place?.(s.x, s.y)
        // drawn nearly twice the named size, because its outer half is only a breath of light
        const size = at ? `${Math.max(least, s.size * 1.9 * at.size).toFixed(2)}px` : `max(${least.toFixed(2)}px, ${(s.size * 190).toFixed(2)}%)`
        return (
          <i
            key={i}
            className={i < twinkle ? 'on' : undefined}
            style={
              {
                left: at?.x ?? `${(s.x * 100).toFixed(2)}%`,
                top: at?.y ?? `${(s.y * 100).toFixed(2)}%`,
                width: size,
                backgroundImage: starPicture(s.colour, s.glow),
                '--shine': s.strength,
                animationDelay: `${-((i * 0.77 + square.id.length * 0.31) % 2.4).toFixed(2)}s`,
              } as React.CSSProperties
            }
          />
        )
      })}
    </span>
  )
}

/** One square, `side` CSS px wide: flat at first, then its yarn, and the sharp large one when that is needed. */
export function YarnSquare({ square, book, side, twinkle, onThere, onFail }: { square?: Square; book?: InBasket; side: number; twinkle?: number; onThere?: () => void; onFail?: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [there, setThere] = useState(false)
  // `onThere`: its yarn is there for the first time, though perhaps not yet the sharp one
  const tell = useRef({ onThere, onFail })
  tell.current = { onThere, onFail }
  const key = square ? `${lookOf(square).key}|${square.id}` : `${book?.color}|${book?.accent}|${book?.parts}|${book?.id}`
  useEffect(() => {
    const painter = borrowPainter()
    let gone = false
    const dpr = deviceScale()
    const px = Math.round(side * dpr)
    const none = undefined
    const job = (size: 'small' | 'large'): Job =>
      square ? { do: 'piece', size, px, cols: 1, rows: 1, squares: [none, none, none, none, square, none, none, none, none], sparkles: 0 } : { do: 'progress', size, px, book: book! }
    const run = async () => {
      for (const size of ['small', 'large'] as const) {
        if (size === 'large' && px <= SHEETS.small.side) return
        const p = await painter.paint(job(size))
        if (gone || !canvas.current) return p.bitmap.close()
        putOn(canvas.current, p, p.side / side)
        setThere(true)
        if (size === 'small') tell.current.onThere?.()
      }
    }
    run().catch(() => !gone && tell.current.onFail?.())
    return () => {
      gone = true
      painter.close()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, side])
  return (
    <span className={`yarn-square${there ? ' there' : ''}`} style={{ width: side, height: side }} aria-hidden="true">
      {square ? <FlatSquare square={square} /> : <FlatProgress book={book!} />}
      <canvas ref={canvas} className="yarn-canvas" />
      {square?.sleepRead && <Sparkles square={square} twinkle={twinkle} />}
    </span>
  )
}

/** The blanket's cream as a ball: a big round thing in the full light would else be nearly white. */
export const CREAM_WOOL = '#dccdae'

/** A ball of wool. Its size is that of its box; `px` says how sharp it has to be. */
export function Ball({ colour, side, which = 'ball', style }: { colour: string; side: number; which?: 'ball' | 'ball2' | 'ball3'; style?: React.CSSProperties }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const painter = borrowPainter()
    let gone = false
    const px = Math.round(side * deviceScale())
    painter
      .paint({ do: 'ball', size: px > 200 ? 'large' : 'small', px, colour, which })
      .then((p) => {
        const c = canvas.current
        if (gone || !c) return p.bitmap.close()
        c.width = p.bitmap.width
        c.height = p.bitmap.height
        c.getContext('bitmaprenderer')?.transferFromImageBitmap(p.bitmap)
        c.style.background = 'none'
      })
      .catch(() => {
        // the plain round one stays
      })
    return () => {
      gone = true
      painter.close()
    }
  }, [colour, side, which])
  return <canvas ref={canvas} className="yarn-ball" style={{ width: side, height: side, background: colour, ...style }} aria-hidden="true" />
}

/** A loose thread along a path. `w` is how thick it is, in the drawing's own units. */
export function Thread({ d, w, colour = CREAM }: { d: string; w: number; colour?: string }) {
  const line = { d, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  return (
    <g>
      <path {...line} stroke="#3a1c16" strokeOpacity={0.3} strokeWidth={w * 1.15} transform={`translate(${w * 0.35} ${w * 0.55})`} />
      <path {...line} stroke={colour} strokeWidth={w} style={{ filter: 'brightness(0.74)' }} />
      <path {...line} stroke={colour} strokeWidth={w * 0.72} transform={`translate(${-w * 0.07} ${-w * 0.1})`} />
      {/* the twist of the strands */}
      <path {...line} strokeLinecap="butt" stroke="#5a3a24" strokeOpacity={0.24} strokeWidth={w * 0.86} strokeDasharray={`${w * 0.22} ${w * 0.62}`} />
    </g>
  )
}

/** The crochet hook lying down: its tip at 0, 0, the handle to the right, `length` long. */
export function Hook({ x, y, turn, length }: { x: number; y: number; turn: number; length: number }) {
  const id = `h${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const k = length / 100
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${k})`}>
      <defs>
        <linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ecc987" />
          <stop offset="0.45" stopColor="#dcae66" />
          <stop offset="1" stopColor="#a97638" />
        </linearGradient>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f8d3da" />
          <stop offset="0.45" stopColor="#efb9c5" />
          <stop offset="1" stopColor="#c98594" />
        </linearGradient>
      </defs>
      <rect x={3} y={-1} width={95} height={6.4} rx={3.2} fill="#3a1c16" opacity={0.28} />
      <path d="M0 0.4C0 -2.6 3 -3.4 6 -2.8L9.5 -0.9L11 -2.6H96A2.9 2.9 0 0 1 96 3.1H12C8 3.1 0 3.4 0 0.4Z" fill={`url(#${id}w)`} />
      <rect x={42} y={-4} width={29} height={8.4} rx={3.6} fill={`url(#${id}g)`} />
    </g>
  )
}
