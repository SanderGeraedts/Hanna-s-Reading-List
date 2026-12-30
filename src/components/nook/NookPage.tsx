import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import {
  PIECES,
  SLEEPING_DOG,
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
import { allFinishes, blanketOnBed, onTheHook, opensOn, pastBlanket } from '#/lib/blanket/finishes'
import type { Shown } from '#/lib/blanket/finishes'
import { isBlanketPreview, previewHasDog } from '#/lib/blanketDemo'
import { nookDemoBooks } from '#/lib/nookDemo'
import { useKeptDays } from '../KeptDaysContext'
import { Dialog, DialogFoot } from '../Dialog'
import { PlushFelt } from '../PlushFelt'
import { useNook, nookPreview } from '../useNook'
import { NookScene, PieceArt, pieceLower } from './NookArt'
import { BasketDialog } from '../blanket/BasketDialog'
import { BedCard } from '../blanket/BedCard'
import { BlanketDialog } from '../blanket/BlanketDialog'
import { DEFAULT_COLOURS, useDog } from '../dog/DogContext'

interface Props {
  books: Book[]
  accountId?: string | null
  onShowBook?: (id: string) => void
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
export function NookPage({ books: realBooks, accountId = null, onShowBook, now }: Props) {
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
  const [blanket, setBlanket] = useState<Shown | null>(null)
  /** The wool basket: open, or open at one book. */
  const [wool, setWool] = useState<{ book?: string } | null>(null)

  const finishes = useMemo(() => allFinishes(books), [books])
  const bed = useMemo(() => blanketOnBed(finishes, year), [finishes, year])
  const hook = useMemo(() => onTheHook(books), [books])
  const met = useDog()
  const lent = isBlanketPreview(preview) && previewHasDog(preview) ? { name: 'Luna', colours: DEFAULT_COLOURS } : null
  // while her earned Sleeping dog lies by the chair, she isn't on the bed too
  const dog = corner.spots[spotOf(SLEEPING_DOG)] === SLEEPING_DOG ? null : (lent ?? (met?.met ? met : null))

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

  const blanketDialog = blanket !== null && (
    <BlanketDialog books={books} all={finishes} first={blanket} today={today} accountId={accountId} preview={preview} kept={days} onShowBook={onShowBook} onClose={() => setBlanket(null)} />
  )

  if (viewing !== null) {
    const c = cornerOf(nook, viewing)
    return (
      <div className="dashboard">
        <div className="nook-page">
          <FeltDefs id={felt} />
          <button type="button" className="btn page-back" onClick={() => setViewing(null)} autoFocus>
            ← Back to {year}
          </button>
          <header className="challenges-head">
            <h1>🛋️ Your {viewing} corner</h1>
          </header>
          <div className="nook-picture nook-picture-past">
            <NookScene corner={c} look={WINTER_DAY} felt={felt} outlines={false} label={describeCorner(viewing, c)} />
          </div>
          <p className="dash-card nook-past-text">{describeCorner(viewing, c)}</p>
          <BedCard bed={pastBlanket(finishes, viewing)} year={viewing} past onOpen={() => setBlanket(opensOn(finishes, viewing))} />
        </div>
        {blanketDialog}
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

          {open && <BedCard bed={bed} year={year} hook={hook} dog={dog} onOpen={() => setBlanket(opensOn(finishes, year))} onBasket={() => setWool({})} onBook={(book) => setWool({ book })} />}

          {open && (
            <div className="dash-card nook-side">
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
      {blanketDialog}
      {wool && <BasketDialog hook={hook} waiting={bed.waiting} year={year} first={wool.book} onShowBook={onShowBook} onClose={() => setWool(null)} />}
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

function PickDialog({ year, corner, waiting, felt, onKeep, onClose }: { year: number; corner: Corner; waiting: number; felt: string; onKeep: (p: number) => void; onClose: () => void }) {
  const offer = offerFor(year, corner)
  const first = useRef<HTMLButtonElement>(null)
  const [picked, setPicked] = useState(0)
  useEffect(() => {
    if (waiting <= 0 || offer.length === 0) onClose()
    else first.current?.focus()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waiting, offer.length, corner.kept.length])
  return (
    <Dialog title="Pick a piece" accent="peach" onClose={onClose} className="nook-dialog">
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
      <DialogFoot>
        <button type="button" className="btn" onClick={onClose}>
          {picked > 0 ? 'Done for now' : 'Later'}
        </button>
      </DialogFoot>
    </Dialog>
  )
}

function SpotSheet({ spot, corner, felt, onPlace, onClose }: { spot: number; corner: Corner; felt: string; onPlace: (p: number | null) => void; onClose: () => void }) {
  const now = corner.spots[spot]
  const options = basketOf(corner).filter((p) => spotOf(p) === spot)
  return (
    <Dialog title={SPOTS[spot].name} accent="peach" onClose={onClose} className="nook-dialog">
      {now !== null ? (
        <div className="nook-sheet-now">
          <PieceArt piece={now} felt={felt} />
          <span>
            {PIECES[now]} is here now
            {now === SLEEPING_DOG && <small className="nook-sheet-dog">While your dog sleeps here, she isn't on the daybed.</small>}
          </span>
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
      {now !== null && (
        <DialogFoot>
          <button type="button" className="btn" onClick={() => onPlace(null)}>
            Leave empty
          </button>
        </DialogFoot>
      )}
    </Dialog>
  )
}
