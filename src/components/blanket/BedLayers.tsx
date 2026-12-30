import { useEffect, useMemo, useRef, useState } from 'react'
import { SHEETS } from '#/lib/blanket/blanketArt'
import { EVENING, EVENING_BASKET, basketBody, basketBox, drapeOn, edgeBoxes } from '#/lib/blanket/bedShape'
import type { Box, Layout } from '#/lib/blanket/bedShape'
import { drapeMesh, onDrape } from '#/lib/blanket/drape'
import type { OnTheBed, OnTheHook } from '#/lib/blanket/finishes'
import { DEEP, HANGING, bedRows, onBed, plainSquares } from '#/lib/blanket/paintBed'
import type { Square } from '#/lib/blanket/paintBook'
import { lookOf } from '#/lib/blanket/paintBook'
import type { Job, Painted } from '#/lib/blanket/painter'
import { borrowPainter } from '#/lib/blanket/painter'
import { basketName, readShort } from '#/lib/blanket/words'
import { CREAM } from '#/lib/blanket/yarnColours'
import { MOST_TWINKLING, RINGS, Sparkles, deviceScale } from './yarn'

/**
 * Her granny blanket on the daybed and the wool basket on the rug (T-0293, D-0157, D-0159), as layers of the
 * nook's room (T-0278): pictures that take no taps, and the basket's buttons apart from them.
 */

const RIM = SHEETS.small.rim / SHEETS.small.side

type Lit = readonly (readonly number[])[]
const css = (c: readonly number[]) => `rgb(${c.map((v) => Math.round(v * 255)).join()})`
/** A flat colour by lamplight. */
const dimmed = (hex: string, by: readonly number[]) => css([1, 3, 5].map((i, j) => (parseInt(hex.slice(i, i + 2), 16) / 255) * by[j]))

/**
 * Puts a painted layer on its canvas: by day as it is, in the evening in the lamp's light (the painter knows
 * daylight only), and with a soft shadow under it. `light` gets the pen in the layer's own CSS px.
 */
function show(canvas: HTMLCanvasElement, p: Painted, scale: number, { light, shadow = 0 }: Finish) {
  const [w, h, pad] = [p.bitmap.width, p.bitmap.height, Math.ceil(shadow * 3 * scale)]
  canvas.width = w + pad * 2
  canvas.height = h + pad * 2
  const g = canvas.getContext('2d')
  if (!g) return p.bitmap.close()
  g.drawImage(p.bitmap, pad, pad)
  if (light) {
    g.globalCompositeOperation = 'multiply'
    g.setTransform(scale, 0, 0, scale, pad - p.x, pad - p.y)
    light(g)
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.globalCompositeOperation = 'destination-in'
    g.drawImage(p.bitmap, pad, pad)
  }
  if (shadow) {
    g.globalCompositeOperation = 'destination-over'
    g.shadowColor = 'rgba(70,35,25,.5)'
    g.shadowBlur = shadow * 2 * scale
    g.shadowOffsetX = shadow * 0.35 * scale
    g.shadowOffsetY = shadow * 0.7 * scale
    g.drawImage(p.bitmap, pad, pad)
  }
  p.bitmap.close()
  for (const [k, v] of [['width', canvas.width], ['height', canvas.height], ['left', p.x - pad], ['top', p.y - pad]] as const) canvas.style[k] = `${v / scale}px`
}
interface Finish {
  light?: (g: CanvasRenderingContext2D) => void
  /** Its blur, in CSS px. */
  shadow?: number
}

/** Paints a layer again when `key` changes; what is there stays until the new one comes. */
function useLayer(key: string, job: () => Job | null, scale: number, finish: Finish, onSettled?: () => void) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [there, setThere] = useState(false)
  const now = useRef({ finish, onSettled })
  now.current = { finish, onSettled }
  useEffect(() => {
    const what = job()
    if (!what) return
    const painter = borrowPainter()
    let gone = false
    // a window that is being dragged wider is painted once, at the end
    const wait = setTimeout(
      () => {
        painter
          .paint(what)
          .then((p) => {
            if (gone || !canvas.current) return p.bitmap.close()
            show(canvas.current, p, scale, now.current.finish)
            setThere(true)
            now.current.onSettled?.()
          })
          .catch(() => {
            // offline: the flat squares stay, and the next visit tries again
            if (!gone) now.current.onSettled?.()
          })
      },
      there ? 200 : 0,
    )
    return () => {
      gone = true
      clearTimeout(wait)
      painter.close()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return [canvas, there] as const
}

const pct = (b: Box, l: { w: number; h: number }) => ({ left: `${(b.x / l.w) * 100}%`, top: `${(b.y / l.h) * 100}%`, width: `${(b.w / l.w) * 100}%`, height: `${(b.h / l.h) * 100}%` })
const keyOf = (squares: readonly Square[]) => squares.map((s) => lookOf(s).key).join(',')

/**
 * The blanket as its own layer. `k` = CSS px per px of the room's picture; 0 until that is known. `flat`: only
 * the plain squares, for a small picture of a past corner. `onSettled`: its yarn is there, or won't come.
 */
export function BedBlanket({ bed, layout, k, evening = false, flat = false, onSettled }: { bed: OnTheBed; layout: Layout; k: number; evening?: boolean; flat?: boolean; onSettled?: () => void }) {
  const { rows, squares, rolled } = useMemo(() => {
    if (bed.year !== null) return bedRows<Square>(bed.squares)
    const plain = plainSquares()
    return { rows: plain.length / DEEP, squares: plain, rolled: false }
  }, [bed])
  const dpr = deviceScale()
  const look = useMemo(() => keyOf(squares), [squares])
  const shape = useMemo(() => drapeOn(layout, rows, k, rolled), [layout, rows, k, rolled])
  const key = `${look}|${layout.id}|${k.toFixed(3)}|${rolled}|${evening}`
  const [canvas, there] = useLayer(key, () => (k && !flat ? { do: 'bed', squares, ...shape, scale: dpr } : null), dpr, { shadow: 5 * Math.max(0.3, k * 2), ...(evening && { light: (g) => lampOver(g, layout, k) }) }, onSettled)
  // the flat squares are drawn in the picture's px, so they need no measuring
  const plainMesh = useMemo(() => drapeMesh(drapeOn(layout, rows, 1, rolled).drape, rows, DEEP - HANGING, HANGING, RIM, 1), [layout, rows, rolled])
  const mesh = useMemo(() => drapeMesh(shape.drape, rows, DEEP - HANGING, HANGING, RIM, 1), [shape, rows])
  const at = onBed(squares, rows)
  const sleeps = useMemo(() => {
    const out: { s: Square; col: number; row: number }[] = []
    for (let row = DEEP - 1; row >= 0; row--)
      for (let col = 0; col < rows; col++) {
        const s = at(col, row)
        if (s?.sleepRead) out.push({ s, col, row })
      }
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [squares, rows])
  const each = sleeps.length ? Math.max(1, Math.floor(MOST_TWINKLING / sleeps.length)) : 0
  return (
    <div className={`nook-bed-blanket ${layout.id}${there ? ' there' : ''}`} aria-hidden="true">
      <svg className="nook-room-layer yarn-flat" viewBox={`0 0 ${layout.w} ${layout.h}`}>
        <FlatBlanket at={at} rows={rows} mesh={plainMesh} plain={bed.year === null} light={evening ? EVENING[layout.id] : undefined} />
      </svg>
      {!flat && <canvas ref={canvas} className="yarn-canvas" />}
      {!flat && k > 0 && sleeps.map(({ s, col, row }, i) => (
        <Sparkles
          key={`${s.id}${col}${row}`}
          square={s}
          many={5}
          twinkle={i < MOST_TWINKLING ? Math.min(5, each) : 0}
          className={row < DEEP - HANGING ? 'lying' : ''}
          place={(x, y) => {
            const p = onDrape(mesh, rows, DEEP, RIM, col + x, row + y)
            return { x: `${p.x.toFixed(1)}px`, y: `${p.y.toFixed(1)}px`, size: (shape.drape.fold[1][0] - shape.drape.fold[0][0]) / rows }
          }}
        />
      ))}
    </div>
  )
}

/** The lamp's light over the blanket: warmer towards the lamp, and darker on the part that hangs. */
function lampOver(g: CanvasRenderingContext2D, l: Layout, k: number) {
  const { along, hanging } = EVENING[l.id]
  const { drape } = drapeOn(l, 12, k)
  const [[x0, y0], [x1, y1]] = drape.fold
  const [w, h] = [l.w * k, l.h * k]
  const over = g.createLinearGradient(x0, 0, x1, 0)
  along.forEach((c, i) => over.addColorStop(i / 2, css(c)))
  g.fillStyle = over
  g.fillRect(0, 0, w, h)
  // along the edge of the mattress, which isn't level
  g.transform(1, (y1 - y0) / (x1 - x0), 0, 1, 0, y0 - (x0 * (y1 - y0)) / (x1 - x0))
  const down = g.createLinearGradient(0, 0, 0, drape.radius * 1.6)
  down.addColorStop(0, '#fff')
  down.addColorStop(1, css([hanging, hanging, hanging]))
  g.fillStyle = down
  g.fillRect(0, 0, w, h)
}

/** The blanket before its yarn is there: every ring as a plain square that hangs the same way. */
function FlatBlanket({ at, rows, mesh, plain, light }: { at: ReturnType<typeof onBed>; rows: number; mesh: ReturnType<typeof drapeMesh>; plain: boolean; light?: { along: Lit; hanging: number } }) {
  const quads = useMemo(() => {
    const byFill = new Map<string, string>()
    const box = (hex: string, x0: number, y0: number, x1: number, y1: number, hangs: boolean) => {
      const fill = light ? dimmed(hex, light.along[1].map((v) => v * (hangs ? light.hanging : 1))) : hex
      const p = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([u, v]) => onDrape(mesh, rows, DEEP, RIM, u, v))
      byFill.set(fill, `${byFill.get(fill) ?? ''}M${p.map((q) => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join('L')}Z`)
    }
    const layers: Map<string, string>[] = []
    for (let ring = 4; ring >= 0; ring--) {
      for (let c = 0; c < rows; c++)
        for (let r = 0; r < DEEP; r++) {
          const s = at(c, r)
          if (!s) continue
          if (ring === 4) box(CREAM, c - RIM, r - RIM, c + 1 + RIM, r + 1 + RIM, r >= DEEP - HANGING)
          else if (!plain) box(lookOf(s).colours.rings[ring], c + 0.5 - RINGS[ring], r + 0.5 - RINGS[ring], c + 0.5 + RINGS[ring], r + 0.5 + RINGS[ring], r >= DEEP - HANGING)
        }
      layers.push(new Map(byFill))
      byFill.clear()
    }
    return layers.flatMap((l, i) => [...l].map(([fill, d]) => <path key={`${i}${fill}`} d={d} fill={fill} />))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mesh, rows, plain, light])
  return <>{quads}</>
}

interface BasketProps {
  hook: OnTheHook[]
  waiting: Square[]
  layout: Layout
  /** CSS px per px of the room's picture. */
  k: number
}

/** The basket with its wool and the hook, on its own soft shadow. */
export function WoolBasket({ hook, waiting, layout, k, evening = false, onSettled }: BasketProps & { evening?: boolean; onSettled?: () => void }) {
  const dpr = deviceScale()
  const box = basketBox(layout)
  const body = basketBody(layout)
  const px = Math.round(box.w * k * dpr)
  const key = `${px}|${evening}|${hook.map((b) => `${b.id}${b.color}${b.accent}${b.parts}`).join()}|${keyOf(waiting)}`
  const light = (g: CanvasRenderingContext2D) => {
    g.fillStyle = css(EVENING_BASKET)
    g.fillRect(0, 0, box.w * k + 2, box.h * k + 2)
  }
  const [canvas, there] = useLayer(
    key,
    () => (px ? { do: 'basket', books: hook.map(({ id, color, accent, parts }) => ({ id, color, accent, parts })), waiting: waiting.slice(-4), width: px } : null),
    dpr,
    evening ? { light } : {},
    onSettled,
  )
  const lit = (hex: string) => (evening ? dimmed(hex, EVENING_BASKET) : hex)
  const more = hook.length - 3
  return (
    <>
      <div className="nook-room-under" style={pct({ x: body.x + body.w * 0.02, y: body.y + body.h * 0.72, w: body.w * 1.06, h: body.h * 0.4 }, layout)} aria-hidden="true" />
      <div className={`nook-basket-picture${there ? ' there' : ''}`} style={pct(box, layout)} aria-hidden="true">
        <svg className="nook-room-layer yarn-flat" viewBox="0 0 760 640">
          <path d="M120 300Q140 560 250 600H510Q620 560 640 300Z" fill={lit('#efe4cd')} />
          <ellipse cx={380} cy={300} rx={262} ry={120} fill={lit('#d5bf97')} stroke={lit('#efb9c5')} strokeWidth={18} />
        </svg>
        <canvas ref={canvas} className="yarn-canvas" />
      </div>
      {more > 0 && (
        <span className="nook-basket-more" style={{ left: `${((body.x + body.w * 0.93) / layout.w) * 100}%`, top: `${((body.y + body.h * 0.42) / layout.h) * 100}%` }} aria-hidden="true">
          +{more}
        </span>
      )}
    </>
  )
}

/** The basket and the squares on its edge as buttons. */
export function BasketButtons({ hook, waiting, layout, k, disabled, onBasket, onBook }: BasketProps & { disabled?: boolean; onBasket?: () => void; onBook?: (id: string) => void }) {
  const edge = edgeBoxes(layout, Math.min(3, hook.length), 44 / k)
  return (
    <>
      <button type="button" className="nook-tap nook-basket-tap" style={pct(basketBody(layout), layout)} onClick={onBasket} disabled={disabled} aria-label={basketName(hook.length, waiting.length)} />
      {hook.slice(0, 3).map((b, i) => (
        <button key={b.id} type="button" className="nook-tap nook-edge-tap" style={pct(edge[i], layout)} onClick={() => onBook?.(b.id)} disabled={disabled} aria-label={`${b.book.title}, ${readShort(b.book)}`} />
      ))}
    </>
  )
}
