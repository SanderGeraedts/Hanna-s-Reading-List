import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { ChallengeFits } from './ChallengeFits'
import { ownFits, ownNone } from '#/lib/challengeFits'
import type { Book } from '#/lib/library'
import { localDay as localDayNow } from '#/lib/library'
import { booksForChallenge, readSleepCounts, writeSleepCounts } from '#/lib/sleepCounts'
import {
  RULE_LABELS,
  RULES,
  UNITS,
  UNIT_LABELS,
  andRules,
  canCombine,
  challengeBooks,
  challengeDone,
  MAX_CHALLENGES,
  doneParts,
  maxTarget,
  needsValue,
  newChallengeId,
  ruleOptions,
  ruleText,
  unitOf,
  challengeStart,
  CHALLENGE_IDEAS,
  IDEA_GROUPS,
  MONTHS,
  ideaPreset,
  inYear,
  BADGE_COLOURS,
  BADGE_PICTURES,
  DEFAULT_BADGE,
  badgeColourHex,
} from '#/lib/ownChallenges'
import type { GoalUnit, OwnChallenge, RuleKind } from '#/lib/ownChallenges'
import { extrasEmpty, extrasFrom, extrasOnDeviceOnly, listToSave, withoutExtras } from '#/lib/extras'
import type { Extras } from '#/lib/extras'
import { addKeptDays } from '#/lib/keptDays'
import { mergeChallenges, mergeExtras } from '#/lib/ownMerge'
import type { Ctx } from '#/lib/ownMerge'
import { ownSync } from './ownChallengesSync'

export type { AccountData } from './ownChallengesSync'

/**
 * Her own challenges and extras, for one view. What is kept, read and sent is in one place for the
 * whole page (`ownChallengesSync.ts`): this device's copy, with the account's newest list under it.
 * Every other view that shows them follows at once.
 */
export function useOwnChallenges(accountId: string | null) {
  const read = () => {
    const s = ownSync(accountId)
    return { list: s.list(), device: s.device(), notSent: s.notSent, trouble: s.trouble, heard: s.heard, known: s.known }
  }
  const [{ list, device, notSent, trouble, heard, known }, setSeen] = useState(read)
  useEffect(() => {
    const show = () =>
      setSeen((was) => {
        const now = read()
        return (Object.keys(now) as Array<keyof typeof now>).every((k) => was[k] === now[k]) ? was : now
      })
    const close = ownSync(accountId).open(show)
    show()
    return close
    // `read` only depends on the account
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountId])

  const year = () => new Date().getFullYear()
  /** her extras as they are now: another view may have saved since this one drew */
  const extrasNow = () => extrasFrom(ownSync(accountId).list(), ownSync(accountId).device(), MAX_CHALLENGES)
  // every challenge view gets the list without the extras entry (T-0139)
  const challenges = useMemo(() => withoutExtras(list), [list])
  const extras = useMemo(() => extrasFrom(list, device, MAX_CHALLENGES), [list, device])
  /**
   * Her challenges saved: what changed since this view drew, on the list as it is now. The extras
   * entry (D-0107) stays, first in the list, while it fits. Her challenges are never cut off for it:
   * with 50 of her own it stays on this device.
   */
  const save = (next: OwnChallenge[]) => {
    const sync = ownSync(accountId)
    const x = extrasNow()
    if (!extrasEmpty(x)) sync.keepDevice(x)
    sync.store(listToSave(mergeChallenges(challenges, next, withoutExtras(sync.list()), VIEW), x, year(), MAX_CHALLENGES))
  }
  /** `drop`: game keys moved to the `games` field on the server (T-0171), taken out after the merge */
  const put = (was: Extras, next: Extras, drop?: readonly ('bind' | 'post')[]) => {
    const sync = ownSync(accountId)
    const x = mergeExtras(was, next, extrasNow(), VIEW)
    for (const k of drop ?? []) delete x[k]
    sync.keepDevice(x)
    const own = withoutExtras(sync.list())
    if (own.length < MAX_CHALLENGES) sync.store(listToSave(own, x, year(), MAX_CHALLENGES))
  }
  /**
   * The treats and small settings: kept on this device, and saved with her challenges when they fit.
   * Only what differs from what this view drew is changed.
   */
  const saveExtras = (next: Extras, drop?: readonly ('bind' | 'post')[]) => put(extras, next, drop)
  /**
   * One small change to the extras, made on them as they are at this moment, so a tick from another
   * device is never undone (T-0156, D-0125 §3). `drop`: game keys moved to the `games` field (T-0171).
   */
  const updateExtras = (change: (now: Extras) => Extras, drop?: readonly ('bind' | 'post')[]) => {
    const now = extrasNow()
    put(now, change(now), drop)
  }
  /** a removed book's days that no other book covers, kept as reading days (T-0143, D-0110) */
  const keepDays = (days: readonly string[]) => {
    if (days.length) updateExtras((now) => ({ ...now, keptDays: addKeptDays(now.keptDays, days) }))
  }
  const deviceOnly = extrasOnDeviceOnly(list, device, MAX_CHALLENGES)
  return [challenges, save, notSent, extras, saveExtras, deviceOnly, keepDays, updateExtras, heard, known, trouble] as const
}

/** Two views of one page: the change just made wins, and there is nothing to tell her. */
const VIEW: Ctx = { prefer: 'here', clash: () => {} }

/** Making (or changing) a challenge: a name, how many books, pages or hours, and what counts. */
export function NewChallengeForm({
  books,
  year,
  start,
  preset,
  onSave,
  onCancel,
  full,
}: {
  books: Book[]
  year: number
  /** the challenge to change; none for a new one */
  start?: OwnChallenge
  /** a new challenge filled in already (the Pile challenge button), still saved as a new one */
  preset?: Omit<OwnChallenge, 'id' | 'year'>
  /** why no new challenge fits (T-0139): Save stays greyed out and the form says so */
  full?: string
  onSave: (c: OwnChallenge) => void
  onCancel: () => void
}) {
  const [name, setName] = useState(start?.name ?? preset?.name ?? '')
  // a number of books, or a book a month (T-0126, D-0094)
  const [monthly, setMonthly] = useState(start?.kind === 'monthly' || preset?.kind === 'monthly')
  // one year, or until she reaches the goal (T-0131, D-0099), or every year (Hanna, 29 Nov 2026)
  const [untilDone, setUntilDone] = useState(!!(start?.untilDone ?? preset?.untilDone))
  const [repeat, setRepeat] = useState(!!(start?.repeat ?? preset?.repeat))
  // only in one month (Hanna, 2 Dec 2026): '' means the whole year
  const [month, setMonth] = useState(start?.month ?? preset?.month ?? '')
  const [target, setTarget] = useState(String(start?.target ?? preset?.target ?? 5))
  const [unit, setUnit] = useState<GoalUnit>(unitOf(start ?? preset ?? {}))
  const [rule, setRule] = useState<RuleKind>(start?.rule ?? preset?.rule ?? 'any')
  const [value, setValue] = useState(start?.value ?? preset?.value ?? '')
  // the second rule (D-0066 §3): '' means she has not added one
  const [and, setAnd] = useState<RuleKind | ''>(start?.and ?? '')
  const [andValue, setAndValue] = useState(start?.andValue ?? '')
  // the badge she earns by finishing it: her picture and colour (Hanna, 2 Dec 2026)
  const [badge, setBadge] = useState<string>(start?.badge ?? DEFAULT_BADGE)
  const [colour, setColour] = useState<string>(start?.colour ?? BADGE_COLOURS[0].key)
  const [sleepCounts, setSleepCounts] = useState(() => !!start && readSleepCounts().has(start.id))
  const options = useMemo(() => ruleOptions(rule, books), [rule, books])
  const andOptions = useMemo(() => (and ? ruleOptions(and, books) : []), [and, books])
  const formId = useId()
  const second = useRef<HTMLSelectElement>(null)
  const addAnd = useRef<HTMLButtonElement>(null)
  const n = Number(target)
  const ruleOk = (r: RuleKind, v: string, list: Array<{ value: string }>) => !needsValue(r) || list.some((o) => o.value === v)
  const ok =
    name.trim() !== '' &&
    (monthly || (Number.isInteger(n) && n >= 1 && n <= maxTarget(unit))) &&
    ruleOk(rule, value, options) &&
    (!and || ruleOk(and, andValue, andOptions))

  /** a ready-made idea fills in the form; she can still change anything (Hanna, 29 Nov 2026) */
  const takeIdea = (p: Omit<OwnChallenge, 'id' | 'year'>) => {
    setName(p.name)
    setMonthly(false)
    setUntilDone(false)
    setRepeat(!!p.repeat)
    setMonth(p.month ?? '')
    setTarget(String(p.target))
    setUnit(unitOf(p))
    setRule(p.rule)
    setValue(p.value ?? '')
    setAnd('')
    setAndValue('')
  }

  const pickRule = (next: RuleKind) => {
    setRule(next)
    setValue('')
    // no rule twice, and Any book / Finish a series take no second rule
    if (and && (!canCombine(next) || !andRules(next).includes(and))) {
      setAnd('')
      setAndValue('')
    }
  }

  return (
    <form
      className="dash-card own-challenge-form"
      aria-label={start ? 'Change challenge' : 'New challenge'}
      onSubmit={(e) => {
        e.preventDefault()
        if (!ok || full) return
        const id = start?.id ?? newChallengeId()
        // "Sleep reads count" is kept on this device (sleepCounts.ts), not with the challenge
        writeSleepCounts(id, sleepCounts)
        onSave({
          id,
          name: name.trim(),
          target: monthly ? 12 : n,
          year,
          rule,
          ...(needsValue(rule) && { value }),
          ...(unit !== 'books' && !monthly && { unit }),
          ...(monthly && { kind: 'monthly' as const, months: start?.months ?? {} }),
          ...(!monthly && untilDone && { untilDone: true as const }),
          ...(!monthly && !untilDone && repeat && { repeat: true as const }),
          ...(!monthly && !untilDone && month && { month }),
          ...(and && { and }),
          ...(and && needsValue(and) && { andValue }),
          // left out when it is the default, so a challenge saved before badges stays as it was
          ...((badge !== DEFAULT_BADGE || start?.badge) && { badge }),
          ...((colour !== BADGE_COLOURS[0].key || start?.colour) && { colour }),
        })
      }}
    >
      <h2>{start ? 'Change challenge' : `New challenge for ${year}`}</h2>
      {!start && !preset && (
        <label>
          <span className="muted small-text">Start from an idea (you can change it before saving)</span>
          <select
            className="input"
            value=""
            onChange={(e) => {
              const idea = CHALLENGE_IDEAS[Number(e.target.value)]
              if (idea) takeIdea(ideaPreset(idea, localDayNow()))
            }}
          >
            <option value="">Pick an idea…</option>
            {/* her four groups (Hanna, 2 Dec 2026) */}
            {IDEA_GROUPS.map((g) => (
              <optgroup key={g.label} label={g.label}>
                {g.ideas.map((idea) => (
                  <option key={idea.label} value={CHALLENGE_IDEAS.indexOf(idea)}>
                    {`${idea.icon} ${idea.label}`}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
      )}
      {!start && (
        <div className="segmented" role="group" aria-label="Kind of challenge">
          <button type="button" aria-pressed={!monthly} className={!monthly ? 'active' : undefined} onClick={() => setMonthly(false)}>
            A number of books
          </button>
          <button
            type="button"
            aria-pressed={monthly}
            className={monthly ? 'active' : undefined}
            onClick={() => {
              setMonthly(true)
              if (rule === 'finishseries') pickRule('any')
            }}
          >
            A book a month
          </button>
        </div>
      )}
      {!monthly && (
        <div className="segmented" role="group" aria-label="How long">
          <button
            type="button"
            aria-pressed={!untilDone && !repeat}
            className={!untilDone && !repeat ? 'active' : undefined}
            onClick={() => {
              setUntilDone(false)
              setRepeat(false)
            }}
          >
            For {start?.year ?? year}
          </button>
          <button
            type="button"
            aria-pressed={repeat && !untilDone}
            className={repeat && !untilDone ? 'active' : undefined}
            onClick={() => {
              setUntilDone(false)
              setRepeat(true)
            }}
          >
            Every year
          </button>
          <button
            type="button"
            aria-pressed={untilDone}
            className={untilDone ? 'active' : undefined}
            onClick={() => {
              setUntilDone(true)
              setRepeat(false)
            }}
          >
            Until I reach the goal
          </button>
        </div>
      )}
      {!monthly && !untilDone && (
        <label>
          <span className="muted small-text">When</span>
          <select className="input" value={month} onChange={(e) => setMonth(e.target.value)}>
            <option value="">The whole year</option>
            {MONTHS.map((m) => (
              <option key={m.value} value={m.value}>
                Only in {m.label}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="field-row">
        <label>
          <span className="muted small-text">Name</span>
          <input className="input" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder="e.g. Fantasy year" autoFocus />
        </label>
        {/* not one wrapping label: the number and the unit are two controls with two names */}
        {!monthly && (
        <div className="goal-amount">
          <label className="muted small-text" htmlFor={`${formId}-amount`}>
            How many
          </label>
          <span className="goal-amount-row">
            <input
              id={`${formId}-amount`}
              className="input"
              type="number"
              min={1}
              max={maxTarget(unit)}
              inputMode="numeric"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
            />
            <select className="input" value={unit} aria-label="Unit" onChange={(e) => setUnit(e.target.value as GoalUnit)}>
              {UNITS.map((u) => (
                <option key={u} value={u}>
                  {UNIT_LABELS[u]}
                </option>
              ))}
            </select>
          </span>
        </div>
        )}
      </div>
      <div className="field-row">
        <label>
          <span className="muted small-text">{monthly ? 'Shown first when picking' : 'What counts'}</span>
          <select className="input" value={rule} onChange={(e) => pickRule(e.target.value as RuleKind)}>
            {/* a rule no longer offered (cover colour) stays on the list for the challenge that has it */}
            {[...RULES, ...(RULES.includes(rule) ? [] : [rule])].filter((r) => !monthly || r !== 'finishseries').map((r) => (
              <option key={r} value={r}>
                {RULE_LABELS[r]}
              </option>
            ))}
          </select>
        </label>
        {needsValue(rule) && (
          <label>
            <span className="muted small-text">Which</span>
            <select className="input" value={value} onChange={(e) => setValue(e.target.value)}>
              <option value="">Pick one…</option>
              {options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {/* her switch per challenge (Hanna, 3 December 2026): off is as before, sleep reads never count */}
      <label className="check">
        <input type="checkbox" checked={sleepCounts} onChange={(e) => setSleepCounts(e.target.checked)} />
        <span>🌙 Sleep reads count</span>
      </label>
      {canCombine(rule) &&
        (and === '' ? (
          <button
            type="button"
            className="btn small"
            ref={addAnd}
            onClick={() => {
              const first = andRules(rule)[0]
              setAnd(first)
              setAndValue('')
              window.setTimeout(() => second.current?.focus(), 0)
            }}
          >
            ＋ and also
          </button>
        ) : (
          <fieldset className="field-row and-row" aria-label="What else counts">
            <label>
              <span className="muted small-text">And also</span>
              <select
                className="input"
                ref={second}
                value={and}
                onChange={(e) => {
                  setAnd(e.target.value as RuleKind)
                  setAndValue('')
                }}
              >
                {[...andRules(rule), ...(and && !andRules(rule).includes(and) ? [and] : [])].map((r) => (
                  <option key={r} value={r}>
                    {RULE_LABELS[r]}
                  </option>
                ))}
              </select>
            </label>
            {needsValue(and) && (
              <label>
                <span className="muted small-text">Which</span>
                <select className="input" aria-label="Which, second rule" value={andValue} onChange={(e) => setAndValue(e.target.value)}>
                  <option value="">Pick one…</option>
                  {andOptions.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <button
              type="button"
              className="btn icon small"
              aria-label="Remove the second rule"
              title="Remove the second rule"
              onClick={() => {
                setAnd('')
                setAndValue('')
                window.setTimeout(() => addAnd.current?.focus(), 0)
              }}
            >
              ×
            </button>
          </fieldset>
        ))}
      <fieldset className="own-badge-pick">
        <legend className="muted small-text">Your badge when you finish it</legend>
        <span className="medal earned gold own-badge-preview" data-own="" style={{ '--own-colour': badgeColourHex(colour) } as React.CSSProperties} aria-hidden>
          <span className="medal-icon">{badge}</span>
        </span>
        <div className="own-badge-options" role="group" aria-label="Badge picture">
          {BADGE_PICTURES.map((p) => (
            <button key={p} type="button" className={`own-badge-option${p === badge ? ' active' : ''}`} aria-pressed={p === badge} onClick={() => setBadge(p)}>
              {p}
            </button>
          ))}
        </div>
        <div className="own-badge-options" role="group" aria-label="Badge colour">
          {BADGE_COLOURS.map((c) => (
            <button
              key={c.key}
              type="button"
              className={`own-badge-colour${c.key === colour ? ' active' : ''}`}
              style={{ background: c.hex }}
              aria-pressed={c.key === colour}
              aria-label={c.label}
              title={c.label}
              onClick={() => setColour(c.key)}
            />
          ))}
        </div>
      </fieldset>
      <p className="muted small-text">Sleep reads don't count.</p>
      {full && <p className="muted small-text">{full}</p>}
      <div className="dashboard-bar-actions">
        <button type="button" className="btn small" onClick={onCancel}>
          Cancel
        </button>
        <button className="btn small primary" disabled={!ok || !!full}>
          Save
        </button>
      </div>
    </form>
  )
}

/** One of her own challenges: how far she is, and the books that count. */
export function OwnChallengeCard({
  challenge: c,
  books,
  onShowBook,
  editable,
  onChange,
  onDelete,
  year,
}: {
  challenge: OwnChallenge
  books: Book[]
  onShowBook: (id: string) => void
  /** this year's: can be changed or deleted */
  editable: boolean
  onChange: (c: OwnChallenge) => void
  onDelete: () => void
  /** the year on show: a challenge that comes back every year counts that year's books */
  year?: number
}) {
  const [editing, setEditing] = useState(false)
  const shown = useMemo(() => (year === undefined ? c : inYear(c, year)), [c, year])
  // her "Sleep reads count" switch, kept on this device (sleepCounts.ts)
  const sleepCount = readSleepCounts().has(c.id)
  const counts = useMemo(() => booksForChallenge(shown, books, sleepCount ? new Set([shown.id]) : new Set<string>()), [shown, books, sleepCount])
  const counted = useMemo(() => challengeBooks(shown, counts), [shown, counts])
  const done = useMemo(() => challengeDone(shown, counted, counts), [shown, counted, counts])
  const share = Math.min(1, done / c.target)

  if (editing)
    return (
      <NewChallengeForm
        books={books}
        year={c.year}
        start={c}
        onSave={(next) => {
          onChange(next)
          setEditing(false)
        }}
        onCancel={() => setEditing(false)}
      />
    )

  return (
    <section className="dash-card own-challenge" aria-label={c.name}>
      <div className="dash-card-head">
        {/* her badge for it (Hanna, 2 Dec 2026): grey until she finishes it */}
        <span
          className={`medal own-badge-mini ${done >= c.target ? 'earned gold' : 'locked'}`}
          data-own={done >= c.target ? '' : undefined}
          style={{ '--own-colour': badgeColourHex(c.colour ?? BADGE_COLOURS[0].key) } as React.CSSProperties}
          title={done >= c.target ? 'Your badge: earned!' : 'Your badge, once you finish it'}
          aria-hidden
        >
          <span className="medal-icon">{c.badge ?? DEFAULT_BADGE}</span>
        </span>
        <h2>{c.name}</h2>
        {editable && (
          <>
            <button className="btn small" onClick={() => setEditing(true)}>
              Change
            </button>
            <button
              className="btn icon small"
              aria-label={`Delete ${c.name}`}
              title="Delete"
              onClick={() => {
                if (window.confirm(`Delete the challenge "${c.name}"?`)) onDelete()
              }}
            >
              ×
            </button>
          </>
        )}
      </div>
      <p className="muted small-text">
        {ruleText(c, books)}
        {c.untilDone && ` · since ${new Date(challengeStart(c)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}, until you reach it`}
        {c.repeat && ' · comes back every year 🔁'}
        {sleepCount && ' · sleep reads count 🌙'}
      </p>
      <p>
        <span className="own-challenge-count">{doneParts(c, done).done}</span> <span className="muted">{doneParts(c, done).rest}</span>
        {done >= c.target && <span> · Done! 🎉</span>}
      </p>
      <div className="progress-bar" role="progressbar" aria-valuemin={0} aria-valuemax={c.target} aria-valuenow={Math.min(done, c.target)}>
        <span style={{ width: `${share * 100}%` }} />
      </div>
      {done < c.target && <ChallengeFits fits={ownFits(books, shown)} none={ownNone(c.name)} onShowBook={onShowBook} />}
      {counted.length > 0 && (
        <ul className="own-challenge-books">
          {counted.map((b) => (
            <li key={b.id}>
              <button title={b.title} aria-label={b.title} onClick={() => onShowBook(b.id)}>
                {b.coverUrl ? <img src={b.coverUrl} alt="" loading="lazy" /> : <span className="cover-chip" style={{ background: b.color }} />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
