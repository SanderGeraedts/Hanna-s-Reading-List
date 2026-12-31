import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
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
  emptyCorner,
  forSpot,
  graceYear,
  headerLine,
  keepPiece,
  nextPieceText,
  nookLook,
  nookOpen,
  offerFor,
  pieceSlug,
  pastYears,
  placePiece,
  spotOf,
  waitingOf,
  withCorner,
} from '#/lib/nook'
import type { Corner, NookLook } from '#/lib/nook'
import { allFinishes, blanketOnBed, onTheHook, opensOn, pastBlanket } from '#/lib/blanket/finishes'
import type { OnTheBed, Shown } from '#/lib/blanket/finishes'
import { bedCaption } from '#/lib/blanket/words'
import { ownIn, pieceLower } from '#/lib/nook/pictures'
import { isBlanketPreview, previewHasDog } from '#/lib/blanketDemo'
import { nookDemoBooks } from '#/lib/nookDemo'
import { useKeptDays } from '../KeptDaysContext'
import { Dialog, DialogFoot } from '../Dialog'
import { useNook, nookPreview } from '../useNook'
import { AlbumLink } from '../albums/openAlbum'
import { BasketDialog } from '../blanket/BasketDialog'
import { BlanketDialog } from '../blanket/BlanketDialog'
import { DEFAULT_COLOURS, useDog } from '../dog/DogContext'
import { useAnswerHere } from '../useWorldAnswer'
import { NookRoom, useRoomLayout } from './NookRoom'
import { PiecePicture } from './RoomPictures'

interface Props {
  books: Book[]
  accountId?: string | null
  onShowBook?: (id: string) => void
  /** for tests: the page's clock */
  now?: Date
}

const WINTER_DAY: NookLook = { evening: false, season: 'winter' }
/** The bed before the nook opens. */
const PLAIN: OnTheBed = { year: null, squares: [], waiting: [] }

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
 * The 🛋️ Reading nook page (Hanna, 24 December 2026, T-0254): this year's room (T-0278), the pick of
 * three for every piece she earned, the Basket and the Past corners. Before 1 January 2027 the room is
 * there already, with nothing to do in it.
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
  const pastTitle = useId()
  const place = useRef<HTMLDivElement>(null)
  const layout = useRoomLayout(place)

  const corner = cornerOf(nook, year)
  const earned = useMemo(() => earnedIn(books, year, days), [books, year, days])
  const waiting = waitingOf(earned, corner)
  const graceCorner = grace ? cornerOf(nook, grace) : null
  const graceWaiting = useMemo(() => (grace && graceCorner ? waitingOf(earnedIn(books, grace, days), graceCorner) : 0), [books, grace, graceCorner, days])

  const [picking, setPicking] = useState<number | null>(null)
  const [sheet, setSheet] = useState<number | null>(null)
  const [viewing, setViewing] = useState<number | null>(null)
  const [popped, setPopped] = useState<number | null>(null)
  const [arranging, setArranging] = useState(false)
  /** The Basket piece whose sheet is open: only its spot shows in the room. */
  const [placing, setPlacing] = useState<number | null>(null)
  const [live, setLive] = useState('')
  /** The room is complete, or has had its time. */
  const [complete, setComplete] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setComplete(true), 5000)
    return () => clearTimeout(t)
  }, [])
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
    // it may still have to be fetched
    const t = window.setTimeout(() => setPopped(null), 3000)
    return () => clearTimeout(t)
  }, [popped])
  const spotButton = (spot: number) => place.current?.querySelector<HTMLElement>(`[data-spot="${spot}"]`)
  useEffect(() => {
    // on the phone the sheet comes from below: to just under the tabs, clear of it
    if (placing !== null) spotButton(placing)?.scrollIntoView?.({ block: layout === 'tall' ? 'start' : 'center' })
  }, [placing, layout])
  useEffect(() => {
    if (!arranging) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('dialog[open]')) arrange(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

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

  const closeSheet = () => {
    const spot = placing
    setSheet(null)
    setPlacing(null)
    // the Basket piece she came from may have left the Basket: then on to its spot
    if (spot !== null) setTimeout(() => (!document.activeElement || document.activeElement === document.body || document.activeElement.tagName === 'H1') && spotButton(spot)?.focus({ preventScroll: true }), 0)
  }
  const put = (spot: number, piece: number | null) => {
    save(year, placePiece(corner, spot, piece))
    const name = SPOTS[spot].name.toLowerCase()
    const own = ownIn(spot)
    setLive(piece !== null ? `${PIECES[piece]} is in the ${name}` : own ? `The room's own ${own.name} ${own.many ? 'are' : 'is'} back` : `The ${name} is empty`)
    if (piece !== null) setPopped(spot)
    closeSheet()
  }
  const arrange = (on: boolean) => {
    setArranging(on)
    const n = corner.spots.filter((p) => p === null).length
    setLive(on ? `Arranging. ${n} free ${n === 1 ? 'place' : 'places'}.` : 'Done arranging.')
  }

  const open = nookOpen(today)
  // the cat found the book she just finished (T-0295)
  const guest = useAnswerHere('nook')
  const full = corner.kept.length >= PIECES.length
  const past = pastYears(today)

  // the Sleeping dog wears her own dog's colours too
  const colours = (lent ?? (met?.met ? met : null))?.colours
  const picture: Picture = (p) => <PiecePicture key={p} slug={pieceSlug(p)} colours={colours} />

  const blanketDialog = blanket !== null && (
    <BlanketDialog books={books} all={finishes} first={blanket} today={today} accountId={accountId} preview={preview} kept={days} onShowBook={onShowBook} onClose={() => setBlanket(null)} />
  )

  if (viewing !== null) {
    const c = cornerOf(nook, viewing)
    const its = pastBlanket(finishes, viewing)
    return (
      <div className="dashboard">
        <div className="nook-page">
          <button type="button" className="btn page-back" onClick={() => setViewing(null)} autoFocus>
            ← Back to {year}
          </button>
          <header className="challenges-head">
            <h1>🛋️ Your {viewing} corner</h1>
          </header>
          <div key="place" ref={place} className="nook-place">
            {layout && <NookRoom corner={c} layout={layout} look={WINTER_DAY} label={describeCorner(viewing, c)} bed={its} colours={colours} onOpen={() => setBlanket(opensOn(finishes, viewing))} />}
          </div>
          <p className="dash-card nook-past-text">{describeCorner(viewing, c)}</p>
          <div className="dash-card nook-bar">
            <Caption {...bedCaption(its, viewing, true)} />
          </div>
        </div>
        {blanketDialog}
      </div>
    )
  }

  return (
    <div className="dashboard">
      <div className="nook-page">
        <header className="challenges-head">
          <h1>🛋️ Reading nook</h1>
        </header>
        {open ? (
          <>
            <p className="nook-line">{headerLine(year, corner, waiting)}</p>
            <p className="nook-explain">A piece for every book you finish, every 300 pages and every 3 reading days.</p>
            {((!full && waiting > 0) || graceWaiting > 0) && (
              <div className="nook-picks">
                {!full && waiting > 0 && (
                  <button type="button" className="btn primary" onClick={() => setPicking(year)}>
                    ✨ Pick a piece ({waiting} waiting)
                  </button>
                )}
                {grace !== null && graceWaiting > 0 && (
                  <button type="button" className="btn" onClick={() => setPicking(grace)}>
                    ✨ {graceWaiting} {graceWaiting === 1 ? 'piece' : 'pieces'} waiting from {grace}
                  </button>
                )}
              </div>
            )}
          </>
        ) : (
          <p className="nook-line">Your reading nook opens on 1 January 2027.</p>
        )}

        <div key="place" ref={place} className="nook-place">
          {!layout ? null : open ? (
            <NookRoom
              corner={corner}
              layout={layout}
              look={look}
              label={`Your ${year} reading nook`}
              bed={bed}
              hook={hook}
              colours={colours}
              dog={dog ? dog.name : null}
              guest={guest}
              popped={popped}
              arranging={arranging}
              placing={placing}
              onReady={() => setComplete(true)}
              onSpot={setSheet}
              onOpen={() => setBlanket(opensOn(finishes, year))}
              onBasket={() => setWool({})}
              onBook={(book) => setWool({ book })}
            />
          ) : (
            <NookRoom corner={emptyCorner()} layout={layout} look={look} label="Your reading nook" bed={PLAIN} />
          )}
        </div>

        {open && (
          <div className="dash-card nook-bar">
            {arranging ? (
              <div className="nook-caption">
                <p>Tap a place to put something there.</p>
              </div>
            ) : (
              <Caption {...bedCaption(bed, year)} />
            )}
            <button
              type="button"
              className="btn nook-arrange"
              aria-pressed={arranging}
              onClick={(e) => {
                // the second press of a double tap would undo the first
                if (e.detail < 2) arrange(!arranging)
              }}
            >
              {arranging ? '✓ Done' : '🪑 Arrange'}
            </button>
          </div>
        )}

        {open && (
          <div className="dash-card nook-side">
            {corner.kept.length === 0 && waiting === 0 && (
              <p className="nook-empty-text">Nothing of yours in your {year} nook yet. Finish a book, read 300 pages or read on 3 days, and you pick your first piece.</p>
            )}
            {full && <p className="nook-full-text">Your corner has every piece of {year} 🧶</p>}
            <Basket
              corner={corner}
              // up to 48 pictures: after the room and its yarn, which would wait for them on a slow line
              picture={(p) => (complete ? picture(p) : <span className="nook-piece-art" aria-hidden="true" />)}
              onPiece={(p) => {
                setPlacing(spotOf(p))
                setSheet(spotOf(p))
              }}
            />
            {!full && <p className="nook-next">{nextPieceText(earned)}</p>}
          </div>
        )}

        {past.length > 0 && (
          <section className="nook-past" aria-labelledby={pastTitle}>
            <h2 id={pastTitle}>Past corners</h2>
            <ul className="nook-past-row">
              {past.map((y) => {
                const c = cornerOf(nook, y)
                return (
                  <li key={y}>
                    <button type="button" className="nook-frame" onClick={() => setViewing(y)} aria-label={`${describeCorner(y, c)} Show it large`}>
                      {layout && <NookRoom corner={c} layout={layout} look={WINTER_DAY} label={`${y}`} bed={pastBlanket(finishes, y)} colours={colours} small />}
                      <span>{y}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        )}
        <p className="visually-hidden" aria-live="polite">
          {live}
        </p>
      </div>

      {picking !== null && (
        <PickDialog
          year={picking}
          corner={cornerOf(nook, picking)}
          waiting={picking === year ? waiting : graceWaiting}
          picture={picture}
          onKeep={(p) => keep(picking, p)}
          onClose={() => setPicking(null)}
        />
      )}
      {blanketDialog}
      {wool && <BasketDialog hook={hook} waiting={bed.waiting} year={year} first={wool.book} onShowBook={onShowBook} onClose={() => setWool(null)} />}
      {sheet !== null && <SpotSheet spot={sheet} corner={corner} picture={picture} onPlace={(p) => put(sheet, p)} onClose={closeSheet} />}
    </div>
  )
}

/** Under the room: which blanket lies on the bed, and the way to her album of them. */
function Caption({ line, small }: { line: string; small?: string }) {
  return (
    <div className="nook-caption">
      <p>{line}</p>
      {small && <p className="nook-caption-small">{small}</p>}
      <AlbumLink id="blankets" label="Blankets" />
    </div>
  )
}

type Picture = (piece: number) => ReactNode

function Basket({ corner, picture, onPiece }: { corner: Corner; picture: Picture; onPiece: (p: number) => void }) {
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
                {picture(p)}
                <span>{PIECES[p]}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function PickDialog({ year, corner, waiting, picture, onKeep, onClose }: { year: number; corner: Corner; waiting: number; picture: Picture; onKeep: (p: number) => void; onClose: () => void }) {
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
              {picture(p)}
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

function SpotSheet({ spot, corner, picture, onPlace, onClose }: { spot: number; corner: Corner; picture: Picture; onPlace: (p: number | null) => void; onClose: () => void }) {
  const now = corner.spots[spot]
  const own = ownIn(spot)
  const options = basketOf(corner).filter((p) => spotOf(p) === spot)
  return (
    <Dialog title={SPOTS[spot].name} accent="peach" onClose={onClose} className="nook-dialog">
      {now !== null ? (
        <div className="nook-sheet-now">
          {picture(now)}
          <span>
            {PIECES[now]} is here now
            {now === SLEEPING_DOG && <small className="nook-sheet-dog">While your dog sleeps here, she isn't on the daybed.</small>}
          </span>
        </div>
      ) : (
        <p className="nook-sheet-now">{own ? `The room's own ${own.name} ${own.many ? 'are' : 'is'} here now` : 'Nothing here yet'}</p>
      )}
      {options.length > 0 ? (
        <ul className="nook-offer">
          {options.map((p) => (
            <li key={p}>
              <button type="button" className="nook-offer-card" onClick={() => onPlace(p)} aria-label={`Put in ${pieceLower(p)}`}>
                {picture(p)}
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
            {own ? `Put the room's own ${own.name} back` : 'Leave empty'}
          </button>
        </DialogFoot>
      )}
    </Dialog>
  )
}
