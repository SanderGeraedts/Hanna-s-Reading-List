import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { LETTERS, alphabetYear, titleChoices } from '#/lib/alphabet'
import {
  daysFor,
  makePlan,
  outAfter,
  pagePlanYear,
  pickPatches,
  planBooks,
  planChoices,
  planState,
  planYearFor,
  planYearOpen,
  readingPace,
  releaseDay,
  removePatch,
  startedOn,
  statusLines,
} from '#/lib/azPlan'
import type { PlanChoice } from '#/lib/azPlan'
import { plannable, plannedDay } from '#/lib/plannedDays'
import { AzScarf } from './AzScarf'
import { Cover } from './common'

interface Props {
  /** every book, her wishlist too (a wish can be picked) */
  books: Book[]
  year: number
  onYear: (year: number) => void
  onBack: () => void
  onShowBook: (id: string) => void
  onUpdate: (id: string, patch: Partial<Book>) => void
  /**
   * Add a book: opens the usual Add book dialog on its search tab. `done` gets the book she
   * added (it is on her shelf by then), and null when the dialog closes.
   */
  onAddBook: (done: (added: Book | null) => void) => void
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const at = (day: string) => new Date(`${day}T12:00:00Z`)
/** "4 Jan", "24 Sep" (not en-GB's "Sept") */
const short = (day: string) => `${Number(day.slice(8, 10))} ${MONTHS[Number(day.slice(5, 7)) - 1].slice(0, 3)}`
/** "Mon 4 Jan" */
const withWeekday = (day: string) =>
  `${at(day).toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' })} ${short(day)}`
/** "4 January" */
const long = (day: string) => at(day).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })
/** "3 Mar 2027" */
const withYear = (day: string) => `${short(day)} ${day.slice(0, 4)}`

type TileState = 'empty' | 'nothing' | 'picked' | 'reading' | 'done'

/**
 * The title A–Z plan page (T-0248, D-0144): 26 knitted letter tiles, a book picked for each
 * letter, Make my plan / Re-plan, and the start days month by month. See azPlan.ts.
 */
export function AzPlanPage({ books, year: asked, onYear, onBack, onShowBook, onUpdate, onAddBook }: Props) {
  const today = localDay()
  // only ever a real year (a bad ?year= opens the usual plan year, and is never saved on a book)
  const year = pagePlanYear(asked, books, today)
  // a year whose plan is done: a past year, and this year from 1 December (the plan is next year's)
  const past = !planYearOpen(year, today)
  const pace = useMemo(() => readingPace(books, today), [books, today])
  const plan = useMemo(() => planBooks(books, year), [books, year])
  const done = useMemo(() => alphabetYear(books, year, today, 'title').done, [books, year, today])
  const state = useMemo(() => planState(books, year, today, pace), [books, year, today, pace])
  const status = statusLines(state, year)
  const choicesFor = (l: string) => planChoices(books, year, l, today)

  // the other year of the switch: this year's plan stays viewable once next year is planned
  const planYear = planYearFor(today)
  const otherYear = year === planYear ? planYear - 1 : year === planYear - 1 ? planYear : null
  const otherHas = useMemo(
    () =>
      otherYear !== null &&
      (planBooks(books, otherYear).size > 0 || alphabetYear(books, otherYear, today, 'title').done.size > 0),
    [books, otherYear, today],
  )

  const [open, setOpen] = useState<string | null>(null)
  const [swapping, setSwapping] = useState(false)
  // what the page last did ("Planned 20 start days, …", "Picked … for N."): until she leaves
  const [note, setNote] = useState<string | null>(null)
  const panelId = useId()
  const headingRef = useRef<HTMLHeadingElement>(null)
  const panelHeading = useRef<HTMLHeadingElement>(null)
  const tileRefs = useRef(new Map<string, HTMLButtonElement>())
  const [focusTick, setFocusTick] = useState(0)
  // after Make my plan or Re-plan their button goes: focus moves to the status line
  const statusLine = useRef<HTMLParagraphElement>(null)
  const [statusTick, setStatusTick] = useState(0)

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true })
  }, [year])
  useEffect(() => {
    setOpen(null)
    setNote(null)
  }, [year])
  useEffect(() => {
    if (!focusTick) return
    const h = panelHeading.current
    if (!h) return
    h.focus({ preventScroll: true })
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    h.closest('.bingo-suggest')?.scrollIntoView?.({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' })
  }, [focusTick])
  useEffect(() => {
    if (statusTick) statusLine.current?.focus({ preventScroll: true })
  }, [statusTick])

  const openLetter = (l: string) => {
    setOpen(l)
    setSwapping(false)
    setFocusTick((n) => n + 1)
  }
  const close = () => {
    const l = open
    setOpen(null)
    setSwapping(false)
    if (l) tileRefs.current.get(l)?.focus()
  }
  const apply = (patches: Map<string, Partial<Book>>) => {
    for (const [id, patch] of patches) onUpdate(id, patch)
  }
  const pick = (letter: string, b: Book) => {
    apply(pickPatches(books, year, letter, b.id))
    setSwapping(false)
    setNote(`Picked ${b.title} for ${letter}.`)
    // the list (or Swap's list) goes away: keep focus in the panel, as Remove does
    setFocusTick((n) => n + 1)
  }
  const remove = (b: Book) => {
    onUpdate(b.id, removePatch())
    setSwapping(false)
    setNote(`Removed ${b.title} from your plan.`)
    setFocusTick((n) => n + 1)
  }
  const addFor = (letter: string) =>
    onAddBook((added) => {
      if (!added) {
        setFocusTick((n) => n + 1)
        return
      }
      if (titleChoices(added.title).includes(letter)) {
        apply(pickPatches([...books.filter((b) => b.id !== added.id), added], year, letter, added.id))
        setNote(`Added ${added.title} to your plan for ${letter}.`)
      } else setNote(`Added ${added.title} to your pile. Its title doesn't start with ${letter}.`)
    })
  const makeIt = (again: boolean) => {
    const made = makePlan(books, year, today, pace)
    apply(made.patches)
    const n = made.order.filter((s) => s.bookId).length
    const to = made.to ? short(made.to) : ''
    setNote(
      again
        ? `Moved ${made.moved} start ${made.moved === 1 ? 'day' : 'days'}, from today to ${to}.`
        : `Planned ${n} start ${n === 1 ? 'day' : 'days'}, ${made.from ? short(made.from) : ''} to ${to}.`,
    )
    setStatusTick((n) => n + 1)
  }

  const tileOf = (l: string): TileState => {
    if (done.has(l)) return 'done'
    const b = plan.get(l)
    if (b) return plannable(b) ? 'picked' : 'reading'
    // a closed year can't be picked for any more: its empty letters are just "Nothing yet"
    return !past && choicesFor(l).length ? 'empty' : 'nothing'
  }

  const lines = note ? [note, ...(status.replan ? status.lines : [])] : status.lines
  const muted = !note && status.lines[0] === 'On plan ✓'

  return (
    <div className="dashboard">
      <div className="azplan-page">
        <header className="azplan-head">
          <h1 ref={headingRef} tabIndex={-1}>
            <span aria-hidden>📝</span> A–Z plan {year}
          </h1>
          <button type="button" className="btn azplan-back" onClick={onBack}>
            ← Back to Challenges
          </button>
          {otherYear !== null && otherHas && (
            <div className="segmented azplan-years" role="group" aria-label="Which year">
              {[Math.min(year, otherYear), Math.max(year, otherYear)].map((y) => (
                <button key={y} type="button" className={y === year ? 'active' : undefined} aria-pressed={y === year} onClick={() => onYear(y)}>
                  {y}
                </button>
              ))}
            </div>
          )}
        </header>

        <section className="dash-card azplan-summary" aria-label="Your plan">
          <p className="azplan-tags">
            <span className="knit-tag">{state.picked} picked</span>
            <span className="knit-tag">{state.read} read</span>
            <span className="knit-tag">about {pace.perDay} pages a day</span>
          </p>
          {past ? (
            <p>You finished {done.size} of 26 letters.</p>
          ) : (
            <div className="azplan-status">
              <div aria-live="polite">
                {lines.map((line, i) => (
                  <p key={line} ref={i === 0 ? statusLine : undefined} tabIndex={i === 0 ? -1 : undefined} className={muted ? 'muted' : undefined}>
                    {line}
                  </p>
                ))}
              </div>
              {status.make && (
                <button type="button" className="btn primary" onClick={() => makeIt(false)}>
                  Make my plan
                </button>
              )}
              {status.replan && (
                <button type="button" className="btn" onClick={() => makeIt(true)}>
                  Re-plan
                </button>
              )}
            </div>
          )}
        </section>

        <section className="dash-card azplan-letters" aria-labelledby="azplan-letters-title">
          <h2 id="azplan-letters-title">Letters</h2>
          <div className="azplan-grid" role="list" aria-label={`A–Z plan ${year}`}>
            {LETTERS.map((l) => {
              const t = tileOf(l)
              const b = plan.get(l)
              const hit = done.get(l)
              const shown = t === 'done' ? hit!.book : b
              const n = choicesFor(l).length
              const days = b ? daysFor(b, pace) : 0
              const day = b ? plannedDay(b) : undefined
              const smallLine =
                t === 'done' ? `✓ ${short(hit!.day)}` : t === 'reading' ? 'Reading' : t === 'picked' ? `~${days} days` : t === 'empty' ? 'Pick' : 'Nothing yet'
              const label =
                t === 'done'
                  ? `${l}: read, ${hit!.book.title}, ${long(hit!.day)}`
                  : t === 'reading'
                    ? `${l}: ${b!.title}, reading`
                    : t === 'picked'
                      ? `${l}: ${b!.title}, about ${days} ${days === 1 ? 'day' : 'days'}, ${day ? `starts ${long(day)}` : outAfter(b!, year, today) ? `comes out in ${releaseDay(b!, today)!.slice(0, 4)}` : 'no start day yet'}`
                      : t === 'empty'
                        ? `${l}: nothing picked yet, ${n} ${n === 1 ? 'book' : 'books'} to choose from`
                        : past
                          ? `${l}: nothing read for ${l} in ${year}`
                          : `${l}: nothing for ${l} yet`
              return (
                <button
                  key={l}
                  type="button"
                  role="listitem"
                  ref={(el) => {
                    if (el) tileRefs.current.set(l, el)
                    else tileRefs.current.delete(l)
                  }}
                  className={`azplan-tile ${t}${open === l ? ' open' : ''}`}
                  aria-label={label}
                  title={shown ? shown.title : undefined}
                  aria-expanded={open === l}
                  aria-controls={open === l ? panelId : undefined}
                  onClick={() => (open === l ? close() : openLetter(l))}
                >
                  <span className="azplan-cover" aria-hidden>
                    {shown ? <Cover book={shown} /> : <span className="azplan-letter">{l}</span>}
                  </span>
                  <span className="azplan-badge" aria-hidden>
                    {l}
                    {t === 'done' && ' ✓'}
                    {t === 'reading' && ' 📖'}
                  </span>
                  <span className="azplan-small" aria-hidden>
                    {smallLine}
                  </span>
                </button>
              )
            })}
          </div>
          {open && (
            <section
              className="bingo-suggest alphabet-suggest azplan-panel"
              id={panelId}
              aria-labelledby={`${panelId}-title`}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.stopPropagation()
                  close()
                }
              }}
            >
              <LetterPanel
                letter={open}
                headingId={`${panelId}-title`}
                headingRef={panelHeading}
                past={past}
                planned={plan.get(open)}
                done={done.get(open)}
                choices={choicesFor(open)}
                swapping={swapping}
                pace={(b) => daysFor(b, pace)}
                year={year}
                today={today}
                onSwap={() => setSwapping(!swapping)}
                onPick={(b) => pick(open, b)}
                onRemove={remove}
                onAdd={() => addFor(open)}
                onShowBook={onShowBook}
              />
              {/* last in tab order, drawn top right */}
              <button type="button" className="btn icon small bingo-suggest-close" aria-label="Close" onClick={close}>
                ×
              </button>
            </section>
          )}
        </section>

        <section className="dash-card azplan-scarf" aria-labelledby="azplan-scarf-title">
          <h2 id="azplan-scarf-title">Your scarf</h2>
          <AzScarf books={books} year={year} today={today} />
        </section>

        <StartDays books={[...plan.values()]} year={year} today={today} made={state.made} pace={(b) => daysFor(b, pace)} onOpen={openLetter} />
      </div>
    </div>
  )
}

interface PanelProps {
  letter: string
  headingId: string
  headingRef: React.RefObject<HTMLHeadingElement | null>
  past: boolean
  planned?: Book
  done?: { book: Book; day: string }
  choices: PlanChoice[]
  swapping: boolean
  pace: (b: Book) => number
  year: number
  today: string
  onSwap: () => void
  onPick: (b: Book) => void
  onRemove: (b: Book) => void
  onAdd: () => void
  onShowBook: (id: string) => void
}

function LetterPanel(p: PanelProps) {
  const { letter, planned, done } = p
  const heading = (text: string) => (
    <div className="bingo-suggest-top">
      <h3 id={p.headingId} ref={p.headingRef} tabIndex={-1}>
        {text}
      </h3>
    </div>
  )
  const open = (b: Book) => (
    <button type="button" className="btn" aria-label={`Open ${b.title}`} onClick={() => p.onShowBook(b.id)}>
      Open
    </button>
  )

  if (done) {
    const other = planned && planned.id !== done.book.id ? planned : undefined
    const otherDay = other ? plannedDay(other) : undefined
    return (
      <>
        {heading(`A title with ${letter}`)}
        <div className="azplan-picked">
          <Cover book={done.book} small />
          <div>
            <p>
              ✓ Read: {done.book.title}, {short(done.day)}
            </p>
            <div className="azplan-actions">{open(done.book)}</div>
          </div>
        </div>
        {other && (
          <div className="azplan-picked">
            <Cover book={other} small />
            <div>
              <p>
                Still planned: {other.title}
                {otherDay ? `, starts ${short(otherDay)}` : ''}
              </p>
              <div className="azplan-actions">
                {open(other)}
                {!p.past && (
                  <button type="button" className="btn" onClick={() => p.onRemove(other)}>
                    Remove from plan
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </>
    )
  }

  if (planned) {
    const day = plannedDay(planned)
    const started = !plannable(planned) ? startedOn(planned, p.year) : undefined
    const days = p.pace(planned)
    return (
      <>
        {heading(`A title with ${letter}`)}
        <div className="azplan-picked">
          <Cover book={planned} small />
          <div>
            <p className="azplan-title">{planned.title}</p>
            {planned.authors.length > 0 && <p className="muted small-text">{planned.authors.join(', ')}</p>}
            <p className="small-text">
              ~{days} {days === 1 ? 'day' : 'days'} ·{' '}
              {!plannable(planned)
                ? started
                  ? `📖 Started ${short(started)}`
                  : 'Reading'
                : day
                  ? `Starts ${withWeekday(day)}`
                  : outAfter(planned, p.year, p.today)
                    ? `Comes out in ${releaseDay(planned, p.today)!.slice(0, 4)}`
                    : 'No start day yet'}
            </p>
            <div className="azplan-actions">
              {open(planned)}
              {!p.past && (
                <>
                  <button type="button" className="btn" aria-expanded={p.swapping} onClick={p.onSwap}>
                    Swap
                  </button>
                  <button type="button" className="btn" onClick={() => p.onRemove(planned)}>
                    Remove from plan
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
        {p.swapping && <ChoiceList choices={p.choices} current={planned.id} pace={p.pace} onPick={p.onPick} />}
      </>
    )
  }

  if (p.past) {
    return (
      <>
        {heading(`A title with ${letter}`)}
        <p className="muted">Nothing for {letter} in {p.year}.</p>
      </>
    )
  }

  if (p.choices.length === 0) {
    return (
      <>
        {heading(`A title with ${letter}`)}
        <p className="muted">Nothing for {letter} yet</p>
        <div className="azplan-actions">
          <button type="button" className="btn" onClick={p.onAdd}>
            Add a book
          </button>
        </div>
      </>
    )
  }

  return (
    <>
      {heading(`A title with ${letter}`)}
      <ChoiceList choices={p.choices} pace={p.pace} onPick={p.onPick} />
      <button type="button" className="link-btn azplan-add" onClick={p.onAdd}>
        Add a book
      </button>
    </>
  )
}

const tagText = (c: PlanChoice): string | null => {
  const t = c.tag
  if (!t) return null
  if (t.kind === 'out') return `Out ${withYear(t.day)}`
  if (t.kind === 'someday') return 'Someday'
  if (t.kind === 'wish') return 'Wish'
  return `Picked for ${t.letter}`
}

function ChoiceList({ choices, current, pace, onPick }: { choices: PlanChoice[]; current?: string; pace: (b: Book) => number; onPick: (b: Book) => void }) {
  return (
    <ul className="azplan-choices">
      {choices.map((c) => {
        const on = c.book.id === current
        const days = pace(c.book)
        const tag = tagText(c)
        return (
          <li key={c.book.id}>
            <button type="button" className={`azplan-choice${on ? ' on' : ''}`} aria-pressed={on} onClick={() => !on && onPick(c.book)}>
              <Cover book={c.book} small />
              <span className="azplan-choice-text">
                <span className="azplan-choice-title">{c.book.title}</span>
                {c.book.authors.length > 0 && <span className="muted small-text">{c.book.authors.join(', ')}</span>}
                <span className="small-text">
                  ~{days} {days === 1 ? 'day' : 'days'}
                  {tag && <span className="knit-tag">{tag}</span>}
                </span>
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

function StartDays({
  books,
  year,
  today,
  made,
  pace,
  onOpen,
}: {
  books: Book[]
  year: number
  today: string
  made: boolean
  pace: (b: Book) => number
  onOpen: (letter: string) => void
}) {
  // the plan's books with a day in the year: a planned start, or the day she started it
  const rows = books
    .map((b) => {
      const started = !plannable(b) ? startedOn(b, year) : undefined
      const day = started ?? (plannable(b) ? plannedDay(b) : undefined)
      return { b, day, started, letter: b.azPlan!.slice(5) }
    })
    .filter((r): r is typeof r & { day: string } => !!r.day && r.day.startsWith(`${year}-`))
    .sort((a, b) => a.day.localeCompare(b.day) || a.letter.localeCompare(b.letter))
  return (
    <section className="dash-card azplan-days" aria-labelledby="azplan-days-title">
      <h2 id="azplan-days-title">Start days</h2>
      {!made && rows.length === 0 ? (
        <p className="muted">No start days yet.</p>
      ) : (
        <div className="azplan-months">
          {MONTHS.map((name, i) => {
            const key = `${year}-${String(i + 1).padStart(2, '0')}-`
            const inMonth = rows.filter((r) => r.day.startsWith(key))
            return (
              <div key={name} className="azplan-month">
                <h3>{name}</h3>
                {inMonth.length === 0 ? (
                  <p className="muted small-text">Nothing planned</p>
                ) : (
                  <ul>
                    {inMonth.map(({ b, day, started, letter }) => {
                      const behind = !started && day < today
                      const out = releaseDay(b, today)
                      const days = pace(b)
                      return (
                        <li key={b.id}>
                          <button type="button" className="azplan-row" onClick={() => onOpen(letter)}>
                            <span className={`azplan-row-day${behind ? ' behind' : ''}`}>{withWeekday(day)}</span>
                            <span className="knit-tag">{letter}</span>
                            <Cover book={b} small />
                            <span className="azplan-row-text">
                              <span className="azplan-row-title">{b.title}</span>
                              <span className="small-text">
                                {b.status === 'read' ? '✓ ' : ''}
                                {started ? `📖 Started ${short(started)}` : behind ? 'not started yet' : `~${days} ${days === 1 ? 'day' : 'days'}`}
                                {out && <span className="knit-tag">Out {short(out)}</span>}
                              </span>
                            </span>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
