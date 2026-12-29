import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { keptDaySet } from '#/lib/keptDays'
import type { Book } from '#/lib/library'
import { ruleOptions, showsIn } from '#/lib/ownChallenges'
import type { OwnChallenge } from '#/lib/ownChallenges'
import {
  MAX_TREATS,
  MAX_TREAT_TEXT,
  STREAK_MAX,
  STREAK_MIN,
  TREAT_EVERY_MAX,
  TREAT_EVERY_MIN,
  newTreatId,
} from '#/lib/extras'
import type { Extras, Treat, TreatOn } from '#/lib/extras'
import { repeats, treatState, treatWhat, wishlistTreats } from '#/lib/treats'
import type { TreatState } from '#/lib/treats'
import { useAsk } from './Dialog'
import { sparkle } from './Sparkles'

/**
 * Treat yourself (T-0139, D-0107): a wishlist book every N first reads, and her own treats in
 * her own words. A block on the Challenges page, but not a challenge: no ring, no confetti,
 * and never counted as one. Saved with her challenges, in the hidden extras entry.
 */

interface Props {
  books: Book[]
  /** her own challenges, without the extras entry */
  challenges: OwnChallenge[]
  extras: Extras
  onExtras: (next: Extras) => void
  /** her reading goals, year → books */
  goals: Record<number, number>
  thisYear: number
  /** how many books are on her wishlist */
  wishCount: number
  /** switches the shelf to the Wishlist bookcase */
  onOpenWishlist?: () => void
  /** 50 challenges of her own leave no room in the saved list: the treats are kept on this device only */
  deviceOnly?: boolean
}

const KIND_LABELS: Record<TreatOn, string> = {
  series: 'Finish a series',
  streak: 'Read days in a row',
  book: 'Finish a book',
  challenge: 'Finish a challenge',
  goal: 'Reach my year goal',
}
const KINDS: readonly TreatOn[] = ['series', 'streak', 'book', 'challenge', 'goal']

const books1 = (n: number) => `${n} wishlist book${n === 1 ? '' : 's'}`

/** The muted line under a treat: what earns it, how far, and where it stands. */
export function treatLine(s: TreatState, what: string, justHad: boolean): string {
  const t = s.treat
  const parts = [what]
  const onceHad = !repeats(t) && s.had >= 1 && s.earned >= 1
  if (s.ended) parts[0] = `${what} · ended`
  else if (s.noGoal) parts.push('no goal set yet')
  if (s.waiting > 0) parts.push(s.waiting > 1 ? `🎉 Earned ×${s.waiting}` : '🎉 Earned')
  else if (justHad || onceHad) parts.push('✓ Had it')
  else {
    if (s.progress) parts.push(`${s.progress.done} of ${s.progress.of}`)
    if (repeats(t) && s.had > 0) parts.push(`had ${s.had}×`)
  }
  return parts.join(' · ')
}

export function TreatsBlock({ books, challenges, extras, onExtras, goals, thisYear, wishCount, onOpenWishlist, deviceOnly }: Props) {
  const treats = useMemo(() => extras.treats ?? [], [extras.treats])
  const ctx = useMemo(() => ({ challenges, goals, kept: keptDaySet(extras.keptDays) }), [challenges, goals, extras.keptDays])
  const wish = useMemo(() => wishlistTreats(books, extras), [books, extras])
  const states = useMemo(() => treats.map((t) => treatState(t, books, ctx)), [treats, books, ctx])
  const [settingOpen, setSettingOpen] = useState(false)
  /** 'new', a treat's id, or nothing */
  const [form, setForm] = useState<string | null>(null)
  /** treats ticked on this visit, which keep an Undo until she leaves the page */
  const [justHad, setJustHad] = useState<string[]>([])
  const [said, setSaid] = useState('')
  const root = useRef<HTMLElement>(null)
  /** where focus goes after the next render: a `data-focus` value */
  const focusNext = useRef<string | null>(null)
  const [ask, question] = useAsk()
  // what there is when she says yes: a sync may have come in while the question was open
  const latest = useRef(treats)
  latest.current = treats
  useEffect(() => {
    const f = focusNext.current
    if (!f) return
    focusNext.current = null
    // after Remove: the next row's first button
    const sel = f.startsWith('row:') ? `[data-row="${CSS.escape(f.slice(4))}"] button` : `[data-focus="${CSS.escape(f)}"]`
    root.current?.querySelector<HTMLElement>(sel)?.focus()
  })

  const setTreats = (next: Treat[]) => onExtras({ ...extras, treats: next })
  const nothingSet = !wish.on && treats.length === 0

  return (
    <section className="dash-card treats-card" data-tint="butter" aria-label="Little rewards" ref={root}>
      <div className="dash-card-head">
        <h2>
          <span aria-hidden>🎁</span> Little rewards
        </h2>
      </div>
      {nothingSet && <p className="muted small-text">Something nice for your reading.</p>}

      {settingOpen ? (
        <WishlistSettingForm
          start={extras.treatEvery}
          waiting={wish.waiting}
          onCancel={() => {
            setSettingOpen(false)
            focusNext.current = 'setting'
          }}
          onSave={(n) => {
            onExtras({ ...extras, treatEvery: n, treatsFrom: extras.treatsFrom ?? Date.now() })
            setSettingOpen(false)
            setSaid(`Wishlist book: every ${n} books.`)
            focusNext.current = 'setting'
          }}
          onTurnOff={() => {
            const rest = { ...extras }
            delete rest.treatEvery
            delete rest.treatsFrom
            onExtras(rest)
            setSettingOpen(false)
            setSaid('Wishlist book: off.')
            focusNext.current = 'setting'
          }}
        />
      ) : !wish.on ? (
        <div className="treat-setting">
          <p>
            <span aria-hidden>📚</span> Wishlist book: off
          </p>
          <button type="button" className="btn small" data-focus="setting" onClick={() => setSettingOpen(true)}>
            Turn on
          </button>
        </div>
      ) : (
        <div className="treat-wishlist">
          <div className="treat-setting">
            <p>
              <span aria-hidden>📚</span> A wishlist book every {wish.every} books
            </p>
            <button type="button" className="btn small" data-focus="setting" onClick={() => setSettingOpen(true)}>
              Change
            </button>
          </div>
          {wish.waiting > 0 ? (
            <p className="treat-waiting">
              {/* the 🎉 and its words stay together; the button comes after them */}
              <span>
                <span aria-hidden>🎉</span> {books1(wish.waiting)} to buy
                {wishCount === 0 && <span className="muted"> · Nothing on your wishlist yet</span>}
              </span>
              {wishCount > 0 && onOpenWishlist && (
                <>
                  {' '}
                  <button type="button" className="btn small" onClick={onOpenWishlist}>
                    Open the wishlist ›
                  </button>
                </>
              )}
            </p>
          ) : (
            <p className="small-text">
              {wish.progress} of {wish.every} · {wish.every - wish.progress} to go
            </p>
          )}
          <div
            className="progress-bar"
            role="progressbar"
            aria-label="Next wishlist book"
            aria-valuemin={0}
            aria-valuemax={wish.every}
            aria-valuenow={wish.progress}
          >
            <span style={{ width: `${(wish.progress / wish.every) * 100}%` }} />
          </div>
          <p className="muted small-text">First reads only. Sleep reads don't count.</p>
        </div>
      )}

      {treats.length > 0 && (
        <ul className="treat-list">
          {states.map((s) => {
            const t = s.treat
            if (form === t.id)
              return (
                <li key={t.id}>
                  <TreatForm
                    start={t}
                    books={books}
                    challenges={challenges}
                    goals={goals}
                    thisYear={thisYear}
                    onCancel={() => {
                      setForm(null)
                      focusNext.current = `change:${t.id}`
                    }}
                    onSave={(next) => {
                      setTreats(treats.map((x) => (x.id === t.id ? next : x)))
                      setForm(null)
                      setSaid('Treat changed.')
                      focusNext.current = `change:${t.id}`
                    }}
                  />
                </li>
              )
            const had = justHad.includes(t.id)
            return (
              <li key={t.id} data-row={t.id} className={`treat-row${s.waiting > 0 ? ' earned' : ''}`}>
                <div className="treat-info">
                  <p className="treat-text">{t.text}</p>
                  <p className="muted small-text">{treatLine(s, treatWhat(t, books, challenges), had)}</p>
                </div>
                <div className="treat-actions">
                  {s.waiting > 0 && (
                    <button
                      type="button"
                      className="btn small primary"
                      data-focus={`had:${t.id}`}
                      aria-label={`I had it: ${t.text}`}
                      onClick={(e) => {
                        const r = e.currentTarget.getBoundingClientRect()
                        sparkle({ x: r.left + r.width / 2, y: r.top + r.height / 2 })
                        setTreats(treats.map((x) => (x.id === t.id ? { ...x, had: (x.had ?? 0) + 1 } : x)))
                        setJustHad((l) => (l.includes(t.id) ? l : [...l, t.id]))
                        setSaid(`${t.text}: had it.`)
                        focusNext.current = `undo:${t.id}`
                      }}
                    >
                      I had it
                    </button>
                  )}
                  {had && s.had > 0 && (
                    <button
                      type="button"
                      className="btn small"
                      data-focus={`undo:${t.id}`}
                      aria-label={`Undo: ${t.text}`}
                      onClick={() => {
                        setTreats(
                          treats.map((x) => {
                            if (x.id !== t.id) return x
                            const { had: n = 0, ...rest } = x
                            return n > 1 ? { ...rest, had: n - 1 } : rest
                          }),
                        )
                        setJustHad((l) => l.filter((id) => id !== t.id))
                        setSaid(`${t.text}: not had yet.`)
                        focusNext.current = `had:${t.id}`
                      }}
                    >
                      Undo
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn small"
                    data-focus={`change:${t.id}`}
                    aria-label={`Change ${t.text}`}
                    onClick={() => setForm(t.id)}
                  >
                    Change
                  </button>
                  <button
                    type="button"
                    className="btn icon small"
                    aria-label={`Remove ${t.text}`}
                    title="Remove"
                    onClick={() =>
                      ask({
                        title: `Remove the treat “${t.text}”?`,
                        yes: 'Remove',
                        onYes: () => {
                          const all = latest.current
                          const next = all[all.findIndex((x) => x.id === t.id) + 1]
                          setTreats(all.filter((x) => x.id !== t.id))
                          setSaid('Treat removed.')
                          focusNext.current = next ? `row:${next.id}` : 'add'
                        },
                      })
                    }
                  >
                    ×
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {form === 'new' ? (
        <TreatForm
          books={books}
          challenges={challenges}
          goals={goals}
          thisYear={thisYear}
          onCancel={() => {
            setForm(null)
            focusNext.current = 'add'
          }}
          onSave={(t) => {
            setTreats([...treats, t])
            setForm(null)
            setSaid('Treat added.')
            focusNext.current = 'add'
          }}
        />
      ) : (
        <button
          type="button"
          className="btn small"
          data-focus="add"
          disabled={treats.length >= MAX_TREATS || form !== null}
          onClick={() => setForm('new')}
        >
          ＋ Add a treat
        </button>
      )}
      {treats.length >= MAX_TREATS && <p className="muted small-text">{MAX_TREATS} treats is the most.</p>}
      {deviceOnly && <p className="muted small-text">Saved on this device only: 50 challenges leave no room.</p>}
      <p className="visually-hidden" role="status" aria-live="polite">
        {said}
      </p>
      {question}
    </section>
  )
}

/** "Every [5] books", right in the block. */
function WishlistSettingForm({
  start,
  waiting,
  onSave,
  onCancel,
  onTurnOff,
}: {
  start?: number
  waiting: number
  onSave: (n: number) => void
  onCancel: () => void
  onTurnOff: () => void
}) {
  const [value, setValue] = useState(String(start ?? 5))
  const id = useId()
  const n = Number(value)
  const ok = Number.isInteger(n) && n >= TREAT_EVERY_MIN && n <= TREAT_EVERY_MAX
  return (
    <form
      className="treat-form"
      aria-label="Wishlist book"
      onSubmit={(e) => {
        e.preventDefault()
        if (ok) onSave(n)
      }}
    >
      <p className="treat-every">
        <label htmlFor={id}>Every</label>{' '}
        <input
          id={id}
          className="input"
          type="number"
          min={TREAT_EVERY_MIN}
          max={TREAT_EVERY_MAX}
          inputMode="numeric"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          autoFocus
        />{' '}
        books
      </p>
      {start !== undefined && waiting > 0 && (
        <p className="muted small-text">
          Turning off drops {waiting} waiting book{waiting === 1 ? '' : 's'}.
        </p>
      )}
      <div className="dashboard-bar-actions">
        {start !== undefined && (
          <button type="button" className="btn small" onClick={onTurnOff}>
            Turn off
          </button>
        )}
        <button type="button" className="btn small" onClick={onCancel}>
          Cancel
        </button>
        <button className="btn small primary" disabled={!ok}>
          Save
        </button>
      </div>
    </form>
  )
}

/** Adding or changing a treat: her words, and what earns it. */
export function TreatForm({
  start,
  books,
  challenges,
  goals,
  thisYear,
  onSave,
  onCancel,
}: {
  start?: Treat
  books: Book[]
  challenges: OwnChallenge[]
  goals: Record<number, number>
  thisYear: number
  onSave: (t: Treat) => void
  onCancel: () => void
}) {
  const [text, setText] = useState(start?.text ?? '')
  const [on, setOn] = useState<TreatOn>(start?.on ?? 'series')
  const [series, setSeries] = useState(start?.on === 'series' && typeof start.value === 'string' ? start.value : '')
  const [days, setDays] = useState(String(start?.on === 'streak' ? start.value : 7))
  const [bookId, setBookId] = useState(start?.on === 'book' ? String(start.value) : '')
  const [challengeId, setChallengeId] = useState(start?.on === 'challenge' ? String(start.value) : '')
  const [year, setYear] = useState(start?.on === 'goal' && typeof start.value === 'number' ? start.value : thisYear)
  const formId = useId()

  const seriesList = useMemo(() => ruleOptions('series', books.filter((b) => !b.wish)), [books])
  const bookList = useMemo(
    () =>
      books
        .filter((b) => !b.wish)
        .sort((a, b) => Number(b.status === 'reading') - Number(a.status === 'reading') || a.title.localeCompare(b.title)),
    [books],
  )
  // her own challenges for this year and next (an until-the-goal one while it runs)
  const challengeList = useMemo(
    () => challenges.filter((c) => c.year >= thisYear || showsIn(c, thisYear, books, thisYear)),
    [challenges, books, thisYear],
  )
  const d = Number(days)
  const value: string | number | undefined =
    on === 'series' ? series || undefined : on === 'streak' ? d : on === 'book' ? bookId : on === 'challenge' ? challengeId : year
  const filled =
    on === 'series' ||
    (on === 'streak' && Number.isInteger(d) && d >= STREAK_MIN && d <= STREAK_MAX) ||
    (on === 'book' && bookList.some((b) => b.id === bookId)) ||
    (on === 'challenge' && challengeList.some((c) => c.id === challengeId)) ||
    on === 'goal'
  const ok = text.trim() !== '' && filled
  const title = start ? 'Change treat' : 'New treat'

  return (
    <form
      className="treat-form own-challenge-form"
      aria-label={title}
      onSubmit={(e) => {
        e.preventDefault()
        if (!ok) return
        // the same treat, still earned and had the same way: it keeps its count
        const same = start && start.on === on && start.value === value
        onSave({
          id: start?.id ?? newTreatId(),
          text: text.trim(),
          on,
          ...(value !== undefined && { value }),
          ...(same && start?.had && { had: start.had }),
          // the challenge's name, kept so the treat still reads right if the challenge is removed
          ...(on === 'challenge' && { label: challengeList.find((c) => c.id === challengeId)?.name }),
        })
      }}
    >
      <h3>{title}</h3>
      <div className="field-row">
        <label>
          <span className="muted small-text">Treat</span>
          <input
            className="input"
            value={text}
            maxLength={MAX_TREAT_TEXT}
            onChange={(e) => setText(e.target.value)}
            placeholder="e.g. Spa day"
            autoFocus
          />
        </label>
      </div>
      <div className="field-row">
        <label>
          <span className="muted small-text">When I</span>
          <select className="input" value={on} onChange={(e) => setOn(e.target.value as TreatOn)}>
            {KINDS.map((k) => (
              <option key={k} value={k}>
                {KIND_LABELS[k]}
              </option>
            ))}
          </select>
        </label>
        {on === 'series' && (
          <label>
            <span className="muted small-text">Which</span>
            <select className="input" value={series} onChange={(e) => setSeries(e.target.value)}>
              <option value="">Any series</option>
              {seriesList.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        )}
        {on === 'streak' && (
          <label htmlFor={`${formId}-days`}>
            <span className="muted small-text">Days</span>
            <input
              id={`${formId}-days`}
              className="input"
              type="number"
              min={STREAK_MIN}
              max={STREAK_MAX}
              inputMode="numeric"
              value={days}
              onChange={(e) => setDays(e.target.value)}
            />
          </label>
        )}
        {on === 'book' && (
          <label>
            <span className="muted small-text">Which</span>
            <select className="input" value={bookId} onChange={(e) => setBookId(e.target.value)}>
              <option value="">Pick one…</option>
              {bookList.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title}
                </option>
              ))}
            </select>
          </label>
        )}
        {on === 'challenge' && challengeList.length > 0 && (
          <label>
            <span className="muted small-text">Which</span>
            <select className="input" value={challengeId} onChange={(e) => setChallengeId(e.target.value)}>
              <option value="">Pick one…</option>
              {challengeList.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        )}
        {on === 'goal' && (
          <label>
            <span className="muted small-text">Year</span>
            <select className="input" value={year} onChange={(e) => setYear(Number(e.target.value))}>
              {[thisYear, thisYear + 1].map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {on === 'challenge' && challengeList.length === 0 && <p className="muted small-text">No challenges of your own yet.</p>}
      {on === 'goal' && !goals[year] && <p className="muted small-text">No goal set for {year} yet.</p>}
      <p className="muted small-text">Sleep reads don't count.</p>
      <div className="dashboard-bar-actions">
        <button type="button" className="btn small" onClick={onCancel}>
          Cancel
        </button>
        <button className="btn small primary" disabled={!ok}>
          Save
        </button>
      </div>
    </form>
  )
}
