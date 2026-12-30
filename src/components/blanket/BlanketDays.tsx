import { useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { AIR, dayGrid, moveTo } from '#/lib/blanket/grid'
import type { Square } from '#/lib/blanket/paintBook'
import { borrowPainter } from '#/lib/blanket/painter'
import { BlanketTiles } from '#/lib/blanket/tiles'
import type { Book } from '#/lib/library'
import { AMOUNT_COLOURS, coverColours, dayDetails, dayLabel, monthLabel, monthsOf, patchColour, patchName, readDaysLook, readingPatches, writeDaysLook } from '#/lib/nookQuilt'
import type { DayPatch, DaysLook } from '#/lib/nookQuilt'
import { ROUND } from '../Dialog'
import { FlatCanvas, Shadow, useAlike } from './Flat'
import { deviceScale } from './yarn'

/** The days she read, one month at a time (T-0293, §8 of docs/task-notes/T-0293.md): a crocheted patch per day with reading. */

const EDGE = AIR / 2

/** The colouring, remembered on this device. */
const listeners = new Set<() => void>()
const subscribe = (fn: () => void) => {
  listeners.add(fn)
  return () => void listeners.delete(fn)
}
function useDaysLook(): [DaysLook, (l: DaysLook) => void] {
  const look = useSyncExternalStore(subscribe, () => readDaysLook(), () => 'amount' as DaysLook)
  const set = (l: DaysLook) => {
    writeDaysLook(l)
    for (const fn of listeners) fn()
  }
  return [look, set]
}
const LOOKS: [DaysLook, string][] = [
  ['amount', 'How much I read'],
  ['covers', 'Cover colours'],
]

export function BlanketDays({ books, year, kept, onFail }: { books: Book[]; year: number; kept?: ReadonlySet<string>; onFail: () => void }) {
  const days = useMemo(() => readingPatches(books, year, kept), [books, year, kept])
  const months = useMemo(() => monthsOf(days), [days])
  const [look, setLook] = useDaysLook()
  const covers = useMemo(() => (look === 'covers' ? coverColours(books, year) : undefined), [books, year, look])
  const [chosen, setPicked] = useState('')
  // the last day with reading, also when the day she chose is gone
  const picked = days.some((d) => d.day === chosen) ? chosen : days.at(-1)!.day
  const month = picked.slice(0, 7)
  const inMonth = useMemo(() => days.filter((d) => d.day.startsWith(month)), [days, month])
  const at = months.indexOf(month)
  const go = (to: string) => setPicked(days.filter((d) => d.day.startsWith(to)).at(-1)!.day)
  const lines = dayDetails(books, picked, kept)
  return (
    <>
      <div className="blanket-month">
        <button type="button" className={ROUND} aria-label="Month before" disabled={at <= 0} onClick={() => go(months[at - 1])}>
          ‹
        </button>
        <strong>{monthLabel(month)}</strong>
        <button type="button" className={ROUND} aria-label="Month after" disabled={at >= months.length - 1} onClick={() => go(months[at + 1])}>
          ›
        </button>
      </div>
      <div className="segmented blanket-looks" role="group" aria-label="How the days are coloured">
        {LOOKS.map(([l, name]) => (
          <button key={l} type="button" className={look === l ? 'active' : undefined} aria-pressed={look === l} onClick={() => setLook(l)}>
            {name}
          </button>
        ))}
      </div>
      <p className="blanket-count">
        {inMonth.length} {inMonth.length === 1 ? 'day' : 'days'} with reading
      </p>
      <DaysWindow key={month} days={inMonth} covers={covers} picked={picked} nameOf={(day) => patchName(day, dayDetails(books, day, kept))} onPick={setPicked} onFail={onFail} />
      {look === 'amount' && (
        <p className="blanket-count blanket-key">
          Less
          {AMOUNT_COLOURS.map((c) => (
            <span key={c} style={{ background: c }} />
          ))}
          More
        </p>
      )}
      <div className="blanket-day" role="status">
        <strong>{dayLabel(picked)}</strong>
        <ul>
          {lines.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      </div>
    </>
  )
}

/** The month's patches in date order, joined; the window scrolls, it doesn't zoom. */
function DaysWindow({ days, covers, picked, nameOf, onPick, onFail }: { days: DayPatch[]; covers?: ReadonlyMap<string, string>; picked: string; nameOf: (day: string) => string; onPick: (day: string) => void; onFail: () => void }) {
  const scroller = useRef<HTMLDivElement>(null)
  const yarn = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const tiles = useRef<BlanketTiles | null>(null)
  const [room, setRoom] = useState({ w: 0, h: 0 })
  const [painted, setPainted] = useState(false)
  const [focused, setCurrent] = useState(() => days.findIndex((d) => d.day === picked))
  const current = Math.min(focused, days.length - 1)
  const failed = useRef(onFail)
  failed.current = onFail
  useLayoutEffect(() => {
    const el = scroller.current!
    const read = () => setRoom((r) => (r.w === el.clientWidth && r.h === el.clientHeight ? r : { w: el.clientWidth, h: el.clientHeight }))
    read()
    if (typeof ResizeObserver === 'undefined') return
    const o = new ResizeObserver(read)
    o.observe(el)
    return () => o.disconnect()
  }, [])

  const grid = useMemo(() => dayGrid(days.length, room.w || 358), [days.length, room.w])
  const squares = useAlike(useMemo(() => days.map((d): Square => ({ id: d.day, color: patchColour(d, covers), patch: true })), [days, covers]))
  const side = grid.start
  const [w, h] = [grid.cols * side, grid.rows * side]
  const x = Math.max(EDGE, (room.w - w) / 2)
  const y = Math.max(EDGE, (room.h - h) / 2)

  const look = () => {
    const el = scroller.current
    if (el?.clientWidth) tiles.current?.look({ x: el.scrollLeft - x, y: el.scrollTop - y, w: el.clientWidth, h: el.clientHeight })
  }
  const latest = useRef(look)
  latest.current = look
  useLayoutEffect(() => {
    if (!room.w || typeof createImageBitmap === 'undefined') return
    const t = new BlanketTiles(yarn.current!, (c, r) => (c < 0 || c >= grid.cols ? undefined : squares[r * grid.cols + c]), grid.cols, grid.rows, deviceScale(), borrowPainter())
    t.onWhole = () => setPainted(true)
    t.onFail = () => failed.current()
    tiles.current = t
    t.zoom(side)
    latest.current()
    return () => {
      t.close()
      tiles.current = null
      setPainted(false)
    }
  }, [squares, grid, side, room.w])
  useLayoutEffect(() => latest.current(), [room.h])

  const intoView = (i: number) => {
    const el = scroller.current!
    const top = y + Math.floor(i / grid.cols) * side
    if (top - EDGE < el.scrollTop) el.scrollTop = top - EDGE
    else if (top + side + EDGE > el.scrollTop + el.clientHeight) el.scrollTop = top + side + EDGE - el.clientHeight
  }
  // it opens at the day that is picked
  const opened = useRef(false)
  useLayoutEffect(() => {
    if (opened.current || !room.w) return
    opened.current = true
    intoView(current)
  })

  const indexOf = (e: React.SyntheticEvent) => {
    const b = (e.target as Element).closest('button')
    return b ? Number(b.dataset.i) : null
  }
  const onKey = (e: React.KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return
    const to = moveTo(e.key, current, days.length, grid.cols, Math.max(1, Math.floor(room.h / side)))
    if (to === null) return
    e.preventDefault()
    list.current!.querySelectorAll('button')[to].focus({ preventScroll: true })
  }
  return (
    <div className="blanket-window blanket-rose">
      <div ref={scroller} className="blanket-scroll blanket-scroll-days" onScroll={look}>
        <div className="blanket-content" style={{ '--s': `${side}px`, '--x': `${x}px`, '--y': `${y}px`, height: Math.max(room.h, h + 2 * y) } as React.CSSProperties}>
          <div className={`blanket-flat${painted ? ' there' : ''}`} aria-hidden="true">
            <Shadow n={days.length} grid={grid} />
            <FlatCanvas squares={squares} grid={grid} />
            <div ref={yarn} className="blanket-yarn" />
          </div>
          <ul
            ref={list}
            className="blanket-squares blanket-patches"
            aria-label={`Days with reading in ${monthLabel(days[0].day.slice(0, 7))}`}
            style={{ '--cols': grid.cols } as React.CSSProperties}
            onKeyDown={onKey}
            onFocus={(e) => {
              const i = indexOf(e)
              if (i === null) return
              setCurrent(i)
              intoView(i)
            }}
            onClick={(e) => {
              const i = indexOf(e)
              if (i !== null) onPick(days[i].day)
            }}
          >
            {days.map((d, i) => (
              <li key={d.day}>
                <button type="button" data-i={i} tabIndex={i === current ? 0 : -1} aria-pressed={d.day === picked} aria-label={nameOf(d.day)}>
                  {Number(d.day.slice(8))}
                  {d.star && (
                    <svg viewBox="-12 -12 24 24" aria-hidden="true" focusable="false">
                      <path d="M0-10 3-3.6 9.8-3 4.7 1.6 6.2 8.4 0 4.8-6.2 8.4-4.7 1.6-9.8-3-3-3.6Z" />
                    </svg>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
