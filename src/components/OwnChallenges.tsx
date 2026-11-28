import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { ChallengeFits } from './ChallengeFits'
import { ownFits, ownNone } from '#/lib/challengeFits'
import type { Book } from '#/lib/library'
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
  cleanChallenges,
  doneParts,
  maxTarget,
  needsValue,
  newChallengeId,
  ruleOptions,
  ruleText,
  unitOf,
  challengeStart,
} from '#/lib/ownChallenges'
import type { GoalUnit, OwnChallenge, RuleKind } from '#/lib/ownChallenges'
import { cleanExtras, extrasEmpty, extrasFrom, extrasOnDeviceOnly, listToSave, withoutExtras } from '#/lib/extras'
import type { Extras } from '#/lib/extras'
import { loadChallenges, saveChallenges } from '#/server/shelf'

const localKey = (accountId: string | null) => `hannas-reading-list:own-challenges:${accountId ?? 'local'}`

function readLocal(key: string): OwnChallenge[] {
  try {
    return cleanChallenges(JSON.parse(localStorage.getItem(key) ?? '[]'))
  } catch {
    return []
  }
}

function writeLocal(key: string, list: OwnChallenge[]) {
  try {
    localStorage.setItem(key, JSON.stringify(list))
  } catch {
    /* storage blocked: it still holds for this visit */
  }
}

const synced = (key: string) => {
  try {
    return localStorage.getItem(`${key}:synced`) === '1'
  } catch {
    return false
  }
}
const markSynced = (key: string) => {
  try {
    localStorage.setItem(`${key}:synced`, '1')
  } catch {
    /* storage blocked */
  }
}

/**
 * Her own challenges: the server's list wins (so every device shows the same);
 * a list only this browser knows is sent up. Offline, the copy here will do.
 */
export function useOwnChallenges(accountId: string | null) {
  const key = localKey(accountId)
  const [list, setList] = useState<OwnChallenge[]>(() => readLocal(key))
  /** her treats as kept on this device, for when 50 challenges leave no room for them (T-0139) */
  const [device, setDevice] = useState<Extras>(() => readDevice(key))
  /** her challenge is kept here but hasn't reached the server at Sander's home (D-0088) */
  const [notSent, setNotSent] = useState(false)

  useEffect(() => {
    setList(readLocal(key))
    setDevice(readDevice(key))
    if (!accountId) return
    let live = true
    loadChallenges()
      .then((remote) => {
        if (!live || remote === null) return
        const local = readLocal(key)
        // once this browser has seen the server's list, the server always wins
        // (so a challenge deleted on another device stays deleted)
        if (remote.length > 0 || local.length === 0 || synced(key)) {
          markSynced(key)
          writeLocal(key, remote)
          setList(remote)
        } else {
          saveChallenges({ data: { challenges: local } })
            .then((ok) => ok && markSynced(key))
            .catch(() => {})
        }
      })
      // offline, or the server doesn't keep challenges yet
      .catch(() => {})
    return () => {
      live = false
    }
  }, [accountId, key])

  /** the whole saved list as it is now: this browser's copy (another view may have saved since), else this view's */
  const latest = (): OwnChallenge[] => {
    try {
      const raw = localStorage.getItem(key)
      if (raw !== null) return cleanChallenges(JSON.parse(raw))
    } catch {
      /* storage blocked: this view's copy */
    }
    return list
  }

  const store = (next: OwnChallenge[]) => {
    const clean = cleanChallenges(next)
    setList(clean)
    writeLocal(key, clean)
    if (accountId) {
      setNotSent(false)
      saveChallenges({ data: { challenges: clean } })
        .then((ok) => {
          if (ok) markSynced(key)
          setNotSent(false)
        })
        .catch(() => setNotSent(true))
    }
  }
  const year = () => new Date().getFullYear()
  /**
   * Her challenges saved; the extras entry (D-0107) stays, first in the list, while it fits.
   * Her challenges are never cut off for it: with 50 of her own it stays on this device.
   */
  const save = (next: OwnChallenge[]) => {
    const x = extrasFrom(latest(), readDevice(key), MAX_CHALLENGES)
    if (!extrasEmpty(x)) keepDevice(x)
    store(listToSave(next, x, year(), MAX_CHALLENGES))
  }
  /** the treats and small settings: kept on this device, and saved with her challenges when they fit */
  const saveExtras = (next: Extras) => {
    keepDevice(next)
    const base = latest()
    if (withoutExtras(base).length < MAX_CHALLENGES) store(listToSave(base, next, year(), MAX_CHALLENGES))
  }
  const keepDevice = (x: Extras) => {
    setDevice(x)
    try {
      localStorage.setItem(`${key}:extras`, JSON.stringify(x))
    } catch {
      /* storage blocked: it still holds for this visit */
    }
  }
  // every challenge view gets the list without the extras entry (T-0139)
  const challenges = useMemo(() => withoutExtras(list), [list])
  const extras = useMemo(() => extrasFrom(list, device, MAX_CHALLENGES), [list, device])
  const deviceOnly = extrasOnDeviceOnly(list, device, MAX_CHALLENGES)
  return [challenges, save, notSent, extras, saveExtras, deviceOnly] as const
}

/** The treats kept on this device (T-0139), cleaned like the saved ones. */
function readDevice(key: string): Extras {
  try {
    const raw = JSON.parse(localStorage.getItem(`${key}:extras`) ?? 'null')
    return raw && typeof raw === 'object' ? cleanExtras(raw as Record<string, unknown>, new Date().getFullYear()) : {}
  } catch {
    return {}
  }
}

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
  // one year, or until she reaches the goal (T-0131, D-0099)
  const [untilDone, setUntilDone] = useState(!!(start?.untilDone ?? preset?.untilDone))
  const [target, setTarget] = useState(String(start?.target ?? preset?.target ?? 5))
  const [unit, setUnit] = useState<GoalUnit>(unitOf(start ?? preset ?? {}))
  const [rule, setRule] = useState<RuleKind>(start?.rule ?? preset?.rule ?? 'any')
  const [value, setValue] = useState(start?.value ?? preset?.value ?? '')
  // the second rule (D-0066 §3): '' means she has not added one
  const [and, setAnd] = useState<RuleKind | ''>(start?.and ?? '')
  const [andValue, setAndValue] = useState(start?.andValue ?? '')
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
        onSave({
          id: start?.id ?? newChallengeId(),
          name: name.trim(),
          target: monthly ? 12 : n,
          year,
          rule,
          ...(needsValue(rule) && { value }),
          ...(unit !== 'books' && !monthly && { unit }),
          ...(monthly && { kind: 'monthly' as const, months: start?.months ?? {} }),
          ...(!monthly && untilDone && { untilDone: true as const }),
          ...(and && { and }),
          ...(and && needsValue(and) && { andValue }),
        })
      }}
    >
      <h2>{start ? 'Change challenge' : `New challenge for ${year}`}</h2>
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
          <button type="button" aria-pressed={!untilDone} className={!untilDone ? 'active' : undefined} onClick={() => setUntilDone(false)}>
            For {start?.year ?? year}
          </button>
          <button type="button" aria-pressed={untilDone} className={untilDone ? 'active' : undefined} onClick={() => setUntilDone(true)}>
            Until I reach the goal
          </button>
        </div>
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
            {RULES.filter((r) => !monthly || r !== 'finishseries').map((r) => (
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
                {andRules(rule).map((r) => (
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
}: {
  challenge: OwnChallenge
  books: Book[]
  onShowBook: (id: string) => void
  /** this year's: can be changed or deleted */
  editable: boolean
  onChange: (c: OwnChallenge) => void
  onDelete: () => void
}) {
  const [editing, setEditing] = useState(false)
  const counted = useMemo(() => challengeBooks(c, books), [c, books])
  const done = useMemo(() => challengeDone(c, counted), [c, counted])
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
      </p>
      <p>
        <span className="own-challenge-count">{doneParts(c, done).done}</span> <span className="muted">{doneParts(c, done).rest}</span>
        {done >= c.target && <span> · Done! 🎉</span>}
      </p>
      <div className="progress-bar" role="progressbar" aria-valuemin={0} aria-valuemax={c.target} aria-valuenow={Math.min(done, c.target)}>
        <span style={{ width: `${share * 100}%` }} />
      </div>
      {done < c.target && <ChallengeFits fits={ownFits(books, c)} none={ownNone(c.name)} onShowBook={onShowBook} />}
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
