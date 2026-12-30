import { useEffect, useMemo, useState } from 'react'
import type { Finish, Shown } from '#/lib/blanket/finishes'
import { finishYears, shownSquares } from '#/lib/blanket/finishes'
import { lookAt, seenKey } from '#/lib/blanket/seen'
import { blanketTitle, countLine } from '#/lib/blanket/words'
import type { Book } from '#/lib/library'
import { readingYears } from '#/lib/nookQuilt'
import { Dialog, HiddenPart } from '../Dialog'
import { BlanketDays } from './BlanketDays'
import { BlanketWindow } from './BlanketWindow'
import { SquareDetails, useOwnScroll } from './SquareDetails'
import { Ball, CREAM_WOOL, Hook } from './yarn'

interface Props {
  books: Book[]
  all: Finish[]
  /** What it opens on (`opensOn`), or the year of a past corner. */
  first: Shown
  today: string
  accountId?: string | null
  /** A dev preview keeps what she has seen apart. */
  preview?: string | null
  kept?: ReadonlySet<string>
  onShowBook?: (id: string) => void
  onClose: () => void
}


/** The blanket opened big (T-0293): a year or all of them, or the days she read. */
export function BlanketDialog({ books, all, first, today, accountId = null, preview, kept, onShowBook, onClose }: Props) {
  const [shown, setShown] = useState<Shown>(first)
  const [by, setBy] = useState<'books' | 'days'>('books')
  /** The year she chose for the days. */
  const [daysOf, setDaysOf] = useState<number | null>(null)
  const [step, setStep] = useState<string | null>(null)
  const [plain, setPlain] = useState(false)
  const squares = useMemo(() => shownSquares(all, shown), [all, shown])
  const years = useMemo(() => finishYears(all), [all])
  const daily = useMemo(() => readingYears(books, kept), [books, kept])
  const one = step === null ? undefined : squares.find((f) => f.key === step)

  const leave = useOwnScroll(!!one)

  const none = all.length === 0
  // she has looked, though there was nothing yet: her very first square is new to her
  useEffect(() => {
    if (none) lookAt([], [], seenKey(accountId, preview))
  }, [none, accountId, preview])

  const thisYear = Number(today.slice(0, 4))
  // All years is only for books: the days go to this year, or the latest with reading
  const day = daysOf ?? (typeof shown === 'number' && daily.includes(shown) ? shown : daily.includes(thisYear) ? thisYear : daily[0])
  const go = (to: 'books' | 'days') => {
    setDaysOf(null)
    setPlain(false)
    setBy(to)
  }
  const pick = (value: string) => {
    if (by === 'books') return setShown(value === 'all' ? 'all' : Number(value))
    const y = Number(value)
    setDaysOf(y)
    // back to the books it keeps that year, when it has a square
    if (years.includes(y)) setShown(y)
  }

  return (
    <Dialog
      title={one ? one.book.title : blanketTitle(by === 'days' && day ? day : shown, !none || by === 'days')}
      emoji={one ? undefined : '🛏️'}
      size="wide"
      tall
      accent="peach"
      className="blanket-dialog"
      onClose={onClose}
      onBack={one ? () => setStep(null) : undefined}
      backLabel="Back to the blanket"
    >
      {one && (
        <SquareDetails
          finish={one}
          onOpen={() => {
            onClose()
            onShowBook?.(one.id)
          }}
        />
      )}
      <HiddenPart hidden={!!one}>
        <div className="blanket-open" hidden={!!one}>
          {(!none || daily.length > 0) && (
            <div className="blanket-choices">
              <div className="segmented" role="group" aria-label="Show the blanket by">
                {(['books', 'days'] as const).map((b) => (
                  <button key={b} type="button" className={by === b ? 'active' : undefined} aria-pressed={by === b} onClick={() => go(b)}>
                    {b === 'books' ? 'Books' : 'Days'}
                  </button>
                ))}
              </div>
              {(by === 'days' ? daily.length > 0 : !none) && (
                <label className="blanket-year">
                  <span>Year</span>
                  <select className="input" value={by === 'days' ? day : shown} onChange={(e) => pick(e.target.value)}>
                    {(by === 'days' ? daily : years).map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                    {by === 'books' && <option value="all">All years</option>}
                  </select>
                </label>
              )}
            </div>
          )}
          {by === 'days' ? (
            day ? (
              <BlanketDays key={day} books={books} year={day} kept={kept} onFail={() => setPlain(true)} />
            ) : (
              <p className="blanket-count">No reading days yet.</p>
            )
          ) : none ? (
            <div className="blanket-window blanket-paper">
              <span className="basket-wool" aria-hidden="true">
                <Ball colour={CREAM_WOOL} side={150} style={{ left: 55, top: 4 }} />
                <svg viewBox="0 0 260 160" className="yarn-over">
                  <Hook x={46} y={142} turn={-20} length={170} />
                </svg>
              </span>
              <p>Finish a book and its square starts your blanket.</p>
            </div>
          ) : (
            <>
              <p className="blanket-count">{countLine(all, shown)}</p>
              <BlanketWindow key={shown} squares={squares} whatIsNew={() => lookAt(all, squares, seenKey(accountId, preview))} hidden={!!one} onOpen={(f, button) => {
                leave(button)
                setStep(f.key)
              }} onFail={() => setPlain(true)} />
            </>
          )}
          {plain && <p className="blanket-count">The yarn didn't load, so your {by === 'days' ? 'days' : 'squares'} are plain for now.</p>}
        </div>
      </HiddenPart>
    </Dialog>
  )
}
