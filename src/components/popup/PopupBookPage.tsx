import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import type { PopupPage, PullTab, Scene, StandaloneBook } from '#/lib/popupBook'
import { MAX_TOUCHES, POPUP_DEMO_KEY, POPUP_START, TOUCH_WORD, bookText, demoStart, hasFlap, nightText, pageLabel, pageLine, pennantText, phoneStep, pieceText, popupPages, pullTabs } from '#/lib/popupBook'
import type { NightPiece } from '#/lib/bedtime'
import { playPageTurn, playPaperSlide } from '../games/gameSound'
import { mute } from '../ValleyArt'
import { Burst, FarHills, NearHills, NightPieceArt, NightPieceGlow, OpenBook, PALETTE, PagePrint, Paper, Pennant, PopupDefs, Ribbon, ScenePiece, SkyPanel, Touch, drawOrder, pennantSpot, pieceRow, touchSpot } from './PopupArt'
import type { Palette } from './PopupArt'

/**
 * 📖 My year › Look back › Pop-up book (in My books until T-0273; T-0237; made a real pop-up book with Hanna, 17 December 2026): the
 * open book lies tilted on the desk, and every paper piece is its own layer that stands up from
 * the page on a fold line, back rows first, casting a shadow on the page. Turning a season turns
 * the page over and the new pieces fold up (with a paper sound when her sounds are on). Pull-tabs
 * at the bottom edge move something in the scene. On a phone it shows one page at a time.
 * Series scenes stand on the left page, stand-alone books on the right; a busy season unfolds a
 * flap. Tapping a piece names its book under the book, with a button to open it.
 */

interface Props {
  books: Book[]
  onShowBook?: (id: string) => void
  today?: string
  /** her sounds' volume, 0 when sounds are off */
  volume?: number
  /** `← Look back` before the title: the Pop-up book is a page of My year › Look back (T-0273) */
  onBack?: () => void
}

interface Picked {
  key: string
  text: string
  bookId?: string
}

/** A page in paper units. */
const W = 500
const H = 600
/** Where the scenes' rows fold up from (front row), and how far back the other rows stand. */
const FRONT = 500
const ROW_BACK = [80, 40, 0] as const

/** The dev demo shelf starts the book a year earlier, so series grow over several seasons. */
function startFor(today: string): string {
  if (!import.meta.env.DEV) return POPUP_START
  try {
    return globalThis.localStorage?.getItem(POPUP_DEMO_KEY) === '1' ? demoStart(today) : POPUP_START
  } catch {
    return POPUP_START
  }
}

/** One page at a time below 600 px. */
function usePhone(): boolean {
  const [phone, setPhone] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.('(max-width: 600px)').matches)
  useEffect(() => {
    const m = window.matchMedia?.('(max-width: 600px)')
    if (!m) return
    const on = () => setPhone(m.matches)
    m.addEventListener?.('change', on)
    return () => m.removeEventListener?.('change', on)
  }, [])
  return phone
}

const press = (go: () => void) => (e: KeyboardEvent) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    go()
  }
}

const pct = (v: number, of: number) => `${(v / of) * 100}%`

/**
 * One standing paper layer, x..x+w on the page, folding up from the line `base` and h tall. It
 * lies flat on the page and stands up after `delay` ms; a soft shadow falls on the page behind it
 * and two glued tabs hold it at the fold.
 */
function Layer({ x, base, w, h, vb, delay, back = false, tabs = true, children }: { x: number; base: number; w: number; h: number; vb: string; delay: number; back?: boolean; tabs?: boolean; children: ReactNode }) {
  const style = { left: pct(x, W), top: pct(base - h, H), width: pct(w, W), height: pct(h, H), '--d': `${delay}ms` } as CSSProperties
  return (
    <div className={`popup-layer-wrap${back ? ' is-back' : ''}`} style={style}>
      <div className="popup-cast" aria-hidden="true" />
      {tabs && (
        <>
          <div className="popup-glue" style={{ left: '18%', height: pct(10, h) }} aria-hidden="true" />
          <div className="popup-glue" style={{ right: '18%', height: pct(10, h) }} aria-hidden="true" />
        </>
      )}
      <div className="popup-layer">
        <svg viewBox={vb} preserveAspectRatio="xMidYMax meet" overflow="visible">
          {children}
        </svg>
      </div>
    </div>
  )
}

/** A piece she can tap: a button in the drawing. */
function Tappable({ label, picked, onPick, children }: { label: string; picked: boolean; onPick: () => void; children: ReactNode }) {
  return (
    <g role="button" tabIndex={0} aria-label={label} aria-pressed={picked} className={`popup-piece${picked ? ' is-picked' : ''}`} onClick={onPick} onKeyDown={press(onPick)}>
      {children}
    </g>
  )
}

interface Shared {
  P: Palette
  season: PopupPage['season']
  f: string
  picked: string | null
  onPick: (p: Picked) => void
  pulled: ReadonlySet<string>
  start: number
}

/** A scene as three standing rows, back to front, centred on cx at scale s. */
function SceneLayers({ scene, cx, s, sh }: { scene: Scene; cx: number; s: number; sh: Shared }) {
  const { P, season, f, picked, onPick, pulled, start } = sh
  const shown = scene.pieces.slice(0, 8)
  const byN = new Map(shown.map((p) => [p.n, p]))
  const flag = scene.finishedDay ? pennantSpot(scene.kind, shown.length) : null
  const open = pulled.has(`door:${scene.key}`)
  const flying = pulled.has(`ship:${scene.key}`)
  return (
    <>
      {([0, 1, 2] as const).map((row) => {
        const ns = drawOrder(scene.kind).filter((n) => byN.has(n) && pieceRow(scene.kind, n) === row)
        const hasFlag = flag && pieceRow(scene.kind, flag.n) === row
        if (!ns.length && !hasFlag) return null
        const base = FRONT - ROW_BACK[row]
        // further back rows are cut a little smaller, as on a real pop-up page
        const k = s * (row === 0 ? 0.94 : 1)
        return (
          <Layer key={row} x={cx - 140 * k} base={base} w={280 * k} h={300 * k} vb="-140 -300 280 300" delay={start + (base - 250) * 1.6}>
            {row === 0 && scene.finishedHere && flag && <Burst x={flag.x + 14} y={flag.y - 30} P={P} />}
            <g className={scene.kind === 'ship' && row === 1 ? `popup-fly${flying ? ' is-flying' : ''}` : undefined}>
              <Paper f={`${f}-cut`}>
                {ns.map((n) => {
                  const piece = byN.get(n)!
                  const key = `${scene.key}:${n}`
                  return (
                    <Tappable key={n} label={pieceText(scene, piece)} picked={picked === key} onPick={() => onPick({ text: pieceText(scene, piece), bookId: piece.book.id, key })}>
                      <ScenePiece kind={scene.kind} n={n} P={P} season={season} open={n === 1 && open} />
                    </Tappable>
                  )
                })}
                {hasFlag && (
                  <Tappable label={pennantText(scene)} picked={picked === `${scene.key}:flag`} onPick={() => onPick({ text: pennantText(scene), key: `${scene.key}:flag` })}>
                    <Pennant x={flag.x} y={flag.y} P={P} />
                  </Tappable>
                )}
              </Paper>
            </g>
          </Layer>
        )
      })}
    </>
  )
}

function BookLayer({ b, cx, base, s, sh }: { b: StandaloneBook; cx: number; base: number; s: number; sh: Shared }) {
  const key = `book:${b.book.id}:${b.day}`
  const { P, f, picked, onPick, start } = sh
  return (
    <Layer x={cx - 62 * s} base={base} w={124 * s} h={80 * s} vb="-62 -80 124 80" delay={start + (base - 250) * 1.6 + cx * 0.3}>
      <Paper f={`${f}-cut`}>
        <Tappable label={bookText(b)} picked={picked === key} onPick={() => onPick({ text: bookText(b), bookId: b.book.id, key })}>
          <OpenBook cover={mute(b.book.color || '#8a7058', 0.28)} P={P} />
        </Tappable>
      </Paper>
    </Layer>
  )
}

/** The night row (T-0226): where it folds up from, behind the scenes and books, and how tall it is. */
const NIGHT_BASE = 414
const NIGHT_H = 150

/** A night piece's spot along the night row: spread evenly, a little uneven, the moons and stars on sticks of different heights. */
function nightSpot(i: number, n: number): { x: number; tall: number } {
  const step = (W - 56) / Math.max(n, 1)
  const wobble = (((i * 53) % 11) - 5) * Math.min(1.6, step / 30)
  return { x: 28 + step * (i + 0.5) + wobble, tall: ((i * 7) % 5) / 4 }
}

/**
 * The sleep-read nights of the season (T-0226, Hanna 17 December 2026): a row of paper night
 * pieces, each softly glowing (a lit window, a lantern, a little moon or stars), standing up
 * between the hills and the scenes. Each names its night when tapped.
 */
function NightRow({ nights, sh }: { nights: readonly NightPiece[]; sh: Shared }) {
  const { P, f, picked, onPick, start } = sh
  if (!nights.length) return null
  const spots = nights.map((_, i) => nightSpot(i, nights.length))
  return (
    <Layer x={0} base={NIGHT_BASE} w={W} h={NIGHT_H} vb={`0 -${NIGHT_H} ${W} ${NIGHT_H}`} delay={start + 300} tabs={false}>
      <g aria-hidden="true">
        {nights.map((nt, i) => (
          <g key={nt.day} transform={`translate(${spots[i].x} 0)`}>
            <NightPieceGlow kind={nt.kind} tall={spots[i].tall} f={f} />
          </g>
        ))}
      </g>
      <g role="group" aria-label={`${nights.length} ${nights.length === 1 ? 'night' : 'nights'} read to sleep`}>
        <Paper f={`${f}-cut`}>
          {nights.map((nt, i) => {
            const key = `night:${nt.day}`
            return (
              <g key={nt.day} transform={`translate(${spots[i].x} 0)`}>
                <Tappable label={nightText(nt)} picked={picked === key} onPick={() => onPick({ text: nightText(nt), bookId: nt.book.id, key })}>
                  <NightPieceArt kind={nt.kind} P={P} tall={spots[i].tall} />
                </Tappable>
              </g>
            )
          })}
        </Paper>
      </g>
    </Layer>
  )
}

/** Spots for stand-alone books on a page: the front row first, then the row behind it. */
function bookSpots(n: number): Array<{ cx: number; base: number; s: number }> {
  const front = [0.2, 0.5, 0.8].map((k) => ({ cx: W * k, base: 540, s: 1.15 }))
  const back = [0.3, 0.7, 0.5].map((k) => ({ cx: W * k, base: 450, s: 1.0 }))
  return [...front, ...back].slice(0, n)
}

/** What stands on one side of the spread. */
interface SideItems {
  scenes: Scene[]
  books: StandaloneBook[]
  /** its share of the season's sleep-read nights */
  nights?: readonly NightPiece[]
}

/** One paper page of the spread (side 0 left, 1 right, 2 the flap). */
function PaperPage({ side, n, items, page, sky, sh, tabs, onPull, seed }: { side: number; n: number; items: SideItems; page: PopupPage; sky: { orb: boolean; touches: number[] }; sh: Shared; tabs: PullTab[]; onPull: (t: PullTab, on?: boolean) => void; seed: number }) {
  const { P, season, f, pulled } = sh
  const scenes = items.scenes.length === 1 ? [{ sc: items.scenes[0], cx: W / 2, s: 1.3 }] : items.scenes.map((sc, i) => ({ sc, cx: i === 0 ? 132 : 368, s: 0.95 }))
  const spots = items.scenes.length ? [] : bookSpots(items.books.length)
  const risen = pulled.has('sky')
  const style = { left: pct(side, n), width: pct(1, n) } as CSSProperties
  return (
    <div className={`popup-paper${side === 2 ? ' is-flap' : ''}`} style={style} role={side === 2 ? 'group' : undefined} aria-label={side === 2 ? `The fold-out flap of ${pageLabel(page.season, page.year)}` : undefined}>
      <PagePrint P={P} f={f} fold={side === 0 ? 'right' : 'left'}>
        {scenes.map(({ sc, cx, s }) => (
          <g key={sc.key}>
            <ellipse cx={cx} cy={FRONT - 34} rx={120 * s} ry={50} fill={P.near} opacity={0.3} />
            <Ribbon x={cx} y={FRONT + 50} text={sc.name} P={P} />
          </g>
        ))}
      </PagePrint>
      <Layer x={18} base={262} w={W - 36} h={215} vb={`0 0 ${W - 36} 215`} delay={sh.start} back>
        <SkyPanel w={W - 36} h={215} season={season} P={P} f={f} seed={seed} orb={sky.orb} risen={risen}>
          {sky.touches.length > 0 && (
            <g role="img" aria-label={`${sky.touches.length} paper ${TOUCH_WORD[season]}`}>
              <Paper f={`${f}-cut`}>
                {sky.touches.map((k) => (
                  <Touch key={k} season={season} P={P} {...touchSpot(k, W - 36)} />
                ))}
              </Paper>
            </g>
          )}
        </SkyPanel>
      </Layer>
      <Layer x={0} base={318} w={W} h={130} vb={`0 0 ${W} 130`} delay={sh.start + 110} tabs={false}>
        <FarHills w={W} h={130} season={season} P={P} f={f} seed={seed} />
      </Layer>
      <Layer x={0} base={392} w={W} h={74} vb={`0 0 ${W} 74`} delay={sh.start + 220} tabs={false}>
        <NearHills w={W} h={74} P={P} f={f} seed={seed} />
      </Layer>
      <NightRow nights={items.nights ?? []} sh={sh} />
      {scenes.map(({ sc, cx, s }) => (
        <SceneLayers key={sc.key} scene={sc} cx={cx} s={s} sh={sh} />
      ))}
      {spots.map((sp, i) => (
        <BookLayer key={`${items.books[i].book.id}-${items.books[i].day}`} b={items.books[i]} cx={sp.cx} base={sp.base} s={sp.s} sh={sh} />
      ))}
      {tabs.map((t) => (
        <PullTabButton key={t.kind} tab={t} on={pulled.has(t.kind === 'sun' || t.kind === 'moon' ? 'sky' : `${t.kind}:${t.scene}`)} onPull={onPull} />
      ))}
    </div>
  )
}

/** A paper pull-tab sticking out of the page's bottom edge: tap it, or pull it down (and push it back). */
function PullTabButton({ tab, on, onPull }: { tab: PullTab; on: boolean; onPull: (t: PullTab, on?: boolean) => void }) {
  const drag = useRef<{ y: number; done: boolean } | null>(null)
  const down = (e: ReactPointerEvent) => {
    e.stopPropagation()
    drag.current = { y: e.clientY, done: false }
  }
  const move = (e: ReactPointerEvent) => {
    const d = drag.current
    if (!d || d.done) return
    const dy = e.clientY - d.y
    if (Math.abs(dy) > 14) {
      d.done = true
      onPull(tab, dy > 0)
    }
  }
  const click = () => {
    const d = drag.current
    drag.current = null
    if (d?.done) return
    onPull(tab)
  }
  return (
    <button
      type="button"
      className={`popup-pull${on ? ' is-pulled' : ''}`}
      style={{ left: tab.side === 0 ? '22%' : '62%' }}
      aria-pressed={on}
      aria-label={`Pull the tab: ${tab.what}`}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={(e) => e.stopPropagation()}
      onClick={click}
    >
      <span className="popup-pull-slot" aria-hidden="true" />
      <span className="popup-pull-tab" aria-hidden="true">
        pull <span className="popup-pull-arrow">⇣</span>
      </span>
    </button>
  )
}

export function PopupBookPage({ books, onShowBook, today = localDay(), volume = 0, onBack }: Props) {
  const raw = useId().replace(/[^a-zA-Z0-9]/g, '')
  const f = `pop${raw}`
  const pages = useMemo(() => popupPages(books, today, startFor(today)), [books, today])
  const phone = usePhone()
  const [at, setAt] = useState(() => Math.max(0, pages.length - 1))
  const [side, setSide] = useState(0)
  const [turn, setTurn] = useState<{ dir: 1 | -1; n: number } | null>(null)
  const [flapOpen, setFlapOpen] = useState(false)
  const [picked, setPicked] = useState<Picked | null>(null)
  const [pulled, setPulled] = useState<ReadonlySet<string>>(new Set())
  const swipe = useRef<{ x: number; y: number } | null>(null)
  const swiped = useRef(false)
  const i = Math.min(at, pages.length - 1)
  const page = pages[i]
  if (!page) return null
  const P = PALETTE[page.season]
  const label = pageLabel(page.season, page.year)
  const flap = hasFlap(page)
  const sides = flap && flapOpen ? 3 : 2
  const shownSide = phone ? Math.min(side, sides - 1) : 0

  const turnTo = (to: number, dir: 1 | -1, toSide: number) => {
    if (to < 0 || to >= pages.length) return
    setAt(to)
    setSide(toSide)
    setTurn((t) => ({ dir, n: (t?.n ?? 0) + 1 }))
    setFlapOpen(false)
    setPicked(null)
    setPulled(new Set())
    const next = pages[to]
    playPageTurn(volume, next.scenes.length * 2 + Math.min(3, next.books.length))
  }
  const go = (dir: 1 | -1) => turnTo(i + dir, dir, 0)
  /** A phone step: the other side of the spread, or the next season. */
  const step = (dir: 1 | -1) => {
    const to = phoneStep({ at: i, side: shownSide }, dir, pages.length, sides)
    if (!to) return
    if (to.at === i) {
      setSide(to.side)
      setPicked(null)
    } else turnTo(to.at, dir, to.side)
  }
  const stepLabel = (dir: 1 | -1): string => {
    const to = phoneStep({ at: i, side: shownSide }, dir, pages.length, sides)
    if (!to) return dir > 0 ? 'No later page' : 'No earlier page'
    if (to.at === i) return to.side === 2 ? 'On to the fold-out flap' : to.side === 1 ? 'On to the right page' : 'Back to the left page'
    return `${dir > 0 ? 'Turn to' : 'Turn back to'} ${pageLabel(pages[to.at].season, pages[to.at].year)}`
  }
  const prev = pages[i - 1]
  const next = pages[i + 1]
  const touches = Math.min(MAX_TOUCHES, page.days)
  // left page: the series; right page: the books (both on one page when one side is empty)
  // the sleep-read nights take turns between the two pages
  const nights = { left: page.nights.filter((_, k) => k % 2 === 0), right: page.nights.filter((_, k) => k % 2 === 1) }
  const left: SideItems = page.scenes.length ? { scenes: page.scenes, books: [], nights: nights.left } : { scenes: [], books: page.books.slice(0, 3), nights: nights.left }
  const right: SideItems = page.scenes.length ? { scenes: [], books: page.books, nights: nights.right } : { scenes: [], books: page.books.slice(3), nights: nights.right }
  const flapItems: SideItems = { scenes: page.flap.scenes.slice(0, 2), books: page.flap.scenes.length ? [] : page.flap.books }
  const pick = (p: Picked) => {
    if (swiped.current) return
    setPicked((now) => (now?.key === p.key ? null : p))
  }
  const tabs = pullTabs(page)
  const pull = (t: PullTab, on?: boolean) => {
    const key = t.kind === 'sun' || t.kind === 'moon' ? 'sky' : `${t.kind}:${t.scene}`
    setPulled((now) => {
      const want = on ?? !now.has(key)
      if (want === now.has(key)) return now
      const out = new Set(now)
      if (want) out.add(key)
      else out.delete(key)
      return out
    })
    playPaperSlide(volume)
  }
  // a freshly opened book unfolds at once; after a turn, the pieces wait for the leaf
  const start = turn ? 520 : 120
  const sh: Shared = { P, season: page.season, f, picked: picked?.key ?? null, onPick: pick, pulled, start }
  const allTouches = Array.from({ length: touches }, (_, k) => k)

  const swipeDown = (e: ReactPointerEvent) => {
    swipe.current = { x: e.clientX, y: e.clientY }
    swiped.current = false
  }
  const swipeUp = (e: ReactPointerEvent) => {
    const s = swipe.current
    swipe.current = null
    if (!s || !phone) return
    const dx = e.clientX - s.x
    const dy = e.clientY - s.y
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      swiped.current = true
      step(dx < 0 ? 1 : -1)
      setTimeout(() => (swiped.current = false), 0)
    }
  }

  const bookStyle = {
    '--n': sides,
    '--shown': phone ? 1 : sides,
    '--side': shownSide,
    aspectRatio: `${sides * 5} / 6`,
  } as CSSProperties

  return (
    <div className="dashboard popup-page">
      {onBack && (
        <div className="popup-back">
          {/* the look of the page's own round ‹ › buttons: light paper, dark words, 44 px tall */}
          <button type="button" className="btn popup-turn-btn" onClick={onBack}>
            ← Look back
          </button>
        </div>
      )}
      <header className="popup-head">
        {phone ? (
          <button type="button" className="btn popup-turn-btn" disabled={!phoneStep({ at: i, side: shownSide }, -1, pages.length, sides)} onClick={() => step(-1)} aria-label={stepLabel(-1)}>
            ‹
          </button>
        ) : (
          <button type="button" className="btn popup-turn-btn" disabled={!prev} onClick={() => go(-1)} aria-label={prev ? `Turn back to ${pageLabel(prev.season, prev.year)}` : 'No earlier page'}>
            ‹ <span className="popup-turn-name">{prev ? prev.season[0].toUpperCase() + prev.season.slice(1) : ''}</span>
          </button>
        )}
        <div className="popup-title">
          <h2 aria-live="polite">{label}</h2>
          <p className="popup-line">{pageLine(page)}</p>
          {phone && (
            <p className="popup-sides" aria-live="polite">
              {['left page', 'right page', 'the flap'].slice(0, sides).map((w, k) => (
                <span key={w} className={k === shownSide ? 'is-on' : undefined} aria-hidden={k !== shownSide}>
                  {k === shownSide ? w : '•'}
                </span>
              ))}
            </p>
          )}
        </div>
        {phone ? (
          <button type="button" className="btn popup-turn-btn" disabled={!phoneStep({ at: i, side: shownSide }, 1, pages.length, sides)} onClick={() => step(1)} aria-label={stepLabel(1)}>
            ›
          </button>
        ) : (
          <button type="button" className="btn popup-turn-btn" disabled={!next} onClick={() => go(1)} aria-label={next ? `Turn to ${pageLabel(next.season, next.year)}` : 'No later page'}>
            <span className="popup-turn-name">{next ? next.season[0].toUpperCase() + next.season.slice(1) : ''}</span> ›
          </button>
        )}
      </header>

      <div className={`popup-stage${flapOpen ? ' has-flap' : ''}${phone ? ' is-phone' : ''}`}>
        <svg className="popup-defs" width="0" height="0" aria-hidden="true" focusable="false">
          <PopupDefs id={f} />
        </svg>
        <div className="popup-view" onPointerDown={swipeDown} onPointerUp={swipeUp} onPointerCancel={() => (swipe.current = null)}>
          <div className="popup-book" key={`${page.year}-${page.season}`} style={bookStyle} role="group" aria-label={`Pop-up book, ${label}: ${pageLine(page)}`}>
            <div className="popup-boards" style={{ background: P.boards }} aria-hidden="true" />
            <PaperPage side={0} n={sides} items={left} page={page} sky={{ orb: false, touches: allTouches.filter((k) => k % 2 === 0) }} sh={sh} tabs={tabs.filter((t) => t.side === 0)} onPull={pull} seed={page.year + 1} />
            <PaperPage side={1} n={sides} items={right} page={page} sky={{ orb: true, touches: allTouches.filter((k) => k % 2 === 1) }} sh={sh} tabs={tabs.filter((t) => t.side === 1)} onPull={pull} seed={page.year + 3} />
            {sides === 3 && <PaperPage side={2} n={sides} items={flapItems} page={page} sky={{ orb: false, touches: [] }} sh={{ ...sh, start: sh.start + 500 }} tabs={[]} onPull={pull} seed={page.year + 5} />}
            {turn && <div key={turn.n} className={`popup-leaf ${turn.dir > 0 ? 'is-next' : 'is-prev'}`} style={{ left: pct(turn.dir > 0 ? 1 : 0, sides), width: pct(1, sides) }} aria-hidden="true" />}
          </div>
        </div>
        {flap && flapOpen && page.flap.scenes.length > 0 && page.flap.books.length > 0 && (
          <ul className="popup-flap-more">
            {page.flap.books.map((b) => (
              <li key={`${b.book.id}-${b.day}`}>
                <button type="button" className="btn" onClick={() => onShowBook?.(b.book.id)}>
                  {bookText(b)}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="popup-under">
        {flap && (
          <button
            type="button"
            className="btn popup-flap-btn"
            aria-expanded={flapOpen}
            onClick={() => {
              const open = !flapOpen
              setFlapOpen(open)
              if (phone) setSide(open ? 2 : Math.min(side, 1))
              playPaperSlide(volume)
            }}
          >
            {flapOpen ? 'Fold the flap back' : 'Unfold the flap ›'}
          </button>
        )}
        {picked ? (
          <div className="popup-card" role="status">
            <p>{picked.text}</p>
            <div className="popup-card-actions">
              {picked.bookId && onShowBook && (
                <button type="button" className="btn primary" onClick={() => onShowBook(picked.bookId!)}>
                  Open the book
                </button>
              )}
              <button type="button" className="btn" onClick={() => setPicked(null)} aria-label="Close">
                ×
              </button>
            </div>
          </div>
        ) : (
          <p className="popup-hint muted">Tap a piece to see its book, or pull a paper tab.</p>
        )}
      </div>
    </div>
  )
}
