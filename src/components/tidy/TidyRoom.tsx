import { useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react'
import {
  ROOM_H,
  ROOM_W,
  fits,
  freeSlot,
  hintFor,
  isVisible,
  itemCount,
  jobsLeft,
  nearestSlot,
  outlinesOn,
  placesIn,
  putIn,
  readProgress,
  roomDone,
  roomItems,
  rowSorted,
  setOutlines,
  slotAt,
  writeProgress,
  zoneAtPoint,
  zoneRect,
} from '#/lib/tidy'
import type { Hideaway, Hint, Item, Job, Placed, Room, Tidy, Zone } from '#/lib/tidy'
import { Critter, RESIDENT_Y, RoomBackdrop, ThingOutline, ThingShape } from './TidyArt'
import { HideawayArt, JobArt, jobHit } from './TidyExtras'
import { TidyCounters, TidyOutlinesSwitch } from './TidyCounters'
import { playChime, playPop } from './tidySound'

interface Props {
  room: Room
  tidy: Tidy | undefined
  /** 0: no sound (her sounds are off) */
  volume: number
  onTidied: (roomId: string) => void
  onBack: () => void
}

interface Drag {
  id: string
  pointerId: number
  /** the grab point's offset from the thing's centre */
  ox: number
  oy: number
  /** where the drag started */
  sx: number
  sy: number
  x: number
  y: number
  moved: boolean
}

interface Start {
  p: number
  n: number
  placed: Placed
  open: string[]
  clean: string[]
}

/** The playthrough to start: halfway progress on this device when there is some, else a fresh one. */
function startOf(room: Room, tidy: Tidy | undefined, fresh = false): Start {
  const progress = readProgress()
  const saved = progress.rooms[room.id]
  if (saved && !fresh) return { p: saved.p, n: saved.n, placed: saved.placed, open: saved.open, clean: saved.clean }
  return { p: progress.plays[room.id] ?? 0, n: itemCount(room, tidy), placed: {}, open: [], clean: [] }
}

const capital = (s: string) => `${s[0].toUpperCase()}${s.slice(1)}`
const DONE_SAID: Record<Job['kind'], string> = { dust: 'Sparkling clean!', fold: 'Neatly folded.', water: 'The plant perks up.' }

/**
 * One room to tidy (Hanna, 5 December 2026; version 2 the same day): drag each thing to its place
 * (or into the right box), or tap a thing and then its place; Enter on a thing and then on a place
 * works too. Rows must be sorted by colour or size (drag, tap or ←/→ to move a thing in a row),
 * hideaways open with a tap, and cleaning jobs are a tap each. A wrong drop slides back. No timer,
 * no score. When all is done the lights go on and the resident moves in and waves.
 */
export function TidyRoom({ room, tidy, volume, onTidied, onBack }: Props) {
  const [start, setStart] = useState(() => startOf(room, tidy))
  const items = useMemo(() => roomItems(room, start.n, start.p), [room, start])
  const zoneOf = (id: string) => room.zones.find((z) => z.id === id)
  const [placed, setPlaced] = useState<Placed>(() => {
    // only places that still fit these things
    const ok: Placed = {}
    for (const it of items) {
      const at = start.placed[it.id]
      const z = at && zoneOf(at.z)
      if (at && z && fits(room, it, z) && at.s < placesIn(z, items)) ok[it.id] = at
    }
    return ok
  })
  const [open, setOpen] = useState<string[]>(() => start.open.filter((id) => room.hideaways.some((h) => h.id === id)))
  const [clean, setClean] = useState<string[]>(() => start.clean.filter((id) => room.jobs.some((j) => j.id === id)))
  const [lines, setLines] = useState(() => outlinesOn(room.id))
  const [drag, setDrag] = useState<Drag | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [hint, setHint] = useState<Hint | null>(null)
  const [said, setSaid] = useState('')
  const [done, setDone] = useState(() => roomDone(room, items, placed, clean))
  const svgRef = useRef<SVGSVGElement>(null)
  const justDragged = useRef(false)
  const itemRefs = useRef(new Map<string, SVGGElement>())
  const zoneRefs = useRef(new Map<string, SVGGElement>())

  // halfway progress, on this device only
  useEffect(() => {
    if (done || (Object.keys(placed).length === 0 && open.length === 0 && clean.length === 0)) return
    const progress = readProgress()
    progress.rooms[room.id] = { p: start.p, n: start.n, placed, open, clean }
    writeProgress(progress)
  }, [placed, open, clean, done, room.id, start])

  const left = items.filter((it) => !placed[it.id])
  const byId = (id: string | null) => items.find((it) => it.id === id)

  const finish = () => {
    setDone(true)
    setHint(null)
    setSaid(`All tidy! ${room.resident.name} has moved in.`)
    playChime(volume)
    const progress = readProgress()
    delete progress.rooms[room.id]
    progress.plays[room.id] = start.p + 1
    writeProgress(progress)
    onTidied(room.id)
  }

  /** Try to put a thing in a zone (at a place in a row): it snaps home, or slides back. */
  const put = (item: Item, zone: Zone | undefined, near?: number, viaKeys = false): boolean => {
    const next = zone ? putIn(room, item, zone, items, placed, near) : null
    if (!zone || !next) {
      if (!zone) setSaid('')
      else if (!fits(room, item, zone)) setSaid(`The ${item.label} goes somewhere else.`)
      else if (!placed[item.id]) setSaid(`There's no room left on ${zone.label}.`)
      return false
    }
    const wasSorted = zone.style === 'row' && !!rowSorted(zone, items, placed)
    setPlaced(next)
    setSelected(null)
    setHint(null)
    playPop(volume)
    if (roomDone(room, items, next, clean)) {
      finish()
      return true
    }
    const sorted = zone.style === 'row' ? rowSorted(zone, items, next) : null
    const rest = items.filter((it) => !next[it.id]).length
    if (sorted && !wasSorted) setSaid(`✨ ${capital(zone.label)} is sorted by ${sorted}!`)
    else if (placed[item.id]) setSaid(`The ${item.label} moved along ${zone.label}.`)
    else setSaid(`The ${item.label} is home. ${rest} to go.`)
    // keyboard: on to the next thing
    if (viaKeys && !placed[item.id]) {
      const nextItem = items.find((it) => !next[it.id] && isVisible(it, open))
      if (nextItem) requestAnimationFrame(() => itemRefs.current.get(nextItem.id)?.focus())
    }
    return true
  }

  const toSvg = (e: { clientX: number; clientY: number }) => {
    const svg = svgRef.current
    const m = svg?.getScreenCTM?.()
    if (!svg || !m || typeof svg.createSVGPoint !== 'function') return null
    const pt = svg.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    if (typeof pt.matrixTransform !== 'function') return null
    const p = pt.matrixTransform(m.inverse())
    return { x: p.x, y: p.y }
  }

  /** Where a thing is drawn now: its place, or where it lies. */
  const posOf = (it: Item) => {
    const at = placed[it.id]
    const z = at && zoneOf(at.z)
    return at && z ? slotAt(z, at.s) : { x: it.x, y: it.y }
  }
  const inRow = (it: Item) => {
    const at = placed[it.id]
    return !!at && zoneOf(at.z)?.style === 'row'
  }
  const movable = (it: Item) => !done && (!placed[it.id] || inRow(it))

  const onItemDown = (item: Item, e: ReactPointerEvent<SVGGElement>) => {
    if (!movable(item)) return
    const p = toSvg(e)
    if (!p) return
    const at = posOf(item)
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setDrag({ id: item.id, pointerId: e.pointerId, ox: p.x - at.x, oy: p.y - at.y, sx: at.x, sy: at.y, x: at.x, y: at.y, moved: false })
  }
  const onItemMove = (e: ReactPointerEvent<SVGGElement>) => {
    if (!drag || e.pointerId !== drag.pointerId) return
    const p = toSvg(e)
    if (!p) return
    const x = Math.max(8, Math.min(ROOM_W - 8, p.x - drag.ox))
    const y = Math.max(8, Math.min(ROOM_H - 8, p.y - drag.oy))
    setDrag({ ...drag, x, y, moved: drag.moved || Math.hypot(x - drag.sx, y - drag.sy) > 4 })
  }
  const onItemUp = (item: Item, e: ReactPointerEvent<SVGGElement>) => {
    if (!drag || e.pointerId !== drag.pointerId) return
    const d = drag
    setDrag(null)
    if (!d.moved) return // a tap: the click selects it
    justDragged.current = true
    setSelected(null)
    const zone = zoneAtPoint(room, d.x, d.y)
    put(item, zone, zone?.style === 'row' ? nearestSlot(zone, items, d.x, d.y) : undefined)
  }

  const select = (item: Item) => {
    if (!movable(item)) return
    const on = selected === item.id ? null : item.id
    setSelected(on)
    setSaid(on ? (inRow(item) ? `${capital(item.label)} picked up. Choose another place in the row.` : `${capital(item.label)} picked up. Now choose its place.`) : '')
  }
  /** A thing in a row, tapped while holding something: it goes to this thing's place (a swap, or the other moves aside). */
  const ontoRowThing = (target: Item, viaKeys = false): boolean => {
    const holding = byId(selected)
    const at = placed[target.id]
    if (!holding || holding.id === target.id || !at) return false
    put(holding, zoneOf(at.z), at.s, viaKeys)
    if (viaKeys) requestAnimationFrame(() => itemRefs.current.get(holding.id)?.focus())
    return true
  }
  const onItemClick = (item: Item) => {
    if (justDragged.current) {
      justDragged.current = false
      return
    }
    if (inRow(item) && ontoRowThing(item)) return
    select(item)
  }
  const onItemKey = (item: Item, e: KeyboardEvent<SVGGElement>) => {
    const at = placed[item.id]
    if (at && inRow(item) && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault()
      put(item, zoneOf(at.z), at.s + (e.key === 'ArrowLeft' ? -1 : 1))
      requestAnimationFrame(() => itemRefs.current.get(item.id)?.focus())
      return
    }
    if (e.key !== 'Enter' && e.key !== ' ') return
    e.preventDefault()
    if (inRow(item) && ontoRowThing(item, true)) return
    select(item)
    if (selected !== item.id && !at) {
      // on to the places
      const first = room.zones[0]
      requestAnimationFrame(() => zoneRefs.current.get(first.id)?.focus())
    }
  }
  const onZone = (zone: Zone, e?: ReactMouseEvent, viaKeys = false) => {
    const item = byId(selected)
    if (!item) {
      setSaid('Pick something up first.')
      return
    }
    const p = e ? toSvg(e) : null
    const near = zone.style === 'row' && p ? nearestSlot(zone, items, p.x, p.y) : undefined
    if (!put(item, zone, near, viaKeys)) {
      setSelected(null)
      if (viaKeys) requestAnimationFrame(() => itemRefs.current.get(item.id)?.focus())
    }
  }

  const openHideaway = (h: Hideaway) => {
    if (done || open.includes(h.id)) return
    setOpen([...open, h.id])
    if (hint?.kind === 'hideaway') setHint(null)
    const found = items.filter((it) => it.hide === h.id && !placed[it.id]).length
    playPop(volume)
    setSaid(found ? `You found ${found === 1 ? 'something' : `${found} things`} in ${h.label}!` : `Nothing in ${h.label}.`)
  }

  const doJob = (job: Job) => {
    if (done || clean.includes(job.id)) return
    const next = [...clean, job.id]
    setClean(next)
    if (hint?.kind === 'job') setHint(null)
    playPop(volume)
    if (roomDone(room, items, placed, next)) finish()
    else setSaid(DONE_SAID[job.kind])
  }

  const showHint = () => {
    const h = hintFor(room, items, placed, open, clean)
    if (!h) return
    setHint(h)
    if (h.kind === 'item') setSaid(`Try the ${h.item.label}: it goes on ${h.zone.label}.`)
    else if (h.kind === 'hideaway') setSaid(`Something is hidden: try ${h.hideaway.label}.`)
    else if (h.kind === 'job') setSaid(`${h.job.label}.`)
    else setSaid(`${capital(h.zone.label)} isn't in order yet: sort it by colour (like a rainbow) or by size.`)
  }

  const switchLines = (on: boolean) => {
    setLines(on)
    setOutlines(room.id, on)
  }

  const again = () => {
    const s = startOf(room, tidy, true)
    setStart(s)
    setPlaced({})
    setOpen([])
    setClean([])
    setDone(false)
    setHint(null)
    setSelected(null)
    setSaid('')
  }

  const hintItem = hint?.kind === 'item' ? hint.item.id : null
  const hintZone = hint?.kind === 'item' || hint?.kind === 'row' ? hint.zone.id : null
  const filledIn = (z: Zone) => Object.values(placed).filter((p) => p.z === z.id).length
  const hiddenNow = items.filter((it) => !isVisible(it, open) && !placed[it.id]).length
  const rowsLeft = room.zones.filter((z) => z.style === 'row' && placesIn(z, items) > 0 && !rowSorted(z, items, placed)).length

  return (
    <div className="tidy-play">
      <div className="tidy-play-head">
        <button type="button" className="btn small" onClick={onBack}>
          ← All rooms
        </button>
        <h2>
          <span aria-hidden>{room.icon}</span> {room.name}
        </h2>
        {!done && <TidyOutlinesSwitch on={lines} onChange={switchLines} />}
        {!done && (
          <button type="button" className="btn small" onClick={showHint}>
            💡 Hint
          </button>
        )}
      </div>
      <p className="muted small-text tidy-play-line">{done ? 'All tidy.' : `${left.length} of ${items.length} things still to put away.`}</p>
      {!done && <TidyCounters hidden={hiddenNow} jobs={jobsLeft(room, clean).length} rows={rowsLeft} />}
      <svg
        ref={svgRef}
        className={`tidy-room${done ? ' tidy-done' : ''}${selected ? ' tidy-holding' : ''}`}
        viewBox={`0 0 ${ROOM_W} ${ROOM_H}`}
        role="group"
        aria-label={`${room.name}: ${done ? 'all tidy' : `${left.length} things to put away`}`}
      >
        <RoomBackdrop room={room} uid={room.id} />
        {/* the hideaways: tap to open */}
        {room.hideaways.map((h) => {
          const isOpen = open.includes(h.id)
          return (
            <g
              key={h.id}
              className={`tidy-hide-button${hint?.kind === 'hideaway' && hint.hideaway.id === h.id ? ' tidy-hint' : ''}`}
              {...(isOpen || done
                ? { 'aria-hidden': true }
                : {
                    role: 'button',
                    tabIndex: 0,
                    'aria-label': `Look in ${h.label}`,
                    onClick: () => openHideaway(h),
                    onKeyDown: (e: KeyboardEvent<SVGGElement>) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        openHideaway(h)
                      }
                    },
                  })}
            >
              <HideawayArt h={h} open={isOpen} />
            </g>
          )
        })}
        {/* the cleaning jobs: a tap each */}
        {room.jobs.map((j) => {
          const isDone = clean.includes(j.id)
          const r = jobHit(j)
          return (
            <g
              key={j.id}
              className={`tidy-job-button${hint?.kind === 'job' && hint.job.id === j.id ? ' tidy-hint' : ''}`}
              {...(isDone || done
                ? { 'aria-hidden': true }
                : {
                    role: 'button',
                    tabIndex: 0,
                    'aria-label': j.label,
                    onClick: () => doJob(j),
                    onKeyDown: (e: KeyboardEvent<SVGGElement>) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        doJob(j)
                      }
                    },
                  })}
            >
              <rect className="tidy-job-hit" x={r.x} y={r.y} width={r.w} height={r.h} rx={8} />
              <JobArt job={j} done={isDone || done} />
            </g>
          )
        })}
        {/* each zone: its outlines (when switched on, or for the hint) and the place to drop or tap */}
        {room.zones.map((z) => {
          const r = zoneRect(z)
          const n = placesIn(z, items)
          const filled = filledIn(z)
          const made = items.filter((it) => it.zone === z.id).length
          const sorted = z.style === 'row' ? rowSorted(z, items, placed) : null
          const hintSlot = hintZone === z.id && z.style !== 'box' ? freeSlot(z, items, placed) : -1
          const state = z.style === 'row' && filled === n && n > 0 ? (sorted ? `, sorted by ${sorted}` : ', not in order yet') : ''
          return (
            <g key={z.id}>
              {z.style !== 'box' &&
                Array.from({ length: n }, (_, s) => {
                  if (!lines && s !== hintSlot) return null
                  const at = slotAt(z, s)
                  return <ThingOutline key={s} thing={z.thing} x={at.x} y={at.y} />
                })}
              {sorted && (
                <g className="tidy-sparkle" aria-hidden="true">
                  {[0.15, 0.5, 0.85].map((f, i) => (
                    <path key={f} d={`M${r.x + r.w * f} ${r.y - 2 + (i % 2) * 6} l1.6 4 4 1.6 -4 1.6 -1.6 4 -1.6 -4 -4 -1.6 4 -1.6z`} />
                  ))}
                </g>
              )}
              <g
                ref={(el) => {
                  if (el) zoneRefs.current.set(z.id, el)
                  else zoneRefs.current.delete(z.id)
                }}
                className={`tidy-zone${hintZone === z.id ? ' tidy-hint' : ''}${sorted ? ' tidy-sorted' : ''}`}
                role="button"
                tabIndex={selected && !done ? 0 : -1}
                aria-label={`${capital(z.label)}: ${filled} of ${z.style === 'box' ? made : n} ${z.thingName}s put away${state}`}
                onClick={(e) => onZone(z, e)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onZone(z, undefined, true)
                  }
                }}
              >
                <rect x={r.x - 4} y={r.y - 4} width={r.w + 8} height={r.h + 8} rx={8} />
              </g>
            </g>
          )
        })}
        <rect className="tidy-dim" width={ROOM_W} height={ROOM_H} />
        {/* the things: lying about, being dragged, or home (hidden ones only once found) */}
        {items.map((it) => {
          const at = placed[it.id]
          if (!at && !isVisible(it, open)) return null
          const zone = at ? zoneOf(at.z) : undefined
          const home = at && zone ? slotAt(zone, at.s) : null
          const dragging = drag?.id === it.id
          const x = dragging ? drag.x : home ? home.x : it.x
          const y = dragging ? drag.y : home ? home.y : it.y
          const rot = home || dragging ? 0 : it.rot
          const scale = it.size * (dragging ? 1.15 : home && zone?.style === 'box' ? 0.8 : 1)
          const canMove = movable(it)
          const cls = ['tidy-item', home ? 'tidy-home' : '', canMove && home ? 'tidy-in-row' : '', dragging ? 'tidy-dragging' : '', selected === it.id ? 'tidy-selected' : '', hintItem === it.id ? 'tidy-hint' : ''].filter(Boolean).join(' ')
          return (
            <g
              key={it.id}
              ref={(el) => {
                if (el) itemRefs.current.set(it.id, el)
                else itemRefs.current.delete(it.id)
              }}
              className={cls}
              style={{ transform: `translate(${x}px, ${y}px) rotate(${rot}deg) scale(${scale})` }}
              {...(!canMove
                ? { 'aria-hidden': true }
                : {
                    role: 'button',
                    tabIndex: 0,
                    'aria-label': home && zone ? `${it.label}, place ${at.s + 1} on ${zone.label}` : it.label,
                    'aria-pressed': selected === it.id,
                    onPointerDown: (e: ReactPointerEvent<SVGGElement>) => onItemDown(it, e),
                    onPointerMove: onItemMove,
                    onPointerUp: (e: ReactPointerEvent<SVGGElement>) => onItemUp(it, e),
                    onPointerCancel: () => setDrag(null),
                    onClick: () => onItemClick(it),
                    onKeyDown: (e: KeyboardEvent<SVGGElement>) => onItemKey(it, e),
                  })}
            >
              <circle className="tidy-grab" r={13} />
              <ThingShape thing={it.thing} colour={it.colour} />
            </g>
          )
        })}
        <rect className="tidy-glow" width={ROOM_W} height={ROOM_H} />
        {done && (
          <g className="tidy-movein">
            <Critter species={room.resident.species} x={ROOM_W / 2} y={RESIDENT_Y} wave />
          </g>
        )}
      </svg>
      <p className="small-text tidy-said" role="status" aria-live="polite">
        {said}
      </p>
      {!done && <p className="muted small-text tidy-help">Some shelves want sorting: by colour, like a rainbow, or by size. Tap furniture to look inside, and tap mess to clean it.</p>}
      {done && (
        <div className="tidy-finished">
          <p>
            <strong>All tidy!</strong> The lights are on and {room.resident.name} has moved in.
          </p>
          <div className="chips">
            <button type="button" className="btn small primary" onClick={again}>
              Tidy it again
            </button>
            <button type="button" className="btn small" onClick={onBack}>
              ← All rooms
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
