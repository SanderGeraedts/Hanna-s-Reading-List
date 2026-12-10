import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import type { Book } from '#/lib/library'
import type { Plant } from '#/lib/garden/garden'
import { EMPTY_PILE, WATER_AGAIN, WATER_DONE, greenhouseLabel, plantedOutLine } from '#/lib/garden/greenhouse'
import type { Seedling } from '#/lib/garden/greenhouse'
import { PILE_CAP } from '#/lib/someday'
import { kindOf } from '#/lib/garden/plants'
import { PlantShape } from './plantSvg'
import type { GreenhouseState } from './useGreenhouse'
import type { Place } from './gardenView'

/**
 * The greenhouse in the garden's corner (T-0188): a small glass house drawn flat over the garden, on
 * the phone and over the 3D garden alike (the 3D garden is at its triangle cap, so nothing here is
 * 3D). Tapping it opens the inside: the book she is reading as the biggest seedling, a pot per pile
 * book, and her Someday books as seed packets. A tap names a pot or a packet; a second tap opens the
 * book's card, as on the shelf and in the aquarium. A watering can, once a day on this device, makes
 * the seedlings perk up: fun only, nothing counts.
 */

/** The glass house on the garden: its own button, in the top-left corner of the stage. */
export function GreenhouseDoor({ state, onOpen, inline }: { state: GreenhouseState; onOpen: () => void; inline?: boolean }) {
  return (
    <button type="button" className={`gh-door${inline ? ' inline' : ''}`} aria-label={`${greenhouseLabel(state.view)}. Open the greenhouse`} onClick={onOpen}>
      <GlassHouse pots={state.view.reading.length + state.view.pile.length} />
      {inline && <span className="gh-door-name">Greenhouse</span>}
    </button>
  )
}

/** The little glass house: a pitched roof of panes, a door, and a hint of green inside. */
function GlassHouse({ pots }: { pots: number }) {
  const green = Math.min(5, pots)
  return (
    <svg viewBox="0 0 60 52" className="gh-house" aria-hidden="true">
      <path d="M4 22 L30 4 L56 22 L56 50 L4 50 Z" fill="#d9f0ec" fillOpacity={0.72} stroke="#f7fbf7" strokeWidth={2} strokeLinejoin="round" />
      {/* green leaves behind the glass, one per seedling, up to five */}
      {Array.from({ length: green }, (_, i) => (
        <ellipse key={i} cx={12 + i * 9} cy={40 - (i % 2) * 4} rx={4} ry={5.5} fill="#6aa368" />
      ))}
      <path d="M4 22 L56 22 M18 13 L18 50 M42 13 L42 50 M4 36 L56 36" stroke="#f7fbf7" strokeWidth={1.4} />
      <rect x={25} y={32} width={10} height={18} rx={1} fill="#b9ddd5" stroke="#f7fbf7" strokeWidth={1.4} />
      <path d="M8 21 L24 10" stroke="#ffffff" strokeWidth={2.2} strokeLinecap="round" opacity={0.85} />
      <rect x={2} y={49} width={56} height={3} rx={1.5} fill="#8a6a4f" />
    </svg>
  )
}

/** A seedling as a plant of the garden: the same drawing, young, always in the greenhouse's summer. */
function asPlant(s: Seedling, perk: boolean): Plant {
  return {
    id: s.book.id,
    book: s.book,
    kind: s.kind,
    year: 0,
    reads: 1,
    growth: s.scale,
    stage: s.reading ? 'young' : 'sprout',
    scale: s.scale * (perk ? 1.12 : 1),
    night: false,
    blooming: false,
    bed: 0,
    spot: 0,
  }
}

function Pot({ seedling, perk }: { seedling: Seedling | null; perk: boolean }) {
  return (
    <svg viewBox="-0.7 -1.3 1.4 1.66" className="gh-pot-art" aria-hidden="true">
      {seedling && (
        <g className="gh-seedling">
          <PlantShape plant={asPlant(seedling, perk)} season="summer" compact />
        </g>
      )}
      <path d="M-0.36 0 L0.36 0 L0.28 0.34 L-0.28 0.34 Z" fill="#c4724a" />
      <rect x={-0.4} y={-0.05} width={0.8} height={0.1} rx={0.03} fill="#d58a5e" />
      <ellipse cx={0} cy={-0.02} rx={0.33} ry={0.04} fill="#5a4031" />
    </svg>
  )
}

/** A seed packet in the book's own colour, with a little picture of the plant it will be. */
function Packet({ book, flower, leaf }: { book: Book; flower: string; leaf: string }) {
  return (
    <svg viewBox="0 0 30 40" className="gh-packet-art" aria-hidden="true">
      <path d="M2 4 L28 4 L28 38 L2 38 Z" fill={book.color || '#c9b28f'} stroke="rgba(0, 0, 0, 0.18)" strokeWidth={0.8} />
      <path d="M2 4 L5 1 L8 4 L11 1 L14 4 L17 1 L20 4 L23 1 L26 4 L28 2 L28 4 Z" fill={book.color || '#c9b28f'} />
      <rect x={6} y={10} width={18} height={20} rx={2} fill="#fffaf0" />
      <path d="M15 27 L15 19" stroke={leaf} strokeWidth={1.4} strokeLinecap="round" />
      <ellipse cx={12.5} cy={23} rx={2.4} ry={1.2} fill={leaf} />
      <circle cx={15} cy={17} r={3} fill={flower} />
      <circle cx={15} cy={17} r={1.1} fill="#d9a85b" />
    </svg>
  )
}

interface ItemProps {
  title: string
  what: string
  active: boolean
  canOpen: boolean
  onTap: () => void
  className: string
  bookId?: string
  children: React.ReactNode
}

function Item({ title, what, active, canOpen, onTap, className, bookId, children }: ItemProps) {
  return (
    <li className={`gh-item ${className}${active ? ' active' : ''}`}>
      <button
        type="button"
        className="gh-item-btn"
        aria-label={`${title}, ${what}${active && canOpen ? ', tap again to open the book' : ''}`}
        aria-pressed={active}
        data-book={bookId}
        onClick={onTap}
      >
        {children}
      </button>
      {active && (
        <span className="gh-label" role="status">
          <span className="gh-label-title">{title}</span>
          {canOpen && <span className="gh-label-hint">tap again to open</span>}
        </span>
      )}
    </li>
  )
}

export function GreenhouseInside({
  state,
  onClose,
  onShowBook,
  reduce,
  inline,
}: {
  state: GreenhouseState
  onClose: () => void
  onShowBook?: (id: string) => void
  reduce: boolean
  /** in a card of its own rather than over the garden */
  inline?: boolean
}) {
  const { view } = state
  const [active, setActive] = useState<string | null>(null)
  const [line, setLine] = useState('')
  // the seedlings perk up for the rest of the day; the little bounce plays only when she waters
  const [splash, setSplash] = useState(0)
  const close = useRef<HTMLButtonElement>(null)
  const closeNow = useRef(onClose)
  closeNow.current = onClose
  useEffect(() => {
    // focus moves into the greenhouse once, as it opens; Escape closes it
    close.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeNow.current()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const tap = (key: string, bookId: string) => () => {
    if (active === key) {
      // the second tap: her book's card, as the shelf opens it
      if (onShowBook) onShowBook(bookId)
      else setActive(null)
      return
    }
    setActive(key)
  }
  const perk = state.watered
  const pots = (list: Seedling[], big: boolean) =>
    list.map((s) => (
      <Item
        key={s.book.id}
        title={s.book.title}
        what={big ? `the seedling you are reading, a young ${s.kind.name.toLowerCase()}` : `a seedling, a young ${s.kind.name.toLowerCase()}`}
        active={active === `pot:${s.book.id}`}
        canOpen={!!onShowBook}
        onTap={tap(`pot:${s.book.id}`, s.book.id)}
        className={big ? 'gh-pot big' : 'gh-pot'}
        bookId={s.book.id}
      >
        <Pot seedling={s} perk={perk} />
      </Item>
    ))

  return (
    <div
      className={`gh-inside${inline ? ' inline' : ''}${perk ? ' watered' : ''}${reduce ? ' still' : ''}`}
      role="dialog"
      aria-label="Greenhouse"
    >
      <div className="gh-head">
        <h2 className="gh-title">Greenhouse</h2>
        <button
          type="button"
          className={`btn small gh-water${perk ? ' done' : ''}`}
          aria-pressed={perk}
          onClick={() => {
            if (state.water()) {
              setSplash((n) => n + 1)
              setLine(WATER_DONE)
            } else setLine(WATER_AGAIN)
          }}
        >
          {perk ? '💧 Watered today' : '🚿 Water the seedlings'}
        </button>
        <button ref={close} type="button" className="btn icon small gh-close" aria-label="Close the greenhouse" onClick={onClose}>
          ×
        </button>
      </div>
      {line && <p className="small-text gh-line">{line}</p>}
      <div key={splash} className={`gh-rooms${splash > 0 && !reduce ? ' gh-perk' : ''}`}>
        {view.reading.length > 0 && (
          <section className="gh-shelf-row gh-reading" aria-label="Reading now">
            <p className="gh-shelf-name">Reading now</p>
            <ul className="gh-shelf">{pots(view.reading, true)}</ul>
          </section>
        )}
        <section className="gh-shelf-row gh-pile" aria-label="Your pile">
          <p className="gh-shelf-name">
            Your pile · {view.pile.length} / {PILE_CAP}
          </p>
          <ul className="gh-shelf">
            {pots(view.pile, false)}
            {Array.from({ length: view.empty }, (_, i) => (
              <li key={`empty-${i}`} className="gh-item gh-pot empty" aria-hidden="true">
                <Pot seedling={null} perk={false} />
              </li>
            ))}
          </ul>
          {view.pile.length === 0 && <p className="small-text gh-empty">{EMPTY_PILE}</p>}
        </section>
        <section className="gh-shelf-row gh-packets" aria-label="Seed packets: Someday">
          <p className="gh-shelf-name">Someday · seed packets</p>
          {view.packets.length > 0 ? (
            <ul className="gh-shelf">
              {view.packets.map((b) => {
                const kind = kindOf(b)
                return (
                  <Item
                    key={b.id}
                    title={b.title}
                    what={`a seed packet, a ${kind.name.toLowerCase()} one day`}
                    active={active === `packet:${b.id}`}
                    canOpen={!!onShowBook}
                    onTap={tap(`packet:${b.id}`, b.id)}
                    className="gh-packet"
                    bookId={b.id}
                  >
                    <Packet book={b} flower={kind.flower} leaf={kind.leaf} />
                  </Item>
                )
              })}
            </ul>
          ) : (
            <p className="small-text gh-empty">No seed packets yet.</p>
          )}
        </section>
      </div>
    </div>
  )
}

/** How long one pot takes to be carried out. */
export const CARRY_MS = 2400

/**
 * Planting out (T-0188): after a finish, on her next garden visit, the pot is carried out of the
 * greenhouse to where the book's plant stands, and becomes it, with "Planted out: <title>". One
 * pot after another; with reduced motion only the line.
 */
export function PlantingOut({ books, target, reduce }: { books: readonly Book[]; target: (id: string) => Place | null; reduce: boolean }) {
  const [at, setAt] = useState(0)
  useEffect(() => {
    if (reduce || at >= books.length) return
    const t = window.setTimeout(() => setAt((n) => n + 1), CARRY_MS)
    return () => window.clearTimeout(t)
  }, [at, books.length, reduce])
  if (reduce || at >= books.length) return null
  const book = books[at]
  const to = target(book.id) ?? { left: 50, top: 55 }
  const style = { '--gh-to-l': `${to.left}%`, '--gh-to-t': `${to.top}%` } as CSSProperties
  return (
    <div className="gh-carry-layer" aria-hidden="true">
      <span key={book.id} className="gh-carry" style={style}>
        <svg viewBox="-0.7 -0.5 1.4 0.9" className="gh-carry-pot">
          <path d="M0 -0.02 L0 -0.32" stroke="#4e7f4a" strokeWidth={0.05} strokeLinecap="round" />
          <ellipse cx={-0.09} cy={-0.26} rx={0.1} ry={0.055} fill="#6aa368" />
          <ellipse cx={0.09} cy={-0.3} rx={0.1} ry={0.055} fill="#6aa368" />
          <path d="M-0.36 0 L0.36 0 L0.28 0.34 L-0.28 0.34 Z" fill="#c4724a" />
          <rect x={-0.4} y={-0.05} width={0.8} height={0.1} rx={0.03} fill="#d58a5e" />
        </svg>
      </span>
      <span key={`ring-${book.id}`} className="gh-carry-ring" style={{ left: `${to.left}%`, top: `${to.top}%` }} />
      <span key={`say-${book.id}`} className="gh-carry-say" style={{ left: `${to.left}%`, top: `${to.top}%` }}>
        {plantedOutLine([book.title])}
      </span>
    </div>
  )
}

/** Where the garden has nothing drawn yet: the greenhouse as a card of its own, opening in place. */
export function GreenhouseCard({ state, onShowBook, reduce }: { state: GreenhouseState; onShowBook?: (id: string) => void; reduce: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <section className="dash-card gh-card" aria-label="Greenhouse">
      {open ? (
        <GreenhouseInside state={state} onClose={() => setOpen(false)} onShowBook={onShowBook} reduce={reduce} inline />
      ) : (
        <GreenhouseDoor state={state} onOpen={() => setOpen(true)} inline />
      )}
    </section>
  )
}
