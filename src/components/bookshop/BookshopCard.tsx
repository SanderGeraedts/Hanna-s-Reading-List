import { useEffect, useRef, useState } from 'react'
import { useDog } from '../dog/DogContext'
import { DogPortrait } from '../dog/DogPortrait'
import type { Book } from '#/lib/library'
import type { ChoiceEvent } from '#/lib/creatures/choices'
import { awaySentence, coinsWord, customerNotes, orderBroughtSay, orderLine, orderSaid, stockSentence, weekBestSentence } from '#/lib/bookshop/words'
import type { Order } from '#/lib/bookshop/orders'
import type { SpeciesId } from '#/lib/creatures/species'
import type { Stage } from '#/lib/creatures/creature'
import { creatureStill } from '../creatures/stillPaths'
import { markNoteBrought, noteBrought } from './orderNote'
import { useShopScene } from './useShopScene'
import { OpenLink } from '../OpenLink'
import { useReducedMotion } from '../creatures/pose'
import { ShopFlat } from './ShopFlat'
import { BookshopShop } from './BookshopShop'
import { useBookshop } from './useBookshop'

/**
 * The dashboard block "Bookshop" (T-0113, D-0084 §8): a small flat drawing of
 * her shop as it stands, what sold while she was away, what is in the till and
 * what is on the shelves. "Open ›" opens the whole shop over the dashboard.
 *
 * It is a block and not a tab on purpose: her tab row already has seven
 * buttons and fills a phone (D-0084 §8), so the shop opens the way the Garden
 * and My year blocks open their bigger selves.
 *
 * The block is self-contained: hand it her books, the creatures choice log and
 * the way to save a choice, and it works out everything else. It reads her
 * books and never writes to them, and it never touches cookies, creatures, the
 * garden, the challenges or the badges.
 */

/** Saving one choice in the log that is already live — the creatures' own `record` fits this. */
export type RecordChoice = (event: { kind: 'place' } & Record<string, string | number | undefined>) => void

export interface BookshopCardProps {
  books: Book[]
  /** the creatures choice log (D-0034); the shop reads only its own `s:` keys */
  log: readonly ChoiceEvent[]
  record: RecordChoice
  /** the signed-in account, so two people on one browser keep their own notes */
  accountId?: string | null
  /** given a way out, the block uses it instead of opening the shop over the dashboard */
  onOpen?: () => void
  /** opens a book on the shelf and in the panel: the order's title link (T-0136) */
  onShowBook?: (id: string) => void
  /** the pet that brings the order note: her shelf pet, else her current pet (T-0136) */
  pet?: OrderPet | null
}

export interface OrderPet {
  species: SpeciesId
  stage: Stage
  shiny: boolean
  name: string
}

/**
 * Opening the shop from elsewhere (T-0121): More › Bookshop on the phone's page bar. The bar
 * goes to the dashboard and asks here; the block opens the shop as soon as it is on screen.
 */
let wanted = false
const OPEN_EVENT = 'hrl:open-bookshop'
export function requestBookshop() {
  wanted = true
  if (typeof window === 'undefined') return
  window.dispatchEvent(new Event(OPEN_EVENT))
  // nobody took it (the block is hidden): forget it, so the shop never pops open by itself later
  window.setTimeout(() => {
    wanted = false
  }, 3000)
}

/** Opens the shop when More › Bookshop (or a line elsewhere) asks: `show` is called once per ask. */
export function useBookshopRequest(show: () => void) {
  const showRef = useRef(show)
  showRef.current = show
  useEffect(() => {
    const take = () => {
      if (!wanted) return
      wanted = false
      showRef.current()
    }
    take()
    window.addEventListener(OPEN_EVENT, take)
    return () => window.removeEventListener(OPEN_EVENT, take)
  }, [])
}

/**
 * The shop over the dashboard (T-0124): always there, out of sight, so More › Bookshop on a phone and
 * the 🪙 Bookshop tab on a computer (T-0141) open it whether or not a bookshop card is on screen.
 */
export function BookshopHost({ books, log, record, accountId = null }: BookshopCardProps) {
  const { shop, away, seen } = useBookshop(books, log, accountId)
  const [open, setOpen] = useState(false)
  useBookshopRequest(() => {
    seen()
    setOpen(true)
  })
  return open ? <BookshopShop shop={shop} away={away} onBuy={record} onClose={() => setOpen(false)} /> : null
}

/**
 * The open order on the Bookshop card (T-0136 Design §1): `📦 Order: The Hobbit` with the days
 * left of the week and the tip, the pet's still beside it. The first time an order is on screen
 * on this device the pet slides in with it and the row glows; a reload never replays that.
 */
export function OrderRow({
  order,
  today,
  pet,
  reduce,
  onShowBook,
  line = false,
}: {
  order: Order
  today: string
  pet?: OrderPet | null
  reduce: boolean
  onShowBook?: (id: string) => void
  /** one line, for Reading today: `📦 Order: The Hobbit · 5 days left · +60 coins` (T-0136 review) */
  line?: boolean
}) {
  const [bring, setBring] = useState(false)
  const [said, setSaid] = useState('')
  // with Dog as her companion, her dog carries the note (T-0154, D-0121 §6)
  const dogApi = useDog()
  const dog = dogApi?.companion === 'dog' ? dogApi : null
  const [still, setStill] = useState(false)
  useEffect(() => {
    if (noteBrought(order)) return
    markNoteBrought(order)
    setSaid(orderBroughtSay(order.book.title, dog ? dog.name : pet?.name))
    if (reduce) setStill(true)
    else setBring(true)
    // once per order: a new pet or name doesn't bring it again
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order.day, order.id])
  const title = order.book.title
  return (
    <div
      className={['bookshop-order', line ? 'one-line small-text' : '', bring ? 'bring' : '', still ? 'glow-still' : ''].filter(Boolean).join(' ')}
      onPointerDown={() => setStill(false)}
      onFocus={() => setStill(false)}
    >
      <p className="visually-hidden" role="status" aria-live="polite">
        {said}
      </p>
      {dog ? <span className="order-pet"><DogPortrait colours={dog.colours} heart={dog.bestFriend} size={line ? 24 : 40} /></span> : pet && <img className="order-pet" src={creatureStill(pet.species, pet.stage, pet.shiny)} alt="" width={line ? 24 : 40} height={line ? 24 : 40} />}
      <p className="order-text">
        <span className="visually-hidden">{orderSaid(order, today)}</span>
        <span className="order-first" aria-hidden="true">
          📦 Order:{' '}
        </span>
        <button type="button" className="link-btn order-title" aria-label={`Open ${title}`} onClick={() => onShowBook?.(order.id)}>
          {title}
        </button>
        <span className="small-text order-second" aria-hidden="true">
          {line ? ` · ${orderLine(order, today)}` : orderLine(order, today)}
        </span>
      </p>
    </div>
  )
}

export function BookshopCard({ books, log, record, accountId = null, onOpen, onShowBook, pet = null }: BookshopCardProps) {
  const { shop, away, seen } = useBookshop(books, log, accountId)
  const reduce = useReducedMotion()
  const scene = useShopScene(shop)
  const [open, setOpen] = useState(false)
  const [note] = customerNotes(shop, 1)

  const show = () => {
    seen()
    if (onOpen) onOpen()
    else setOpen(true)
  }
  useBookshopRequest(show)

  return (
    <section className="dash-card bookshop-block" aria-labelledby="bookshop-title">
      <div className="dash-card-head">
        <h2 id="bookshop-title">Bookshop</h2>
        <OpenLink onOpen={show} label="Bookshop" />
      </div>
      <div className="shop-stage">
        <ShopFlat shop={shop} compact reduce={reduce} night={scene.night} weather={scene.weather} decorations={scene.decorations} />
      </div>
      {shop.order && <OrderRow order={shop.order} today={shop.today} pet={pet} reduce={reduce} onShowBook={onShowBook} />}
      <p className="bookshop-away">{awaySentence(away)}</p>
      <p className="bookshop-counts">
        <span className="shop-coins">🪙 {coinsWord(shop.coins)}</span> <span className="small-text">{stockSentence(shop)}</span>
      </p>
      {note && (
        <p className="bookshop-note small-text">
          📌 “{note.text}” <span className="muted">— {note.by}</span>
        </p>
      )}
      {shop.weekBest && (
        <p className="small-text bookshop-next">
          <strong>Book of the week:</strong> {weekBestSentence(shop)}
        </p>
      )}
      {open && <BookshopShop shop={shop} away={away} onBuy={record} onClose={() => setOpen(false)} />}
    </section>
  )
}
