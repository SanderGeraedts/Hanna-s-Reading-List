import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Finish } from '#/lib/blanket/finishes'
import { AIR, STEPS, UNDER, gridOf, moveTo, nextStep, scrollFor, sideAt } from '#/lib/blanket/grid'
import type { Square } from '#/lib/blanket/paintBook'
import { borrowPainter } from '#/lib/blanket/painter'
import { MOST_SEWN, SEWING, sewTimes, sewnText } from '#/lib/blanket/sewing'
import { BlanketTiles } from '#/lib/blanket/tiles'
import { squareName } from '#/lib/blanket/words'
import { ROUND } from '../Dialog'
import { FlatCanvas, Shadow, useAlike } from './Flat'
import { Ball, CREAM_WOOL, Hook, MOST_TWINKLING, Sparkles, Thread, YarnSquare, deviceScale, reducedMotion } from './yarn'

/**
 * The blanket flat in its window (T-0293, §5 of docs/task-notes/T-0293.md): moving with a finger, the mouse
 * or the keys, zooming with the buttons, a pinch, the wheel or + and −. The squares are light, empty
 * buttons; their yarn is painted under them, only near what is in view (tiles.ts).
 */

const EDGE = AIR / 2
/** How far a finger may slip and still tap. */
const SLIP = 8
/** The sewing waits no longer than this for the yarn. */
const PATIENCE = 1000

/** The squares she hasn't seen, by their place: first bare, then sewn on, then they lie there until the blanket itself has them. */
interface Sewing {
  bare: ReadonlySet<number>
  titles: string[]
  step: 'waits' | 'sews' | 'lies'
}

interface Props {
  squares: Finish[]
  /** Asked once, as it opens: the squares that are new to her, which count as seen from then on. */
  whatIsNew: () => Finish[]
  /** The details stand in its place: it keeps its zoom, its place and its focus. */
  hidden: boolean
  onOpen: (f: Finish, button: HTMLElement) => void
  onFail: () => void
}

/** What moves, outside React: a finger doesn't wait for a render. */
interface View {
  side: number
  left: number
  top: number
}

export function BlanketWindow({ squares, whatIsNew, hidden, onOpen, onFail }: Props) {
  const scroller = useRef<HTMLDivElement>(null)
  const [sewing, setSewing] = useState<Sewing | null>(null)
  /** The places without a square, for the painter. */
  const bare = useRef<ReadonlySet<number>>(new Set())
  const asked = useRef(false)
  useLayoutEffect(() => {
    // React's strict mode runs this twice; the second time nothing would be new any more
    if (asked.current) return
    asked.current = true
    const fresh = whatIsNew()
    if (!fresh.length || reducedMotion()) return
    const keys = new Set(fresh.slice(-MOST_SEWN).map((f) => f.key))
    bare.current = new Set(squares.flatMap((s, i) => (keys.has(s.key) ? [i] : [])))
    setSewing({ bare: bare.current, titles: fresh.map((f) => f.book.title), step: 'waits' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    const el = scroller.current!
    // 0 while the details are open; then nothing has changed
    const read = () => setWidth((w) => el.clientWidth || w)
    read()
    if (typeof ResizeObserver === 'undefined') return
    const o = new ResizeObserver(read)
    o.observe(el)
    return () => o.disconnect()
  }, [])
  const grid = useMemo(() => gridOf(squares.length, width || 358), [squares.length, width])
  const open = useAlike(useMemo(() => squares.map((s, i) => (i === squares.length - 1 && squares.length % grid.cols ? { ...s, open: true } : s)), [squares, grid.cols]))
  /** For the painter: the squares as they are now, and those it began with. */
  const drawn = useRef(open)
  drawn.current = open
  const begun = useRef(open)

  const content = useRef<HTMLDivElement>(null)
  const yarn = useRef<HTMLDivElement>(null)
  const shines = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const view = useRef<View>({ side: grid.start, left: 0, top: 0 })
  const tiles = useRef<BlanketTiles | null>(null)
  const current = useRef(0)
  const moved = useRef(false)
  const gliding = useRef(0)
  /** The side when nothing moves any more: for the buttons and the ball of wool. */
  const [still, setStill] = useState(grid.start)
  const [painted, setPainted] = useState(false)
  const [say, setSay] = useState('')
  const failed = useRef(onFail)
  failed.current = onFail

  const free = squares.length % grid.cols ? grid.cols - (squares.length % grid.cols) : 0
  /** The blanket with its wool, in squares. */
  const deep = grid.rows + (free === 1 ? 0.45 : 0)
  /** The window's own size, also while the details stand in its place. */
  const room = useRef({ w: 0, h: 0 })
  const roomNow = useCallback(() => {
    const el = scroller.current!
    if (el.clientWidth) room.current = { w: el.clientWidth, h: el.clientHeight }
    return room.current
  }, [])
  const size = useCallback(
    (side: number) => {
      const at = roomNow()
      const [w, h] = [grid.cols * side, deep * side]
      return { x: Math.max(EDGE, (at.w - w) / 2), y: Math.max(EDGE, (at.h - UNDER - h) / 2), w, h }
    },
    [grid.cols, deep, roomNow],
  )

  const look = useCallback(() => {
    const el = scroller.current
    if (!el?.clientWidth) return
    const v = view.current
    v.left = el.scrollLeft
    v.top = el.scrollTop
    const at = size(v.side)
    tiles.current?.look({ x: v.left - at.x, y: v.top - at.y, w: el.clientWidth, h: el.clientHeight })
    if (bar.current) {
      const share = el.clientHeight / el.scrollHeight
      bar.current.hidden = share > 0.99
      bar.current.style.height = `${Math.max(36, share * el.clientHeight - 12)}px`
      const way = el.clientHeight - 12 - bar.current.offsetHeight
      bar.current.style.transform = `translateY(${(way * el.scrollTop) / Math.max(1, el.scrollHeight - el.clientHeight)}px)`
    }
  }, [size])

  /** A few sparkles in view twinkle; the rest stand still. */
  const twinkle = useCallback(() => {
    const el = scroller.current
    if (!el || !content.current) return
    const v = view.current
    const at = size(v.side)
    const seen: HTMLElement[] = []
    for (const g of content.current.querySelectorAll<HTMLElement>('.yarn-sparkles')) {
      const [c, r] = [Number(g.parentElement!.dataset.col), Number(g.parentElement!.dataset.row)]
      const [x, y] = [c * v.side + at.x - el.scrollLeft, r * v.side + at.y - el.scrollTop]
      if (x + v.side > 0 && y + v.side > 0 && x < el.clientWidth && y < el.clientHeight) seen.push(g)
      else for (const s of g.children) s.classList.remove('on')
    }
    const each = Math.max(1, Math.floor(MOST_TWINKLING / Math.max(1, seen.length)))
    seen.forEach((g, n) => [...g.children].forEach((s, i) => s.classList.toggle('on', n < MOST_TWINKLING && i < each)))
  }, [size])

  /** The size and place the squares are laid out with; while she zooms they are only stretched from there. */
  const base = useRef({ side: grid.start, x: 0, y: 0 })
  /**
   * Another size, with the spot of the blanket at `from` in the window afterwards at `to`. While it is
   * `moving` only two layers are stretched: laying out hundreds of squares takes too long for every frame.
   */
  const scale = useCallback(
    (side: number, from: readonly [number, number], to: readonly [number, number] = from, moving = false) => {
      const el = scroller.current!
      const v = view.current
      const was = size(v.side)
      // while the details stand in its place it doesn't scroll, and `view` knows where it was
      const shows = el.clientWidth > 0
      const u = ((shows ? el.scrollLeft : v.left) + from[0] - was.x) / v.side
      const w = ((shows ? el.scrollTop : v.top) + from[1] - was.y) / v.side
      v.side = side
      const now = size(side)
      const c = content.current!
      const [flat, shine, ul] = [yarn.current!.parentElement!, shines.current!, list.current!]
      const layers = [flat, shine, ul]
      if (moving) {
        const b = base.current
        for (const l of layers) l.style.transform = `translate(${now.x - b.x}px,${now.y - b.y}px) scale(${side / b.side})`
      } else {
        base.current = { side, x: now.x, y: now.y }
        for (const l of layers) {
          l.style.transform = ''
          l.style.left = `${now.x}px`
          l.style.top = `${now.y}px`
        }
        flat.style.setProperty('--s', `${side}px`)
        shine.style.width = `${grid.cols * side}px`
        shine.style.height = `${grid.rows * side}px`
        // not as a `--s` of the list: every button in it would get its style again
        ul.style.gridTemplateColumns = `repeat(${grid.cols}, ${side}px)`
        ul.style.gridAutoRows = `${side}px`
      }
      c.style.width = `${Math.max(room.current.w, now.w + 2 * now.x)}px`
      c.style.height = `${Math.max(room.current.h, now.h + now.y + UNDER)}px`
      v.left = u * side + now.x - to[0]
      v.top = w * side + now.y - to[1]
      if (!shows) return
      el.scrollLeft = v.left
      el.scrollTop = v.top
      v.left = el.scrollLeft
      v.top = el.scrollTop
    },
    [grid, size],
  )
  const after = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(after.current), [])
  /** She let go: the squares get their real size, and then, as a task of its own, their sharp yarn. */
  const settle = useCallback(() => {
    if (!scroller.current) return
    const { side } = view.current
    scale(side, [0, 0])
    tiles.current?.stretchTo(side)
    clearTimeout(after.current)
    after.current = setTimeout(() => {
      // moving again: then it settles again as well
      if (base.current.side !== view.current.side) return
      tiles.current?.zoom(side)
      look()
      twinkle()
      setStill(side)
    })
  }, [look, scale, twinkle])

  /** The width and the squares it was laid out for. */
  const laidFor = useRef({ width: 0, squares, grid })
  // a new blanket or another width: from its start. A finish that came or went while it is open: as she had it
  useLayoutEffect(() => {
    if (!width) return
    const was = laidFor.current
    laidFor.current = { width, squares, grid }
    const kept = was.width === width
    const el = scroller.current!
    let { side } = view.current
    if (!kept) {
      side = view.current.side = grid.start
      el.scrollTop = el.scrollLeft = 0
      scale(side, [0, 0])
      el.scrollTop = el.scrollLeft = 0
    } else if (was.grid.cols === grid.cols && was.grid.start === grid.start) scale(side, [0, 0])
    else {
      // other rows: the square in the middle of the window stays there, whole blanket or zoomed in
      const { w, h } = roomNow()
      const v = view.current
      const [left, top] = [Math.max(EDGE, (w - was.grid.cols * side) / 2), Math.max(EDGE, (h - UNDER - was.grid.rows * side) / 2)]
      const inside = (n: number, most: number) => Math.min(most - 1, Math.max(0, Math.floor(n)))
      const i = inside((v.top + h / 2 - top) / side, was.grid.rows) * was.grid.cols + inside((v.left + w / 2 - left) / side, was.grid.cols)
      const key = was.squares[Math.min(i, was.squares.length - 1)]?.key
      const to = Math.max(0, squares.findIndex((s) => s.key === key))
      side = side <= was.grid.start * 1.01 ? grid.start : Math.min(grid.full, Math.max(grid.start, side))
      scale(side, [0, 0])
      const at = size(side)
      v.left = ((to % grid.cols) + 0.5) * side + at.x - w / 2
      v.top = (Math.floor(to / grid.cols) + 0.5) * side + at.y - h / 2
      if (el.clientWidth) {
        el.scrollLeft = v.left
        el.scrollTop = v.top
      }
    }
    if (!kept && bare.current.size) {
      // at the new squares: all of them in the middle, or else the last ones
      const y = size(grid.start).y
      const row = (i: number) => Math.floor(i / grid.cols) * grid.start + y
      const [top, bottom] = [row(Math.min(...bare.current)), row(Math.max(...bare.current)) + grid.start]
      el.scrollTop = bottom - top + UNDER > el.clientHeight ? bottom + UNDER - el.clientHeight : (top + bottom - el.clientHeight) / 2
    }
    setStill(side)
    setPainted(false)
    if (typeof createImageBitmap === 'undefined') return
    const at = (c: number, r: number): Square | undefined => (c < 0 || c >= grid.cols || bare.current.has(r * grid.cols + c) ? undefined : drawn.current[r * grid.cols + c])
    const t = new BlanketTiles(yarn.current!, at, grid.cols, grid.rows, deviceScale(), borrowPainter())
    t.onWhole = () => {
      setPainted(true)
      setSewing((s) => (s?.step === 'lies' ? null : s))
    }
    t.onFail = () => {
      failed.current()
      // without yarn the plain squares are sewn on
      setSewing((s) => (s?.step === 'lies' ? null : s?.step === 'waits' ? { ...s, step: 'sews' } : s))
    }
    tiles.current = t
    begun.current = drawn.current
    t.zoom(side)
    look()
    twinkle()
    return () => {
      cancelAnimationFrame(gliding.current)
      t.close()
      tiles.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grid, width])
  // the squares moved up or down a place: the one with the focus is still the one for the Tab key
  const holds = useRef(squares[0]?.key)
  useLayoutEffect(() => {
    const i = squares.findIndex((s) => s.key === holds.current)
    current.current = i < 0 ? Math.min(current.current, squares.length - 1) : i
    holds.current = squares[current.current]?.key
    buttons().forEach((b, j) => {
      const to = j === current.current ? 0 : -1
      if (b.tabIndex !== to) b.tabIndex = to
    })
  }, [squares])
  // a square got another colour while it is open: painted again, and she stays where she was
  useLayoutEffect(() => {
    if (begun.current === open) return
    begun.current = open
    tiles.current?.renew()
  }, [open])

  const step = sewing?.step
  const titles = sewing?.titles
  /** Everything lies there. */
  const finish = useCallback(() => {
    if (titles) setSay(sewnText(titles))
    bare.current = new Set()
    // the blanket is painted again with all its squares; until then the sewn ones lie on it
    setSewing((s) => s && (tiles.current ? { ...s, step: 'lies' } : null))
    tiles.current?.renew()
  }, [titles])
  const [ready, setReady] = useState(0)
  const start = useCallback(() => setSewing((s) => (s?.step === 'waits' ? { ...s, step: 'sews' } : s)), [])
  useEffect(() => {
    if (step === 'waits') {
      const t = setTimeout(start, typeof createImageBitmap === 'undefined' ? 0 : PATIENCE)
      return () => clearTimeout(t)
    }
    if (step === 'sews') {
      const t = setTimeout(finish, SEWING)
      return () => clearTimeout(t)
    }
  }, [step, start, finish])
  useEffect(() => {
    if (step === 'waits' && painted && ready >= sewing!.bare.size) start()
  }, [step, painted, ready, sewing, start])

  // a tap, a key or the wheel ends the sewing, and does nothing else
  const root = useRef<HTMLDivElement>(null)
  const eaten = useRef(false)
  const busy = step === 'waits' || step === 'sews'
  useEffect(() => {
    if (!busy) return
    const el = root.current!
    const stop = (e: Event) => {
      e.preventDefault()
      e.stopPropagation()
      finish()
    }
    const onKey = (e: KeyboardEvent) => {
      if (/^(?:Shift|Control|Alt|Meta)$/.test(e.key)) return
      // closing it and going on with Tab still do what they say
      if (e.key === 'Escape' || e.key === 'Tab') finish()
      else stop(e)
    }
    const passive = { capture: true, passive: false }
    el.addEventListener('wheel', stop, passive)
    window.addEventListener('keydown', onKey, true)
    return () => {
      el.removeEventListener('wheel', stop, passive)
      window.removeEventListener('keydown', onKey, true)
    }
  }, [busy, finish])

  /**
   * The focus came by a finger, the mouse or the way back from the details: then nothing moves, however
   * little of the square is in view. Only the keyboard brings it into view.
   */
  const byFinger = useRef(false)
  useEffect(() => {
    const onKey = () => void (byFinger.current = false)
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])
  // back from the details everything is as she left it
  const wasHidden = useRef(hidden)
  useLayoutEffect(() => {
    if (wasHidden.current && !hidden) {
      const el = scroller.current!
      el.scrollLeft = view.current.left
      el.scrollTop = view.current.top
      byFinger.current = true
      buttons()[current.current]?.focus({ preventScroll: true })
      look()
      twinkle()
    }
    wasHidden.current = hidden
  }, [hidden, look, twinkle])

  const buttons = () => (list.current?.querySelectorAll('button') ?? []) as NodeListOf<HTMLButtonElement>
  /** Where a square is in the window. */
  const placeOf = useCallback(
    (i: number) => {
      const el = scroller.current!
      const { side } = view.current
      const at = size(side)
      return { x: (i % grid.cols) * side + at.x - el.scrollLeft, y: Math.floor(i / grid.cols) * side + at.y - el.scrollTop }
    },
    [grid.cols, size],
  )
  const intoView = useCallback(
    (i: number) => {
      const el = scroller.current!
      const by = scrollFor({ ...placeOf(i), side: view.current.side }, el.clientWidth, el.clientHeight)
      el.scrollLeft += by.x
      el.scrollTop += by.y
    },
    [placeOf],
  )
  const focusOn = useCallback(
    (i: number) => {
      const all = buttons()
      if (!all[i]) return
      if (all[current.current]) all[current.current].tabIndex = -1
      current.current = i
      holds.current = squares[i].key
      all[i].tabIndex = 0
      intoView(i)
      all[i].focus({ preventScroll: true })
    },
    [intoView, squares],
  )

  const zoomTo = useCallback(
    (side: number) => {
      const el = scroller.current!
      cancelAnimationFrame(gliding.current)
      const from = view.current.side
      const held = document.activeElement && list.current?.contains(document.activeElement) ? placeOf(current.current) : null
      const middle = held
        ? ([held.x + from / 2, held.y + from / 2] as const)
        : ([el.clientWidth / 2, el.clientHeight / 2] as const)
      const inside = [Math.min(el.clientWidth, Math.max(0, middle[0])), Math.min(el.clientHeight, Math.max(0, middle[1]))] as const
      const done = () => {
        if (held) intoView(current.current)
        settle()
      }
      if (reducedMotion() || typeof requestAnimationFrame === 'undefined') {
        scale(side, inside)
        return done()
      }
      const begin = performance.now()
      const frame = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - begin) / 200))
        const eased = 1 - (1 - t) ** 3
        scale(from * (side / from) ** eased, inside, inside, true)
        if (t < 1) gliding.current = requestAnimationFrame(frame)
        else done()
      }
      gliding.current = requestAnimationFrame(frame)
    },
    [intoView, placeOf, scale, settle],
  )
  const press = useCallback(
    (way: 1 | -1 | 0) => {
      const step = way ? nextStep(grid, view.current.side, way) : 0
      if (Math.abs(sideAt(grid, step) - view.current.side) < 0.5) return
      zoomTo(sideAt(grid, step))
      setSay(way > 0 ? `Zoomed in, step ${step + 1} of ${STEPS}` : `Zoomed out, step ${step + 1} of ${STEPS}`)
    },
    [grid, zoomTo],
  )

  // the wheel and two fingers: these must be able to say no to the page's own zoom
  useEffect(() => {
    const el = scroller.current!
    let rest: ReturnType<typeof setTimeout> | undefined
    const soon = () => {
      clearTimeout(rest)
      rest = setTimeout(settle, 140)
    }
    const within = (side: number) => Math.min(grid.full, Math.max(grid.start, side))
    const at = (x: number, y: number) => {
      const b = el.getBoundingClientRect()
      return [x - b.left, y - b.top] as const
    }
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      cancelAnimationFrame(gliding.current)
      const by = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1)
      // about four notches a step; a laptop's pinch comes as a small wheel with Ctrl
      const share = e.ctrlKey && Math.abs(by) < 50 ? Math.exp(-by * 0.01) : (grid.full / grid.start) ** (-by / 100 / 4 / (STEPS - 1))
      const mouse = at(e.clientX, e.clientY)
      scale(within(view.current.side * share), mouse, mouse, true)
      soon()
    }
    let pinch: { apart: number; side: number; middle: readonly [number, number] } | null = null
    const both = (e: TouchEvent) => {
      const [a, b] = [e.touches[0], e.touches[1]]
      return { apart: Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)), middle: at((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2) }
    }
    const onStart = (e: TouchEvent) => {
      if (e.touches.length !== 2) return
      if (e.cancelable) e.preventDefault()
      cancelAnimationFrame(gliding.current)
      moved.current = true
      pinch = { ...both(e), side: view.current.side }
    }
    const onMove = (e: TouchEvent) => {
      if (!pinch || e.touches.length < 2) return
      if (e.cancelable) e.preventDefault()
      const now = both(e)
      scale(within((pinch.side * now.apart) / pinch.apart), pinch.middle, now.middle, true)
      pinch.middle = now.middle
    }
    const onEnd = (e: TouchEvent) => {
      if (!pinch || e.touches.length > 1) return
      pinch = null
      settle()
    }
    const no = (e: Event) => e.preventDefault()
    const still = { passive: false } as const
    el.addEventListener('wheel', onWheel, still)
    el.addEventListener('touchstart', onStart, still)
    el.addEventListener('touchmove', onMove, still)
    el.addEventListener('touchend', onEnd)
    el.addEventListener('touchcancel', onEnd)
    // iPhones have their own word for a pinch
    el.addEventListener('gesturestart', no, still)
    return () => {
      clearTimeout(rest)
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('touchstart', onStart)
      el.removeEventListener('touchmove', onMove)
      el.removeEventListener('touchend', onEnd)
      el.removeEventListener('touchcancel', onEnd)
      el.removeEventListener('gesturestart', no)
    }
  }, [grid, scale, settle])

  // dragging with the mouse; a finger moves it by itself. Either way it was no tap any more
  const hold = useRef<{ x: number; y: number; left: number; top: number } | null>(null)
  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!e.isPrimary) {
      moved.current = true
      return
    }
    moved.current = false
    byFinger.current = true
    const el = scroller.current!
    hold.current = e.button === 0 ? { x: e.clientX, y: e.clientY, left: el.scrollLeft, top: el.scrollTop } : null
  }
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const h = hold.current
    if (!h || !e.isPrimary) return
    if (!moved.current && Math.hypot(e.clientX - h.x, e.clientY - h.y) <= SLIP) return
    const el = scroller.current!
    if (!moved.current) {
      moved.current = true
      if (e.pointerType === 'mouse') el.setPointerCapture?.(e.pointerId)
    }
    if (e.pointerType !== 'mouse') return
    el.classList.add('dragging')
    el.scrollLeft = h.left + h.x - e.clientX
    el.scrollTop = h.top + h.y - e.clientY
  }
  const onUp = () => {
    hold.current = null
    scroller.current?.classList.remove('dragging')
  }

  const twinkleSoon = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(twinkleSoon.current), [])
  const onScroll = () => {
    look()
    clearTimeout(twinkleSoon.current)
    twinkleSoon.current = setTimeout(twinkle, 160)
  }

  const onKey = (e: React.KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return
    if (e.key === '+' || e.key === '=') press(1)
    else if (e.key === '-') press(-1)
    else if (e.key === '0') press(0)
    else {
      const to = moveTo(e.key, current.current, squares.length, grid.cols, Math.max(1, Math.floor(scroller.current!.clientHeight / view.current.side)))
      if (to === null) return
      focusOn(to)
    }
    e.preventDefault()
  }

  const indexOf = (e: React.SyntheticEvent) => {
    const b = (e.target as Element).closest('button')
    return b ? Number(b.dataset.i) : null
  }
  const onClick = (e: React.MouseEvent) => {
    const i = indexOf(e)
    // from the keyboard there is no finger that slipped
    if (i === null || (moved.current && e.detail > 0)) return
    const all = buttons()
    all[current.current].tabIndex = -1
    current.current = i
    holds.current = squares[i].key
    all[i].tabIndex = 0
    // it was still gliding or settling: it stays at the size she sees now
    cancelAnimationFrame(gliding.current)
    if (base.current.side !== view.current.side) settle()
    const el = scroller.current!
    view.current.left = el.scrollLeft
    view.current.top = el.scrollTop
    onOpen(squares[i], all[i])
  }

  const acts = useRef<Acts>(null!)
  acts.current = {
    onClick,
    onKeyDown: onKey,
    onFocus: (e) => {
      const i = indexOf(e)
      if (i !== null && !byFinger.current) intoView(i)
    },
  }

  const atStart = still <= grid.start * 1.01
  const atEnd = still >= grid.full * 0.99
  /** The squares at the end that aren't there yet: no shadow and no wool before they are. */
  let laid = squares.length
  while (busy && laid > 0 && sewing!.bare.has(laid - 1)) laid--
  return (
    <div
      ref={root}
      className="blanket-window blanket-rose"
      hidden={hidden}
      onPointerDownCapture={() => {
        eaten.current = busy
        if (busy) finish()
      }}
      onClickCapture={(e) => {
        if (!busy && !(eaten.current && e.detail > 0)) return
        eaten.current = false
        e.stopPropagation()
        if (busy) finish()
      }}
    >
      <div ref={scroller} className="blanket-scroll" onScroll={onScroll} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
        <div ref={content} className="blanket-content">
          <div className={`blanket-flat${painted ? ' there' : ''}`} aria-hidden="true">
            <Shadow n={laid} grid={grid} />
            <FlatCanvas squares={squares} grid={grid} bare={busy ? sewing!.bare : undefined} />
            <div ref={yarn} className="blanket-yarn" />
            {free > 0 && !busy && <StillBusy col={grid.cols - free} row={grid.rows - 1} free={free} side={still} />}
            {sewing && <SewnOn squares={squares} sewing={sewing} cols={grid.cols} side={grid.start} onThere={() => setReady((n) => n + 1)} />}
          </div>
          {/* placed in percents, so another size leaves the hundreds of sparkles as they are */}
          <div ref={shines} className="blanket-shines" aria-hidden="true">
            <Shines squares={squares} cols={grid.cols} rows={grid.rows} bare={sewing?.bare} />
          </div>
          <SquareButtons ref={list} squares={squares} cols={grid.cols} on={acts} />
        </div>
      </div>
      <div ref={bar} className="blanket-bar" aria-hidden="true" hidden onPointerDown={(e) => {
        const el = scroller.current!
        const [from, top] = [e.clientY, el.scrollTop]
        const thumb = e.currentTarget
        thumb.setPointerCapture?.(e.pointerId)
        const way = Math.max(1, el.clientHeight - 12 - thumb.offsetHeight)
        thumb.onpointermove = (m) => void (el.scrollTop = top + ((m.clientY - from) / way) * (el.scrollHeight - el.clientHeight))
        thumb.onpointerup = thumb.onpointercancel = () => void (thumb.onpointermove = null)
      }} />
      <div className="blanket-zoom">
        <button type="button" className={ROUND} aria-label="Zoom out" disabled={atStart} onClick={() => press(-1)}>
          −
        </button>
        <button type="button" className={ROUND} aria-label="Zoom in" disabled={atEnd} onClick={() => press(1)}>
          +
        </button>
      </div>
      <p className="visually-hidden" role="status">
        {say}
      </p>
    </div>
  )
}

/** The sparkles of all sleep reads, not drawn again when only the zoom changes. */
const Shines = memo(function Shines({ squares, cols, rows, bare }: { squares: Finish[]; cols: number; rows: number; bare?: ReadonlySet<number> }) {
  return squares.map(
    (s, i) =>
      s.sleepRead &&
      !bare?.has(i) && (
        <span
          key={s.key}
          className="blanket-shine"
          data-col={i % cols}
          data-row={Math.floor(i / cols)}
          style={{ left: `${((i % cols) / cols) * 100}%`, top: `${(Math.floor(i / cols) / rows) * 100}%`, width: `${100 / cols}%`, height: `${100 / rows}%` }}
        >
          <Sparkles square={s} twinkle={0} />
        </span>
      ),
  )
})

interface Acts {
  onClick: (e: React.MouseEvent) => void
  onKeyDown: (e: React.KeyboardEvent) => void
  onFocus: (e: React.FocusEvent) => void
}
/**
 * The real list: one light, empty button per square. Drawn once, however much moves: what they do comes by
 * `on`, which stays the same object, so a zoom step doesn't go through all of them.
 */
const SquareButtons = memo(
  function SquareButtons({ ref, squares, cols, on }: { ref: React.Ref<HTMLUListElement>; squares: Finish[]; cols: number; on: React.RefObject<Acts> }) {
    return (
      <ul ref={ref} className="blanket-squares" aria-label="Squares, oldest first" style={{ '--cols': cols } as React.CSSProperties} onClick={(e) => on.current.onClick(e)} onKeyDown={(e) => on.current.onKeyDown(e)} onFocus={(e) => on.current.onFocus(e)}>
        {squares.map((s, i) => (
          <li key={s.key}>
            <button type="button" data-i={i} tabIndex={i ? -1 : 0} aria-label={squareName(s)} />
          </li>
        ))}
      </ul>
    )
  },
)

/** The new squares while they are sewn on: each comes from the lower right, and a thread runs round its edge. */
function SewnOn({ squares, sewing: { bare, step }, cols, side, onThere }: { squares: Finish[]; sewing: Sewing; cols: number; side: number; onThere: () => void }) {
  const places = [...bare].filter((i) => squares[i])
  const times = sewTimes(places.length)
  return places.map((i, n) => (
    <span
      key={squares[i].key}
      className={`blanket-sewn ${step}`}
      style={{ '--c': i % cols, '--r': Math.floor(i / cols), '--wait': `${times[n].delay}ms`, '--time': `${times[n].time}ms` } as React.CSSProperties}
    >
      <YarnSquare square={squares[i]} side={side} twinkle={0} onThere={onThere} />
      <svg viewBox="0 0 100 100" className="yarn-over">
        <rect x={0} y={0} width={100} height={100} rx={5} pathLength={1} />
        <rect x={0} y={0} width={100} height={100} rx={5} pathLength={1} />
      </svg>
    </span>
  ))
}

/** The free places of the last row: the cream thread curls on, with the hook over it and a ball of wool. */
function StillBusy({ col, row, free, side }: { col: number; row: number; free: number; side: number }) {
  const one = free === 1
  // in hundredths of a square, from the last square's free side
  const thread = one ? 'M3 49C16 42 30 28 44 24S74 20 74 36S40 52 44 34S70 20 82 38S82 70 70 88' : 'M3 49C14 36 24 18 44 18S72 38 58 52S26 60 32 40S70 14 88 36S92 78 76 80S70 60 96 58S118 62 128 60'
  const ball = one ? { left: 0.17, top: 0.68 } : { left: 1.13, top: 0.2 }
  return (
    <span className="blanket-busy" style={{ '--c': col, '--r': row } as React.CSSProperties}>
      <svg viewBox="0 0 100 100" className="yarn-over">
        <Thread d={thread} w={4.6} />
      </svg>
      <Ball colour={CREAM_WOOL} side={Math.round(side * 0.7)} style={{ left: `${ball.left * 100}%`, top: `${ball.top * 100}%`, width: '70%', height: '70%' }} />
      <svg viewBox="0 0 100 100" className="yarn-over">
        <Hook x={one ? 12 : 16} y={one ? 60 : 74} turn={one ? -30 : -24} length={one ? 88 : 108} />
      </svg>
    </span>
  )
}
