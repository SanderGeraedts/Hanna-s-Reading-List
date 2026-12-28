import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { letGoPatch, pileFill, pileMeterText } from '#/lib/someday'
import {
  CLOUD_PAGE,
  SOMEDAY_ORDER_KEY,
  TIDY_SIZE,
  backToSomedayPatch,
  cloudBooks,
  dreamCountLine,
  dreamOfWeek,
  dreamShelf,
  dreamStars,
  lengthWords,
  longDay,
  noteLetGo,
  readDreams,
  readLetGoDays,
  readSomedayOrder,
  readTidy,
  searchCloud,
  starSpot,
  swapDream,
  tidyAnswer,
  tidySession,
  weekOf,
  writeDreams,
  writeSomedayOrder,
  writeTidy,
} from '#/lib/somedayDreams'
import type { DreamMemory, DreamStar, SomedayOrder, TidyChoice, TidyState } from '#/lib/somedayDreams'
import { usePileJoin } from './PileSwap'
import { Cover } from './common'
import { PHONE_QUERY } from '#/lib/phoneLayout'

type Update = (id: string, patch: Partial<Book>) => void

// ---- the Someday order, kept on this device (T-0192) ----------------------------------------------

const orderListeners = new Set<() => void>()
function subscribeOrder(listener: () => void) {
  orderListeners.add(listener)
  const onStorage = (e: StorageEvent) => {
    if (e.key === SOMEDAY_ORDER_KEY) listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    orderListeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

/** The order she picked for the Someday bookcase on this device, apart from the pile's. */
export function useSomedayOrder(): [SomedayOrder | null, (order: SomedayOrder | null) => void] {
  const order = useSyncExternalStore(subscribeOrder, readSomedayOrder, () => null)
  const set = useCallback((next: SomedayOrder | null) => {
    writeSomedayOrder(next)
    for (const l of orderListeners) l()
  }, [])
  return [order, set]
}

/** This device's dream memory (the week's swap, the dreams come true she has seen). */
function useDreamMemory(): [DreamMemory, (m: DreamMemory) => void] {
  const [memory, setMemory] = useState<DreamMemory>(readDreams)
  const save = useCallback((m: DreamMemory) => {
    writeDreams(m)
    setMemory(m)
  }, [])
  return [memory, save]
}

/** This week's dream for the dashboard's pile block: undefined when Someday has none. */
export function useWeekDream(books: readonly Book[], today = localDay()): Book | undefined {
  return useMemo(() => {
    const week = weekOf(today)
    return dreamOfWeek(books, week, readDreams().swaps[week])
  }, [books, today])
}

// ---- the Someday corner on the bookcase ------------------------------------------------------------

/** Whether she folded the dream sky away, on this device. */
const FOLD_KEY = 'hannas-reading-list:someday-sky-folded'
function readFolded(): boolean {
  try {
    const kept = localStorage.getItem(FOLD_KEY)
    if (kept !== null) return kept === '1'
  } catch {
    // storage blocked: fall through to the screen width
  }
  // T-0269: on a phone it starts folded, so it does not cover the top of the bookcase
  try {
    return window.matchMedia(PHONE_QUERY).matches
  } catch {
    return false
  }
}

/**
 * Over the Someday bookcase (Hanna, 10 December 2026, T-0192): the dream sky (a flat night sky
 * of gold and silver stars, joined by thin lines), the count line, the ☁️ Let go cloud with its
 * count, ☁️ Tidy Someday and this week's dream. Flat HTML and SVG over the 3D shelf, no geometry.
 */
export function SomedayCorner({ books, onUpdate, onShowBook, guest, today = localDay() }: { books: Book[]; onUpdate: Update; onShowBook: (id: string) => void; /** the month's Someday guest, on the pile (T-0198) */ guest?: string; today?: string }) {
  const [memory, setMemory] = useDreamMemory()
  const [folded, setFoldedState] = useState(readFolded)
  const setFolded = (f: boolean) => {
    setFoldedState(f)
    try {
      localStorage.setItem(FOLD_KEY, f ? '1' : '0')
    } catch {
      // storage blocked: folded for this visit only
    }
  }
  const [tidying, setTidying] = useState(false)
  const [clouding, setClouding] = useState(false)
  const [letGoDays, setLetGoDays] = useState<Record<string, string>>(readLetGoDays)
  const pile = usePileJoin(books, onUpdate, today)

  const shelf = useMemo(() => dreamShelf(books, undefined, guest), [books, guest])
  const cloud = useMemo(() => cloudBooks(books, letGoDays), [books, letGoDays])
  const stars = useMemo(() => dreamStars(books, memory.swaps, today), [books, memory.swaps, today])
  const week = weekOf(today)
  const dream = useMemo(() => dreamOfWeek(books, week, memory.swaps[week]), [books, week, memory.swaps])
  // the dream came true: a gold star she hasn't seen on this device yet
  const fresh = stars.find((s) => s.kind === 'gold' && !memory.seen.includes(s.book.id))

  const letItGo = (b: Book) => {
    noteLetGo(b.id, today)
    setLetGoDays(readLetGoDays())
    onUpdate(b.id, letGoPatch(b, today))
  }

  return (
    <div className={`someday-corner${folded ? ' folded' : ''}`}>
      <div className="someday-corner-top">
        <button type="button" className="someday-cloud-btn" onClick={() => setClouding(true)} aria-label={`Let go cloud: ${cloud.length} ${cloud.length === 1 ? 'book' : 'books'}`} title="Books you let go: kept here, never deleted">
          <span aria-hidden>☁️</span> {cloud.length}
        </button>
        {!folded && (
          <button type="button" className="someday-tidy-btn" disabled={shelf.length === 0} onClick={() => setTidying(true)}>
            <span aria-hidden>☁️</span> Tidy Someday
          </button>
        )}
        <button type="button" className="someday-fold" aria-expanded={!folded} aria-label={folded ? 'Show the dream sky' : 'Fold the dream sky away'} onClick={() => setFolded(!folded)}>
          {folded ? '✨' : '−'}
        </button>
      </div>
      {!folded && (
        <>
          <DreamSky stars={stars} onShowBook={onShowBook} />
          <p className="dream-count">{dreamCountLine(shelf.length, stars, today)}</p>
          {dream && (
            <DreamCard
              dream={dream}
              cameTrue={stars.some((s) => s.kind === 'gold' && s.book.id === dream.id)}
              canSwap={!memory.swaps[week] && shelf.length > 1}
              onOpen={() => onShowBook(dream.id)}
              onSwap={() => setMemory(swapDream(memory, week, dream.id))}
            />
          )}
        </>
      )}
      {fresh && <DreamCameTrue star={fresh} onDone={() => setMemory({ ...memory, seen: [...memory.seen, fresh.book.id] })} />}
      {tidying && <TidySomeday shelf={shelf} books={books} onKeep={() => {}} onLetGo={letItGo} onPile={(b) => pile.join(b)} onClose={() => setTidying(false)} />}
      {clouding && (
        <LetGoCloud
          cloud={cloud}
          books={books}
          onBack={(b) => onUpdate(b.id, backToSomedayPatch(b, today))}
          onPile={(b) => pile.join(b)}
          onOpen={(id) => {
            setClouding(false)
            onShowBook(id)
          }}
          onClose={() => setClouding(false)}
        />
      )}
      {pile.node}
    </div>
  )
}

/** The cover floating and sparkling, with "This week's dream" (one swap a week). */
export function DreamCard({ dream, cameTrue, canSwap, onOpen, onSwap }: { dream: Book; cameTrue: boolean; canSwap: boolean; onOpen: () => void; onSwap: () => void }) {
  const length = lengthWords(dream)
  return (
    <div className={`dream-card${cameTrue ? ' came-true' : ''}`}>
      <button type="button" className="dream-cover" onClick={onOpen} aria-label={`Open ${dream.title}`}>
        <span className="dream-float">
          <Cover book={dream} small />
        </span>
        <span className="dream-sparkles" aria-hidden>
          <span>✦</span>
          <span>✧</span>
          <span>✦</span>
        </span>
      </button>
      <div className="dream-card-text">
        <p className="dream-card-label">{cameTrue ? 'A dream came true ✨' : "This week's dream"}</p>
        <p className="dream-card-title">
          {dream.title}
          {dream.authors[0] && <span className="muted small-text"> · {dream.authors[0]}</span>}
        </p>
        {length && <p className="muted small-text">{length}</p>}
        {!cameTrue && canSwap && (
          <button type="button" className="btn small" onClick={onSwap}>
            Dream of another
          </button>
        )}
      </div>
    </div>
  )
}

/**
 * One growing night sky: a star for every dream come true, gold for a dream of the week she started
 * that week, silver for any other Someday book she finished, joined by thin lines as they come.
 * A first tap on a star names it; a second opens the book (like the Aquarium's fish, T-0185).
 */
export function DreamSky({ stars, onShowBook }: { stars: readonly DreamStar[]; onShowBook: (id: string) => void }) {
  const [active, setActive] = useState<string | null>(null)
  const W = 300
  const H = 90
  const spots = stars.map((s) => ({ star: s, ...starSpot(s.book.id) }))
  const shown = spots.find((s) => s.star.book.id === active)
  return (
    <div className="dream-sky">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="dream-sky-art" role="img" aria-label={stars.length ? `Your dream sky: ${stars.length} ${stars.length === 1 ? 'star' : 'stars'}` : 'Your dream sky: no stars yet'}>
        <defs>
          <linearGradient id="dream-night" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1d1a4a" />
            <stop offset="1" stopColor="#43306e" />
          </linearGradient>
        </defs>
        <rect width={W} height={H} rx={12} fill="url(#dream-night)" />
        {/* a few faint far-away stars, always the same */}
        {Array.from({ length: 18 }, (_, i) => (
          <circle key={i} cx={(i * 67) % W} cy={((i * 37) % (H - 10)) + 5} r={0.7} fill="#fff" opacity={0.35} />
        ))}
        {spots.slice(1).map((s, i) => (
          <line key={s.star.book.id} x1={spots[i].x * W} y1={spots[i].y * H} x2={s.x * W} y2={s.y * H} className="dream-sky-line" />
        ))}
      </svg>
      {spots.map((s) => {
        const on = active === s.star.book.id
        return (
          <button
            key={s.star.book.id}
            type="button"
            className={`dream-star ${s.star.kind}${on ? ' on' : ''}`}
            style={{ left: `${s.x * 100}%`, top: `${s.y * 100}%` }}
            aria-label={`${s.star.book.title}, ${s.star.kind === 'gold' ? 'a dream of the week' : 'a Someday book'} come true on ${longDay(s.star.day)}${on ? ', tap again to open the book' : ''}`}
            onClick={() => (on ? onShowBook(s.star.book.id) : setActive(s.star.book.id))}
          >
            <span aria-hidden>★</span>
          </button>
        )
      })}
      {shown && (
        <p className="dream-star-label" role="status">
          <strong>{shown.star.book.title}</strong>
          <span>
            {shown.star.kind === 'gold' ? 'Dream of the week · came true' : 'From Someday · finished'} {longDay(shown.star.day)}
          </span>
          <span className="dream-star-hint">tap again to open</span>
        </p>
      )}
      {stars.length === 0 && <p className="dream-sky-empty">Your sky fills with a star for every dream that comes true.</p>}
    </div>
  )
}

/** "A dream came true ✨": the book drifts up and its star lands (reduced motion: only the note). */
function DreamCameTrue({ star, onDone }: { star: DreamStar; onDone: () => void }) {
  return (
    <div className="dream-true" role="status">
      <div className="dream-true-art" aria-hidden>
        <span className="dream-true-book">
          <Cover book={star.book} small />
        </span>
        <span className="dream-true-star">★</span>
      </div>
      <p>
        <strong>A dream came true ✨</strong> You started <em>{star.book.title}</em>, this week’s dream. A gold star joins your sky.
      </p>
      <button type="button" className="btn small primary" onClick={onDone}>
        Lovely
      </button>
    </div>
  )
}

// ---- Tidy Someday ----------------------------------------------------------------------------------

/**
 * ☁️ Tidy Someday: one cover at a time, TIDY_SIZE a session, Keep / Let go / To my pile. She can
 * stop at any time; the session waits on this device where she left off.
 */
export function TidySomeday({
  shelf,
  books,
  onKeep,
  onLetGo,
  onPile,
  onClose,
}: {
  shelf: readonly Book[]
  books: readonly Book[]
  onKeep: (b: Book) => void
  onLetGo: (b: Book) => void
  onPile: (b: Book) => void
  onClose: () => void
}) {
  // the session is fixed when it opens (or resumed), and saved after every answer
  const [state, setState] = useState<TidyState>(() => {
    const s = tidySession(shelf, readTidy())
    writeTidy(s)
    return s
  })
  const [done, setDone] = useState(0)
  const total = done + state.left.length
  const book = books.find((b) => b.id === state.left[0])
  const fill = pileFill(books)
  useEffect(() => {
    // a book that left Someday some other way (moved, started) is skipped
    if (state.left.length > 0 && !book) {
      const next = { ...state, left: state.left.slice(1) }
      writeTidy(next)
      setState(next)
    }
  }, [book, state])

  const answer = (choice: TidyChoice) => {
    if (!book) return
    if (choice === 'keep') onKeep(book)
    if (choice === 'letgo') onLetGo(book)
    if (choice === 'pile') onPile(book)
    const next = tidyAnswer(state, book.id, choice)
    writeTidy(next)
    setState(next)
    setDone(done + 1)
  }
  const again = () => {
    const s = tidySession(shelf, state)
    writeTidy(s)
    setState(s)
    setDone(0)
  }

  return (
    <div className="quick-backdrop" onClick={onClose}>
      <section className="quick-sheet tidy-sheet" role="dialog" aria-modal="true" aria-label="Tidy Someday" onClick={(e) => e.stopPropagation()}>
        <div className="quick-head">
          <h2>
            <span aria-hidden>☁️</span> Tidy Someday
          </h2>
          <button className="btn icon small" aria-label="Close" onClick={onClose}>
            ×
          </button>
        </div>
        {book ? (
          <>
            <p className="muted small-text tidy-progress">
              {done + 1} of {Math.min(TIDY_SIZE, total)}
            </p>
            <div className="tidy-book">
              <Cover book={book} />
              <p className="tidy-title">
                <strong>{book.title}</strong>
                {book.authors[0] && <span className="muted small-text"> · {book.authors.join(', ')}</span>}
              </p>
              {lengthWords(book) && <p className="muted small-text">{lengthWords(book)}</p>}
            </div>
            <div className="chips tidy-choices">
              <button type="button" className="btn small tall" onClick={() => answer('keep')}>
                Keep
              </button>
              <button type="button" className="btn small tall" onClick={() => answer('letgo')}>
                ☁️ Let go
              </button>
              <button type="button" className="btn small primary tall" onClick={() => answer('pile')}>
                📚 To my pile
              </button>
            </div>
            {!fill.room && <p className="muted small-text">Your pile is full ({pileMeterText(fill)}): To my pile asks which book makes room.</p>}
            <p className="muted small-text">Let go books float to the ☁️ cloud: kept, never deleted. Stop any time; you carry on where you left off.</p>
            <button type="button" className="btn small" onClick={onClose}>
              Stop for now
            </button>
          </>
        ) : (
          <>
            <p className="tidy-done">{done > 0 ? `All done: ${done} tidied ✨` : 'Nothing to tidy right now.'}</p>
            <div className="chips">
              {shelf.length > 0 && (
                <button type="button" className="btn small primary tall" onClick={again}>
                  Another {Math.min(TIDY_SIZE, shelf.length)}
                </button>
              )}
              <button type="button" className="btn small tall" onClick={onClose}>
                Close
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  )
}

// ---- the Let go cloud --------------------------------------------------------------------------------

/**
 * ☁️ The Let go cloud: every book she let go, kept forever. Newest let go first, CLOUD_PAGE at a
 * time with "Show more", a search box; each line goes back to Someday or to her pile.
 */
export function LetGoCloud({
  cloud,
  books,
  onBack,
  onPile,
  onOpen,
  onClose,
}: {
  cloud: readonly Book[]
  books: readonly Book[]
  onBack: (b: Book) => void
  onPile: (b: Book) => void
  onOpen: (id: string) => void
  onClose: () => void
}) {
  const [query, setQuery] = useState('')
  const [count, setCount] = useState(CLOUD_PAGE)
  const found = useMemo(() => searchCloud(cloud, query), [cloud, query])
  const fill = pileFill(books)
  return (
    <div className="quick-backdrop" onClick={onClose}>
      <section className="quick-sheet tournament-sheet cloud-sheet" role="dialog" aria-modal="true" aria-label="Let go cloud" onClick={(e) => e.stopPropagation()}>
        <div className="quick-head">
          <h2>
            <span aria-hidden>☁️</span> Let go
          </h2>
          <button className="btn icon small" aria-label="Close" onClick={onClose}>
            ×
          </button>
        </div>
        <p className="muted small-text">Books you let go rest here, off your Someday bookcase. Nothing is ever deleted.</p>
        {cloud.length > 0 && (
          <input
            className="input cloud-search"
            type="search"
            placeholder="Search title or author"
            aria-label="Search the let go books"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setCount(CLOUD_PAGE)
            }}
          />
        )}
        {cloud.length === 0 ? (
          <p className="muted small-text">The cloud is empty.</p>
        ) : found.length === 0 ? (
          <p className="muted small-text">No let go book matches “{query}”.</p>
        ) : (
          <ul className="cloud-list">
            {found.slice(0, count).map((b) => (
              <li key={b.id}>
                <button type="button" className="cover-btn" aria-label={`Open ${b.title}`} onClick={() => onOpen(b.id)}>
                  <Cover book={b} small />
                </button>
                <span className="cloud-line">
                  <span className="cloud-title">{b.title}</span>
                  {b.authors[0] && <span className="muted small-text">{b.authors.join(', ')}</span>}
                </span>
                <span className="cloud-actions">
                  <button type="button" className="btn small" aria-label={`Move ${b.title} back to Someday`} onClick={() => onBack(b)}>
                    Back to Someday
                  </button>
                  <button type="button" className="btn small" aria-label={`Move ${b.title} to my pile`} onClick={() => onPile(b)}>
                    To my pile
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
        {found.length > count && (
          <button type="button" className="btn small" onClick={() => setCount(count + CLOUD_PAGE)}>
            Show more ({found.length - count} more)
          </button>
        )}
        {!fill.room && cloud.length > 0 && <p className="muted small-text">Your pile is full ({pileMeterText(fill)}): To my pile asks which book makes room.</p>}
      </section>
    </div>
  )
}
