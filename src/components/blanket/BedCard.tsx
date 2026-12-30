import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { SHEETS } from '#/lib/blanket/blanketArt'
import { basketBody, basketBox, drapeOn, edgeBoxes, layoutOf } from '#/lib/blanket/bedShape'
import type { Box, Layout } from '#/lib/blanket/bedShape'
import { drapeMesh, onDrape } from '#/lib/blanket/drape'
import type { OnTheBed, OnTheHook } from '#/lib/blanket/finishes'
import { DEEP, HANGING, bedRows, onBed, plainSquares } from '#/lib/blanket/paintBed'
import type { Square } from '#/lib/blanket/paintBook'
import { lookOf } from '#/lib/blanket/paintBook'
import type { Job } from '#/lib/blanket/painter'
import { borrowPainter } from '#/lib/blanket/painter'
import { basketName, bedCaption, bedName, readShort } from '#/lib/blanket/words'
import { CREAM } from '#/lib/blanket/yarnColours'
import { AlbumLink } from '../albums/openAlbum'
import { DogFlat } from '../garden/LifeFlat'
import { MOST_TWINKLING, RINGS, Sparkles, deviceScale, putOn } from './yarn'

/**
 * The daybed with her blanket over it, her dog on it and the wool basket in front (T-0293, D-0157, D-0159),
 * in the Reading nook. Bed, blanket, dog, rug and basket are separate layers, so T-0278 can lift them into
 * its room.
 */

const RIM = SHEETS.small.rim / SHEETS.small.side

interface Props {
  bed: OnTheBed
  /** This year in the nook, or the year of a past corner. */
  year: number
  past?: boolean
  /** The books in the basket; a past corner has none. */
  hook?: OnTheHook[]
  /** Her dog, when she lies on the blanket. */
  dog?: { name: string; colours: readonly string[] } | null
  onOpen: () => void
  onBasket?: () => void
  onBook?: (id: string) => void
}

/** The width of the card's inside; phones first, so nothing jumps on them. */
function useWidth() {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const read = () => setWidth(el.clientWidth)
    read()
    if (typeof ResizeObserver === 'undefined') return
    const o = new ResizeObserver(read)
    o.observe(el)
    return () => o.disconnect()
  }, [])
  return [ref, width] as const
}

/** Paints a layer again when `key` changes; what is there stays until the new one comes. */
function useLayer(key: string, job: () => Job | null, scale: number) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [there, setThere] = useState(false)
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
            putOn(canvas.current, p, scale)
            setThere(true)
          })
          .catch(() => {
            // offline: the flat squares stay, and the next visit tries again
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

export function BedCard({ bed, year, past = false, hook = [], dog, onOpen, onBasket, onBook }: Props) {
  const [ref, width] = useWidth()
  const layout = layoutOf(width || 340)
  const h = past ? layout.past : layout.h
  const k = (width || layout.w) / layout.w
  const caption = bedCaption(bed, year, past)
  return (
    <section className="nook-daybed" aria-label={past ? 'Daybed' : 'Daybed and wool basket'}>
      <div ref={ref} className="nook-bed-stage" style={{ aspectRatio: `${layout.w} / ${h}` }}>
        <BedDrawing layout={layout} h={h} rug={!past} />
        <BedBlanket bed={bed} layout={layout} k={width ? k : 0} />
        {dog && <DogOnBed layout={layout} h={h} colours={dog.colours} />}
        <button type="button" className="nook-bed-tap" style={{ ...pct({ x: 24 * layout.bed, y: 20 * layout.bed, w: 672 * layout.bed, h: 352 * layout.bed }, { w: layout.w, h }) }} onClick={onOpen} aria-label={bedName(bed, dog?.name)} />
        {!past && <WoolBasket hook={hook} waiting={bed.waiting} layout={layout} k={k} ready={!!width} onBasket={onBasket} onBook={onBook} />}
      </div>
      <p className="nook-bed-caption">{caption.line}</p>
      {caption.small && <p className="nook-bed-small">{caption.small}</p>}
      <AlbumLink id="blankets" label="Blankets" />
    </section>
  )
}

/** The bed itself, from the front. Simple on purpose: the room of T-0278 brings its own. */
function BedDrawing({ layout: l, h, rug }: { layout: Layout; h: number; rug: boolean }) {
  return (
    <svg className="nook-bed-layer" viewBox={`0 0 ${l.w} ${h}`} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="nook-bed-wood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e6b87c" />
          <stop offset="0.25" stopColor="#d9a566" />
          <stop offset="1" stopColor="#c98f50" />
        </linearGradient>
        <linearGradient id="nook-bed-arm" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#c68b4b" />
          <stop offset="0.4" stopColor="#e2b276" />
          <stop offset="1" stopColor="#bd8344" />
        </linearGradient>
        <linearGradient id="nook-bed-top" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#dfd6c6" />
          <stop offset="0.35" stopColor="#f1ebe0" />
          <stop offset="1" stopColor="#f8f4ec" />
        </linearGradient>
        <linearGradient id="nook-bed-front" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f8f4ec" />
          <stop offset="0.3" stopColor="#eee6d9" />
          <stop offset="1" stopColor="#d5c9b6" />
        </linearGradient>
        <radialGradient id="nook-bed-shade">
          <stop offset="0" stopColor="#5a3420" stopOpacity="0.42" />
          <stop offset="0.6" stopColor="#5a3420" stopOpacity="0.22" />
          <stop offset="1" stopColor="#5a3420" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g transform={`scale(${l.bed})`}>
        <ellipse cx={360} cy={368} rx={345} ry={14} fill="url(#nook-bed-shade)" />
        {[58, 640].map((x) => (
          <path key={x} d={`M${x} 332h22l-3 36q-8 6 -16 0Z`} fill="#b9803f" />
        ))}
        {/* the back board, with its top rail */}
        <rect x={40} y={20} width={640} height={150} rx={14} fill="url(#nook-bed-wood)" />
        <rect x={40} y={20} width={640} height={17} rx={8.5} fill="#ebc087" />
        <path d="M70 62H650M70 92H650" stroke="#b9803f" strokeOpacity={0.28} strokeWidth={1.5} />
        <rect x={72} y={112} width={576} height={22} fill="#7a4a22" opacity={0.2} />
        {/* the mattress: its top, then its front */}
        <path d="M96 128H624Q636 128 638 140L648 232H72L82 140Q84 128 96 128Z" fill="url(#nook-bed-top)" />
        <path d="M72 226Q360 219 648 226V290H72Z" fill="url(#nook-bed-front)" />
        <path d="M80 279H640" stroke="#b7a78f" strokeOpacity={0.55} strokeWidth={1.5} strokeDasharray="5 4" />
        {/* the front board */}
        <rect x={44} y={286} width={632} height={54} rx={12} fill="url(#nook-bed-wood)" />
        <path d="M60 300H660" stroke="#f3d3a4" strokeOpacity={0.7} strokeWidth={2.5} strokeLinecap="round" />
        <path d="M66 322H654" stroke="#b9803f" strokeOpacity={0.3} strokeWidth={1.5} />
        {/* two pillows */}
        <ellipse cx={142} cy={190} rx={70} ry={11} fill="url(#nook-bed-shade)" />
        <path d="M76 100Q74 82 92 80Q126 72 156 78Q176 80 175 98Q182 128 174 160Q174 178 156 179Q126 186 96 180Q78 178 79 160Q70 128 76 100Z" fill="#f4efe6" stroke="#d9cfbf" strokeWidth={1.5} />
        <path d="M105 120Q104 102 122 101Q156 93 184 100Q202 102 201 120Q207 146 200 172Q200 190 182 190Q154 197 124 191Q107 190 107 172Q100 146 105 120Z" fill="#b9c9b3" stroke="#98ab92" strokeWidth={1.5} />
        <path d="M124 112Q156 104 184 112" stroke="#d3dfce" strokeWidth={5} strokeLinecap="round" fill="none" opacity={0.8} />
        {[24, 648].map((x) => (
          <g key={x}>
            <rect x={x} y={60} width={48} height={270} rx={16} fill="url(#nook-bed-arm)" />
            <rect x={x - 3} y={58} width={54} height={24} rx={12} fill="#ebc087" />
            <path d={`M${x + 4} 86H${x + 44}`} stroke="#8a5a28" strokeOpacity={0.35} strokeWidth={3} strokeLinecap="round" />
          </g>
        ))}
      </g>
      {rug && (
        <g>
          <ellipse cx={l.rug.x} cy={l.rug.y + 3} rx={l.rug.w / 2 + 3} ry={l.rug.h / 2 + 3} fill="#5a3420" opacity={0.18} />
          {['#efe4cd', '#d9737f', '#efe4cd', '#a9bda2', '#efe4cd', '#e5c26b'].map((c, i) => (
            <g key={i}>
              <ellipse cx={l.rug.x} cy={l.rug.y} rx={(l.rug.w / 2) * (1 - i * 0.15)} ry={(l.rug.h / 2) * (1 - i * 0.15)} fill={c} />
              <ellipse cx={l.rug.x} cy={l.rug.y} rx={(l.rug.w / 2) * (0.93 - i * 0.15)} ry={(l.rug.h / 2) * (0.93 - i * 0.15)} fill="none" stroke="#5a3420" strokeOpacity={0.13} strokeWidth={1.2} strokeDasharray="4 2.5" />
            </g>
          ))}
          <ellipse cx={l.basket.x + l.basket.w * 0.03} cy={l.basket.y - l.basket.w * 0.07} rx={l.basket.w * 0.42} ry={l.basket.w * 0.135} fill="url(#nook-bed-shade)" style={{ opacity: 1.6 }} />
        </g>
      )}
    </svg>
  )
}

/** The blanket as its own layer. `k` = CSS px per unit of the layout; 0 until that is known. */
function BedBlanket({ bed, layout, k }: { bed: OnTheBed; layout: Layout; k: number }) {
  const { rows, squares, rolled } = useMemo(() => {
    if (bed.year !== null) return bedRows<Square>(bed.squares)
    const plain = plainSquares()
    return { rows: plain.length / DEEP, squares: plain, rolled: false }
  }, [bed])
  const unit = layout.bed * k
  const dpr = deviceScale()
  const look = useMemo(() => keyOf(squares), [squares])
  const shape = useMemo(() => drapeOn(rows, unit, rolled), [rows, unit, rolled])
  const key = `${look}|${unit.toFixed(3)}|${rolled}`
  const [canvas, there] = useLayer(key, () => (k ? { do: 'bed', squares, ...shape, scale: dpr } : null), dpr)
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
  if (!k) return null
  const each = sleeps.length ? Math.max(1, Math.floor(MOST_TWINKLING / sleeps.length)) : 0
  return (
    <div className={`nook-bed-blanket${there ? ' there' : ''}`} aria-hidden="true">
      <svg className="nook-bed-layer yarn-flat" width="100%" height="100%">
        <FlatBlanket at={at} rows={rows} mesh={mesh} plain={bed.year === null} />
      </svg>
      <canvas ref={canvas} className="yarn-canvas" />
      {sleeps.map(({ s, col, row }, i) => (
        <Sparkles
          key={`${s.id}${col}${row}`}
          square={s}
          many={5}
          twinkle={i < MOST_TWINKLING ? Math.min(5, each) : 0}
          className={row < DEEP - HANGING ? 'lying' : ''}
          place={(x, y) => {
            const p = onDrape(mesh, rows, DEEP, RIM, col + x, row + y)
            return { x: `${p.x.toFixed(1)}px`, y: `${p.y.toFixed(1)}px`, size: 36 * unit }
          }}
        />
      ))}
    </div>
  )
}

/** The blanket before its yarn is there: every ring as a plain square that hangs the same way. */
function FlatBlanket({ at, rows, mesh, plain }: { at: ReturnType<typeof onBed>; rows: number; mesh: ReturnType<typeof drapeMesh>; plain: boolean }) {
  const quads = useMemo(() => {
    const byFill = new Map<string, string>()
    const box = (fill: string, x0: number, y0: number, x1: number, y1: number) => {
      const p = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([u, v]) => onDrape(mesh, rows, DEEP, RIM, u, v))
      byFill.set(fill, `${byFill.get(fill) ?? ''}M${p.map((q) => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join('L')}Z`)
    }
    const layers: Map<string, string>[] = []
    for (let ring = 4; ring >= 0; ring--) {
      for (let c = 0; c < rows; c++)
        for (let r = 0; r < DEEP; r++) {
          const s = at(c, r)
          if (!s) continue
          if (ring === 4) box(CREAM, c - RIM, r - RIM, c + 1 + RIM, r + 1 + RIM)
          else if (!plain) box(lookOf(s).colours.rings[ring], c + 0.5 - RINGS[ring], r + 0.5 - RINGS[ring], c + 0.5 + RINGS[ring], r + 0.5 + RINGS[ring])
        }
      layers.push(new Map(byFill))
      byFill.clear()
    }
    return layers.flatMap((l, i) => [...l].map(([fill, d]) => <path key={`${i}${fill}`} d={d} fill={fill} />))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mesh, rows, plain])
  return <>{quads}</>
}

/** Her dog at the foot, the middle of her belly on the mattress. She takes no taps. */
function DogOnBed({ layout: l, h, colours }: { layout: Layout; h: number; colours: readonly string[] }) {
  return (
    <svg className="nook-bed-layer nook-bed-dog" viewBox={`0 0 ${l.w} ${h}`} aria-hidden="true" focusable="false">
      <g transform={`scale(${l.bed}) translate(546 210) scale(238)`}>
        <ellipse cx={0.05} cy={0.015} rx={0.27} ry={0.05} fill="#3a1c16" opacity={0.32} style={{ filter: 'blur(0.015px)' }} />
        <DogFlat colours={colours} spot={{ x: 0, z: 0, turn: 0 }} sitting={false} onBench={false} roll={false} butterfly={false} />
      </g>
    </svg>
  )
}

function WoolBasket({ hook, waiting, layout, k, ready, onBasket, onBook }: { hook: OnTheHook[]; waiting: Square[]; layout: Layout; k: number; ready: boolean; onBasket?: () => void; onBook?: (id: string) => void }) {
  const dpr = deviceScale()
  const box = basketBox(layout)
  const body = basketBody(layout)
  const px = Math.round(box.w * k * dpr)
  const key = `${px}|${hook.map((b) => `${b.id}${b.color}${b.accent}${b.parts}`).join()}|${keyOf(waiting)}`
  const [canvas, there] = useLayer(key, () => (ready ? { do: 'basket', books: hook.map(({ id, color, accent, parts }) => ({ id, color, accent, parts })), waiting: waiting.slice(-4), width: px } : null), dpr)
  const edge = edgeBoxes(layout, Math.min(3, hook.length), 44 / k)
  const more = hook.length - 3
  return (
    <>
      <div className={`nook-basket-picture${there ? ' there' : ''}`} style={pct(box, layout)} aria-hidden="true">
        <svg className="nook-bed-layer yarn-flat" viewBox="0 0 760 640">
          <path d="M120 300Q140 560 250 600H510Q620 560 640 300Z" fill="#efe4cd" />
          <ellipse cx={380} cy={300} rx={262} ry={120} fill="#d5bf97" stroke="#efb9c5" strokeWidth={18} />
        </svg>
        <canvas ref={canvas} className="yarn-canvas" />
      </div>
      {more > 0 && (
        <span className="nook-basket-more" style={{ left: `${((body.x + body.w * 0.93) / layout.w) * 100}%`, top: `${((body.y + body.h * 0.42) / layout.h) * 100}%` }} aria-hidden="true">
          +{more}
        </span>
      )}
      <button type="button" className="nook-bed-tap nook-basket-tap" style={pct(body, layout)} onClick={onBasket} aria-label={basketName(hook.length, waiting.length)} />
      {hook.slice(0, 3).map((b, i) => (
        <button key={b.id} type="button" className="nook-bed-tap" style={pct(edge[i], layout)} onClick={() => onBook?.(b.id)} aria-label={`${b.book.title}, ${readShort(b.book)}`} />
      ))}
    </>
  )
}
