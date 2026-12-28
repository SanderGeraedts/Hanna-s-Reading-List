import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { Book } from '#/lib/library'
import { QUILT_COLS, QUILT_ROWS, cellOf, coverColours, dayAt, dayDetails, dayLabel, quiltOf, quiltPaths, quiltSummary, readQuiltLook, writeQuiltLook } from '#/lib/nookQuilt'
import type { Quilt, QuiltLook } from '#/lib/nookQuilt'

/** plain fabric, then paler → richer rose felt */
const FILLS = ['#efe3d0', '#f2cbc3', '#e39b93', '#c96a6c', '#9c3f4d']
const STEP = 10

/** The quilt's look, remembered on this device and shared by the daybed and the big quilt (T-0264). */
const lookListeners = new Set<() => void>()
const subscribeLook = (fn: () => void) => {
  lookListeners.add(fn)
  return () => void lookListeners.delete(fn)
}
function useQuiltLook(): [QuiltLook, (l: QuiltLook) => void] {
  const look = useSyncExternalStore(subscribeLook, () => readQuiltLook(), () => 'amount' as QuiltLook)
  const set = (l: QuiltLook) => {
    writeQuiltLook(l)
    for (const fn of lookListeners) fn()
  }
  return [look, set]
}

/** The squares' cover colours in the 'Cover colours' look, else none. */
const useCovers = (books: Book[], year: number, look: QuiltLook) => useMemo(() => (look === 'covers' ? coverColours(books, year) : undefined), [books, year, look])

/** The quilt's squares: six paths under the page's one felt filter. */
function QuiltSquares({ quilt, covers, felt, x = 0, y = 0, selected }: { quilt: Quilt; covers?: ReadonlyMap<string, string>; felt?: string; x?: number; y?: number; selected?: string | null }) {
  const { levels, stars, covers: patches } = useMemo(() => quiltPaths(quilt, STEP, 1, covers), [quilt, covers])
  const sel = selected ? cellOf(selected) : null
  return (
    <g transform={`translate(${x},${y})`}>
      <rect x={-3} y={-3} width={QUILT_COLS * STEP + 5} height={QUILT_ROWS * STEP + 5} rx={3} fill="#d9c2a3" />
      <g filter={felt ? `url(#${felt})` : undefined}>
        {levels.map((d, i) => (d ? <path key={i} d={d} fill={FILLS[i]} /> : null))}
        {patches.map(([fill, d]) => (
          <path key={fill} d={d} fill={fill} />
        ))}
      </g>
      {stars && <path d={stars} fill="#fff6d8" stroke="#b07a2a" strokeWidth={0.6} strokeDasharray="1 0.8" />}
      {sel && <rect x={sel.col * STEP - 1} y={sel.row * STEP - 1} width={STEP + 1} height={STEP + 1} fill="none" stroke="#3b2a1e" strokeWidth={1.4} />}
    </g>
  )
}

/** The daybed with this year's quilt on it; a tap shows the quilt big. */
export function Daybed({ books, year, kept, felt, onOpen }: { books: Book[]; year: number; kept?: ReadonlySet<string>; felt: string; onOpen: () => void }) {
  const quilt = useMemo(() => quiltOf(books, year, kept), [books, year, kept])
  const [look] = useQuiltLook()
  const covers = useCovers(books, year, look)
  return (
    <button type="button" className="nook-daybed" onClick={onOpen} aria-label={`${quiltSummary(quilt)}. Show the quilt big`}>
      <svg viewBox="0 0 400 190" aria-hidden="true" focusable="false">
        {/* the daybed: back, arms, mattress, legs */}
        <rect x={20} y={10} width={360} height={60} rx={14} fill="#8a5a3c" />
        <rect x={8} y={30} width={28} height={130} rx={10} fill="#7a4d31" />
        <rect x={364} y={30} width={28} height={130} rx={10} fill="#7a4d31" />
        <rect x={30} y={40} width={340} height={124} rx={10} fill="#e8d9bf" />
        <rect x={40} y={160} width={10} height={24} fill="#6b4329" />
        <rect x={350} y={160} width={10} height={24} fill="#6b4329" />
        <QuiltSquares quilt={quilt} covers={covers} felt={felt} x={45} y={42} />
      </svg>
      <span>
        🛏️ {quilt.year} quilt · {quilt.read} {quilt.read === 1 ? 'reading day' : 'reading days'}
      </span>
    </button>
  )
}

const MONTH_LETTERS = 'JFMAMJJASOND'
const LOOKS: [QuiltLook, string][] = [
  ['amount', 'How much I read'],
  ['covers', 'Cover colours'],
]

/** The quilt big: tap a square (or step with the arrows) for the date and what she read. */
export function QuiltDialog({ books, year, kept, felt, today, onClose }: { books: Book[]; year: number; kept?: ReadonlySet<string>; felt: string; today: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const quilt = useMemo(() => quiltOf(books, year, kept), [books, year, kept])
  const [look, setLook] = useQuiltLook()
  const covers = useCovers(books, year, look)
  const lastRead = [...quilt.days].reverse().find((d) => d.level > 0 && d.day <= today)?.day
  const [day, setDay] = useState<string>(lastRead ?? (today.startsWith(`${year}-`) ? today : `${year}-01-01`))
  const title = `${useId().replace(/[^a-zA-Z0-9_-]/g, '')}-quilt`
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (typeof d.showModal === 'function') d.showModal()
    else d.setAttribute('open', '')
  }, [])
  const close = () => {
    const d = ref.current
    if (d && typeof d.close === 'function' && d.open) d.close()
    else onClose()
  }
  const index = quilt.days.findIndex((d) => d.day === day)
  const step = (n: number) => setDay(quilt.days[Math.min(quilt.days.length - 1, Math.max(0, index + n))].day)
  const pick = (e: React.MouseEvent<SVGSVGElement>) => {
    const svg = e.currentTarget
    const box = svg.getBoundingClientRect()
    if (!box.width) return
    const scale = VIEW_W / box.width
    const col = Math.floor(((e.clientX - box.left) * scale - PAD_L) / STEP)
    const row = Math.floor(((e.clientY - box.top) * scale - PAD_T) / STEP)
    const d = dayAt(year, col, row)
    if (d) setDay(d)
  }
  const lines = dayDetails(books, day, kept)
  return (
    <dialog ref={ref} className="dialog nook-dialog nook-quilt-dialog" aria-labelledby={title} onClose={onClose} onClick={(e) => e.target === ref.current && close()}>
      <div className="dialog-body">
        <header className="dialog-header">
          <h2 id={title}>🛏️ Your {year} quilt</h2>
          <button type="button" className="icon-btn" onClick={close} aria-label="Close">
            ×
          </button>
        </header>
        <p className="nook-more">{quiltSummary(quilt)}</p>
        <div className="segmented nook-quilt-looks" role="group" aria-label="How the quilt is coloured">
          {LOOKS.map(([l, name]) => (
            <button key={l} type="button" className={look === l ? 'active' : undefined} aria-pressed={look === l} onClick={() => setLook(l)}>
              {name}
            </button>
          ))}
        </div>
        <svg className="nook-quilt-big" viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} role="img" aria-label={quiltSummary(quilt)} onClick={pick}>
          {Array.from(MONTH_LETTERS, (m, i) => (
            <text key={i} x={PAD_L / 2 - 1} y={PAD_T + i * STEP + 8} fontSize={9} fontWeight={700} textAnchor="middle" fill="currentColor">
              {m}
            </text>
          ))}
          <QuiltSquares quilt={quilt} covers={covers} felt={felt} x={PAD_L} y={PAD_T} selected={day} />
        </svg>
        <div className="nook-quilt-day" aria-live="polite">
          <div className="nook-quilt-nav">
            <button type="button" className="btn" onClick={() => step(-1)} disabled={index <= 0} aria-label="Day before">
              ‹
            </button>
            <strong>{dayLabel(day)}</strong>
            <button type="button" className="btn" onClick={() => step(1)} disabled={index >= quilt.days.length - 1} aria-label="Day after">
              ›
            </button>
          </div>
          {lines.length ? (
            <ul>
              {lines.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          ) : (
            <p className="nook-next">No reading this day</p>
          )}
        </div>
      </div>
    </dialog>
  )
}

const PAD_L = 14
const PAD_T = 4
const VIEW_W = PAD_L + QUILT_COLS * STEP + 4
const VIEW_H = PAD_T + QUILT_ROWS * STEP + 4
