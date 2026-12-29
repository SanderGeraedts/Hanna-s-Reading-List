import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import type { Book } from '#/lib/library'
import { badges } from '#/lib/badges'
import type { Badge, BadgeOptions, Tier } from '#/lib/badges'
import { almostThere } from '#/lib/almostThere'
import { badgePartyKey, badgePartyNow, bigParty, partyLine } from '#/lib/badgeParty'
import { confetti } from './Confetti'
import { birthdayOf, clearBirthday, daysInMonth, readBirthday, subscribeBirthday, writeBirthday } from '#/lib/birthday'
import { rhythm, weekdayPages, WEEKDAY_NAMES } from '#/lib/rhythm'
import type { StatsYear } from '#/lib/yearCompare'
import { sleepReadIds } from '#/lib/sleepSeries'
import type { ShareSpec } from '#/lib/shareImage'
import { Cover, monthName } from './common'
import { ShareButton } from './ShareButton'
import { useKeptDays } from './KeptDaysContext'

const dayText = (day: string) =>
  new Date(`${day}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

/**
 * Milestones & badges (T-0042, D-0038): every badge as a round medal in one grid, earned
 * (newest first, bronze/silver/gold rim), then locked (grey, closest to done first), then
 * hidden (a dark "?"). Tapping a medal opens one card under the grid.
 */
export function BadgesCard({ books, extras }: { books: Book[]; extras?: BadgeOptions }) {
  const birthday = useBirthday()
  const kept = useKeptDays()
  const all = useMemo(() => badges(books, undefined, { birthday, ...extras, kept }), [books, birthday, extras, kept])
  // like Steam: unlocked first (newest on top), then the locked ones closest to done;
  // secret badges stay hidden until unlocked: a "?" medal at the end, with a riddle when tapped
  const earned = all.filter((b) => b.earned).sort((a, b) => (b.on ?? '').localeCompare(a.on ?? ''))
  const locked = all.filter((b) => !b.earned && !b.secret).sort((a, b) => share(b) - share(a))
  const hidden = all.filter((b) => !b.earned && b.secret)
  const order = [...earned, ...locked, ...hidden]
  const [folded, setFolded] = useFolded('badges')
  const [chosenId, setChosenId] = useState<string | null>(null)
  const [focusId, setFocusId] = useState<string | null>(null)
  const medals = useRef(new Map<string, HTMLButtonElement>())
  const gridRef = useRef<HTMLUListElement>(null)
  const cardRef = useRef<HTMLElement>(null)
  const percent = Math.round((earned.length / Math.max(1, all.length)) * 100)
  // the three closest badges, with what's left (Hanna, 2 Dec 2026)
  const next = useMemo(() => almostThere(all), [all])
  // a medal that just flew in glows here for a moment (the badge party's landing spot)
  const [settled, setSettled] = useState<string | null>(null)
  useEffect(() => {
    let t = 0
    const on = (e: Event) => {
      const id = (e as CustomEvent<{ id?: string } | null>).detail?.id
      if (!id) return
      setSettled(id)
      window.clearTimeout(t)
      t = window.setTimeout(() => setSettled(null), 4000)
    }
    window.addEventListener(BADGE_SETTLED, on)
    return () => {
      window.removeEventListener(BADGE_SETTLED, on)
      window.clearTimeout(t)
    }
  }, [])

  // the card follows its badge by id; a badge that is gone closes it
  const chosen = order.find((b) => b.id === chosenId) ?? null
  useEffect(() => {
    if (chosenId && !chosen) setChosenId(null)
  }, [chosenId, chosen])

  // on a phone the card is brought into view when it opens or switches
  useEffect(() => {
    if (!chosenId) return
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    cardRef.current?.scrollIntoView?.({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' })
  }, [chosenId])

  // a medal that moves (earned while its card is open) keeps the focus it had
  const focusedBefore =
    typeof document !== 'undefined' && gridRef.current?.contains(document.activeElement)
      ? (document.activeElement as HTMLElement).dataset.id
      : undefined
  useLayoutEffect(() => {
    if (!focusedBefore) return
    const el = medals.current.get(focusedBefore)
    if (el && document.activeElement !== el) el.focus({ preventScroll: true })
  })

  // one Tab stop: the chosen medal, else the last focused one, else the first
  const tabId = chosen?.id ?? (order.some((b) => b.id === focusId) ? focusId : order[0]?.id)

  const close = () => {
    const id = chosenId
    setChosenId(null)
    if (id) medals.current.get(id)?.focus()
  }

  const onGridKey = (e: KeyboardEvent<HTMLUListElement>) => {
    const i = order.findIndex((b) => b.id === (e.target as HTMLElement).dataset.id)
    if (i < 0) return
    const last = order.length - 1
    // columns shown right now, read from the layout: the medals on the first row
    const tops = order.map((b) => medals.current.get(b.id)?.offsetTop ?? 0)
    const cols = Math.max(1, tops.filter((t) => t === tops[0]).length)
    let to: number | null = null
    if (e.key === 'Enter' || e.key === ' ') {
      // handled here (not by the button's own click), so holding Enter toggles once; Space's
      // keyup is cancelled too (onKeyUp below), since some browsers (Firefox) click a button on
      // Space's keyup, which would open the card and close it at once
      e.preventDefault()
      if (!e.repeat) setChosenId(chosenId === order[i].id ? null : order[i].id)
      return
    }
    if (e.key === 'ArrowRight') to = Math.min(last, i + 1)
    else if (e.key === 'ArrowLeft') to = Math.max(0, i - 1)
    else if (e.key === 'Home') to = 0
    else if (e.key === 'End') to = last
    else if (e.key === 'ArrowUp') to = i - cols >= 0 ? i - cols : i
    else if (e.key === 'ArrowDown') to = i + cols <= last ? i + cols : Math.floor(i / cols) < Math.floor(last / cols) ? last : i
    if (to === null) return
    e.preventDefault()
    medals.current.get(order[to].id)?.focus()
  }

  return (
    <section
      className={`dash-card${folded ? ' folded' : ''}`}
      aria-labelledby="badges-title"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && chosenId) {
          e.preventDefault()
          close()
        }
      }}
    >
      <div className="dash-card-head">
        {/* the title folds the list away; the count and the bar stay */}
        <button
          type="button"
          className="card-fold"
          aria-expanded={!folded}
          aria-controls="badges-list"
          onClick={() => {
            setChosenId(null)
            setFolded(!folded)
          }}
        >
          <h2 id="badges-title">Badges</h2>
          <span className="card-fold-mark" aria-hidden>
            {folded ? '▸' : '▾'}
          </span>
        </button>
        <span className="muted small-text">
          {earned.length} of {all.length} unlocked ({percent}%)
        </span>
      </div>
      <div
        className="progress-bar badges-total"
        role="progressbar"
        aria-label="Badges unlocked"
        aria-valuemin={0}
        aria-valuemax={all.length}
        aria-valuenow={earned.length}
      >
        <span style={{ width: `${percent}%` }} />
      </div>
      <div id="badges-list" className="badges-body" hidden={folded}>
        {next.length > 0 && (
          <div className="almost-there">
            <h3 className="small-text">Almost there</h3>
            <ul>
              {next.map((a) => (
                <li key={a.badge.id}>
                  <button type="button" className="almost-there-item" onClick={() => setChosenId(a.badge.id)}>
                    <span className="almost-there-icon" aria-hidden>
                      {a.badge.icon}
                    </span>
                    <span className="almost-there-text">
                      <strong>{a.badge.name}</strong>
                      <span className="muted small-text">{a.text}</span>
                    </span>
                    <span className="progress-bar" aria-hidden>
                      <span style={{ width: `${(a.badge.progress!.done / a.badge.progress!.goal) * 100}%` }} />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        <ul
          className="medals"
          aria-label="Badges"
          ref={gridRef}
          onKeyDown={onGridKey}
          onKeyUp={(e) => {
            if (e.key === ' ') e.preventDefault()
          }}
        >
          {order.map((b) => {
            const state = b.earned ? 'earned' : b.secret ? 'hidden' : 'locked'
            const open = b.id === chosenId
            return (
              <li key={b.id}>
                <button
                  type="button"
                  ref={(el) => {
                    if (el) medals.current.set(b.id, el)
                    else medals.current.delete(b.id)
                  }}
                  data-id={b.id}
                  data-state={state}
                  data-tier={b.earned ? b.tier : undefined}
                  className={`medal ${state}${b.earned ? ` ${b.tier}` : ''}${open ? ' chosen' : ''}${b.id === settled ? ' just-earned' : ''}`}
                  style={b.earned && b.colour ? ({ '--own-colour': b.colour } as React.CSSProperties) : undefined}
                  data-own={b.colour ? '' : undefined}
                  title={state === 'hidden' ? 'Hidden badge' : b.name}
                  aria-label={medalName(b)}
                  aria-expanded={open}
                  aria-controls="badges-card"
                  tabIndex={b.id === tabId ? 0 : -1}
                  onFocus={() => setFocusId(b.id)}
                  onClick={() => setChosenId(open ? null : b.id)}
                >
                  <span className="medal-icon" aria-hidden>
                    {state === 'hidden' ? '?' : b.icon}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
        {/* always in the page, so opening or switching the card is read out */}
        <section
          id="badges-card"
          ref={cardRef}
          className={`badges-card${chosen ? ' open bingo-suggest' : ''}`}
          // labelled only while open: closed, it points at no heading (T-0043 F11)
          aria-labelledby={chosen ? 'badges-card-title' : undefined}
        >
          <div className="badges-card-body" aria-live="polite" aria-atomic="true">
            {chosen && <MedalCardText b={chosen} />}
          </div>
          {chosen && (
            <button type="button" className="btn icon small bingo-suggest-close" aria-label="Close" onClick={close}>
              ×
            </button>
          )}
        </section>
        {/* remounted on folding, so unsaved picks are dropped */}
        <BirthdayRow key={folded ? 'folded' : 'open'} />
      </div>
    </section>
  )
}

/** This device's birthday (`MM-DD`, D-0039), kept up to date when it's set, changed or cleared. */
export function useBirthday(): string | undefined {
  return useSyncExternalStore(subscribeBirthday, readBirthday, () => undefined)
}

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1)
const DAYS = Array.from({ length: 31 }, (_, i) => i + 1)
const birthdayText = (b: string) => `${Number(b.slice(3))} ${monthName(Number(b.slice(0, 2)))}`

/**
 * The birthday row at the end of the Badges block (T-0043, D-0039): day and month, kept on this
 * device only. Empty: two selects and Save; set: "14 May" with Change and Clear. It never shows
 * the secret badge's name or emoji, and never asks for a year.
 */
function BirthdayRow() {
  const birthday = useBirthday()
  const [editing, setEditing] = useState(false)
  const [day, setDay] = useState('')
  const [month, setMonth] = useState('')
  const [error, setError] = useState<string | null>(null)
  const changeRef = useRef<HTMLButtonElement>(null)
  const dayRef = useRef<HTMLSelectElement>(null)
  const focusNext = useRef<'change' | 'day' | null>(null)
  const showForm = !birthday || editing

  // focus moves on purpose after a state change, never lost: useLayoutEffect runs synchronously
  // before the browser paints, so there is no frame on which focus is on the page body (T-0044, F12)
  useLayoutEffect(() => {
    const to = focusNext.current
    focusNext.current = null
    if (to === 'change') changeRef.current?.focus()
    else if (to === 'day') dayRef.current?.focus()
  })

  const pick = (set: (v: string) => void) => (v: string) => {
    set(v)
    setError(null)
  }
  const startChange = () => {
    setDay(birthday ? String(Number(birthday.slice(3))) : '')
    setMonth(birthday ? birthday.slice(0, 2) : '')
    setError(null)
    setEditing(true)
    focusNext.current = 'day'
  }
  const cancel = () => {
    setEditing(false)
    setError(null)
    focusNext.current = 'change'
  }
  const save = (e: FormEvent) => {
    e.preventDefault()
    if (!day || !month) return setError('Pick a day and a month.')
    const d = Number(day)
    const m = Number(month)
    if (d > daysInMonth(m)) return setError(`There is no ${d} ${monthName(m)}.`)
    writeBirthday(birthdayOf(d, m))
    setEditing(false)
    setError(null)
    focusNext.current = 'change'
  }
  const clear = () => {
    clearBirthday()
    setDay('')
    setMonth('')
    setEditing(false)
    setError(null)
    focusNext.current = 'day'
  }

  return (
    <div className="birthday-row" role="group" aria-labelledby="birthday-label">
      {showForm ? (
        <form
          className="birthday-controls"
          onSubmit={save}
          onKeyDown={(e) => {
            // Escape in Change is Cancel, and stops here (an open medal card stays open)
            if (e.key === 'Escape' && editing) {
              e.preventDefault()
              e.stopPropagation()
              cancel()
            }
          }}
        >
          <span id="birthday-label" className="small-text muted">
            Birthday
          </span>
          <select
            ref={dayRef}
            className="input"
            aria-label="Day"
            value={day}
            onChange={(e) => pick(setDay)(e.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'birthday-error' : undefined}
          >
            <option value="">Day</option>
            {DAYS.map((d) => (
              <option key={d} value={String(d)}>
                {d}
              </option>
            ))}
          </select>
          <select
            className="input"
            aria-label="Month"
            value={month}
            onChange={(e) => pick(setMonth)(e.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'birthday-error' : undefined}
          >
            <option value="">Month</option>
            {MONTHS.map((m) => (
              <option key={m} value={String(m).padStart(2, '0')}>
                {monthName(m)}
              </option>
            ))}
          </select>
          <button type="submit" className="btn small">
            Save
          </button>
          {editing && (
            <button type="button" className="btn quiet small" onClick={cancel}>
              Cancel
            </button>
          )}
        </form>
      ) : (
        <div className="birthday-controls">
          <span id="birthday-label" className="small-text muted">
            Birthday
          </span>
          <span id="birthday-date" className="birthday-date small-text">
            {birthdayText(birthday)}
          </span>
          <button
            ref={changeRef}
            type="button"
            className="btn quiet small"
            aria-label="Change birthday"
            aria-describedby="birthday-date"
            onClick={startChange}
          >
            Change
          </button>
          <button type="button" className="btn quiet small" aria-label="Clear birthday" onClick={clear}>
            Clear
          </button>
        </div>
      )}
      {error && (
        <p id="birthday-error" className="birthday-error small-text" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

const tierWord = (t: Tier) => t[0].toUpperCase() + t.slice(1)
const count = (n: number) => n.toLocaleString('en')

/** What a screen reader hears for a medal: never a hidden badge's name. */
function medalName(b: Badge): string {
  if (b.earned) return `${b.name}, ${b.tier}, unlocked${b.secret ? ', secret badge' : ''}`
  if (b.secret) return 'Hidden badge'
  return b.progress ? `${b.name}, locked, ${count(b.progress.done)} of ${count(b.progress.goal)}` : `${b.name}, locked`
}

/** The medal card's contents: name, what it takes, and its day or progress (a hidden one's riddle). */
function MedalCardText({ b }: { b: Badge }) {
  if (!b.earned && b.secret) {
    return (
      <>
        <div className="bingo-suggest-top">
          <h3 id="badges-card-title">
            <span className="medal-card-q" aria-hidden>
              ?
            </span>{' '}
            Hidden badge
          </h3>
        </div>
        <p className="medal-riddle small-text">{b.riddle}</p>
      </>
    )
  }
  return (
    <>
      <div className="bingo-suggest-top">
        <h3 id="badges-card-title">
          <span className={b.earned ? undefined : 'medal-card-grey'} aria-hidden>
            {b.icon}
          </span>{' '}
          {b.name}
        </h3>
      </div>
      <p className="muted small-text">{b.how}</p>
      {b.earned ? (
        <p className="badge-on small-text">
          {tierWord(b.tier)} · {b.secret && <><span className="badge-secret">secret</span> · </>}
          {b.on ? `Unlocked ${dayText(b.on)}` : 'Unlocked'}
        </p>
      ) : b.progress ? (
        <div className="badge-progress">
          <span className="progress-bar" aria-hidden>
            <span style={{ width: `${(b.progress.done / b.progress.goal) * 100}%` }} />
          </span>
          <span className="muted small-text">
            {count(b.progress.done)} / {count(b.progress.goal)}
          </span>
        </div>
      ) : (
        <p className="muted small-text">Locked</p>
      )}
    </>
  )
}

/** Whether a block is folded, remembered on this device (like the dashboard's folded sections). */
function useFolded(id: string) {
  const key = `hannas-reading-list:folded-block:${id}`
  const [folded, setState] = useState(() => {
    try {
      return localStorage.getItem(key) === '1'
    } catch {
      return false
    }
  })
  const set = (next: boolean) => {
    setState(next)
    try {
      if (next) localStorage.setItem(key, '1')
      else localStorage.removeItem(key)
    } catch {
      /* storage blocked: it still holds for this visit */
    }
  }
  return [folded, set] as const
}

/** How close a locked badge is to done, 0 to 1. */
const share = (b: Badge) => (b.progress ? b.progress.done / b.progress.goal : 0)

/** Sent when a party's medal lands, so the Badges block can make that medal glow. */
export const BADGE_SETTLED = 'hannas-reading-list:badge-settled'
/** how long a medal stays in the middle of the screen, and how long it takes to settle */
export const PARTY_MS = 2800
export const SETTLE_MS = 700

/**
 * The badge party (Hanna, 2 Dec 2026): a newly earned badge flies onto the screen with a little
 * confetti (silver and gold: the bigger gold burst), stays a moment, then shrinks away towards the
 * Badges block, where its medal glows. At most three in a row; a tap skips ahead. Each device
 * remembers what it has partied for, and its first look (also the first after this update)
 * only records what is earned already. With reduced motion: no flying and no confetti, the card
 * just shows and goes. One element, transforms only, so it stays light on a phone.
 */
export function BadgeToasts({ books, accountId, ready, extras }: { books: Book[]; accountId: string | null; ready: boolean; extras?: BadgeOptions }) {
  const key = badgePartyKey(accountId)
  const [queue, setQueue] = useState<Badge[]>([])
  const [phase, setPhase] = useState<'in' | 'settle'>('in')
  const [to, setTo] = useState<{ x: number; y: number }>({ x: 0, y: 0 })
  const birthday = useBirthday()
  const kept = useKeptDays()
  const earned = useMemo(
    () => (ready ? badges(books, undefined, { birthday, ...extras, kept }).filter((b) => b.earned) : null),
    [books, ready, birthday, extras, kept],
  )

  useEffect(() => {
    if (!earned) return
    let seen: string[] | null = null
    try {
      const raw = localStorage.getItem(key)
      const parsed = raw ? (JSON.parse(raw) as unknown) : null
      seen = Array.isArray(parsed) ? (parsed as string[]) : null
    } catch {
      seen = null
    }
    const now = badgePartyNow(earned, seen)
    try {
      // partied badges stay remembered, so clearing and setting the birthday again doesn't party twice
      localStorage.setItem(key, JSON.stringify(now.remember))
    } catch {
      /* storage blocked: then no party, rather than the same one every visit */
      return
    }
    if (now.show.length) setQueue((q) => [...q, ...now.show.filter((b) => !q.some((o) => o.id === b.id))].slice(0, 3))
  }, [earned, key])

  // while a pop-up is open the message would lie under it: it waits, and its seconds start then
  const [covered, setCovered] = useState(false)
  const waiting = queue.length > 0
  useEffect(() => {
    if (!waiting) return
    const look = () => setCovered(!!document.querySelector('dialog[open]'))
    look()
    const t = window.setInterval(look, 300)
    return () => window.clearInterval(t)
  }, [waiting])
  // one that is showing already stays
  const showing = useRef<string | null>(null)
  const b = queue[0] && (!covered || showing.current === queue[0].id) && (showing.current !== null || !document.querySelector('dialog[open]')) ? queue[0] : undefined
  showing.current = b?.id ?? null
  // a new medal: confetti, bigger for silver and gold (Confetti draws nothing with reduced motion)
  useEffect(() => {
    if (!b) return
    setPhase('in')
    confetti({ gold: bigParty(b) })
  }, [b])

  // a moment in the middle, then it settles towards the Badges block, then the next one
  useEffect(() => {
    if (!b) return
    if (phase === 'in') {
      const t = window.setTimeout(() => settle(), PARTY_MS)
      return () => window.clearTimeout(t)
    }
    const t = window.setTimeout(() => {
      window.dispatchEvent(new CustomEvent(BADGE_SETTLED, { detail: { id: b.id } }))
      setQueue((q) => q.slice(1))
    }, SETTLE_MS)
    return () => window.clearTimeout(t)
  }, [b, phase])

  const settle = () => {
    // towards the Badges block when it is on the page, else up into the corner
    const target = typeof document !== 'undefined' ? document.getElementById('badges-title')?.getBoundingClientRect() : undefined
    const w = typeof window !== 'undefined' ? window.innerWidth : 0
    const h = typeof window !== 'undefined' ? window.innerHeight : 0
    const x = target && target.bottom > 0 && target.top < h ? target.left + target.width / 2 : w - 40
    const y = target && target.bottom > 0 && target.top < h ? target.top + target.height / 2 : 40
    setTo({ x: x - w / 2, y: y - h / 2 })
    setPhase('settle')
  }

  if (!b) return null
  return (
    <div
      className={`badge-party ${phase}${bigParty(b) ? ' big' : ''}`}
      role="status"
      key={b.id}
      style={{ '--to-x': `${to.x}px`, '--to-y': `${to.y}px` } as React.CSSProperties}
      onClick={() => (phase === 'in' ? settle() : undefined)}
    >
      <span
        className={`badge-party-medal medal earned ${b.tier}`}
        data-own={b.colour ? '' : undefined}
        style={b.colour ? ({ '--own-colour': b.colour } as React.CSSProperties) : undefined}
        aria-hidden
      >
        <span className="medal-icon">{b.icon}</span>
      </span>
      <span className="badge-party-text">
        <span className="small-text">{partyLine(b)}</span>
        <strong>{b.name}</strong>
        <span className="small-text muted">{b.how}</span>
      </span>
    </div>
  )
}

/** The covers of every book finished this year, newest first; sleep reads left out. */
export function CoverWallCard({ books, onShowBook }: { books: Book[]; onShowBook: (id: string) => void }) {
  const year = new Date().getFullYear()
  const wall = useMemo(() => {
    const sleep = sleepReadIds(books)
    return books
      .map((b) => ({ book: b, day: (b.finished ?? []).filter((d) => d.startsWith(`${year}-`)).sort().at(-1) }))
      .filter((x): x is { book: Book; day: string } => !!x.day && !sleep.has(x.book.id))
      .sort((a, b) => b.day.localeCompare(a.day))
      .map((x) => x.book)
  }, [books, year])
  const title = `${year} in covers`
  const share = (): ShareSpec => ({
    title,
    subtitle: `${wall.length} ${wall.length === 1 ? 'book' : 'books'} finished`,
    columns: 6,
    aspect: 1.5,
    tiles: wall.map((b) => ({ label: '', cover: b.coverUrl, color: b.color, on: true })),
  })
  return (
    <section className="dash-card" aria-labelledby="coverwall-title">
      <div className="dash-card-head">
        <h2 id="coverwall-title">{title}</h2>
        <span className="muted small-text">{wall.length}</span>
      </div>
      {wall.length === 0 ? (
        <p className="muted small-text">The covers of the books you finish this year show up here.</p>
      ) : (
        <ul className="cover-wall">
          {wall.map((b) => (
            <li key={b.id}>
              <button className="cover-btn" title={b.title} aria-label={b.title} onClick={() => onShowBook(b.id)}>
                <Cover book={b} small />
              </button>
            </li>
          ))}
        </ul>
      )}
      {wall.length > 0 && (
        <div className="challenge-actions">
          <ShareButton spec={share} label={title} />
        </div>
      )}
    </section>
  )
}

/**
 * When I read most: reading days per weekday and per month. On the dashboard
 * that was the last twelve months and this year; on the Stats page (T-0080)
 * both follow the year she picked, or all of her reading for All time.
 */
export function RhythmCard({ books, year: forYear }: { books: Book[]; year?: StatsYear }) {
  const thisYear = new Date().getFullYear()
  const year = forYear ?? thisYear
  const scope = forYear === undefined ? 'recent' : 'period'
  const kept = useKeptDays()
  const r = useMemo(() => rhythm(books, year, undefined, scope, kept), [books, year, scope, kept])
  const [view, setView] = useState<'week' | 'year' | 'pages'>('week')
  // average pages per weekday (Hanna, 27 Dec 2026): on the Stats page only
  const views = scope === 'period' ? (['week', 'pages', 'year'] as const) : (['week', 'year'] as const)
  const wp = useMemo(() => (view === 'pages' ? weekdayPages(books, year) : null), [books, year, view])
  const values = view === 'week' ? r.weekdays : view === 'pages' ? wp!.pages : r.months
  const labels = view === 'year' ? Array.from({ length: 12 }, (_, i) => monthName(i + 1, 'short').slice(0, 1)) : WEEKDAY_NAMES.map((d) => d.slice(0, 2))
  const max = Math.max(1, ...values)
  return (
    <section className="dash-card" aria-labelledby="rhythm-title">
      <div className="dash-card-head">
        <h2 id="rhythm-title">When I read most</h2>
        <div className="segmented" role="group" aria-label={scope === 'period' ? 'Weekdays, pages or months' : 'Weekdays or months'}>
          {views.map((k) => (
            <button key={k} type="button" className={view === k ? 'active' : undefined} aria-pressed={view === k} onClick={() => setView(k)}>
              {k === 'week' ? 'Weekdays' : k === 'pages' ? 'Pages' : 'Months'}
            </button>
          ))}
        </div>
      </div>
      {view === 'pages' ? (
        wp!.early ? (
          <p className="muted small-text">Your pages per weekday fill in once you've read for a couple of weeks.</p>
        ) : wp!.line ? (
          <p className="small-text">{wp!.line}</p>
        ) : (
          <p className="muted small-text">Your pages per weekday show up here.</p>
        )
      ) : r.line ? (
        <p className="small-text">{r.line}</p>
      ) : (
        <p className="muted small-text">Your reading days show up here.</p>
      )}
      <div className="rhythm-bars" role="img" aria-label={values.map((v, i) => `${labels[i]}: ${v}`).join(', ')}>
        {values.map((v, i) => (
          <span key={i} className="rhythm-bar">
            <span className={v === max && v > 0 ? 'rhythm-fill best' : 'rhythm-fill'} style={{ height: `${(v / max) * 100}%` }} />
            <span className="rhythm-label muted">{labels[i]}</span>
          </span>
        ))}
      </div>
      {view === 'pages' && wp!.unknown > 0 && (
        <p className="muted small-text">
          {wp!.unknown === 1 ? "1 book without a page count isn't counted." : `${wp!.unknown} books without a page count aren't counted.`}
        </p>
      )}
    </section>
  )
}
