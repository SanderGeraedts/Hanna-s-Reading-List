import { useState } from 'react'
import type { ReactNode } from 'react'
import type { Book } from '#/lib/library'
import {
  CORNERS,
  EMBLEMS,
  FOILS,
  LOOKS,
  MAX_EDITIONS,
  OWN,
  PALETTE,
  RIBBONS,
  UNLOCKS,
  available,
  backToOld,
  bindBook,
  bookKey,
  clothHex,
  colourOnShelf,
  defaultDesign,
  editions,
  finishedBooks,
  normHex,
  parcelEarnedBy,
  parcelOffer,
  parcelsWaiting,
  pickParcel,
  stillLocked,
  suggest,
  unlockName,
} from '#/lib/bookbinding'
import type { Bind, Design, Kind } from '#/lib/bookbinding'
import { Bindery, EditionFront, EditionSpine, EmblemShape } from './BindingArt'
import { playChime, playPop } from './gameSound'

interface Props {
  books: readonly Book[]
  bind: Bind | undefined
  /** a change to her bindery, made on it as it is now (saved with her shelf) */
  onChange: (change: (now: Bind | undefined) => Bind | undefined) => void
  /** "Use this colour on my shelf" and "Back to old colour": the book's spine colour, through updateBook */
  onSetColour?: (id: string, color: string) => void
  volume: number
  /** a fixed suggestion (tests); otherwise any finished book at random */
  rand?: () => number
  /** the special editions kept: 12 in the extras entry, 30 in the `games` field (T-0171) */
  max?: number
}

type Step = 'pick' | 'cloth' | 'finish' | 'done'

const STEPS: { id: Exclude<Step, 'done'>; label: string }[] = [
  { id: 'pick', label: 'The book' },
  { id: 'cloth', label: 'The cloth' },
  { id: 'finish', label: 'Finishing' },
]

/**
 * Bookbinding (Hanna, T-0167): the bindery with the book on the bench, one step at a time (the
 * book, the cloth, the finishing), the parcels every second book, and her special shelf.
 */
export function BookbindingGame({ books, bind, onChange, onSetColour, volume, rand, max = MAX_EDITIONS }: Props) {
  const [bookId, setBookId] = useState<string | null>(() => suggest(books, null, rand)?.id ?? null)
  const [step, setStep] = useState<Step>('pick')
  const [design, setDesign] = useState<Design>(defaultDesign)
  const [open, setOpen] = useState<string | null>(null)
  const [said, setSaid] = useState('')
  const book = books.find((b) => b.id === bookId) ?? null
  const shelf = editions(bind, books)
  const waiting = parcelsWaiting(bind)

  const another = () => {
    setBookId(suggest(books, bookId, rand)?.id ?? null)
    setDesign(defaultDesign())
    setSaid('')
  }
  const choose = (patch: Partial<Design>) => setDesign((d) => ({ ...d, ...patch }))
  const bindIt = () => {
    if (!book) return
    const next = bindBook(bind, book.id, design, Date.now(), max)
    onChange((now) => bindBook(now, book.id, design, Date.now(), max))
    playChime(volume)
    setStep('done')
    setSaid(
      `Bound! ${book.title} is on your special shelf.${parcelEarnedBy(next.n) && parcelsWaiting(next) > 0 ? ' The binder has a parcel for you.' : ''}`,
    )
  }
  const bindAnother = () => {
    another()
    setStep('pick')
  }
  const pick = (k: number) => {
    onChange((now) => pickParcel(now, k, Date.now()))
    playPop(volume)
    setSaid(`${unlockName(UNLOCKS[k])} is yours now.`)
  }

  if (!finishedBooks(books).length) {
    return (
      <div className="bb">
        <Bindery>
          <p className="bb-empty">Finish a book, then bring it to the bindery to give it a special edition.</p>
        </Bindery>
      </div>
    )
  }

  const stepNo = STEPS.findIndex((s) => s.id === step)
  return (
    <div className="bb">
      {waiting > 0 && step !== 'done' && <Parcels bind={bind} onPick={pick} />}

      <section className="bb-bench" aria-label="The bindery">
        <div className="bb-scene">
          <Bindery>{book && <EditionFront design={design} book={book} label={`${book.title}, as it will look`} />}</Bindery>
        </div>
        <div className="bb-steps">
          {step !== 'done' && (
            <ol className="bb-progress" aria-label="Steps">
              {STEPS.map((s, i) => (
                <li key={s.id} className={i === stepNo ? 'bb-now' : i < stepNo ? 'bb-past' : ''} aria-current={i === stepNo ? 'step' : undefined}>
                  {s.label}
                </li>
              ))}
            </ol>
          )}

          {step === 'pick' && book && (
            <div className="bb-step">
              <h2 className="bb-step-title">The binder suggests…</h2>
              <p className="bb-book-name">
                <strong>{book.title}</strong>
                {book.authors?.length ? <span className="bb-muted"> by {book.authors.join(', ')}</span> : null}
              </p>
              {bind?.e.some((c) => c.startsWith(`${bookKey(book.id)}.`)) && <p className="bb-muted small-text">It already has a special edition: a new one replaces it.</p>}
              <div className="bb-nav">
                <button type="button" className="btn bb-btn" onClick={another}>
                  Another one
                </button>
                <button type="button" className="btn primary bb-btn" onClick={() => setStep('cloth')}>
                  Next: the cloth
                </button>
              </div>
            </div>
          )}

          {step === 'cloth' && book && (
            <div className="bb-step">
              <h2 className="bb-step-title">The cloth</h2>
              <Choices title="Colour" locked={stillLocked(bind, 'colour')} unit={['colour', 'colours']}>
                <Swatch on={design.colour === OWN} hex={normHex(book.color) ?? clothHex({ colour: OWN }, book)} name="Its own colour" onClick={() => choose({ colour: OWN })} own labelled />
                {available(bind, 'colour').map((i) => (
                  <Swatch key={i} on={design.colour === i} hex={PALETTE[i].hex} name={PALETTE[i].name} onClick={() => choose({ colour: i })} />
                ))}
              </Choices>
              <Choices title="Look" locked={stillLocked(bind, 'look')} unit={['look', 'looks']}>
                {available(bind, 'look').map((i) => (
                  <Word key={i} on={design.look === i} onClick={() => choose({ look: i })}>
                    {LOOKS[i]}
                  </Word>
                ))}
              </Choices>
              <div className="bb-nav">
                <button type="button" className="btn bb-btn" onClick={() => setStep('pick')}>
                  ← Back
                </button>
                <button type="button" className="btn primary bb-btn" onClick={() => setStep('finish')}>
                  Next: finishing
                </button>
              </div>
            </div>
          )}

          {step === 'finish' && book && (
            <div className="bb-step">
              <h2 className="bb-step-title">Finishing</h2>
              <Choices title="Foil for the title" locked={stillLocked(bind, 'foil')} unit={['foil', 'foils']}>
                {available(bind, 'foil').map((i) => (
                  <Swatch key={i} on={design.foil === i} hex={FOILS[i].hex} name={FOILS[i].name} onClick={() => choose({ foil: i })} labelled />
                ))}
              </Choices>
              <Choices title="Ribbon bookmark" locked={0} unit={['ribbon', 'ribbons']}>
                {RIBBONS.map((r, i) => (
                  <Swatch key={r.name} on={design.ribbon === i} hex={r.hex} name={`${r.name} ribbon`} onClick={() => choose({ ribbon: i })} />
                ))}
              </Choices>
              <Choices title="Corners" locked={stillLocked(bind, 'corner')} unit={['kind of corner', 'kinds of corner']}>
                {available(bind, 'corner').map((i) => (
                  <Word key={i} on={design.corner === i} onClick={() => choose({ corner: i })}>
                    {CORNERS[i]}
                  </Word>
                ))}
              </Choices>
              <Choices title="Emblem" locked={stillLocked(bind, 'emblem')} unit={['emblem', 'emblems']}>
                {available(bind, 'emblem').map((i) => (
                  <button key={i} type="button" className={`bb-choice bb-emblem${design.emblem === i ? ' bb-on' : ''}`} aria-pressed={design.emblem === i} aria-label={EMBLEMS[i]} onClick={() => choose({ emblem: i })}>
                    <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
                      <EmblemShape emblem={i} fill="currentColor" />
                    </svg>
                  </button>
                ))}
              </Choices>
              <div className="bb-nav">
                <button type="button" className="btn bb-btn" onClick={() => setStep('cloth')}>
                  ← Back
                </button>
                <button type="button" className="btn primary bb-btn" onClick={bindIt}>
                  Bind it
                </button>
              </div>
            </div>
          )}

          {step === 'done' && (
            <div className="bb-step">
              <h2 className="bb-step-title">A special edition</h2>
              <p>{book ? <strong>{book.title}</strong> : 'Your book'} is on your special shelf.</p>
              {waiting > 0 && <Parcels bind={bind} onPick={pick} />}
              <div className="bb-nav">
                <button type="button" className="btn primary bb-btn" onClick={bindAnother}>
                  Bind another
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      <p className="small-text bb-said" role="status" aria-live="polite">
        {said}
      </p>

      <SpecialShelf
        shelf={shelf}
        max={max}
        open={open}
        onOpen={(k) => setOpen(open === k ? null : k)}
        onUse={(b) => {
          const r = colourOnShelf(bind, b, Date.now())
          if (!r) return
          onSetColour?.(b.id, r.color)
          onChange((now) => colourOnShelf(now, b, Date.now())?.bind ?? now)
          playPop(volume)
          setSaid(`${b.title} has its new colour on your shelf.`)
        }}
        onBack={(b) => {
          const r = backToOld(bind, b.id, Date.now())
          if (!r) return
          onSetColour?.(b.id, r.color)
          onChange((now) => backToOld(now, b.id, Date.now())?.bind ?? now)
          setSaid(`${b.title} has its old colour back.`)
        }}
        canSetColour={!!onSetColour}
      />
    </div>
  )
}


function Choices({ title, locked, unit, children }: { title: string; locked: number; unit: [string, string]; children: ReactNode }) {
  return (
    <fieldset className="bb-choices">
      <legend>{title}</legend>
      <div className="bb-options">{children}</div>
      {locked > 0 && (
        <p className="bb-muted small-text bb-locked">
          🔒 {locked} more {locked === 1 ? unit[0] : unit[1]} to unlock
        </p>
      )}
    </fieldset>
  )
}

function Swatch({ on, hex, name, onClick, own = false, labelled = false }: { on: boolean; hex: string; name: string; onClick: () => void; own?: boolean; labelled?: boolean }) {
  return (
    <button type="button" className={`bb-choice bb-swatch${on ? ' bb-on' : ''}${labelled ? ' bb-labelled' : ''}`} aria-pressed={on} aria-label={labelled ? undefined : name} title={name} onClick={onClick}>
      <span className={`bb-dot${own ? ' bb-own' : ''}`} style={{ background: hex }} aria-hidden />
      {labelled && <span>{name}</span>}
    </button>
  )
}

function Word({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className={`bb-choice bb-word${on ? ' bb-on' : ''}`} aria-pressed={on} onClick={onClick}>
      {children}
    </button>
  )
}

const ICON: Record<Kind, string> = { colour: '🧵', look: '🪡', foil: '✨', corner: '📐', emblem: '⭐' }

/** Every second book: pick 1 of 3 little parcels; the other two come back later. */
function Parcels({ bind, onPick }: { bind: Bind | undefined; onPick: (k: number) => void }) {
  const offer = parcelOffer(bind)
  if (!offer.length) return null
  return (
    <section className="bb-parcels" aria-label="Parcels from the binder">
      <h2 className="bb-step-title">🎁 The binder has a parcel for you</h2>
      <p className="bb-muted small-text">Pick one. The other two come back another time.</p>
      <ul className="bb-parcel-list">
        {offer.map((k) => {
          const x = UNLOCKS[k]
          return (
            <li key={k}>
              <button type="button" className="bb-parcel" onClick={() => onPick(k)}>
                <span className="bb-parcel-box" aria-hidden>
                  {x.kind === 'colour' ? <span className="bb-dot" style={{ background: PALETTE[x.i].hex }} /> : ICON[x.kind]}
                </span>
                <span>{unlockName(x)}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

interface ShelfProps {
  shelf: ReturnType<typeof editions<Book>>
  open: string | null
  onOpen: (key: string) => void
  onUse: (book: Book) => void
  onBack: (book: Book) => void
  canSetColour: boolean
  max: number
}

/** Her special shelf: spines in a row, the newest face-out at the end. Tap one for its front. */
function SpecialShelf({ shelf, open, onOpen, onUse, onBack, canSetColour, max }: ShelfProps) {
  const shown = shelf.find((x) => x.edition.key === open)
  return (
    <section className="bb-shelf-wrap" aria-label="Your special shelf">
      <h3 className="bb-shelf-title">Your special shelf</h3>
      {shelf.length > 0 && <p className="bb-muted small-text bb-shelf-note">Your newest {max} special editions stay here.</p>}
      {shelf.length === 0 ? (
        <div className="bb-shelf">
          <p className="bb-shelf-empty">Your special editions will stand here. The newest {max} stay.</p>
        </div>
      ) : (
        <div className="bb-shelf">
          <ul className="bb-row">
            {shelf.map(({ edition, book }, i) => {
              const newest = i === shelf.length - 1
              return (
                <li key={edition.key} className={newest ? 'bb-newest' : undefined}>
                  <button type="button" className={`bb-on-shelf${open === edition.key ? ' bb-open' : ''}`} aria-expanded={open === edition.key} aria-label={`${book.title}${newest ? ', the newest' : ''}`} onClick={() => onOpen(edition.key)}>
                    {newest ? <EditionFront design={edition} book={book} width={86} /> : <EditionSpine design={edition} book={book} height={124} />}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}
      {shown && (
        <div className="bb-look">
          <EditionFront design={shown.edition} book={shown.book} width={220} label={`The front of ${shown.book.title}`} />
          <div className="bb-look-text">
            <h4>{shown.book.title}</h4>
            <p className="bb-muted small-text">
              {shown.edition.colour === OWN ? "Its own colour" : PALETTE[shown.edition.colour].name} {LOOKS[shown.edition.look].toLowerCase()}, {FOILS[shown.edition.foil].name.toLowerCase()} foil
            </p>
            {canSetColour && (
              <div className="bb-nav">
                {normHex(shown.book.color) !== clothHex(shown.edition, shown.book) && (
                  <button type="button" className="btn primary bb-btn" onClick={() => onUse(shown.book)}>
                    Use this colour on my shelf
                  </button>
                )}
                {shown.edition.old && (
                  <button type="button" className="btn bb-btn" onClick={() => onBack(shown.book)}>
                    Back to old colour
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
