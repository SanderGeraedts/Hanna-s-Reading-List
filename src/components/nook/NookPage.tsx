import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import {
  PIECES,
  SPOTS,
  basketOf,
  closePast,
  cornerOf,
  describeCorner,
  earnedIn,
  forSpot,
  graceYear,
  headerLine,
  keepPiece,
  nextPieceText,
  nookLook,
  nookOpen,
  offerFor,
  pastYears,
  placePiece,
  spotOf,
  waitingOf,
  withCorner,
} from '#/lib/nook'
import type { Corner, NookLook } from '#/lib/nook'
import { nookDemoBooks } from '#/lib/nookDemo'
import { useKeptDays } from '../KeptDaysContext'
import { PlushFelt } from '../PlushFelt'
import { useNook, nookPreview } from '../useNook'
import { NookScene, PieceArt, pieceLower } from './NookArt'
import { Daybed, QuiltDialog } from './NookQuilt'

interface Props {
  books: Book[]
  accountId?: string | null
  /** for tests: the page's clock */
  now?: Date
}

const WINTER_DAY: NookLook = { evening: false, season: 'winter' }

/** The clock and the look, checked every minute (starts from `now` in tests). */
function useClock(given?: Date): { today: string; look: NookLook } {
  const read = () => {
    const d = given ?? new Date()
    const dev = import.meta.env.DEV && import.meta.env.MODE !== 'test'
    return { today: localDay(d), look: nookLook(d, typeof location === 'undefined' ? '' : location.search, dev) }
  }
  const [state, setState] = useState(read)
  useEffect(() => {
    if (given) return
    const timer = window.setInterval(() => setState(read), 60_000)
    return () => clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [given])
  return state
}

const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/**
 * The 🛋️ Reading nook page (Hanna, 24 December 2026, T-0254): this year's felt corner, the pick of
 * three for every piece she earned, the Basket and the Past corners. Before 1 January 2027 the bare
 * room waits behind a felt curtain.
 */
export function NookPage({ books: realBooks, accountId = null, now }: Props) {
  const preview = nookPreview()
  const keptDays = useKeptDays()
  const books = useMemo(() => (preview ? nookDemoBooks(preview) : realBooks), [preview, realBooks])
  const days = preview ? undefined : keptDays
  const { today, look } = useClock(now)
  const year = Number(today.slice(0, 4))
  const grace = graceYear(today)
  const store = useNook(accountId)
  const nook = useMemo(() => closePast(store.nook, today), [store.nook, today])
  const felt = `nook-felt-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`

  const corner = cornerOf(nook, year)
  const earned = useMemo(() => earnedIn(books, year, days), [books, year, days])
  const waiting = waitingOf(earned, corner)
  const graceCorner = grace ? cornerOf(nook, grace) : null
  const graceWaiting = useMemo(() => (grace && graceCorner ? waitingOf(earnedIn(books, grace, days), graceCorner) : 0), [books, grace, graceCorner, days])

  const [picking, setPicking] = useState<number | null>(null)
  const [sheet, setSheet] = useState<number | null>(null)
  const [viewing, setViewing] = useState<number | null>(null)
  const [popped, setPopped] = useState<number | null>(null)
  const [pulse, setPulse] = useState<number | null>(null)
  const [live, setLive] = useState('')
  const [quiltYear, setQuiltYear] = useState<number | null>(null)

  useEffect(() => {
    if (popped === null) return
    const t = window.setTimeout(() => setPopped(null), 700)
    return () => clearTimeout(t)
  }, [popped])
  useEffect(() => {
    if (pulse === null) return
    const t = window.setTimeout(() => setPulse(null), 1400)
    return () => clearTimeout(t)
  }, [pulse])

  const save = (y: number, c: Corner) => store.change((n) => withCorner(closePast(n, today), y, c, Date.now()))

  const keep = (y: number, piece: number) => {
    const c = cornerOf(nook, y)
    const r = keepPiece(c, piece)
    if (r.corner === c) return
    save(y, r.corner)
    const name = PIECES[piece]
    if (r.placed) {
      if (y === year) setPopped(spotOf(piece))
      setLive(`${name} is in the ${SPOTS[spotOf(piece)].name.toLowerCase()}`)
    } else setLive(`${name} is in your ${y === year ? '' : `${y} `}basket`)
  }

  const place = (spot: number, piece: number | null) => {
    save(year, placePiece(corner, spot, piece))
    const name = SPOTS[spot].name.toLowerCase()
    setLive(piece === null ? `The ${name} is empty` : `${PIECES[piece]} is in the ${name}`)
    setSheet(null)
  }

  const open = nookOpen(today)
  const full = corner.kept.length >= PIECES.length
  const past = pastYears(today)

  const quiltDialog = quiltYear !== null && <QuiltDialog books={books} year={quiltYear} kept={days} felt={felt} today={today} onClose={() => setQuiltYear(null)} />

  if (viewing !== null) {
    const c = cornerOf(nook, viewing)
    return (
      <div className="dashboard">
        <div className="nook-page">
          <FeltDefs id={felt} />
          <header className="challenges-head">
            <h1>🛋️ Your {viewing} corner</h1>
          </header>
          <div className="nook-picture nook-picture-past">
            <NookScene corner={c} look={WINTER_DAY} felt={felt} outlines={false} label={describeCorner(viewing, c)} />
          </div>
          <p className="nook-card nook-past-text">{describeCorner(viewing, c)}</p>
          <Daybed books={books} year={viewing} kept={days} felt={felt} onOpen={() => setQuiltYear(viewing)} />
          <button type="button" className="btn nook-back" onClick={() => setViewing(null)} autoFocus>
            ← Back to {year}
          </button>
        </div>
        {quiltDialog}
      </div>
    )
  }

  return (
    <div className="dashboard">
      <div className="nook-page">
        <FeltDefs id={felt} />
        <header className="challenges-head">
          <h1>🛋️ Reading nook</h1>
        </header>
        {open ? (
          <>
            <p className="nook-line">{headerLine(year, corner, waiting)}</p>
            <p className="nook-explain">A piece for every book you finish, every 300 pages and every 3 reading days.</p>
          </>
        ) : (
          <p className="nook-line">Your reading nook opens on 1 January 2027.</p>
        )}

        <div className="nook-layout">
          <div className="nook-picture">
            <NookScene
              corner={open ? corner : { kept: [], spots: corner.spots.map(() => null) }}
              look={look}
              felt={felt}
              curtain={!open}
              onSpot={open ? (s) => setSheet(s) : undefined}
              popped={popped}
              pulse={pulse}
              label={open ? `Your ${year} reading nook` : 'Your reading nook, behind a curtain'}
            />
          </div>

          {open && <Daybed books={books} year={year} kept={days} felt={felt} onOpen={() => setQuiltYear(year)} />}

          {open && (
            <div className="nook-side nook-card">
              {corner.kept.length === 0 && waiting === 0 && (
                <p className="nook-empty-text">Your {year} corner is empty. Finish a book, read 300 pages or read on 3 days, and you pick your first piece.</p>
              )}
              {full && <p className="nook-full-text">Your corner has every piece of {year} 🧶</p>}
              {!full && waiting > 0 && (
                <button type="button" className="btn primary nook-pick" onClick={() => setPicking(year)}>
                  ✨ Pick a piece ({waiting} waiting)
                </button>
              )}
              {grace !== null && graceWaiting > 0 && (
                <button type="button" className="btn nook-pick" onClick={() => setPicking(grace)}>
                  ✨ {graceWaiting} {graceWaiting === 1 ? 'piece' : 'pieces'} waiting from {grace}
                </button>
              )}
              <Basket
                corner={corner}
                felt={felt}
                onPiece={(p) => {
                  setPulse(spotOf(p))
                  setSheet(spotOf(p))
                }}
              />
              {!full && <p className="nook-next">{nextPieceText(earned)}</p>}
            </div>
          )}

          {past.length > 0 && (
            <section className="nook-past" aria-labelledby={`${felt}-past`}>
              <h2 id={`${felt}-past`}>Past corners</h2>
              <ul className="nook-past-row">
                {past.map((y) => {
                  const c = cornerOf(nook, y)
                  return (
                    <li key={y}>
                      <button type="button" className="nook-frame" onClick={() => setViewing(y)} aria-label={`${describeCorner(y, c)} Show it large`}>
                        <NookScene corner={c} look={WINTER_DAY} outlines={false} label={`${y}`} />
                        <span>{y}</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>
          )}
        </div>
        <p className="visually-hidden" aria-live="polite">
          {live}
        </p>
      </div>

      {picking !== null && (
        <PickDialog
          year={picking}
          corner={cornerOf(nook, picking)}
          waiting={picking === year ? waiting : graceWaiting}
          felt={felt}
          onKeep={(p) => keep(picking, p)}
          onClose={() => setPicking(null)}
        />
      )}
      {quiltDialog}
      {sheet !== null && <SpotSheet spot={sheet} corner={corner} felt={felt} onPlace={(p) => place(sheet, p)} onClose={() => setSheet(null)} />}
    </div>
  )
}

function FeltDefs({ id }: { id: string }) {
  return (
    <svg className="nook-defs" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        <PlushFelt id={id} shadow={0.28} />
      </defs>
    </svg>
  )
}

function Basket({ corner, felt, onPiece }: { corner: Corner; felt: string; onPiece: (p: number) => void }) {
  const items = basketOf(corner)
  return (
    <section className="nook-basket" aria-label="Basket">
      <h2>🧺 Basket</h2>
      {items.length === 0 ? (
        <p className="nook-basket-empty">Nothing in your basket</p>
      ) : (
        <ul className="nook-basket-list">
          {items.map((p) => (
            <li key={p}>
              <button type="button" className="nook-basket-piece" onClick={() => onPiece(p)} aria-label={`${PIECES[p]}, ${forSpot(spotOf(p))}`}>
                <PieceArt piece={p} felt={felt} />
                <span>{PIECES[p]}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** A native modal dialog that opens on mount; Escape or a tap outside closes it. */
function useModal(onClose: () => void) {
  const ref = useRef<HTMLDialogElement>(null)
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
  return { ref, close }
}

function PickDialog({ year, corner, waiting, felt, onKeep, onClose }: { year: number; corner: Corner; waiting: number; felt: string; onKeep: (p: number) => void; onClose: () => void }) {
  const { ref, close } = useModal(onClose)
  const offer = offerFor(year, corner)
  const first = useRef<HTMLButtonElement>(null)
  const [picked, setPicked] = useState(0)
  useEffect(() => {
    if (waiting <= 0 || offer.length === 0) close()
    else first.current?.focus()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waiting, offer.length, corner.kept.length])
  const title = `${useId().replace(/[^a-zA-Z0-9_-]/g, '')}-pick`
  return (
    <dialog ref={ref} className="dialog nook-dialog" aria-labelledby={title} onClose={onClose} onClick={(e) => e.target === ref.current && close()}>
      <div className="dialog-body">
        <header className="dialog-header">
          <h2 id={title}>Pick a piece</h2>
        </header>
        {picked > 0 && waiting > 0 && <p className="nook-more">{waiting} more to pick</p>}
        <ul className="nook-offer">
          {offer.map((p, i) => (
            <li key={p}>
              <button
                ref={i === 0 ? first : undefined}
                type="button"
                className="nook-offer-card"
                aria-label={`Keep ${pieceLower(p)}, ${forSpot(spotOf(p))}`}
                onClick={() => {
                  setPicked((n) => n + 1)
                  onKeep(p)
                }}
              >
                <PieceArt piece={p} felt={felt} />
                <span className="nook-offer-name">
                  {PIECES[p]} · {forSpot(spotOf(p))}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <div className="nook-dialog-actions">
          <button type="button" className="btn" onClick={close}>
            {picked > 0 ? 'Done for now' : 'Later'}
          </button>
        </div>
      </div>
    </dialog>
  )
}

function SpotSheet({ spot, corner, felt, onPlace, onClose }: { spot: number; corner: Corner; felt: string; onPlace: (p: number | null) => void; onClose: () => void }) {
  const { ref, close } = useModal(onClose)
  const now = corner.spots[spot]
  const options = basketOf(corner).filter((p) => spotOf(p) === spot)
  const title = `${useId().replace(/[^a-zA-Z0-9_-]/g, '')}-spot`
  return (
    <dialog ref={ref} className="dialog nook-dialog nook-sheet" aria-labelledby={title} onClose={onClose} onClick={(e) => e.target === ref.current && close()}>
      <div className="dialog-body">
        <header className="dialog-header">
          <h2 id={title}>{SPOTS[spot].name}</h2>
          <button type="button" className="icon-btn" onClick={close} aria-label="Close">
            ×
          </button>
        </header>
        {now !== null ? (
          <div className="nook-sheet-now">
            <PieceArt piece={now} felt={felt} />
            <span>{PIECES[now]} is here now</span>
          </div>
        ) : (
          <p className="nook-sheet-now">Nothing here yet</p>
        )}
        {options.length > 0 ? (
          <ul className="nook-offer">
            {options.map((p) => (
              <li key={p}>
                <button type="button" className="nook-offer-card" onClick={() => onPlace(p)} aria-label={`Put in ${pieceLower(p)}`}>
                  <PieceArt piece={p} felt={felt} />
                  <span className="nook-offer-name">{PIECES[p]}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="nook-sheet-none">{sentence(`no pieces ${forSpot(spot)} in your basket`)}</p>
        )}
        <div className="nook-dialog-actions">
          {now !== null && (
            <button type="button" className="btn" onClick={() => onPlace(null)}>
              Leave empty
            </button>
          )}
        </div>
      </div>
    </dialog>
  )
}
