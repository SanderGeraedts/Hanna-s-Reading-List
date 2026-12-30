import { useEffect, useRef, useState } from 'react'
import type { Finish, OnTheHook } from '#/lib/blanket/finishes'
import { FIRST_SQUARES } from '#/lib/blanket/finishes'
import { readShort, squareName, squares } from '#/lib/blanket/words'
import { Dialog, HiddenPart } from '../Dialog'
import { BookDetails, OnHook, SquareDetails, useOwnScroll } from './SquareDetails'
import { Ball, CREAM_WOOL, Hook, YarnSquare } from './yarn'

/** The wool basket opened (T-0293, D-0159): every book she is reading, and this year's first squares. */
export function BasketDialog({ hook, waiting, year, first, onShowBook, onClose }: { hook: OnTheHook[]; waiting: Finish[]; year: number; /** a square she tapped on the basket's edge */ first?: string | null; onShowBook?: (id: string) => void; onClose: () => void }) {
  const [step, setStep] = useState<{ book: string } | { square: string } | null>(first ? { book: first } : null)
  const book = step && 'book' in step ? hook.find((b) => b.id === step.book) : undefined
  const square = step && 'square' in step ? waiting.find((f) => f.key === step.square) : undefined
  const from = useRef<HTMLButtonElement | null>(null)
  const leave = useOwnScroll(!!book || !!square)
  const go = (to: typeof step, button: HTMLButtonElement) => {
    leave(button)
    from.current = button
    setStep(to)
  }
  // back in the basket: to the square she came from
  useEffect(() => {
    if (!step) from.current?.focus({ preventScroll: true })
  }, [step])
  const open = (id: string) => {
    onClose()
    onShowBook?.(id)
  }
  const wide = typeof window !== 'undefined' && window.innerWidth >= 600
  // two beside each other, also on the narrowest phone
  const side = wide ? 200 : Math.min(150, Math.floor((window.innerWidth - 32 - 12) / 2) - 12)
  const small = wide ? 104 : Math.min(80, Math.floor((window.innerWidth - 32 - 24) / 4))
  const inside = !!book || !!square
  const both = hook.length > 0 && waiting.length > 0
  return (
    <Dialog
      title={book?.book.title ?? square?.book.title ?? 'Your wool basket'}
      emoji={inside ? undefined : '🧶'}
      size="wide"
      accent="peach"
      onClose={onClose}
      onBack={inside ? () => setStep(null) : undefined}
      backLabel="Back to the basket"
    >
      {book && <BookDetails book={book} onOpen={() => open(book.id)} />}
      {square && <SquareDetails finish={square} onOpen={() => open(square.id)} />}
      <HiddenPart hidden={inside}>
        <div className="basket-open" hidden={inside}>
          {hook.length > 0 && (
            <section>
              {both && <h3>On the hook</h3>}
              <ul className="basket-books">
                {hook.map((b, i) => (
                  <li key={b.id}>
                    <button type="button" onClick={(e) => go({ book: b.id }, e.currentTarget)} aria-label={`${b.book.title}, ${readShort(b.book)}`}>
                      <OnHook book={b} side={side} hook={i === 0} />
                      <span className="basket-title">{b.book.title}</span>
                      <span className="basket-read">{readShort(b.book)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {waiting.length > 0 && (
            <section>
              <h3>Waiting for the bed</h3>
              <p>
                {waiting.length} of {squares(FIRST_SQUARES)}. With {FIRST_SQUARES} they become your {year} blanket on the daybed.
              </p>
              <ul className="basket-waiting">
                {waiting.map((f) => (
                  <li key={f.key}>
                    <button type="button" onClick={(e) => go({ square: f.key }, e.currentTarget)} aria-label={squareName(f)}>
                      <YarnSquare square={f} side={small} />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {!hook.length && !waiting.length && (
            <div className="basket-nothing">
              <span className="basket-wool" aria-hidden="true">
                <Ball colour={CREAM_WOOL} side={104} which="ball2" style={{ left: 8, top: 22 }} />
                <Ball colour={CREAM_WOOL} side={104} which="ball3" style={{ left: 148, top: 20 }} />
                <Ball colour={CREAM_WOOL} side={116} style={{ left: 72, top: 34 }} />
                <svg viewBox="0 0 260 160" className="yarn-over">
                  <Hook x={62} y={138} turn={-14} length={150} />
                </svg>
              </span>
              <p>No book in progress. Start one and its square goes on the hook.</p>
            </div>
          )}
        </div>
      </HiddenPart>
    </Dialog>
  )
}
