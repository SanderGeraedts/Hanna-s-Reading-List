import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { CSSProperties, KeyboardEvent, MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react'
import type { Book } from '#/lib/library'
import { COLS, MAX_PLACED, PACKET_SIZE, isAnimal, isCode, isTop, mergeOf, moveCell, movePlaced, nameOf, openPacket, packetItems, packetsEarned, plant, spotFor } from '#/lib/walledGarden'
import type { Code, Garden } from '#/lib/walledGarden'
import { AREAS, areaOf, boardCells, fromOld, grownId, grownOf, growTogether, moveOnBoard, moveThing, newId, oldId, openAreas, openNext, placeThing, thingName, thingsIn } from '#/lib/walledAreas'
import type { AreaId, Played, Refused, Thing, Walled } from '#/lib/walledAreas'
import { playChime, playPop } from './gameSound'
import { useGamePicturesSoon } from '#/lib/gameArt/pictures'
import { groundFile } from '#/lib/gameArt/names'
import { GARDEN_VIEWS, UNIT, backToFront, crowdSize, freeSpot, fromLawn, grabBox, lawnPoint, onGrass } from '#/lib/gameArt/lawn'
import type { GardenView } from '#/lib/gameArt/lawn'
import { AreaBackdrop, EmptyLine, GardenThing, middleAbove, thingFile } from './GardenArt'
import { AreaRow, GrowCard, areaSaid, boxAround, cardSpot, hangSpot, lowSpot, lower, plural, roomInSight } from './GardenAreas'
import { useSecondTap } from '../useSecondTap'
import { useStillTouch } from './useStillTouch'
import type { WalledPlay } from './useWalledGarden'

interface Props {
  books: readonly Book[]
  /** her reading days (readingDays) */
  days: Iterable<string>
  garden: Garden | undefined
  onChange: (change: (now: Garden | undefined) => Garden | undefined) => void
  /** the garden with areas (T-0301); without it, or when her server doesn't keep it, the garden is as it was before them */
  walled?: WalledPlay
  volume: number
}

/** What she picked up or drags: a cell of the board, or a thing in the garden by its id. */
type Sel = { kind: 'cell'; i: number } | { kind: 'thing'; id: string }
/** Two of a kind on each other: the question is asked, nothing has changed yet. `feet`: where the first one hangs. */
interface Ask {
  from: Sel
  onto: string
  code: Code
  feet: { px: number; py: number }
  spot: { left: number; top: number } | null
}

interface Drag {
  from: Sel
  pointerId: number
  x: number
  y: number
  sx: number
  sy: number
  moved: boolean
}

/** A phone has a taller picture of its own. */
const TALL = '(max-width: 599px)'
function watchTall(tell: () => void) {
  const m = globalThis.matchMedia?.(TALL)
  m?.addEventListener?.('change', tell)
  return () => m?.removeEventListener?.('change', tell)
}
const useGardenView = (): GardenView =>
  useSyncExternalStore(
    watchTall,
    () => (globalThis.matchMedia?.(TALL).matches ? 'tall' : 'wide'),
    () => 'wide',
  )

/** "acorn" -> "Acorn", for a line that starts with the name (UX review, T-0176) */
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const a = (code: Code) => (/^[aeiou]/.test(nameOf(code)) ? `an ${nameOf(code)}` : `a ${nameOf(code)}`)
/** A swipe over empty ground goes to the next area from this far, in px. */
const SWIPE = 50
/** How long the new area takes to slide in (styles.css). */
const SLIDE = 350
/** At the pond the app itself puts things on the grass; she may put them in the water. */
const ground = (area: AreaId, code: Code, much: number) => (area === 'p' ? (s: { x: number; y: number }) => onGrass(code, s, much) : undefined)
/** The same for a thing for as long as it stands there: which way a hen or a hive's bees go. */
const wanderOf = (id: string) => [...id].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 3

/**
 * The walled garden (Hanna, 5 December 2026): the basket of seed packets, the 6 × 5 board and the
 * garden picture. Drag a thing onto its twin to grow it (or tap one, then the other; Enter on a
 * cell works the same); the last of a chain is placed in the garden by dragging it onto the
 * picture, tapping it and then a spot, or "Place it in the garden". Things in the garden can be
 * dragged, or moved with the arrow keys.
 *
 * With areas (T-0301): the garden has up to four, a finished thing dropped on its twin asks to grow further, and a tap on a
 * thing picks it up, to go to another area.
 */
export function GardenGame({ books, days, garden, onChange, walled, volume }: Props) {
  const earned = useMemo(() => packetsEarned(days, books), [days, books])
  const areas = !!walled && walled.state !== 'old'
  /** her account's garden hasn't been read on this device yet: it can be looked at only */
  const looking = walled?.state === 'waiting'
  const before = useMemo(() => fromOld(garden), [garden])
  const w = areas ? walled.w : before
  /** the cells as they are saved, and those with a thing this version knows */
  const saved = boardCells(w)
  const cells = saved.map((c) => (isCode(c) ? c : null))
  const waiting = Math.max(0, earned.length - w.b.o)
  const canOpen = waiting > 0 && saved.filter((c) => !c).length >= PACKET_SIZE
  const [wanted, setArea] = useState<AreaId>('w')
  const area = openAreas(w).some((x) => x.id === wanted) ? wanted : 'w'
  const placed = useMemo(() => thingsIn(w, area), [w, area])
  const inArea = area === 'w' ? 'in the garden' : areaOf(area).where
  const much = areas ? crowdSize(placed.length) : 1
  const view = useGardenView()
  const { w: wide, h: high } = GARDEN_VIEWS[view]
  const [selected, setSelected] = useState<Sel | null>(null)
  const [asked, setAsk] = useState<Ask | null>(null)
  /** the area that slides out, and which way */
  const [leaving, setLeaving] = useState<{ area: AreaId; way: 1 | -1 } | null>(null)
  /** she is at the row of areas: the pictures of the ones beside this one may come */
  const [near, setNear] = useState(false)
  const [drag, setDrag] = useState<Drag | null>(null)
  const [said, setSaid] = useState('')
  const justDragged = useRef(false)
  const svgRef = useRef<SVGSVGElement>(null)
  useStillTouch(svgRef, '.wg-placed')
  // what she pressed goes away ("Place it", the question): the focus goes on to the thing it was about
  const focusNext = useRef<string | null>(null)
  useEffect(() => {
    const el = focusNext.current && document.querySelector<HTMLElement>(focusNext.current)
    if (!el) return
    focusNext.current = null
    el.focus()
  })
  const saidRef = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    if (!leaving) return
    const t = setTimeout(() => setLeaving(null), SLIDE)
    return () => clearTimeout(t)
  }, [leaving])
  // a gate that opens while she plays
  const gates = useRef<number | null>(null)
  useEffect(() => {
    const was = gates.current
    gates.current = areas && !looking ? w.a : null
    const fresh = was !== null && gates.current !== null && w.a > was ? AREAS[w.a - 1] : undefined
    if (fresh) setSaid((s) => `${s} A new gate is open: the ${lower(fresh.id)}.`.trim())
  }, [areas, looking, w.a])
  const cellRefs = useRef<(HTMLButtonElement | null)[]>([])
  const now = () => Date.now()
  const next = earned[w.b.o]
  // what two twins on the board grow into, and what is in the next packet: their pictures are there before they are
  const twins = cells.map((code, i) => (cells.indexOf(code) < i ? mergeOf(code, code) : null))
  // what is in her hand, on the board or in the garden, and what it would grow into with a twin
  const hand = drag?.moved ? drag.from : selected
  const handCode = hand ? (hand.kind === 'cell' ? cells[hand.i] : placed.find((t) => t.id === hand.id)?.code) : undefined
  const twinIn = (code: Code, id?: string) => (areas && !looking && grownOf(code) ? placed.filter((t) => t.code === code && t.id !== id) : [])
  const mayGrow = handCode && twinIn(handCode, hand?.kind === 'thing' ? hand.id : undefined).length > 0 ? grownOf(handCode)?.code : undefined
  const at = openAreas(w).findIndex((x) => x.id === area)
  const beside = near && w.a > 1 ? [...new Set([at + 1, at - 1].map((i) => openAreas(w)[(i + w.a) % w.a].id))].filter((id) => id !== area) : []
  useGamePicturesSoon([
    ...[...twins, ...(waiting > 0 && next ? packetItems(next) : []), mayGrow ?? null].flatMap((c) => (c ? [thingFile(c)] : [])),
    ...beside.flatMap((id) => [groundFile(id, view), ...thingsIn(w, id).map((t) => thingFile(t.code))]),
  ])
  // the button stays where it is with the next packet behind it: a double tap opens one (T-0307)
  const secondTap = useSecondTap()

  /** Every change: on the garden with areas, or on the old one while that is the one that is kept. Answers why when it can't be. */
  const play = (f: (g: Walled) => Played, old: (g: Garden | undefined) => Garden | undefined): Refused | null => {
    if (areas) return walled.change(f)
    onChange(old)
    return null
  }
  const refused = (why: Refused, id: AreaId = area) => {
    // in sight, also on a phone where that line is below the screen
    setTimeout(() => saidRef.current?.scrollIntoView?.({ block: 'nearest' }), 0)
    setSaid(
      why === 'full'
        ? `${areas ? `The ${lower(id)} is full` : 'The garden is full'}: ${MAX_PLACED} things stand there.${areas ? ` ${w.a > 1 ? 'Choose another area, or grow' : 'Grow'} two of a kind together to make room.` : ''}`
        : why === 'big'
          ? 'The garden can’t hold any more things. Grow two of a kind together to make room.'
          : 'That changed on another device just now. Try it again.',
    )
  }

  const open = () => {
    if (!next) return
    const items = packetItems(next)
    const no = play((g) => openNext(g, earned, w.b.o, now()), (g) => openPacket(g, earned, now()))
    if (no) return refused(no)
    playPop(volume)
    setSaid(`Out of the ${next.golden ? 'golden ' : ''}packet: ${items.map(nameOf).join(', ')}.`)
  }

  const moveTo = (from: number, to: number) => {
    const here = cells[from]
    const there = cells[to]
    if (!here || from === to) return
    const grown = mergeOf(here, there)
    const no = play((g) => moveOnBoard(g, from, to, here, now()), (g) => moveCell(g, from, to, now()))
    setSelected(null)
    if (no) return refused(no)
    if (grown) {
      if (isTop(grown)) {
        playChime(volume)
        setSaid(`Two ${plural(here)} grew into ${a(grown)}! Place it in the garden.`)
        setSelected({ kind: 'cell', i: to })
      } else {
        playPop(volume)
        setSaid(`Two ${plural(here)} grew into ${a(grown)}.`)
      }
    } else setSaid(there ? `The ${nameOf(here)} and the ${nameOf(there)} swapped places.` : `The ${nameOf(here)} moved.`)
  }

  /** Answers the new thing's id, or null when it stays on the board. */
  const plantAt = (cell: number, x: number, y: number): string | null => {
    const code = cells[cell]
    if (!code || !isTop(code)) return null
    const id = areas ? newId(now()) : oldId(placed.length, code)
    // full: it stays on the board, and she hears why
    const no = !areas && placed.length >= MAX_PLACED ? 'full' : play((g) => placeThing(g, cell, code, area, x, y, now(), id), (g) => plant(g, cell, x, y, now()))
    if (no) {
      refused(no)
      return null
    }
    setSelected(null)
    playPop(volume)
    setSaid(`The ${nameOf(code)} is ${inArea}. Drag it to move it.`)
    return id
  }

  /** Where a new thing can be seen and pressed: as near as can be to this spot, or to the next one in turn. */
  const freeFor = (code: Code, to?: { x: number; y: number }) => freeSpot(placed, code, to ?? spotFor(placed.length), much, to ? undefined : ground(area, code, much))

  const thingAt = (id: string) => `.wg-picture [data-placed="${id}"]`
  const moveIt = (t: Thing, x: number, y: number) => {
    const no = play((g) => moveThing(g, t.id, area, x, y, now()), (g) => movePlaced(g, placed.indexOf(t), x, y, now()))
    if (no) refused(no)
  }

  const goTo = (id: AreaId, way: 1 | -1, words = areaSaid(w, id)) => {
    if (id === area) return
    setLeaving({ area, way })
    setArea(id)
    setSelected(null)
    setSaid(words)
  }

  const moveToArea = (t: Thing, to: AreaId) => {
    const there = thingsIn(w, to)
    const size = crowdSize(there.length + 1)
    const s = freeSpot(there, t.code, spotFor(there.length), size, ground(to, t.code, size))
    const no = play((g) => moveThing(g, t.id, to, s.x, s.y, now()), (g) => g)
    if (no) return refused(no, to)
    playPop(volume)
    focusNext.current = thingAt(t.id)
    const order = AREAS.map((x) => x.id)
    goTo(to, order.indexOf(to) > order.indexOf(area) ? 1 : -1, `The ${thingName(t.code)} is ${areaOf(to).where} now.`)
  }

  /** The question, before anything grows. `feet`: where the first one hangs meanwhile. */
  const askFor = (from: Sel, onto: Thing, letGo: { px: number; py: number }) => {
    const picture = svgRef.current?.getBoundingClientRect()
    const dot = (picture?.width ?? 0) / (wide * UNIT)
    const twin = lawnPoint(view, onto.x, onto.y)
    const own = from.kind === 'thing' && placed.find((t) => t.id === from.id)
    const feet = hangSpot(view, onto.code, letGo, twin, own ? lawnPoint(view, own.x, own.y) : letGo, much)
    const around = boxAround(view, onto.code, [feet, twin], much)
    const room = roomInSight()
    setSelected(null)
    setSaid('')
    setAsk({ from, onto: onto.id, code: onto.code, feet, spot: cardSpot(view, around, dot) ?? lowSpot(view, around, dot, room.to - room.from, (picture?.left ?? 0) - 8) })
  }
  const askNearest = (t: Thing) => {
    const twin = twinIn(t.code, t.id).sort((p, q) => Math.hypot(p.x - t.x, p.y - t.y) - Math.hypot(q.x - t.x, q.y - t.y))[0]
    if (twin) askFor({ kind: 'thing', id: t.id }, twin, lawnPoint(view, t.x, t.y))
  }
  const placeOf = (from: Sel) => (from.kind === 'cell' ? `[data-cell="${from.i}"]` : thingAt(from.id))
  const keepBoth = () => {
    if (!asked) return
    focusNext.current = placeOf(asked.from)
    setAsk(null)
    setSaid(`Both ${plural(asked.code)} stay.`)
  }
  const growThem = () => {
    if (!asked) return
    const { from, onto, code } = asked
    const id = from.kind === 'cell' ? newId(now()) : from.id
    const no = play((g) => growTogether(g, from.kind === 'cell' ? { id, cell: from.i } : { id }, onto, now()), (g) => g)
    setAsk(null)
    if (no) return refused(no)
    playChime(volume)
    focusNext.current = thingAt(grownId(id, onto))
    setSaid(`Two ${plural(code)} grew into one ${grownOf(code)!.name}.`)
  }
  // one of the two went away on another device meanwhile: there is nothing to ask any more
  const askedFrom = asked && (asked.from.kind === 'cell' ? cells[asked.from.i] : placed.find((t) => asked.from.kind === 'thing' && t.id === asked.from.id)?.code)
  const ask = asked && askedFrom === asked.code && placed.some((t) => t.id === asked.onto) ? asked : null

  const svgPoint = (clientX: number, clientY: number) => {
    const svg = svgRef.current
    const m = svg?.getScreenCTM?.()
    if (!svg || !m) return null
    const pt = svg.createSVGPoint()
    pt.x = clientX
    pt.y = clientY
    const p = pt.matrixTransform(m.inverse())
    return { px: p.x, py: p.y }
  }

  const onCellClick = (i: number) => {
    if (justDragged.current) {
      justDragged.current = false
      return
    }
    if (looking) return
    if (selected?.kind === 'cell') {
      if (selected.i === i) {
        setSelected(null)
        setSaid('')
      } else moveTo(selected.i, i)
      return
    }
    const code = cells[i]
    if (!code) return
    setSelected({ kind: 'cell', i })
    setSaid(isTop(code) ? `${cap(nameOf(code))} picked up: tap a spot in the garden, or a cell.` : `${cap(nameOf(code))} picked up: now tap its twin, or a free cell.`)
  }

  const onCellKey = (i: number, e: KeyboardEvent<HTMLButtonElement>) => {
    const by: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -COLS, ArrowDown: COLS }
    if (by[e.key] === undefined) return
    e.preventDefault()
    const j = i + by[e.key]
    if (j >= 0 && j < cells.length) cellRefs.current[j]?.focus()
  }

  const onDown = (from: Sel, e: ReactPointerEvent<Element>) => {
    if (looking || (e.button !== undefined && e.button !== 0)) return
    if (from.kind === 'cell' && !cells[from.i]) return
    ;(e.currentTarget as Element).setPointerCapture?.(e.pointerId)
    setDrag({ from, pointerId: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false })
  }
  const onMove = (e: ReactPointerEvent<Element>) => {
    if (!drag || e.pointerId !== drag.pointerId) return
    const moved = drag.moved || Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6
    setDrag({ ...drag, x: e.clientX, y: e.clientY, moved })
  }
  const onUp = (e: ReactPointerEvent<Element>) => {
    if (!drag || e.pointerId !== drag.pointerId) return
    const d = drag
    setDrag(null)
    if (!d.moved) return
    justDragged.current = true
    // the click after a drag doesn't come everywhere: forget it soon
    setTimeout(() => (justDragged.current = false), 0)
    const el = globalThis.document?.elementFromPoint?.(e.clientX, e.clientY) ?? null
    const cellEl = el?.closest?.('[data-cell]')
    const onPicture = !!el?.closest?.('.wg-picture')
    const to = svgPoint(e.clientX, e.clientY)
    /** its twin, when the finger let go on one */
    const onTwin = (code: Code, id?: string) =>
      to &&
      twinIn(code, id)
        .map((t) => {
          const [feet, b] = [lawnPoint(view, t.x, t.y), grabBox(view, code, much)]
          // hens and bees walk a little: where she sees it counts
          const seen = globalThis.document?.querySelector(`${thingAt(t.id)} .wg-grab`)?.getBoundingClientRect()
          if (seen?.width) return { t, dx: Math.abs(e.clientX - seen.x - seen.width / 2) / seen.width, dy: Math.abs(e.clientY - seen.y - seen.height / 2) / seen.height }
          return { t, dx: Math.abs(to.px - feet.px) / b.w, dy: Math.abs(to.py - feet.py - b.y - b.h / 2) / b.h }
        })
        .filter(({ dx, dy }) => dx < 0.5 && dy < 0.5)
        .sort((p, q) => Math.hypot(p.dx, p.dy) - Math.hypot(q.dx, q.dy))[0]?.t
    if (d.from.kind === 'cell') {
      const { i } = d.from
      const code = cells[i]
      if (cellEl) moveTo(i, Number(cellEl.getAttribute('data-cell')))
      else if (onPicture && to && code && isTop(code)) {
        // it hangs by its middle: its feet come down under that
        const feet = { px: to.px, py: to.py + middleAbove(view, code, much) }
        const twin = onTwin(code)
        if (twin) askFor(d.from, twin, feet)
        else {
          const p = fromLawn(view, feet.px, feet.py)
          plantAt(i, p.x, p.y)
        }
      } else if (onPicture && code) setSaid(`The ${nameOf(code)} can grow more first: find its twin.`)
      return
    }
    const { id } = d.from
    const was = placed.find((t) => t.id === id)
    if (!was) return
    const door = areas && AREAS.find((x) => x.id === el?.closest?.('[data-area]')?.getAttribute('data-area'))
    if (door && door.id !== area) return moveToArea(was, door.id)
    const from = svgPoint(d.sx, d.sy)
    if (!onPicture || !from || !to) return
    // as far as it was dragged from where it stood: put back where it was, it stands there exactly
    const stood = lawnPoint(view, was.x, was.y)
    const feet = { px: stood.px + to.px - from.px, py: stood.py + to.py - from.py }
    const twin = onTwin(was.code, id)
    if (twin) return askFor(d.from, twin, feet)
    const p = fromLawn(view, feet.px, feet.py)
    if (Math.round(p.x) !== was.x || Math.round(p.y) !== was.y) moveIt(was, p.x, p.y)
  }

  /** On the phone a swipe over empty ground goes to the next area; one that starts on a thing moves the thing. */
  const swipe = useRef<{ id: number; x: number; y: number } | null>(null)
  const onGroundDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    swipe.current = areas && w.a > 1 && e.pointerType !== 'mouse' && e.isPrimary !== false ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null
  }
  const onGroundUp = (e: ReactPointerEvent<SVGSVGElement>) => {
    const s = swipe.current
    swipe.current = null
    if (!s || s.id !== e.pointerId) return
    const [dx, dy] = [e.clientX - s.x, e.clientY - s.y]
    if (Math.abs(dx) < SWIPE || Math.abs(dx) < 1.5 * Math.abs(dy)) return
    justDragged.current = true
    setTimeout(() => (justDragged.current = false), 0)
    const way = dx < 0 ? 1 : -1
    goTo(openAreas(w)[(at + way + w.a) % w.a].id, way)
  }

  const pick = (t: Thing) => {
    if (looking || !areas) return
    if (selected?.kind === 'thing' && selected.id === t.id) {
      setSelected(null)
      setSaid('')
    } else if (w.a > 1 || twinIn(t.code, t.id).length) {
      setSelected({ kind: 'thing', id: t.id })
      setSaid(`${cap(thingName(t.code))} picked up: choose under the garden where it goes.`)
    } else setSaid('Drag it to move it.')
  }

  /** A tap in the picture while something of the board is picked up; `onThing`: on something that stands there already. */
  const onPictureClick = (e: ReactMouseEvent<SVGElement>, onThing?: Thing) => {
    if (justDragged.current) {
      justDragged.current = false
      return
    }
    if (selected?.kind !== 'cell') {
      if (onThing) pick(onThing)
      else if (selected) setSelected(null)
      return
    }
    const code = cells[selected.i]
    if (!code) return
    if (!isTop(code)) {
      setSaid(`The ${nameOf(code)} can grow more first: find its twin.`)
      return
    }
    const pt = svgPoint(e.clientX, e.clientY)
    const tapped = pt ? fromLawn(view, pt.px, pt.py) : undefined
    // on the lawn exactly there; on a thing beside it, or the new one would vanish behind it
    const p = tapped && !onThing ? tapped : freeFor(code, tapped)
    plantAt(selected.i, p.x, p.y)
  }

  const onPlacedKey = (t: Thing, e: KeyboardEvent<SVGGElement>) => {
    if (looking) return
    const by: Record<string, [number, number]> = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] }
    const step = by[e.key]
    if (step) moveIt(t, t.x + step[0], t.y + step[1])
    else if (!areas) return
    else if (e.key === 'Enter' || e.key === ' ') {
      // something of the board in her hand goes beside it, as with a tap
      if (selected?.kind === 'cell') {
        const code = cells[selected.i]
        if (!code || !isTop(code)) return
        const p = freeFor(code, t)
        plantAt(selected.i, p.x, p.y)
      } else pick(t)
    } else if ((e.key === 'g' || e.key === 'G') && !e.ctrlKey && !e.metaKey && !e.altKey && twinIn(t.code, t.id).length) askNearest(t)
    else if (e.key === 'Escape' && selected) setSelected(null)
    else return
    e.preventDefault()
  }

  const sel = selected?.kind === 'cell' ? cells[selected.i] : null
  const dragCode = drag?.moved ? handCode : null
  const picked = selected?.kind === 'thing' ? placed.find((t) => t.id === selected.id) : undefined
  // the nearest stands in front: only the drawing's order, what is saved keeps its own
  const scene = (id: AreaId, list: Thing[], size: number, live: boolean) => (
    <>
      <AreaBackdrop area={id} view={view} />
      {backToFront(list).map(({ p }) => {
        // while the question is asked the first one hangs over its twin
        if (live && ask?.from.kind === 'thing' && ask.from.id === p.id) return null
        const { px, py } = lawnPoint(view, p.x, p.y)
        const lifted = live && drag?.moved && drag.from.kind === 'thing' && drag.from.id === p.id
        const art = (
          <g className={isAnimal(p.code) ? `wg-wander wg-wander-${wanderOf(p.id)}` : undefined}>
            <GardenThing code={p.code} view={view} much={size} />
          </g>
        )
        if (!live)
          return (
            <g key={p.id} transform={`translate(${px} ${py})`}>
              {art}
            </g>
          )
        return (
          <g
            key={p.id}
            data-placed={p.id}
            className={`wg-placed${lifted ? ' wg-lifted' : ''}${picked === p ? ' wg-picked' : ''}${ask?.onto === p.id ? ' wg-asked' : ''}`}
            transform={`translate(${px} ${py})`}
            role="button"
            tabIndex={0}
            aria-label={looking ? thingName(p.code) : `${thingName(p.code)}: drag, or use the arrow keys, to move it`}
            aria-pressed={areas && !looking ? picked === p : undefined}
            aria-keyshortcuts={twinIn(p.code, p.id).length ? 'G' : undefined}
            onKeyDown={(e) => onPlacedKey(p, e)}
            onPointerDown={(e) => {
              e.stopPropagation()
              onDown({ kind: 'thing', id: p.id }, e)
            }}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={() => setDrag(null)}
            onClick={(e) => {
              e.stopPropagation()
              onPictureClick(e, p)
            }}
          >
            {art}
          </g>
        )
      })}
      {live && ask && (
        <g className="wg-hangs" transform={`translate(${ask.feet.px} ${ask.feet.py})`}>
          <g>
            <GardenThing code={ask.code} view={view} much={size} />
          </g>
        </g>
      )}
    </>
  )
  const slide = (way: 1 | -1) => ({ '--wg-way': `${way * (wide * UNIT + 8)}px` }) as CSSProperties

  return (
    <div className="wg">
      <div className="wg-basket">
        <svg viewBox="-24 -20 48 40" className="wg-basket-art" aria-hidden>
          <path d="M-20 -2 H20 L16 16 H-16 Z" fill="#d9b48c" />
          <path d="M-14 -2 Q0 -24 14 -2" fill="none" stroke="#b48a5e" strokeWidth={3} />
          {waiting > 0 && !looking && <rect x={-8} y={-12} width={12} height={14} rx={2} fill={next?.golden ? '#f3cf7a' : '#c8b1ee'} />}
        </svg>
        <p className="wg-basket-text">
          {looking ? (
            walled?.cut ? (
              <>Your garden can't be fetched right now. You can look around; playing starts once it is in, and that is tried again when there is a signal.</>
            ) : (
              <>Your garden is being fetched. You can look around; playing starts once it is in.</>
            )
          ) : waiting > 0 ? (
            <>
              <strong>
                {waiting} {waiting === 1 ? 'seed packet' : 'seed packets'}
              </strong>{' '}
              in the basket{next?.golden ? ', a golden one first' : ''}.
            </>
          ) : (
            <>The basket is empty. Every reading day brings a seed packet, every finished book a golden one.</>
          )}
        </p>
        {waiting > 0 && !looking && (
          <button type="button" className="btn primary" onClick={(e) => !secondTap(e) && open()} disabled={!canOpen}>
            {next?.golden ? '✨ Open the golden packet' : '🌱 Open a packet'}
          </button>
        )}
        {waiting > 0 && !looking && !canOpen && <p className="muted small-text">Make room for {PACKET_SIZE} things first: grow some together, or place the biggest in the garden. The packets wait.</p>}
        {!looking && saved.every((code) => !code) && <p className="small-text wg-hint">New here? Open a packet, then drag two the same together to grow them into something new.</p>}
      </div>

      <div className="wg-play">
        <div className="wg-board" role="grid" aria-label="Your garden board">
          {Array.from({ length: cells.length / COLS }, (_, r) => (
            <div role="row" key={r} className="wg-row">
              {cells.slice(r * COLS, r * COLS + COLS).map((code, c) => {
                const i = r * COLS + c
                const isSel = selected?.kind === 'cell' && selected.i === i
                const twin = !!sel && !isSel && mergeOf(sel, code) !== null
                return (
                  <div role="gridcell" key={i}>
                    <button
                      type="button"
                      ref={(el) => {
                        cellRefs.current[i] = el
                      }}
                      data-cell={i}
                      className={`wg-cell${code ? '' : ' wg-empty'}${isSel ? ' wg-selected' : ''}${twin ? ' wg-twin' : ''}${code && isTop(code) ? ' wg-top' : ''}`}
                      aria-label={`Row ${r + 1}, column ${c + 1}: ${code ? nameOf(code) : saved[i] ? 'something new' : 'empty'}`}
                      aria-pressed={isSel}
                      onClick={() => onCellClick(i)}
                      onKeyDown={(e) => onCellKey(i, e)}
                      onPointerDown={(e) => onDown({ kind: 'cell', i }, e)}
                      onPointerMove={onMove}
                      onPointerUp={onUp}
                      onPointerCancel={() => setDrag(null)}
                    >
                      {code && (
                        <svg viewBox="-22 -22 44 44" aria-hidden className={(drag?.moved && drag.from.kind === 'cell' && drag.from.i === i) || (ask?.from.kind === 'cell' && ask.from.i === i) ? 'wg-lifted' : ''}>
                          <GardenThing code={code} />
                        </svg>
                      )}
                    </button>
                  </div>
                )
              })}
            </div>
          ))}
        </div>

        <div className="wg-garden">
          <div className="wg-scene">
            <svg
              ref={svgRef}
              className={`wg-picture${sel && isTop(sel) ? ' wg-planting' : ''}`}
              viewBox={`0 0 ${wide * UNIT} ${high * UNIT}`}
              role="group"
              aria-label={`The ${lower(area)}: ${placed.length} things placed`}
              onClick={(e) => onPictureClick(e)}
              onPointerDown={onGroundDown}
              onPointerUp={onGroundUp}
              onPointerCancel={() => (swipe.current = null)}
            >
              {leaving && leaving.area !== area && (
                <g key={leaving.area} className="wg-goes" style={slide(leaving.way === 1 ? -1 : 1)} aria-hidden>
                  {scene(leaving.area, thingsIn(w, leaving.area), crowdSize(thingsIn(w, leaving.area).length), false)}
                </g>
              )}
              <g key={area} className={leaving ? 'wg-comes' : undefined} style={leaving ? slide(leaving.way) : undefined}>
                {scene(area, placed, much, true)}
                {placed.length === 0 && !looking && (
                  <EmptyLine view={view} lines={area === 'w' ? ['Grow something big to place here'] : ['Nothing stands here yet. Things from', 'the board or another area can live here.']} />
                )}
              </g>
            </svg>
            {ask && <GrowCard code={ask.code} spot={ask.spot} onYes={growThem} onKeep={keepBoth} />}
          </div>
          {areas && !looking && (
            <AreaRow
              w={w}
              area={area}
              onArea={goTo}
              picked={picked ? { code: picked.code, twin: twinIn(picked.code, picked.id).length > 0 } : null}
              onMoveTo={(id) => picked && moveToArea(picked, id)}
              onGrow={() => picked && askNearest(picked)}
              onPutDown={() => {
                if (picked) focusNext.current = thingAt(picked.id)
                setSelected(null)
                setSaid('')
              }}
              onNear={() => setNear(true)}
            />
          )}
          {sel && isTop(sel) && selected?.kind === 'cell' && (
            <button
              type="button"
              className="btn primary"
              onClick={(e) => {
                const s = freeFor(sel)
                const id = plantAt(selected.i, s.x, s.y)
                if (id && e.detail === 0) focusNext.current = thingAt(id)
              }}
            >
              🌳 Place the {nameOf(sel)} {inArea}
            </button>
          )}
        </div>
      </div>

      <p ref={saidRef} className="small-text wg-said" role="status" aria-live="polite">
        {said}
      </p>
      {drag?.moved && dragCode && (
        <svg className="wg-ghost" viewBox="-22 -22 44 44" aria-hidden style={{ left: drag.x, top: drag.y }}>
          <GardenThing code={dragCode} size={44} />
        </svg>
      )}
    </div>
  )
}
